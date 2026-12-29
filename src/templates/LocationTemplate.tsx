'use client';

import { useState, useMemo } from 'react';
import { MapPin, ChevronDown, Waves, Trees, Compass, Mountain } from 'lucide-react';
import { useTranslations } from 'next-intl';
import PropertyCard from '@/components/cottagex/PropertyCard';
import CTASection from '@/components/cottagex/CTASection';
import SmartLink from '@/components/cottagex/SmartLink';
import MapSection from '@/components/cottagex/MapSection';
import { BreadcrumbSchema, PlaceSchema, ItemListSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import Image from 'next/image';
import { formatCottageLocation } from '@/lib/cottage-location';

type LocationTemplateProps = {
  locale: string;
  slug: string;
  pageData?: any;
  name?: { en: string; fr: string };
  cottages?: any[];
};

const highlightIconMap: Record<string, React.ReactNode> = {
  Waves: <Waves size={20} />, Trees: <Trees size={20} />, Compass: <Compass size={20} />,
  MapPin: <MapPin size={20} />, Mountain: <Mountain size={20} />,
};

export default function LocationTemplate({ locale, slug, pageData, name: nameProp, cottages }: LocationTemplateProps) {
  const t = useTranslations();
  const fallbackName = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const rawFrName = nameProp?.fr ? nameProp.fr.replace(/^(l'|le |la |les )/i, '') : fallbackName;
  const locName = locale === 'fr' ? (rawFrName.charAt(0).toUpperCase() + rawFrName.slice(1)) : (nameProp?.en || fallbackName);

  const ld = pageData?.locationData || {};
  const hero = ld.hero || {};
  const intro = ld.intro || {};

  const heroTitle = hero.title || locName;
  const heroSubtitle = hero.subtitle || '';
  const heroImage = hero.image || 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&q=80&w=1500';
  const heroImageAlt = hero.imageAlt || heroTitle;

  const introDesc = intro.description || '';
  const introSubtitle = intro.subtitle || '';
  const highlightsTitle = intro.highlightsTitle || '';
  const highlights = intro.highlights || [];

  const learnMoreFaq = ld.learnMore?.faq || [];

  const [openLearnMoreFaq, setOpenLearnMoreFaq] = useState<number | null>(null);

  const chaletCards = useMemo(() => {
    return (cottages || []).map(c => ({
      id: String(c.id),
      name: c.name,
      location: formatCottageLocation(c.city, c.province, locName),
      province: c.province || '',
      price: c.price_cad || 0,
      rating: c.rating || 0,
      reviews: c.reviews || 0,
      badge: c.type || 'Featured',
      image: c.thumbnail || (Array.isArray(c.photos) && c.photos[0]) || 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=800&q=80',
      description: Array.isArray(c.amenities) ? c.amenities.slice(0, 3).join(' • ') : '',
      vrboUrl: c.affiliate_url || c.google_link || '#',
      source: c.source,
      beds: c.bedrooms || 0,
      baths: c.bathrooms || 0,
      guests: c.sleeps || 0,
      lat: c.lat ?? null,
      lng: c.lng ?? null,
    }));
  }, [cottages, locName]);

  return (
    <div className="min-h-screen bg-white">
      <BreadcrumbSchema items={[
        { name: locale === 'fr' ? 'Accueil' : 'Home', url: `/${locale}` },
        { name: locName, url: `/${locale}/cottage-country/${slug}` },
      ]} />
      <PlaceSchema
        name={`${locName}, Canada`}
        description={heroSubtitle || heroTitle}
        image={heroImage}
        url={`https://chaletexpress.com/${locale}/cottage-country/${slug}`}
        address={locName}
      />
      {(cottages || []).length > 0 && (
        <ItemListSchema
          url={`https://chaletexpress.com/${locale}/cottage-country/${slug}`}
          items={(cottages || []).map((c) => ({
            name: c.name,
            image: c.thumbnail || (Array.isArray(c.photos) && c.photos[0]) || undefined,
            url: c.affiliate_url || c.google_link || undefined,
            price: c.price_cad ?? undefined,
            rating: c.rating ?? undefined,
            reviews: c.reviews ?? undefined,
          }))}
        />
      )}
      {learnMoreFaq.length > 0 && (
        <FAQPageSchema
          items={learnMoreFaq.map((item: any) => ({
            question: item.q || '',
            answer: item.a || '',
          }))}
        />
      )}

      <section className="relative h-64 sm:h-96 overflow-hidden">
        <Image src={heroImage} alt={heroImageAlt} fill quality={95} className="object-cover object-center" sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-[#191e3b]/90 via-[#191e3b]/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 lg:px-8 pb-8">
          <div className="text-white">
            <div className="flex items-center gap-2 text-[#77e1fb] text-sm font-medium mb-2">
              <MapPin className="w-4 h-4" />
              {t('nav.destinations')}
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-2" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{heroTitle}</h1>
            {heroSubtitle && <p className="text-base sm:text-lg text-white/80">{heroSubtitle}</p>}
          </div>
        </div>
      </section>

      {introDesc && (() => {
        const introImage = intro.image || ld.learnMore?.image || chaletCards[0]?.image || heroImage;
        const introImageAlt = intro.imageAlt || highlightsTitle || locName;
        return (
          <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#f8fafc]">
            <div className="flex flex-col lg:flex-row items-stretch gap-8 lg:gap-12">
              <div className="w-full lg:w-[48%] flex flex-col justify-center">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#0f51ec] mb-3">{t('destination.overview')}</h2>
                {introSubtitle && <p className="text-base font-medium text-[#191e3b] mb-3">{introSubtitle}</p>}
                <p className="text-base sm:text-lg text-[#191e3b] leading-relaxed" style={{ lineHeight: 1.8 }}>{introDesc}</p>
              </div>
              <div className="w-full lg:w-[52%] flex flex-col">
                {highlightsTitle && <h3 className="text-base font-bold text-[#191e3b] mb-3">{highlightsTitle}</h3>}
                <div className={`grid grid-cols-1 ${highlights.length > 0 ? 'sm:grid-cols-2' : ''} gap-4 flex-1 items-stretch`}>
                  {highlights.length > 0 && (
                    <div className="flex flex-col gap-3 justify-between">
                      {highlights.map((item: any, i: number) => (
                        <div key={i} className="bg-[#191e3b] p-4 rounded-2xl flex flex-col justify-center gap-2 text-left flex-1">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-white text-[#0f51ec] rounded-xl shrink-0">
                              {highlightIconMap[item.icon] || <Compass size={18} />}
                            </div>
                            <span className="font-bold text-sm text-white leading-snug">{item.title}</span>
                          </div>
                          {item.description && (
                            <p className="text-white/70 text-xs leading-relaxed text-left">{item.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="relative min-h-[220px] rounded-2xl overflow-hidden shadow-sm bg-slate-200">
                    <img
                      src={introImage}
                      alt={introImageAlt}
                      className="w-full h-full object-cover sm:absolute sm:inset-0"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {chaletCards.length > 0 && (
        <section className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191e3b] mb-1" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{t('destination.exploreChalets')}</h2>
          <p className="text-sm text-slate-500 mb-6">{locName}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {chaletCards.map((chalet) => (
              <PropertyCard key={chalet.id} chalet={chalet} withSchema={false} />
            ))}
          </div>
          <MapSection chalets={chaletCards} locale={locale} />
        </section>
      )}

      {ld.learnMore?.title && (
        <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 bg-white">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="w-full md:w-1/2">
              {ld.learnMore.subtitle && (
                <p className="text-sm font-semibold uppercase tracking-wider text-[#0f51ec] mb-2">{ld.learnMore.subtitle}</p>
              )}
              <h2 className="text-2xl sm:text-3xl font-bold text-[#191e3b]" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{ld.learnMore.title}</h2>
              {ld.learnMore.description && (
                <p className="text-slate-500 mt-4 text-sm sm:text-base leading-relaxed">{ld.learnMore.description}</p>
              )}
              {learnMoreFaq.length > 0 && (
                <div className="mt-8 space-y-0">
                  {learnMoreFaq.map((item: any, i: number) => {
                    const isOpen = openLearnMoreFaq === i;
                    return (
                      <div key={i} className="border-b border-slate-200">
                        <button
                          onClick={() => setOpenLearnMoreFaq(isOpen ? null : i)}
                          className="flex items-center justify-between w-full py-4 text-left"
                        >
                          <span className="font-medium text-sm text-[#191e3b] pr-3">{item.q}</span>
                          <ChevronDown className={`w-4 h-4 text-[#0f51ec] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 pb-4' : 'max-h-0'}`}>
                          <p className="text-sm text-slate-500 leading-relaxed">{item.a}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {ld.learnMore?.image && (
              <div className="w-full md:w-1/2">
                <img src={ld.learnMore.image} alt={ld.learnMore.imageAlt || ld.learnMore.title} className="w-full rounded-[2rem] object-cover max-h-[480px]" loading="lazy" />
              </div>
            )}
          </div>
        </section>
      )}

      {ld.about?.title && ld.about?.content && (
        <section className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12 bg-[#f8fafc]">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#191e3b] mb-4" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{ld.about.title}</h2>
          <div className="w-full space-y-4 text-justify text-slate-700" style={{ lineHeight: 1.8 }}>
            {String(ld.about.content).split(/\n\n+/).filter(Boolean).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </section>
      )}

      <CTASection
        locale={locale}
        title={ld.cta?.title}
        description={ld.cta?.description}
        buttonText={ld.cta?.buttonText}
        buttonLink={ld.cta?.buttonLink}
        image={ld.cta?.image}
        imageAlt={ld.cta?.imageAlt}
        fullWidth
      />

      {ld.search?.title && (
        <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 bg-slate-50">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#191e3b]" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{ld.search.title}</h2>
            {ld.search.description && (
              <p className="text-slate-500 mt-2 text-sm sm:text-base">{ld.search.description}</p>
            )}
          </div>
          {ld.search.columns && ld.search.columns.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {ld.search.columns.map((col: any, ci: number) => (
                <div key={ci} className="bg-white rounded-[2rem] p-5 sm:p-6 border border-slate-100 shadow-sm">
                  <h3 className="text-lg sm:text-xl font-bold text-[#191e3b] border-b border-slate-50 pb-3 mb-3">{col.title}</h3>
                  <ul className="space-y-2">
                    {(col.links || []).map((link: any, li: number) => (
                      <li key={li}>
                        <SmartLink
                          href={link.url}
                          locale={locale}
                          className="text-sm text-[#0f51ec] hover:underline"
                        >
                          {link.text}
                        </SmartLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  );
}
