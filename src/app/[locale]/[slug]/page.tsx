import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from '@/lib/db';
import { pages } from '@/db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { getCached } from '@/lib/cache';
import { auth } from '@/lib/auth';
import StandardTemplate from '@/templates/StandardTemplate';
import DestinationsTemplate from '@/templates/DestinationsTemplate';

export const revalidate = 86400;

type Props = { params: Promise<{ locale: string; slug: string }> };

async function canPreview(searchParams?: { [key: string]: string | string[] | undefined }): Promise<boolean> {
  if (searchParams?.preview !== '1') return false;
  try {
    const session = await auth();
    return !!session?.user;
  } catch {
    return false;
  }
}

const PROVINCE_KEY_BY_NAME: Record<string, string> = {
  ontario: 'ontario',
  quebec: 'quebec',
  québec: 'quebec',
  'british columbia': 'british-columbia',
  alberta: 'alberta',
  'new brunswick': 'new-brunswick',
  'nova scotia': 'nova-scotia',
  pei: 'pei',
  'prince edward island': 'pei',
  manitoba: 'manitoba',
  saskatchewan: 'saskatchewan',
};

async function fetchProvinceCounts(): Promise<Record<string, number>> {
  return getCached<Record<string, number>>('provinces:active-counts:v1', async () => {
    try {
      const res = await db.execute(
        sql`SELECT province, COUNT(*)::int AS total FROM affiliatecottages WHERE available = true AND (is_hidden IS NULL OR is_hidden = false) GROUP BY province`,
      );
      const rows: any[] = Array.isArray(res) ? res : ((res as any)?.rows ?? []);
      const counts: Record<string, number> = {};
      for (const row of rows) {
        const key = PROVINCE_KEY_BY_NAME[String(row?.province || '').trim().toLowerCase()];
        if (key) counts[key] = (counts[key] || 0) + Number(row?.total || 0);
      }
      return counts;
    } catch {
      return {};
    }
  }, 3600);
}

async function fetchPage(slug: string, locale: string, preview = false) {
  try {
    // Métadonnées seulement (sans le contenu, jusqu'à 4 Mo) : le cache
    // Redis stocke ce qui est petit ; le corps est lu en base à la volée.
    const metaRows = await getCached<any[]>(`pages:meta:v4:${locale}:${slug}${preview ? ':preview' : ''}`, () =>
      db.select({
        slug: pages.slug,
        title: pages.title,
        seoTitle: pages.seoTitle,
        metaDescription: pages.metaDescription,
        featuredImage: pages.featuredImage,
        ctaTitle: pages.ctaTitle,
        ctaDescription: pages.ctaDescription,
        ctaButton: pages.ctaButton,
        ctaLink: pages.ctaLink,
        faq: pages.faq,
        type: pages.template,
        locale: pages.locale,
        isPublished: pages.isPublished,
        updatedAt: pages.updatedAt,
      }).from(pages).where(
        and(
          eq(pages.slug, slug),
          ...(preview ? [] : [eq(pages.isPublished, true)]),
          inArray(pages.locale, ['fr', 'en']),
        ),
      ).limit(2),
    preview ? 60 : 86400);
    const hasEn = metaRows.some((r: any) => r.locale === 'en');
    const hasFr = metaRows.some((r: any) => r.locale === 'fr');
    const page = metaRows.find((r: any) => r.locale === locale) || metaRows.find((r: any) => r.locale === 'en');
    if (!page || (!preview && !page.isPublished)) return null;

    const actualLocale = page.locale || 'en';
    const bodyRow = await getPageBody(slug, [actualLocale, 'en'], preview);

    return {
      title: page.title,
      seoTitle: page.seoTitle || undefined,
      content: bodyRow?.content || "",
      locationData: bodyRow?.locationData ?? undefined,
      template: page.type || 'standard',
      type: (page.type === 'about' || page.type === 'terms' || page.type === 'default') ? page.type : 'default',
      featuredImage: page.featuredImage || undefined,
      ctaTitle: page.ctaTitle || undefined,
      ctaDescription: page.ctaDescription || undefined,
      ctaButton: page.ctaButton || undefined,
      ctaLink: page.ctaLink || undefined,
      actualLocale,
      hasEn,
      hasFr,
      updatedDate: page.updatedAt
        ? new Date(page.updatedAt).toLocaleDateString(actualLocale === 'fr' ? 'fr-CA' : 'en-US', { year: "numeric", month: "long", day: "numeric" })
        : undefined,
      metaDescription: page.metaDescription || undefined,
      faq: (page.faq as { question: string; answer: string }[]) || [],
    };
  } catch (e) {
    console.error("Failed to fetch page:", e);
    return null;
  }
}

// Contenu lu en base directement (pas de cache Redis : pas de blobs volumineux).
async function getPageBody(slug: string, locales: string[], preview = false) {
  try {
    const rows = await db.select({
      locale: pages.locale,
      content: pages.content,
      locationData: pages.locationData,
      isPublished: pages.isPublished,
    }).from(pages).where(
      and(
        eq(pages.slug, slug),
        ...(preview ? [] : [eq(pages.isPublished, true)]),
        inArray(pages.locale, locales),
      ),
    ).limit(2);
    const row = rows.find((r: any) => r.locale === locales[0]) || rows.find((r: any) => r.locale === 'en') || rows[0];
    if (!row) return null;
    if (!preview && !row.isPublished) return null;
    return { content: row.content, locationData: row.locationData };
  } catch (e) {
    console.error("Failed to fetch page content:", e);
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: Props & {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const preview = await canPreview(await searchParams);
  const page = await fetchPage(slug, locale, preview);
  // NOTE: no notFound() call here — with loading.tsx in the tree, Next 16
  // streams HTTP 200 anyway (vercel/next.js#93008). This robots tag is what
  // keeps missing slugs out of Google; the page below calls notFound() for UI.
  if (!page) return { title: "Page Not Found", robots: { index: false, follow: false } };
  const description = page.metaDescription
    || `${page.title} — Practical resources and guides from Chalet Express.`;
  const isFallback = locale === 'fr' && page.actualLocale !== 'fr';
  const languages: Record<string, string> = {};
  if (!isFallback) {
    if (page.hasEn) {
      languages.en = `https://chaletexpress.com/en/${slug}`;
      languages['x-default'] = languages.en;
    }
    if (page.hasFr) {
      languages.fr = `https://chaletexpress.com/fr/${slug}`;
    }
  }
  return {
    title: page.seoTitle || page.title,
    description,
    ...(preview
      ? { robots: { index: false, follow: false } }
      : isFallback
        ? { robots: { index: false, follow: true } }
        : {}),
    alternates: isFallback
      ? { canonical: `https://chaletexpress.com/en/${slug}` }
      : {
          canonical: `https://chaletexpress.com/${locale}/${slug}`,
          languages,
        },
    openGraph: {
      title: page.title,
      description,
    },
  };
}

export default async function DynamicPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale, slug } = await params;
  const preview = await canPreview(await searchParams);
  const pageData = await fetchPage(slug, locale, preview);

  if (!pageData) notFound();

  if (pageData.template === 'destinations') {
    const provinceCounts = await fetchProvinceCounts();
    return (
      <DestinationsTemplate
        locale={locale}
        slug={slug}
        pageData={pageData}
        provinceCounts={provinceCounts}
      />
    );
  }

  return <StandardTemplate pageData={pageData} />;
}
