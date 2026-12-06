import type { Metadata } from "next";
import StandardTemplate from '@/templates/StandardTemplate';
import { seoFor } from '@/lib/seo-meta';
import { getCached } from '@/lib/cache';
import { db } from '@/lib/db';
import { pages } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const meta = seoFor('about', locale);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `https://chaletexpress.com/${locale}/about`,
      languages: {
        en: `https://chaletexpress.com/en/about`,
        fr: `https://chaletexpress.com/fr/about`,
        "x-default": `https://chaletexpress.com/en/about`,
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      locale: locale === 'fr' ? 'fr_CA' : 'en_CA',
      images: [{ url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&q=80&w=1200", width: 1200, height: 630 }],
    },
  };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  const isFr = locale === 'fr';
  const slugs = isFr ? ['about', 'a-propos'] : ['about'];
  let cms: { title: string; content: string; featuredImage?: string } | null = null;
  let fallbackFeaturedImage: string | undefined;
  try {
    const metaRows = await getCached<any[]>(`pages:meta:v4:${locale}:about`, () =>
      db.select({ slug: pages.slug, locale: pages.locale, title: pages.title, featuredImage: pages.featuredImage, isPublished: pages.isPublished }).from(pages).where(
        and(
          inArray(pages.slug, slugs),
          eq(pages.isPublished, true),
          inArray(pages.locale, isFr ? ['fr', 'en'] : ['en']),
        ),
      ).limit(4), 86400);
    const meta = metaRows.find((r: any) => r.locale === locale && r.slug === 'about')
      || metaRows.find((r: any) => r.locale === locale)
      || metaRows.find((r: any) => r.locale === 'en');
    fallbackFeaturedImage = meta?.featuredImage || undefined;
    if (meta?.isPublished) {
      // Contenu lu en base à la volée (pas de cache Redis : pas de blob 4 Mo).
      const contentRows = await db.select({ content: pages.content }).from(pages).where(
        and(
          eq(pages.slug, meta.slug),
          eq(pages.locale, meta.locale),
          eq(pages.isPublished, true),
        ),
      ).limit(1);
      const content = contentRows[0]?.content || '';
      if (content.trim().length > 0) {
        cms = {
          title: meta.title || (isFr ? 'À propos de Chalet Express' : 'About Chalet Express'),
          content,
          featuredImage: meta.featuredImage || undefined,
        };
      }
    }
  } catch {}
  if (cms) return <StandardTemplate pageData={{ ...cms, type: 'about' }} />;
  // Aucune page CMS (ou contenu vide) : on garde le contenu intégré du template.
  return <StandardTemplate pageData={{ title: isFr ? 'À propos de Chalet Express' : 'About Chalet Express', content: '', featuredImage: fallbackFeaturedImage, type: 'about' }} />;
}
