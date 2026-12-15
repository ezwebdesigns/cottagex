'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Compass, MapPin, RotateCcw, Search } from 'lucide-react';
import SmartLink from '@/components/cottagex/SmartLink';
import ProvinceSilhouette from '@/components/cottagex/ProvinceSilhouette';
import FAQAccordion from '@/components/FAQAccordion';
import { BreadcrumbSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import {
  DestinationsRegionCode,
  normalizeDestinationsHubData,
} from '@/lib/destinations-hub';

type DestinationsTemplateProps = {
  locale: string;
  slug: string;
  pageData: {
    title: string;
    content?: string;
    locationData?: unknown;
    ctaTitle?: string;
    ctaDescription?: string;
    ctaButton?: string;
    ctaLink?: string;
    faq?: { question: string; answer: string }[];
  };
  provinceCounts: Record<string, number>;
};

export default function DestinationsTemplate({
  locale,
  slug,
  pageData,
  provinceCounts,
}: DestinationsTemplateProps) {
  const isFr = locale === 'fr';
  const hub = useMemo(
    () => normalizeDestinationsHubData(pageData.locationData, isFr ? 'fr' : 'en'),
    [pageData.locationData, isFr],
  );

  const [activeRegion, setActiveRegion] = useState<'all' | DestinationsRegionCode>('all');
  const [query, setQuery] = useState('');

  const resolveHref = (rawUrl?: string) => {
    const cleaned = (rawUrl || '').trim();
    if (!cleaned) return '';
    return cleaned.replace(/\{locale\}/g, locale);
  };

  const regionCounts = useMemo(() => {
    const counts = { all: hub.provinces.length, central: 0, west: 0, atlantic: 0 };
    for (const p of hub.provinces) {
      counts[p.regionCode] = (counts[p.regionCode] || 0) + 1;
    }
    return counts;
  }, [hub.provinces]);

  const filteredProvinces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hub.provinces.filter((card) => {
      const regionMatch = activeRegion === 'all' || card.regionCode === activeRegion;
      if (!regionMatch) return false;
      if (!q) return true;
      const haystack = [
        card.name,
        card.slug,
        card.description,
        card.keywords,
        ...card.subLinks.map((l) => l.label),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [hub.provinces, activeRegion, query]);

  const editorialParagraphs = useMemo(() => {
    const raw = (hub.editorial.body || '').trim();
    if (!raw) return [];
    return raw
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [hub.editorial.body]);

  const ctaTitle = hub.bottomCta.title || pageData.ctaTitle;
  const ctaDescription = hub.bottomCta.description || pageData.ctaDescription;
  const ctaPrimaryText = hub.bottomCta.primaryText || pageData.ctaButton;
  const ctaPrimaryLink = resolveHref(hub.bottomCta.primaryLink || pageData.ctaLink || `/${locale}/search`);
  const ctaSecondaryText = hub.bottomCta.secondaryText;
  const ctaSecondaryLink = resolveHref(hub.bottomCta.secondaryLink);

  const filterButtons: { id: 'all' | DestinationsRegionCode; label: string; count: number }[] = [
    { id: 'all', label: hub.hero.regionLabels.all, count: regionCounts.all },
    { id: 'central', label: hub.hero.regionLabels.central, count: regionCounts.central },
    { id: 'west', label: hub.hero.regionLabels.west, count: regionCounts.west },
    { id: 'atlantic', label: hub.hero.regionLabels.atlantic, count: regionCounts.atlantic },
  ];

  const heroTitle = hub.hero.title || pageData.title;
  const homeLabel = isFr ? 'Accueil' : 'Home';
  const currentPath = `/${locale}/${slug}`;

  return (
    <div className="min-h-screen bg-[#f8faff]">
      <BreadcrumbSchema
        items={[
          { name: homeLabel, url: `/${locale}` },
          { name: pageData.title || heroTitle, url: currentPath },
        ]}
      />
      {pageData.faq && pageData.faq.length > 0 && <FAQPageSchema items={pageData.faq} />}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Section 1: Destinations Hero & Region Filter Bar */}
        <section className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              {hub.hero.badge && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-[#0f51ec] text-xs font-semibold tracking-wide uppercase">
                  <Compass className="w-3.5 h-3.5 text-[#0f51ec]" />
                  <span>{hub.hero.badge}</span>
                </div>
              )}
              <h1
                className="text-3xl sm:text-4xl lg:text-[42px] lg:leading-[50px] font-bold text-[#191e3b] tracking-tight"
                style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
              >
                {heroTitle}
              </h1>
              {hub.hero.subtitle && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {hub.hero.subtitle}
                </p>
              )}
            </div>

            <div className="w-full lg:w-80">
              <label className="sr-only" htmlFor="destinations-province-search">
                {hub.hero.searchPlaceholder}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="destinations-province-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={hub.hero.searchPlaceholder}
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-[#f8faff] border border-slate-200 text-sm text-[#191e3b] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f51ec]/25 focus:border-[#0f51ec] transition"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {filterButtons.map((btn) => {
                const isActive = activeRegion === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setActiveRegion(btn.id)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0f51ec] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#0f51ec]'
                    }`}
                  >
                    {btn.label} ({btn.count})
                  </button>
                );
              })}
            </div>
            <span className="text-xs sm:text-[13px] text-slate-500 font-medium">
              {isFr
                ? `Affichage de ${filteredProvinces.length} sur ${hub.provinces.length} provinces`
                : `Showing ${filteredProvinces.length} of ${hub.provinces.length} provinces`}
            </span>
          </div>
        </section>

        {/* Section 2: Provinces Directory Grid */}
        <section aria-label={isFr ? 'Répertoire des provinces canadiennes' : 'Canadian Provinces Directory'}>
          {filteredProvinces.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProvinces.map((card, idx) => {
                const dbCount = provinceCounts[(card.slug || '').toLowerCase()] || 0;
                const customBadge = (card.badge || '').trim();
                const badgeText = customBadge || (dbCount > 0 ? `${dbCount} ${isFr ? 'chalets' : 'Stays'}` : '');
                const cardLink = resolveHref(card.ctaLink || `/${locale}/cottage-country/${card.slug}`);

                return (
                  <article
                    key={`${card.slug}-${idx}`}
                    className="group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      {card.image ? (
                        <img
                          src={card.image}
                          alt={card.imageAlt || card.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center">
                          <MapPin className="w-8 h-8 text-[#0f51ec]/40" />
                        </div>
                      )}
                      {badgeText && (
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/95 backdrop-blur-md text-[#0f51ec] shadow-sm">
                          {badgeText}
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-center pt-1">
                          <ProvinceSilhouette
                            code={card.silhouetteCode || card.slug}
                            className="h-20 w-24"
                          />
                        </div>

                        <div className="text-center space-y-1.5">
                          <h2
                            className="text-xl font-bold text-[#191e3b] inline-flex items-center justify-center gap-1.5"
                            style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
                          >
                            <MapPin className="w-4 h-4 text-[#0f51ec] shrink-0" />
                            <span>{card.name}</span>
                          </h2>
                          {card.description && (
                            <p className="text-[13px] leading-relaxed text-slate-600">
                              {card.description}
                            </p>
                          )}
                        </div>

                        {card.subLinks && card.subLinks.length > 0 && (
                          <ul className="space-y-1.5 pt-3 border-t border-slate-100 text-[13px]">
                            {card.subLinks
                              .filter((l) => l.label && l.href)
                              .map((sub, si) => (
                                <li key={si}>
                                  <SmartLink
                                    href={resolveHref(sub.href)}
                                    locale={locale}
                                    className="text-[#0f51ec] hover:underline font-medium block truncate"
                                  >
                                    {sub.label}
                                  </SmartLink>
                                </li>
                              ))}
                          </ul>
                        )}
                      </div>

                      {cardLink && (
                        <div className="pt-3 border-t border-slate-100">
                          <SmartLink
                            href={cardLink}
                            locale={locale}
                            className="inline-flex items-center justify-between w-full text-[13px] font-semibold text-[#0f51ec] hover:text-[#0d44c9] transition-colors"
                          >
                            <span>{card.ctaLabel || (isFr ? `Explorer ${card.name}` : `Explore ${card.name}`)}</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          </SmartLink>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-10 text-center space-y-3 shadow-sm">
              <Compass className="w-9 h-9 text-[#0f51ec] mx-auto" />
              <h3
                className="text-xl font-bold text-[#191e3b]"
                style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
              >
                {isFr ? 'Aucune province ou région trouvée' : 'No matching province or region'}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {isFr
                  ? 'Essayez un autre mot-clé ou réinitialisez les filtres pour afficher toutes les provinces.'
                  : 'Try another keyword or reset the region filter to view all destinations.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveRegion('all');
                  setQuery('');
                }}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#0f51ec] text-white text-xs font-semibold hover:bg-[#0d44c9] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isFr ? 'Réinitialiser les filtres' : 'Reset Filters'}</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 3: Editorial Content */}
        {(hub.editorial.title || editorialParagraphs.length > 0) && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm space-y-4">
            {hub.editorial.title && (
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#191e3b] tracking-tight"
                style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
              >
                {hub.editorial.title}
              </h2>
            )}
            {editorialParagraphs.length > 0 && (
              <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                {editorialParagraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Section 4: Bottom CTA Banner */}
        {(ctaTitle || ctaDescription || ctaPrimaryText) && (
          <section className="bg-[#f3f7ff] border border-blue-100 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              {ctaTitle && (
                <h2
                  className="text-2xl font-bold text-[#191e3b]"
                  style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
                >
                  {ctaTitle}
                </h2>
              )}
              {ctaDescription && (
                <p className="text-sm text-slate-600 leading-relaxed">{ctaDescription}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {ctaPrimaryText && ctaPrimaryLink && (
                <SmartLink
                  href={ctaPrimaryLink}
                  locale={locale}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#0f51ec] hover:bg-[#0d44c9] text-white text-sm font-semibold transition-colors shadow-xs"
                >
                  <span>{ctaPrimaryText}</span>
                  <ArrowRight className="w-4 h-4" />
                </SmartLink>
              )}
              {ctaSecondaryText && ctaSecondaryLink && (
                <SmartLink
                  href={ctaSecondaryLink}
                  locale={locale}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white border border-slate-200 hover:border-[#0f51ec] text-[#0f51ec] text-sm font-semibold transition-colors"
                >
                  <span>{ctaSecondaryText}</span>
                </SmartLink>
              )}
            </div>
          </section>
        )}

        {/* Section 5: FAQ */}
        {pageData.faq && pageData.faq.length > 0 && (
          <div className="pt-2">
            <FAQAccordion items={pageData.faq} locale={locale} />
          </div>
        )}
      </main>
    </div>
  );
}
