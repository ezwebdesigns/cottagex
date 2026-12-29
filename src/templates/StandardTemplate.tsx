'use client';

import { CheckCircle, Info } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { BreadcrumbSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import FAQAccordion from '@/components/FAQAccordion';
import Image from 'next/image';
import { qualifyExternalLinks } from '@/lib/qualify-links';

type StandardTemplateProps = {
  pageData: {
    title: string;
    content: string;
    type: 'about' | 'terms' | 'default';
    featuredImage?: string;
    updatedDate?: string;
    faq?: { question: string; answer: string }[];
  };
};

export default function StandardTemplate({ pageData }: StandardTemplateProps) {
  const pathname = usePathname();
  const localePrefix = pathname?.startsWith('/fr') ? '/fr' : '/en';
  const isFr = localePrefix === '/fr';
  const homeLabel = isFr ? 'Accueil' : 'Home';
  const aboutLabel = isFr ? 'À propos' : 'About';
  const termsLabel = isFr ? 'Conditions générales' : 'Terms of Service';

  if (pageData.type === 'terms') {
    return (
      <div className="animate-in fade-in duration-300 max-w-4xl mx-auto px-4 py-12">
        <BreadcrumbSchema items={[
          { name: homeLabel, url: localePrefix },
          { name: termsLabel, url: pathname },
        ]} />
        <div className="bg-white p-8 md:p-12 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-2 text-[#0f51ec] font-semibold text-sm mb-4">
            <Info size={16} /> {isFr ? 'Dernière mise à jour :' : 'Last updated:'} {pageData.updatedDate || (isFr ? '26 mai 2026' : 'May 26, 2026')}
          </div>
          <h1 className="text-3xl font-extrabold text-[#191e3b] mb-6">{pageData.title}</h1>
          <div className="space-y-6 text-slate-600 leading-relaxed text-sm md:text-base">
            <h2 className="text-lg font-bold text-[#191e3b] mt-6">
              {isFr ? '1. Portée de la plateforme' : '1. Platform Scope'}
            </h2>
            <p>
              {isFr
                ? "Chalet Express agit strictement en tant qu'annuaire agrégateur et blogue de voyage. Nous ne possédons, ne gérons et ne coordonnons aucune clé ni arrivée pour les chalets présentés. Toutes les réservations sont effectuées en toute sécurité sur des plateformes tierces."
                : 'Chalet Express acts strictly as a directory aggregator and travel blog. We do not own, manage, or coordinate keys or check-ins for any advertised cottages. All booking transactions take place securely on third-party channels.'}
            </p>
            <h2 className="text-lg font-bold text-[#191e3b] mt-6">
              {isFr ? "2. Divulgation des partenariats d'affiliation" : '2. Affiliate Partnership Disclosure'}
            </h2>
            <p>
              {isFr
                ? "Certains liens sur notre plateforme contiennent des codes de suivi. Si vous réservez un séjour après avoir cliqué sur nos boutons (par ex. « Vérifier le prix » ou « Vérifier les disponibilités »), nous pouvons recevoir une petite commission marketing de la part de nos plateformes partenaires."
                : 'Certain links on our platform contain tracking codes. If you purchase or finalize a cottage stay after clicking our buttons (e.g., "Check Price" or "Check Availability"), we may receive a small marketing commission from the platform partners.'}
            </p>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-blue-900 font-medium text-sm">
              {isFr
                ? "Cette transaction s'effectue sans aucun frais supplémentaire pour vous. Les tarifs des chalets sont strictement identiques, que vous réserviez directement ou via nos liens."
                : 'This transaction occurs at absolutely zero extra cost to you. Cottage rates are completely identical whether booked directly or via our links.'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageData.type === 'about') {
    const cmsContent = (pageData.content || '').trim();
    const defaultAboutTitle = isFr ? 'À propos de Chalet Express' : 'About Chalet Express';
    return (
      <div className="animate-in fade-in duration-300 max-w-5xl mx-auto px-4 py-12">
        <BreadcrumbSchema items={[
          { name: homeLabel, url: localePrefix },
          { name: aboutLabel, url: pathname },
        ]} />
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[#0f51ec] font-bold text-xs uppercase bg-blue-50 px-3 py-1.5 rounded-full tracking-wider">
            {isFr ? 'Notre histoire' : 'Our Story'}
          </span>
          <h1 className="text-3xl md:text-5xl font-bold text-[#191e3b] mt-4 mb-3">{pageData.title || defaultAboutTitle}</h1>
          <p className="text-slate-500 text-base">
            {isFr
              ? "Nous sommes le répertoire de référence pour les amateurs de plein air à la recherche d'escapades haut de gamme au Canada."
              : 'We are the premier directory for wild outdoor lovers looking for premium escapes in Canada.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-16">
          <div>
            {cmsContent ? (
              <div
                className="prose prose-base max-w-none text-slate-600 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: qualifyExternalLinks(cmsContent) }}
              />
            ) : (
              <>
                <h2 className="text-2xl font-bold text-[#191e3b] mb-4">{isFr ? 'Notre objectif' : 'Our Objective'}</h2>
                <p className="text-slate-600 leading-relaxed mb-6">
                  {isFr ? (
                    <>
                      Chez <strong>Chalet Express</strong>, notre objectif n&apos;est pas de vendre des locations directes, mais d&apos;inspirer les voyageurs et de sélectionner les plus beaux chalets de vacances partout au Canada.
                    </>
                  ) : (
                    <>
                      At <strong>Chalet Express</strong>, our goal is not to sell direct rentals. Instead, we aim to inspire travelers and curate the absolute finest holiday cottage options across Canada.
                    </>
                  )}
                </p>
                <p className="text-slate-600 leading-relaxed mb-6">
                  {isFr ? (
                    <>
                      Grâce à nos partenariats affiliés spécialisés avec des plateformes de référence comme <strong>VRBO et Expedia</strong>, nous combinons une connaissance locale du terrain avec des standards mondiaux de réservation sécurisée.
                    </>
                  ) : (
                    <>
                      Through specialized affiliate partnerships with leading platforms like <strong>VRBO and Expedia</strong>, we combine native on-the-ground knowledge with global booking safety standards.
                    </>
                  )}
                </p>
                <ul className="space-y-3 font-medium text-slate-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="text-[#0f51ec]" size={18} />
                    {isFr ? 'Sélections locales haut de gamme' : 'Premium Curated Local Selections'}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="text-[#0f51ec]" size={18} />
                    {isFr ? 'Réservation directe via nos partenaires affiliés' : 'Direct Outgoing Affiliate Booking'}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="text-[#0f51ec]" size={18} />
                    {isFr ? 'Aucun frais supplémentaire sur votre facture finale' : 'Zero extra costs on your final invoice'}
                  </li>
                </ul>
              </>
            )}
          </div>
          <div className="relative h-96 rounded-3xl overflow-hidden shadow-md">
            <Image
              src={pageData.featuredImage || "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&q=80&w=1000"}
              alt={isFr ? "Intérieur chaleureux d’un chalet en bois en forêt canadienne" : 'Cozy wooden cabin interior in a Canadian forest setting'}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-300 max-w-4xl mx-auto px-4 py-12">
      <BreadcrumbSchema items={[
        { name: homeLabel, url: localePrefix },
        { name: pageData.title, url: pathname },
      ]} />
      <div className="bg-white p-8 md:p-12 rounded-[2rem] border border-slate-100 shadow-sm">
        <h1 className="text-3xl font-extrabold text-[#191e3b] mb-6">{pageData.title}</h1>
        <div className="prose prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: qualifyExternalLinks(pageData.content) }} />
      </div>
      {pageData.faq && pageData.faq.length > 0 && (
        <div className="mt-8">
          <FAQPageSchema items={pageData.faq} />
          <FAQAccordion items={pageData.faq} locale={pathname?.startsWith('/fr') ? 'fr' : 'en'} />
        </div>
      )}
    </div>
  );
}
