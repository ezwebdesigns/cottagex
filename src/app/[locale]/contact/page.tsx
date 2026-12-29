import type { Metadata } from "next";
import ContactForm from '@/components/contact/ContactForm';
import { BreadcrumbSchema } from '@/components/seo/SchemaOrg';
import { seoFor } from '@/lib/seo-meta';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const meta = seoFor('contact', locale);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `https://chaletexpress.com/${locale}/contact`,
      languages: {
        en: `https://chaletexpress.com/en/contact`,
        fr: `https://chaletexpress.com/fr/contact`,
        "x-default": `https://chaletexpress.com/en/contact`,
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      locale: locale === 'fr' ? 'fr_CA' : 'en_CA',
    },
  };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <BreadcrumbSchema items={[
        { name: locale === 'fr' ? 'Accueil' : 'Home', url: `/${locale}` },
        { name: 'Contact', url: `/${locale}/contact` },
      ]} />
      <ContactForm />
    </>
  );
}
