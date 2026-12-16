'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, Compass, MapPin } from 'lucide-react';
import SmartLink from '@/components/cottagex/SmartLink';
import ProvinceSilhouette from '@/components/cottagex/ProvinceSilhouette';
import FAQAccordion from '@/components/FAQAccordion';
import { BreadcrumbSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import { normalizeDestinationsHubData } from '@/lib/destinations-hub';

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

const TRUST_AVATARS = [
  '/images/traveler-1.jpg',
  '/images/traveler-2.jpg',
  '/images/traveler-3.jpg',
];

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

  const resolveHref = (rawUrl?: string) => {
    const cleaned = (rawUrl || '').trim();
    if (!cleaned) return '';
    return cleaned.replace(/\{locale\}/g, locale);
  };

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

  const heroTitle = hub.hero.title || pageData.title;
  const homeLabel = isFr ? 'Accueil' : 'Home';
  const currentPath = `/${locale}/${slug}`;
  const editorialCtaLink = resolveHref(hub.editorial.ctaLink || `/${locale}/search`);

  return (
    <div className="w-full min-h-screen bg-[#f8faff]">
      <BreadcrumbSchema
        items={[
          { name: homeLabel, url: `/${locale}` },
          { name: pageData.title || heroTitle, url: currentPath },
        ]}
      />
      {pageData.faq && pageData.faq.length > 0 && <FAQPageSchema items={pageData.faq} />}

      <main className="w-full">
        {/* Section 1: Full-width Hero (Left copy + Right image, no filters/search) */}
        <section className="w-full bg-white border-b border-slate-100 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-center">
            <div className="space-y-4">
              {hub.hero.badge && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-[#0f51ec] text-xs font-semibold tracking-wide uppercase">
                  <Compass className="w-3.5 h-3.5 text-[#0f51ec]" />
                  <span>{hub.hero.badge}</span>
                </div>
              )}
              <h1
                className="text-3xl sm:text-4xl lg:text-[44px] lg:leading-[52px] font-bold text-[#191e3b] tracking-tight"
                style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
              >
                {heroTitle}
              </h1>
              {hub.hero.subtitle && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  {hub.hero.subtitle}
                </p>
              )}
            </div>

            {hub.hero.image && (
              <div className="rounded-3xl overflow-hidden aspect-[16/10] bg-slate-100 border border-slate-200/70 shadow-sm">
                <img
                  src={hub.hero.image}
                  alt={hub.hero.imageAlt || heroTitle}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Full-width Provinces Directory Grid */}
        <section
          aria-label={isFr ? 'Répertoire des provinces canadiennes' : 'Canadian Provinces Directory'}
          className="w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {hub.provinces.map((card, idx) => {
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
                        {card.mapImage ? (
                          <img
                            src={card.mapImage}
                            alt={card.mapImageAlt || `${card.name} map`}
                            loading="lazy"
                            className="h-24 w-28 object-contain"
                          />
                        ) : (
                          <ProvinceSilhouette
                            code={card.silhouetteCode || card.slug}
                            className="h-20 w-24"
                          />
                        )}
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
        </section>

        {/* Section 3: Full-Bleed Primary Editorial Showcase (inspired by reference screenshot) */}
        {(hub.editorial.title || editorialParagraphs.length > 0 || hub.editorial.mainCard.image) && (
          <section className="w-full bg-[#0f51ec] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-12 items-center">
              {/* Left Column: Badge, Headline, Editorial Copy, Pill CTA & Traveler Trust Group */}
              <div className="space-y-5">
                {hub.editorial.badge && (
                  <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#77e1fb] text-[#191e3b] text-xs font-bold uppercase tracking-wider">
                    {hub.editorial.badge}
                  </span>
                )}

                {hub.editorial.title && (
                  <h2
                    className="text-3xl sm:text-4xl lg:text-[42px] lg:leading-[1.15] font-bold text-white tracking-tight"
                    style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
                  >
                    {hub.editorial.title}
                  </h2>
                )}

                {editorialParagraphs.length > 0 && (
                  <div className="space-y-4 text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                    {editorialParagraphs.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                )}

                {(hub.editorial.ctaText || hub.editorial.trustTitle) && (
                  <div className="pt-2 flex flex-wrap items-center gap-5">
                    {hub.editorial.ctaText && editorialCtaLink && (
                      <SmartLink
                        href={editorialCtaLink}
                        locale={locale}
                        className="inline-flex items-center gap-2 bg-white hover:bg-blue-50 text-[#0f51ec] px-6 py-3 rounded-full font-semibold text-sm transition-colors shadow-md shrink-0"
                      >
                        <span>{hub.editorial.ctaText}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </SmartLink>
                    )}

                    {(hub.editorial.trustTitle || hub.editorial.trustSubtitle) && (
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2.5 shrink-0">
                          {TRUST_AVATARS.map((src, idx) => (
                            <Image
                              key={src}
                              src={src}
                              alt=""
                              width={36}
                              height={36}
                              className="w-9 h-9 rounded-full object-cover ring-2 ring-[#0f51ec] bg-blue-800"
                              loading={idx === 0 ? 'eager' : 'lazy'}
                            />
                          ))}
                        </div>
                        <div className="leading-tight">
                          {hub.editorial.trustTitle && (
                            <p className="text-xs sm:text-sm font-semibold text-white">
                              {hub.editorial.trustTitle}
                            </p>
                          )}
                          {hub.editorial.trustSubtitle && (
                            <p className="text-xs text-blue-100">{hub.editorial.trustSubtitle}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Asymmetric 3-Photo Bento Collage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left Tall Card */}
                <div className="relative rounded-3xl overflow-hidden min-h-[340px] sm:min-h-[400px] bg-blue-900/30 shadow-lg">
                  {hub.editorial.mainCard.image && (
                    <img
                      src={hub.editorial.mainCard.image}
                      alt={hub.editorial.mainCard.imageAlt || hub.editorial.mainCard.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                  {(hub.editorial.mainCard.title || hub.editorial.mainCard.subtitle) && (
                    <div className="absolute bottom-4 inset-x-4 rounded-2xl bg-white/90 backdrop-blur-md p-4 flex items-center justify-between gap-3 shadow-md">
                      <div className="min-w-0">
                        {hub.editorial.mainCard.title && (
                          <p
                            className="text-sm font-bold text-[#191e3b] truncate"
                            style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
                          >
                            {hub.editorial.mainCard.title}
                          </p>
                        )}
                        {hub.editorial.mainCard.subtitle && (
                          <p className="text-xs text-slate-600 truncate">
                            {hub.editorial.mainCard.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="w-9 h-9 rounded-full bg-[#0f51ec] text-white flex items-center justify-center shrink-0">
                        <Compass className="w-4 h-4" />
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Stacked Column */}
                <div className="grid grid-rows-2 gap-4">
                  <div className="relative rounded-3xl overflow-hidden min-h-[175px] sm:min-h-[192px] bg-blue-900/30 shadow-lg">
                    {hub.editorial.topCard.image && (
                      <img
                        src={hub.editorial.topCard.image}
                        alt={hub.editorial.topCard.imageAlt || hub.editorial.topCard.badge}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {hub.editorial.topCard.badge && (
                      <span className="absolute top-3 right-3 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#191e3b] text-xs font-semibold shadow-sm">
                        {hub.editorial.topCard.badge}
                      </span>
                    )}
                  </div>

                  <div className="relative rounded-3xl overflow-hidden min-h-[175px] sm:min-h-[192px] bg-blue-900/30 shadow-lg">
                    {hub.editorial.bottomCard.image && (
                      <img
                        src={hub.editorial.bottomCard.image}
                        alt={hub.editorial.bottomCard.imageAlt || hub.editorial.bottomCard.badge}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {hub.editorial.bottomCard.badge && (
                      <span className="absolute bottom-3 left-3 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#191e3b] text-xs font-semibold shadow-sm">
                        {hub.editorial.bottomCard.badge}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Section 4 & 5: Full-width Bottom CTA Banner & FAQ */}
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
          {(ctaTitle || ctaDescription || ctaPrimaryText) && (
            <section className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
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

          {pageData.faq && pageData.faq.length > 0 && (
            <FAQAccordion items={pageData.faq} locale={locale} />
          )}
        </div>
      </main>
    </div>
  );
}
