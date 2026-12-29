import { notFound } from 'next/navigation';
import type { Metadata } from "next";
import StandardTemplate from '@/templates/StandardTemplate';

const staticPages: Record<string, {
  title: string;
  titleFr?: string;
  content: string;
  type: 'terms' | 'about' | 'default';
  updatedDate?: string;
  updatedDateFr?: string;
  metaDescription?: string;
  metaDescriptionFr?: string;
  faq?: { question: string; answer: string }[];
}> = {
  terms: {
    title: 'Terms of Service & Affiliate Disclosure',
    titleFr: "Conditions d'utilisation et divulgation d'affiliation",
    content: '',
    type: 'terms',
    updatedDate: 'May 26, 2026',
    updatedDateFr: '26 mai 2026',
    metaDescription: 'Read the Chalet Express Terms of Service and Affiliate Disclosure. Learn how our VRBO and Expedia affiliate partnerships work at no extra cost to you.',
    metaDescriptionFr: "Consultez les conditions d'utilisation et la divulgation d'affiliation de Chalet Express. Découvrez comment fonctionnent nos partenariats VRBO et Expedia sans frais supplémentaires pour vous.",
    faq: [],
  },
};

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = staticPages[slug];
  // NOTE: no notFound() call here — with loading.tsx in the tree, Next 16
  // streams HTTP 200 anyway (vercel/next.js#93008). This robots tag is what
  // keeps unknown slugs out of Google; the page below calls notFound() for UI.
  if (!page) return { title: "Page Not Found", robots: { index: false, follow: false } };
  const isFr = locale === 'fr';
  const title = isFr && page.titleFr ? page.titleFr : page.title;
  const description = isFr && page.metaDescriptionFr
    ? page.metaDescriptionFr
    : page.metaDescription || `Chalet Express - ${title}`;
  return {
    title,
    description,
    alternates: {
      canonical: `https://chaletexpress.com/${locale}/p/${slug}`,
      languages: {
        en: `https://chaletexpress.com/en/p/${slug}`,
        fr: `https://chaletexpress.com/fr/p/${slug}`,
        "x-default": `https://chaletexpress.com/en/p/${slug}`,
      },
    },
    openGraph: {
      title,
      description,
      locale: isFr ? 'fr_CA' : 'en_CA',
    },
  };
}

export default async function StandardPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const page = staticPages[slug];

  if (!page) {
    notFound();
  }

  const isFr = locale === 'fr';
  const pageData = {
    title: isFr && page.titleFr ? page.titleFr : page.title,
    content: page.content,
    type: page.type,
    updatedDate: isFr && page.updatedDateFr ? page.updatedDateFr : page.updatedDate,
    faq: page.faq,
  };

  return <StandardTemplate pageData={pageData} />;
}
