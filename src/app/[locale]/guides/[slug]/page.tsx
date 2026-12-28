import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from '@/lib/db';
import { articles } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { getCached } from '@/lib/cache';
import { locales } from '@/i18n/routing';
import { getPublishedArticles } from '@/lib/cached-settings';
import { auth } from '@/lib/auth';
import ArticleStandard from '@/templates/ArticleStandard';
import ArticleListicle from '@/templates/ArticleListicle';
import { generateToc, injectHeadingIds } from '@/lib/extract-toc';
import { extractShortcodes, fetchCottagesForShortcodes } from '@/lib/shortcode-cottages';

export const revalidate = 3600;
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; slug: string }> };

function formatDate(d: Date | string | null, locale = 'en'): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString(locale === 'fr' ? 'fr-CA' : 'en-US', { year: "numeric", month: "long", day: "numeric" });
}

function computeReadTime(text: string, locale = 'en'): string {
  const wpm = 200;
  const words = text?.trim().split(/\s+/).filter(Boolean).length || 0;
  return `${Math.max(1, Math.ceil(words / wpm))} ${locale === 'fr' ? 'min de lecture' : 'min read'}`;
}

export async function generateStaticParams() {
  try {
    const rows = await db
      .select({ slug: articles.slug, locale: articles.locale })
      .from(articles)
      .where(eq(articles.isPublished, true));
    return rows.map(r => ({ locale: r.locale === 'fr' ? 'fr' : 'en', slug: r.slug }));
  } catch {
    return [];
  }
}

/** Admin preview (?preview=1): view unpublished drafts. Requires a
 * logged-in admin session; preview hits use a separate short-TTL cache
 * key so drafts never leak into the public cache. */
async function canPreview(searchParams?: { [key: string]: string | string[] | undefined }): Promise<boolean> {
  if (searchParams?.preview !== '1') return false;
  try {
    const session = await auth();
    return !!session?.user;
  } catch {
    return false;
  }
}

async function fetchArticle(slug: string, locale: string, preview = false) {
  try {
    // Métadonnées seulement (sans le contenu) : le cache Redis stocke ce qui est
    // petit. Le corps est lu en base à la volée (getArticleContent).
    const metaRows = await getCached<any[]>(`articles:meta:v4:${locale}:${slug}${preview ? ':preview' : ''}`, () =>
      db.select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        excerpt: articles.excerpt,
        category: articles.category,
        author: articles.author,
        featuredImage: articles.featuredImage,
        imageAlt: articles.imageAlt,
        seoTitle: articles.seoTitle,
        metaDescription: articles.metaDescription,
        faq: articles.faq,
        type: articles.type,
        locale: articles.locale,
        isPublished: articles.isPublished,
        publishedAt: articles.publishedAt,
        createdAt: articles.createdAt,
        updatedAt: articles.updatedAt,
        ctaTitle: articles.ctaTitle,
        ctaButton: articles.ctaButton,
        ctaLink: articles.ctaLink,
      }).from(articles).where(
        and(
          eq(articles.slug, slug),
          ...(preview ? [] : [eq(articles.isPublished, true)]),
          inArray(articles.locale, ['fr', 'en']),
        ),
      ).limit(2),
    preview ? 60 : 86400);
    const hasEn = metaRows.some((r: any) => r.locale === 'en');
    const hasFr = metaRows.some((r: any) => r.locale === 'fr');
    const dbArticle = metaRows.find((r: any) => r.locale === locale) || metaRows.find((r: any) => r.locale === 'en');
    if (!dbArticle) return null;

    // Contenu lu en base directement (pas de cache : pas de blobs volumineux).
    const contentRows = await db.select({ locale: articles.locale, content: articles.content, isPublished: articles.isPublished }).from(articles).where(
      and(
        eq(articles.slug, slug),
        ...(preview ? [] : [eq(articles.isPublished, true)]),
        inArray(articles.locale, ['fr', 'en']),
      ),
    ).limit(2);
    const contentRow = contentRows.find((r: any) => r.locale === dbArticle.locale) || contentRows.find((r: any) => r.locale === 'en');
    if (!contentRow || (!preview && !contentRow.isPublished)) return null;
    const content = contentRow.content || "";

    const toc = content ? generateToc(content) : [];
    const enhancedContent = content ? injectHeadingIds(content) : "";
    const shortcodes = extractShortcodes(content);
    const cottagesMap = await fetchCottagesForShortcodes(shortcodes);

    const toIso = (d: Date | string | null | undefined) => {
      if (!d) return null;
      const dt = new Date(d);
      return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
    };
    const actualLocale = dbArticle.locale || 'en';

    return {
      id: dbArticle.id,
      title: dbArticle.title,
      slug: dbArticle.slug,
      actualLocale,
      hasEn,
      hasFr,
      content,
      enhancedContent,
      excerpt: dbArticle.excerpt || "",
      date: formatDate(dbArticle.publishedAt || dbArticle.createdAt, actualLocale),
      // Raw ISO dates for valid OG article:published_time & ArticleSchema JSON-LD.
      publishedIso: toIso(dbArticle.publishedAt || dbArticle.createdAt),
      updatedIso: toIso(dbArticle.updatedAt),
      dateModified: formatDate(dbArticle.updatedAt, actualLocale),
      readTime: computeReadTime(content, actualLocale),
      category: dbArticle.category || "Articles",
      image: dbArticle.featuredImage || "/placeholder.jpg",
      imageAlt: dbArticle.imageAlt || undefined,
      author: !dbArticle.author || /editorial team|équipe éditoriale/i.test(dbArticle.author) ? "Mitch D. - Content Manager" : dbArticle.author,
      seoTitle: dbArticle.seoTitle || undefined,
      metaDescription: dbArticle.metaDescription || undefined,
      faq: (dbArticle.faq as { question: string; answer: string }[]) || [],
      ctaTitle: dbArticle.ctaTitle || undefined,
      ctaButton: dbArticle.ctaButton || undefined,
      ctaLink: dbArticle.ctaLink || undefined,
      toc,
      isHtml: true,
      isListicle: dbArticle.type === "listicle",
      cottagesMap,
    };
  } catch (e) {
    console.error("Failed to fetch article:", e);
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: Props & {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const preview = await canPreview(await searchParams);
  const article = await fetchArticle(slug, locale, preview);
  // NOTE: do NOT call notFound() here — it would prevent this noindex
  // metadata from applying (Next 16 streams 200 with loading.tsx present,
  // see vercel/next.js#93008). The page below calls notFound() for the UI;
  // this robots tag is what keeps missing slugs out of Google.
  if (!article) {
    return { title: "Article Not Found", robots: { index: false, follow: false } };
  }
  const description = article.metaDescription
    || article.excerpt
    || `${article.title} — Practical advice and curated picks from Chalet Express guides.`;
  const image = article.image && article.image !== '/placeholder.jpg'
    ? article.image
    : 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200';
  const isFallback = locale === 'fr' && article.actualLocale !== 'fr';

  const languages: Record<string, string> = {};
  if (!isFallback) {
    if (article.hasEn) {
      languages.en = `https://chaletexpress.com/en/guides/${slug}`;
      languages['x-default'] = languages.en;
    }
    if (article.hasFr) {
      languages.fr = `https://chaletexpress.com/fr/guides/${slug}`;
    }
  }

  return {
    // Prefer the CMS SEO title when set; template appends "| Chalet Express".
    title: article.seoTitle || article.title,
    description,
    alternates: isFallback
      ? { canonical: `https://chaletexpress.com/en/guides/${slug}` }
      : {
          canonical: `https://chaletexpress.com/${locale}/guides/${slug}`,
          languages,
        },
    openGraph: {
      title: article.seoTitle || article.title,
      description,
      type: "article",
      publishedTime: article.publishedIso || undefined,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    ...(preview
      ? { robots: { index: false, follow: false } }
      : isFallback
        ? { robots: { index: false, follow: true } }
        : {}),
  };
}

async function fetchRecentArticles(excludeSlug: string, locale: string) {
  try {
    const all = await getPublishedArticles(locale);
    return all
      .filter((r: any) => r.slug !== excludeSlug)
      .slice(0, 3)
      .map((r: any) => ({
        slug: r.slug,
        title: r.title,
        excerpt: r.excerpt || "",
        image: r.featuredImage || "/placeholder.jpg",
        category: r.category || "Articles",
        date: formatDate(r.publishedAt || r.createdAt, locale),
      }));
  } catch {
    return [];
  }
}

export default async function ArticleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale, slug } = await params;
  const preview = await canPreview(await searchParams);
  const article = await fetchArticle(slug, locale, preview);

  if (!article) notFound();

  const recentArticles = await fetchRecentArticles(slug, locale);

  const pathname = `/${locale}/guides/${slug}`;
  if (article.isListicle) {
    return <ArticleListicle locale={locale} article={article} toc={article.toc} enhancedContent={article.enhancedContent} recentArticles={recentArticles} cottagesMap={article.cottagesMap} pathname={pathname} />;
  }

  return <ArticleStandard locale={locale} article={article} isHtml={(article as any).isHtml} toc={article.toc} enhancedContent={article.enhancedContent} recentArticles={recentArticles} cottagesMap={article.cottagesMap} pathname={pathname} />;
}
