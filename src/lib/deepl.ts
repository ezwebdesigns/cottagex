import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { articles, pages } from '@/db/schema';
import { invalidateArticles, invalidatePages, redis } from './cache';

// Monthly DeepL budget guard (free tier: 500_000 chars/month, or higher if promotional).
// Counts submitted characters in Redis; blocks translation past the cap
// instead of silently burning quota.
const MONTHLY_CHAR_CAP = 450_000;

export function getDeepLApiUrl(apiKey: string): string {
  if (process.env.DEEPL_API_URL) return process.env.DEEPL_API_URL;
  return apiKey.endsWith(':fx')
    ? 'https://api-free.deepl.com/v2/translate'
    : 'https://api.deepl.com/v2/translate';
}

function monthKey(): string {
  const d = new Date();
  return `deepl:chars:${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function deeplCharsUsedThisMonth(): Promise<number> {
  try {
    const v = await redis.get<number>(monthKey());
    return typeof v === 'number' ? v : 0;
  } catch {
    return 0;
  }
}

const GLOSSARY = new Set(['VRBO', 'Expedia', 'Chalet Express']);
const SHORTCODE_RE = /\[([a-z0-9-]+),\s*([a-z0-9-]+)(?:,\s*([a-z0-9-]+))?(?:,\s*(\d+))?(?:,\s*(cards|grid|list))?\]/g;
const SKIP_KEY_RE = /(slug|url|link|href|image|icon|shortcode|locale|template|type|script|html|embed|code)$/i;

function protect(text: string): string {
  let result = String(text ?? '');
  for (const term of GLOSSARY) {
    const regex = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    result = result.replace(regex, `__GLOSSARY_${term}__`);
  }
  result = result.replace(SHORTCODE_RE, (m) => `__SC_${Buffer.from(m).toString('base64')}__`);
  return result;
}

function protectVars(text: string): { text: string; vars: string[] } {
  const vars: string[] = [];
  const out = String(text ?? '').replace(/\{[a-zA-Z0-9._-]+\}|\blib:\d+\b/g, (m) => {
    vars.push(m);
    return `__V${vars.length - 1}__`;
  });
  return { text: out, vars };
}

function restoreVars(text: string, vars: string[]): string {
  return String(text ?? '').replace(/__V(\d+)__/g, (_, n) =>
    vars[Number(n)] !== undefined ? vars[Number(n)] : `__V${n}__`,
  );
}

function restore(text: string): string {
  let result = String(text ?? '');
  for (const term of GLOSSARY) {
    result = result.replace(new RegExp(`__GLOSSARY_${term}__`, 'gi'), term);
  }
  result = result.replace(/__SC_([A-Za-z0-9+/=]+)__/g, (_, b64) => Buffer.from(b64, 'base64').toString());
  result = result
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  return result;
}

function cap(m: string, base: string): string {
  return /^[A-ZÀÂÉÈÊÎÔÛÇ]/.test(m) ? base[0].toUpperCase() + base.slice(1) : base;
}

export function postRules(s: string): string {
  let r = String(s ?? '');
  r = r.replace(/jacuzzis/gi, (m) => cap(m, m.toLowerCase() === 'jacuzzis' ? 'spas' : 'spa'));
  r = r.replace(/jacuzzi/gi, (m) => cap(m, 'spa'));
  r = r.replace(/les mieux notées/gi, 'sélectionnées avec soin');
  r = r.replace(/les mieux notés/gi, 'sélectionnés avec soin');
  r = r.replace(/[Ll]es 7 meilleurs?(?:es)? /g, '7 ');
  r = r.replace(/[Ll]es (7 (?:[^<.]*?)sélectionné(?:e)?s)/gi, '$1');
  r = r.replace(/[Gg]îtes/g, (m) => cap(m, 'chalets'));
  r = r.replace(/[Gg]îte/g, (m) => cap(m, 'chalet'));
  r = r.replace(/\b[Cc]ottages in\b/g, (m) => (/^C/.test(m) ? 'Chalets à' : 'chalets à'));
  r = r.replace(/\b[Cc]ottages\b(?!\s+[Cc]ountry)/g, (m) => cap(m, 'chalets'));
  r = r.replace(/\b[Cc]ottage\b(?!\s+[Cc]ountry)/g, (m) => cap(m, 'chalet'));
  return r;
}

const R = (t: string, vars: string[], applyFrRules = true) => {
  const restored = restore(restoreVars(t, vars));
  return applyFrRules ? postRules(restored) : restored;
};

function collectStrings(obj: unknown, base: string, out: [string, string][]): void {
  if (typeof obj === 'string') {
    if (obj.trim() === '') return;
    if (/^[A-Z0-9]{1,4}$/.test(obj.trim())) return; // codes (AB, MB…) stay verbatim
    out.push([base, obj]);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => collectStrings(v, `${base}[${i}]`, out));
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (SKIP_KEY_RE.test(k) || /Fr$/.test(k)) continue;
      collectStrings(v, base ? `${base}.${k}` : k, out);
    }
  }
}

function setPath(root: any, path: string, value: string): void {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter((p) => p !== '');
  let o = root;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = value;
}

async function deeplBatch(
  texts: string[],
  apiKey: string,
  opts?: { targetLang?: string; sourceLang?: string; isHtml?: boolean },
): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const payload: Record<string, any> = {
      text: texts,
      target_lang: (opts?.targetLang || 'FR').toUpperCase(),
      preserve_formatting: true,
    };
    if (opts?.sourceLang) payload.source_lang = opts.sourceLang.toUpperCase();
    if (opts?.isHtml !== false) payload.tag_handling = 'html';

    const res = await fetch(getDeepLApiUrl(apiKey), {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`DeepL HTTP ${res.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`);
    }
    const data = await res.json();
    return (data.translations || []).map((t: any) => t.text);
  } finally {
    clearTimeout(timer);
  }
}

export type AutoTranslateResult = { ok: boolean; chars?: number; skipped?: string; error?: string };

export type TranslateTextsResult = {
  ok: boolean;
  translations: string[];
  chars: number;
  skipped?: string;
  error?: string;
};

/**
 * Translates an array of strings with shortcode, glossary, and variable protection,
 * monthly Redis budget enforcement, and FR-CA house-style post-rules.
 */
export async function translateTexts(params: {
  texts: string[];
  targetLang?: string;
  sourceLang?: string;
  isHtml?: boolean;
}): Promise<TranslateTextsResult> {
  const { texts, targetLang = 'FR', sourceLang, isHtml = true } = params;
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey) {
    return { ok: false, translations: texts, chars: 0, skipped: 'no-key', error: 'DEEPL_API_KEY is not configured.' };
  }

  const nonEmptyIndices: number[] = [];
  const protectedItems: { text: string; vars: string[] }[] = [];
  texts.forEach((t, idx) => {
    const str = String(t ?? '');
    if (!str.trim()) return;
    nonEmptyIndices.push(idx);
    protectedItems.push(protectVars(protect(str)));
  });

  if (protectedItems.length === 0) {
    return { ok: true, translations: texts, chars: 0 };
  }

  const chars = protectedItems.map((p) => p.text).join('').length;
  const used = await deeplCharsUsedThisMonth();
  if (used + chars > MONTHLY_CHAR_CAP) {
    return {
      ok: false,
      translations: texts,
      chars: 0,
      skipped: 'budget',
      error: `Monthly DeepL budget limit reached (${used}/${MONTHLY_CHAR_CAP} chars).`,
    };
  }

  const applyFrRules = targetLang.toUpperCase().startsWith('FR');
  const out = texts.map((t) => String(t ?? ''));

  try {
    for (let i = 0; i < protectedItems.length; i += 40) {
      const batch = protectedItems.slice(i, i + 40);
      const tr = await deeplBatch(batch.map((p) => p.text), apiKey, { targetLang, sourceLang, isHtml });
      batch.forEach((p, k) => {
        const origIdx = nonEmptyIndices[i + k];
        out[origIdx] = R(tr[k] ?? '', p.vars, applyFrRules);
      });
      if (i + 40 < protectedItems.length) {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    try {
      await redis.incrby(monthKey(), chars);
      await redis.expire(monthKey(), 45 * 24 * 3600);
    } catch {}
    return { ok: true, translations: out, chars };
  } catch (err: any) {
    return {
      ok: false,
      translations: texts,
      chars: 0,
      error: err?.message || 'DeepL translation failed',
    };
  }
}

/**
 * Translates a settings section data object EN -> FR.
 * Enforces the monthly budget BEFORE calling DeepL; on any failure
 * returns { ok: false } and the caller keeps serving EN fallback.
 */
export async function translateSettingsData(data: unknown): Promise<{ data: unknown; result: AutoTranslateResult }> {
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey) return { data, result: { ok: false, skipped: 'no-key' } };
  const pairs: [string, string][] = [];
  collectStrings(data, '', pairs);
  if (pairs.length === 0) return { data, result: { ok: true, chars: 0 } };

  const res = await translateTexts({
    texts: pairs.map(([, v]) => v),
    targetLang: 'FR',
    sourceLang: 'EN',
    isHtml: true,
  });
  if (!res.ok) {
    return { data, result: { ok: false, skipped: res.skipped, error: res.error } };
  }

  const base = JSON.parse(JSON.stringify(data));
  pairs.forEach(([path], idx) => {
    setPath(base, path, res.translations[idx]);
  });
  return { data: base, result: { ok: true, chars: res.chars } };
}

export type ArticleInput = {
  id: number;
  title: string;
  slug: string;
  type?: string | null;
  content?: string | null;
  excerpt?: string | null;
  category?: string | null;
  author?: string | null;
  featuredImage?: string | null;
  imageAlt?: string | null;
  seoTitle?: string | null;
  metaDescription?: string | null;
  seoKeywords?: string | null;
  faq?: unknown;
  ctaTitle?: string | null;
  ctaButton?: string | null;
  ctaLink?: string | null;
  isPublished?: boolean | null;
  publishedAt?: Date | string | null;
};

export async function translateArticleFields(article: ArticleInput): Promise<{
  ok: boolean;
  chars: number;
  skipped?: string;
  error?: string;
  fields?: {
    title: string;
    content: string;
    excerpt: string;
    imageAlt: string;
    seoTitle: string;
    metaDescription: string;
    seoKeywords: string;
    ctaTitle: string;
    ctaButton: string;
    faq: { question: string; answer: string }[];
  };
}> {
  const faqList = Array.isArray(article.faq) ? (article.faq as { question?: string; answer?: string }[]) : [];
  const plainInputs = [
    article.title || '',
    article.excerpt || '',
    article.seoTitle || '',
    article.metaDescription || '',
    article.seoKeywords || '',
    article.imageAlt || '',
    article.ctaTitle || '',
    article.ctaButton || '',
    ...faqList.flatMap((f) => [f.question || '', f.answer || '']),
  ];

  const plainRes = await translateTexts({
    texts: plainInputs,
    targetLang: 'FR',
    sourceLang: 'EN',
    isHtml: false,
  });
  if (!plainRes.ok) {
    return { ok: false, chars: 0, skipped: plainRes.skipped, error: plainRes.error };
  }

  const htmlRes = await translateTexts({
    texts: [article.content || ''],
    targetLang: 'FR',
    sourceLang: 'EN',
    isHtml: true,
  });
  if (!htmlRes.ok) {
    return { ok: false, chars: plainRes.chars, skipped: htmlRes.skipped, error: htmlRes.error };
  }

  const [tTitle, tExcerpt, tSeoTitle, tMetaDescription, tSeoKeywords, tImageAlt, tCtaTitle, tCtaButton, ...tFaq] = plainRes.translations;
  const frFaq = faqList.map((_, i) => ({
    question: tFaq[i * 2] || '',
    answer: tFaq[i * 2 + 1] || '',
  }));

  return {
    ok: true,
    chars: plainRes.chars + htmlRes.chars,
    fields: {
      title: tTitle || article.title,
      content: htmlRes.translations[0] || '',
      excerpt: tExcerpt,
      seoTitle: tSeoTitle,
      metaDescription: tMetaDescription,
      seoKeywords: tSeoKeywords,
      imageAlt: tImageAlt,
      ctaTitle: tCtaTitle,
      ctaButton: tCtaButton,
      faq: frFaq,
    },
  };
}

export async function upsertArticleFrTranslation(
  enArticle: ArticleInput,
  opts?: { publish?: boolean },
): Promise<AutoTranslateResult & { post?: any }> {
  const tr = await translateArticleFields(enArticle);
  if (!tr.ok || !tr.fields) {
    return { ok: false, skipped: tr.skipped, error: tr.error };
  }

  const isPublished = opts?.publish ?? enArticle.isPublished ?? false;
  const publishedAt = isPublished
    ? (enArticle.publishedAt ? new Date(enArticle.publishedAt) : new Date())
    : null;

  const [post] = await db.insert(articles).values({
    title: tr.fields.title,
    slug: enArticle.slug,
    type: enArticle.type || 'standard',
    content: tr.fields.content,
    excerpt: tr.fields.excerpt || null,
    category: enArticle.category || null,
    author: enArticle.author || 'Mitch D. - Content Manager',
    featuredImage: enArticle.featuredImage || null,
    imageAlt: tr.fields.imageAlt || null,
    seoTitle: tr.fields.seoTitle || null,
    metaDescription: tr.fields.metaDescription || null,
    seoKeywords: tr.fields.seoKeywords || null,
    locale: 'fr',
    translationOf: enArticle.id,
    faq: tr.fields.faq,
    ctaTitle: tr.fields.ctaTitle || null,
    ctaButton: tr.fields.ctaButton || null,
    ctaLink: enArticle.ctaLink || null,
    isPublished,
    publishedAt,
  }).onConflictDoUpdate({
    target: [articles.slug, articles.locale],
    set: {
      title: tr.fields.title,
      type: enArticle.type || 'standard',
      content: tr.fields.content,
      excerpt: tr.fields.excerpt || null,
      category: enArticle.category || null,
      author: enArticle.author || 'Mitch D. - Content Manager',
      featuredImage: enArticle.featuredImage || null,
      imageAlt: tr.fields.imageAlt || null,
      seoTitle: tr.fields.seoTitle || null,
      metaDescription: tr.fields.metaDescription || null,
      seoKeywords: tr.fields.seoKeywords || null,
      translationOf: enArticle.id,
      faq: tr.fields.faq,
      ctaTitle: tr.fields.ctaTitle || null,
      ctaButton: tr.fields.ctaButton || null,
      ctaLink: enArticle.ctaLink || null,
      isPublished,
      publishedAt,
      updatedAt: new Date(),
    },
  }).returning();

  try { await invalidateArticles(); } catch {}
  revalidatePath('/', 'layout');

  return { ok: true, chars: tr.chars, post };
}

export type PageInput = {
  id: string;
  title: string;
  slug: string;
  template?: string | null;
  content?: string | null;
  seoTitle?: string | null;
  metaDescription?: string | null;
  featuredImage?: string | null;
  faq?: unknown;
  ctaTitle?: string | null;
  ctaButton?: string | null;
  ctaLink?: string | null;
  ctaDescription?: string | null;
  exploreTitle?: string | null;
  exploreSubtitle?: string | null;
  exploreDescription?: string | null;
  exploreItems?: unknown;
  locationData?: unknown;
  isPublished?: boolean | null;
  publishedAt?: Date | string | null;
};

export async function translatePageFields(page: PageInput): Promise<{
  ok: boolean;
  chars: number;
  skipped?: string;
  error?: string;
  fields?: {
    title: string;
    content: string;
    seoTitle: string | null;
    metaDescription: string | null;
    ctaTitle: string | null;
    ctaButton: string | null;
    ctaDescription: string | null;
    exploreTitle: string | null;
    exploreSubtitle: string | null;
    exploreDescription: string | null;
    faq: unknown;
    exploreItems: unknown;
    locationData: unknown;
  };
}> {
  const plainKeys = [
    'title', 'seoTitle', 'metaDescription',
    'ctaTitle', 'ctaButton', 'ctaDescription',
    'exploreTitle', 'exploreSubtitle', 'exploreDescription',
  ] as const;
  const plainInputs = plainKeys.map((k) => (page[k] ? String(page[k]) : ''));

  const plainRes = await translateTexts({
    texts: plainInputs,
    targetLang: 'FR',
    sourceLang: 'EN',
    isHtml: false,
  });
  if (!plainRes.ok) {
    return { ok: false, chars: 0, skipped: plainRes.skipped, error: plainRes.error };
  }

  const nestedSpecs: { key: 'faq' | 'exploreItems' | 'locationData'; parsed: unknown; pairs: [string, string][] }[] = [];
  for (const key of ['faq', 'exploreItems', 'locationData'] as const) {
    const v = page[key];
    if (v == null || (typeof v === 'object' && Object.keys(v as object).length === 0)) continue;
    let parsed = v;
    if (typeof v === 'string') {
      try { parsed = JSON.parse(v); } catch { continue; }
    }
    const pairs: [string, string][] = [];
    collectStrings(parsed, '', pairs);
    if (pairs.length > 0) nestedSpecs.push({ key, parsed, pairs });
  }

  const htmlInputs = [
    page.content || '',
    ...nestedSpecs.flatMap((s) => s.pairs.map(([, val]) => val)),
  ];
  const htmlRes = await translateTexts({
    texts: htmlInputs,
    targetLang: 'FR',
    sourceLang: 'EN',
    isHtml: true,
  });
  if (!htmlRes.ok) {
    return { ok: false, chars: plainRes.chars, skipped: htmlRes.skipped, error: htmlRes.error };
  }

  const flatOut: Record<string, string | null> = {};
  plainKeys.forEach((k, i) => {
    flatOut[k] = page[k] ? (plainRes.translations[i] || String(page[k])) : null;
  });

  const frContent = htmlRes.translations[0] || '';
  let offset = 1;
  const nestedOut: Record<string, unknown> = {
    faq: page.faq ?? [],
    exploreItems: page.exploreItems ?? [],
    locationData: page.locationData ?? {},
  };
  for (const spec of nestedSpecs) {
    const base = JSON.parse(JSON.stringify(spec.parsed));
    spec.pairs.forEach(([path], idx) => {
      setPath(base, path, htmlRes.translations[offset + idx]);
    });
    offset += spec.pairs.length;
    nestedOut[spec.key] = base;
  }

  return {
    ok: true,
    chars: plainRes.chars + htmlRes.chars,
    fields: {
      title: flatOut.title || page.title,
      content: frContent,
      seoTitle: flatOut.seoTitle,
      metaDescription: flatOut.metaDescription,
      ctaTitle: flatOut.ctaTitle,
      ctaButton: flatOut.ctaButton,
      ctaDescription: flatOut.ctaDescription,
      exploreTitle: flatOut.exploreTitle,
      exploreSubtitle: flatOut.exploreSubtitle,
      exploreDescription: flatOut.exploreDescription,
      faq: nestedOut.faq,
      exploreItems: nestedOut.exploreItems,
      locationData: nestedOut.locationData,
    },
  };
}

export async function upsertPageFrTranslation(
  enPage: PageInput,
  opts?: { publish?: boolean },
): Promise<AutoTranslateResult & { page?: any }> {
  const tr = await translatePageFields(enPage);
  if (!tr.ok || !tr.fields) {
    return { ok: false, skipped: tr.skipped, error: tr.error };
  }

  const isPublished = opts?.publish ?? enPage.isPublished ?? false;
  const publishedAt = isPublished
    ? (enPage.publishedAt ? new Date(enPage.publishedAt) : new Date())
    : null;

  const [page] = await db.insert(pages).values({
    title: tr.fields.title,
    slug: enPage.slug,
    template: enPage.template || 'standard',
    content: tr.fields.content,
    seoTitle: tr.fields.seoTitle,
    metaDescription: tr.fields.metaDescription,
    featuredImage: enPage.featuredImage || null,
    faq: tr.fields.faq,
    ctaTitle: tr.fields.ctaTitle,
    ctaButton: tr.fields.ctaButton,
    ctaLink: enPage.ctaLink || null,
    ctaDescription: tr.fields.ctaDescription,
    exploreTitle: tr.fields.exploreTitle,
    exploreSubtitle: tr.fields.exploreSubtitle,
    exploreDescription: tr.fields.exploreDescription,
    exploreItems: tr.fields.exploreItems,
    locationData: tr.fields.locationData,
    locale: 'fr',
    translationOf: enPage.id,
    isPublished,
    publishedAt,
  }).onConflictDoUpdate({
    target: [pages.slug, pages.locale],
    set: {
      title: tr.fields.title,
      template: enPage.template || 'standard',
      content: tr.fields.content,
      seoTitle: tr.fields.seoTitle,
      metaDescription: tr.fields.metaDescription,
      featuredImage: enPage.featuredImage || null,
      faq: tr.fields.faq,
      ctaTitle: tr.fields.ctaTitle,
      ctaButton: tr.fields.ctaButton,
      ctaLink: enPage.ctaLink || null,
      ctaDescription: tr.fields.ctaDescription,
      exploreTitle: tr.fields.exploreTitle,
      exploreSubtitle: tr.fields.exploreSubtitle,
      exploreDescription: tr.fields.exploreDescription,
      exploreItems: tr.fields.exploreItems,
      locationData: tr.fields.locationData,
      translationOf: enPage.id,
      isPublished,
      publishedAt,
      updatedAt: new Date(),
    },
  }).returning();

  try { await invalidatePages(); } catch {}
  revalidatePath('/', 'layout');

  return { ok: true, chars: tr.chars, page };
}
