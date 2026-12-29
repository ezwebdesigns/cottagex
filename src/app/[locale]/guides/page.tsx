import type { Metadata } from "next";
import { getPublishedArticles } from '@/lib/cached-settings';
import GuidesList from '@/components/guides/GuidesList';
import { BreadcrumbSchema } from '@/components/seo/SchemaOrg';
import { seoFor } from '@/lib/seo-meta';

export const revalidate = 3600;
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { page: pageStr } = await searchParams;
  const page = Math.max(1, parseInt(pageStr || '1', 10) || 1);
  const meta = seoFor('guides', locale);
  // Paginated listing pages get distinct titles (canonical stays /guides).
  const title = page > 1 ? `${meta.title} — Page ${page}` : meta.title;
  return {
    title,
    description: meta.description,
    ...(page > 1 ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: `https://chaletexpress.com/${locale}/guides`,
      languages: {
        en: `https://chaletexpress.com/en/guides`,
        fr: `https://chaletexpress.com/fr/guides`,
        "x-default": `https://chaletexpress.com/en/guides`,
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      images: [{ url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200", width: 1200, height: 630 }],
    },
  };
}

export default async function GuidesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { page: pageStr } = await searchParams;
  const page = Math.max(1, parseInt(pageStr || '1', 10) || 1);
  const perPage = 9;

  let dbArticles: any[] = [];
  try {
    // Locale-preferred listing (FR siblings win, EN fallback).
    dbArticles = await getPublishedArticles(locale);
  } catch (e) {
    console.error('Failed to fetch articles:', e);
  }

  const combined = [
    ...dbArticles.map(a => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      excerpt: a.excerpt || '',
      date: a.publishedAt ? new Date(a.publishedAt).toLocaleDateString(locale === 'fr' ? 'fr-CA' : 'en-US', { year: "numeric", month: "long", day: "numeric" }) : '',
      readTime: `${Math.max(1, Math.ceil((a.content || '').trim().split(/\s+/).filter(Boolean).length / 200))} ${locale === 'fr' ? 'min de lecture' : 'min read'}`,
      category: a.category || 'Articles',
      image: a.featuredImage || '',
      author: !a.author || /editorial team|équipe éditoriale/i.test(a.author) ? 'Mitch D. - Content Manager' : a.author,
    })),
  ];

  const total = combined.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (page - 1) * perPage;
  const paged = combined.slice(start, start + perPage);

  return (
    <>
      <BreadcrumbSchema items={[
        { name: locale === 'fr' ? 'Accueil' : 'Home', url: `/${locale}` },
        { name: 'Guides', url: `/${locale}/guides` },
      ]} />
      <GuidesList locale={locale} articles={paged} page={page} totalPages={totalPages} />
    </>
  );
}
