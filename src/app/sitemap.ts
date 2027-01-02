import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/routing';
import { db } from '@/lib/db';
import { articles, pages } from '@/db/schema';
import { eq } from 'drizzle-orm';

const BASE_URL = 'https://chaletexpress.com';

// Must match PROVINCE_SLUGS in cottage-country/[slug]/page.tsx — every
// entry here must resolve to a real route, otherwise the sitemap lists 404s.
const provinces = [
  'ontario', 'quebec', 'alberta', 'british-columbia', 'nova-scotia',
  'new-brunswick', 'manitoba', 'pei',
];

// CMS slugs colliding with static routes or destinations — never indexed
// as standalone /{slug} pages.
const RESERVED_SLUGS = new Set([
  ...provinces, 'about', 'a-propos', 'contact', 'guides', 'terms',
  'search', 'cottage-country', 'p', 'admin',
]);

// Major indexable search landing pages.
const SEARCH_PAGES = [
  '', 'pet-friendly', 'lakefront', 'hot-tub', 'luxury', 'family', 'mountain',
];

export const revalidate = 86400;

type Entry = MetadataRoute.Sitemap[number];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urlMap = new Map<string, Entry>();

  function addEntry(entry: Entry) {
    const existing = urlMap.get(entry.url);
    if (!existing || !existing.lastModified || !entry.lastModified) {
      urlMap.set(entry.url, entry);
      return;
    }
    // Keep the entry with the most recent lastModified
    if (entry.lastModified > existing.lastModified) {
      urlMap.set(entry.url, entry);
    }
  }

  function addEntries(entries: Entry[]) {
    for (const entry of entries) {
      addEntry(entry);
    }
  }

  function localized(
    path: string,
    opts: { changeFrequency: Entry['changeFrequency']; priority: number; lastModified?: Date },
  ): Entry[] {
    const languages: Record<string, string> = {};
    for (const locale of locales as readonly string[]) {
      languages[locale] = `${BASE_URL}/${locale}${path}`;
    }
    languages['x-default'] = `${BASE_URL}/en${path}`;
    return (locales as readonly string[]).map((locale) => ({
      url: `${BASE_URL}/${locale}${path}`,
      ...(opts.lastModified ? { lastModified: opts.lastModified } : {}),
      changeFrequency: opts.changeFrequency,
      priority: opts.priority,
      alternates: { languages },
    }));
  }

  function localizedAvailable(
    path: string,
    availableLocales: readonly string[],
    opts: { changeFrequency: Entry['changeFrequency']; priority: number; lastModifiedMap?: Map<string, Date | null> },
  ): Entry[] {
    const languages: Record<string, string> = {};
    for (const locale of availableLocales) {
      languages[locale] = `${BASE_URL}/${locale}${path}`;
    }
    if (availableLocales.includes('en')) {
      languages['x-default'] = `${BASE_URL}/en${path}`;
    }
    return availableLocales.map((locale) => {
      const lm = opts.lastModifiedMap?.get(locale) || undefined;
      return {
        url: `${BASE_URL}/${locale}${path}`,
        ...(lm ? { lastModified: lm } : {}),
        changeFrequency: opts.changeFrequency,
        priority: opts.priority,
        alternates: { languages },
      };
    });
  }

  // Static routes (lastmod omitted: they change with deploys, not on a schedule).
  for (const route of ['', '/about', '/contact', '/guides', '/p/terms']) {
    addEntries(localized(route, { changeFrequency: 'monthly', priority: route === '' ? 1.0 : 0.8 }));
  }

  let dbPages: { slug: string; locale: string; updatedAt: Date | null }[] = [];
  try {
    dbPages = await db
      .select({ slug: pages.slug, locale: pages.locale, updatedAt: pages.updatedAt })
      .from(pages)
      .where(eq(pages.isPublished, true));
  } catch {}

  const pagesBySlug = new Map<string, Map<string, Date | null>>();
  for (const page of dbPages) {
    const loc = page.locale === 'fr' ? 'fr' : 'en';
    if (!pagesBySlug.has(page.slug)) pagesBySlug.set(page.slug, new Map());
    pagesBySlug.get(page.slug)!.set(loc, page.updatedAt || null);
  }

  for (const province of provinces) {
    const locMap = pagesBySlug.get(province);
    const available = locMap && locMap.has('en') && !locMap.has('fr')
      ? ['en']
      : (locales as readonly string[]);
    addEntries(localizedAvailable(`/cottage-country/${province}`, available, {
      changeFrequency: 'weekly',
      priority: 0.9,
      lastModifiedMap: locMap,
    }));
  }

  for (const searchPage of SEARCH_PAGES) {
    addEntries(localized(`/search${searchPage ? '/' + searchPage : ''}`, { changeFrequency: 'weekly', priority: 0.7 }));
  }

  try {
    const dbArticles = await db
      .select({ slug: articles.slug, locale: articles.locale, updatedAt: articles.updatedAt })
      .from(articles)
      .where(eq(articles.isPublished, true));
    const articlesBySlug = new Map<string, Map<string, Date | null>>();
    for (const a of dbArticles) {
      const loc = a.locale === 'fr' ? 'fr' : 'en';
      if (!articlesBySlug.has(a.slug)) articlesBySlug.set(a.slug, new Map());
      articlesBySlug.get(a.slug)!.set(loc, a.updatedAt || null);
    }
    for (const [slug, locMap] of articlesBySlug) {
      const available = (locales as readonly string[]).filter((l) => locMap.has(l));
      if (available.length === 0) continue;
      addEntries(localizedAvailable(`/guides/${slug}`, available, {
        changeFrequency: 'monthly',
        priority: 0.7,
        lastModifiedMap: locMap,
      }));
    }
  } catch {}

  for (const [slug, locMap] of pagesBySlug) {
    if (RESERVED_SLUGS.has(slug)) continue;
    const available = (locales as readonly string[]).filter((l) => locMap.has(l));
    if (available.length === 0) continue;
    addEntries(localizedAvailable(`/${slug}`, available, {
      changeFrequency: 'monthly',
      priority: 0.6,
      lastModifiedMap: locMap,
    }));
  }

  return Array.from(urlMap.values());
}
