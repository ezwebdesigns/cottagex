'use client';

import Image from 'next/image';
import { Heart, MapPin, ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type Chalet = {
  id: string;
  name: string;
  location: string;
  province: string;
  price: number;
  rating: number;
  reviews?: number;
  badge: string;
  image: string;
  description: string;
  vrboUrl: string;
  beds: number;
  baths: number;
  guests: number;
  source?: string;
  lat?: number | null;
  lng?: number | null;
};

type PropertyCardProps = {
  chalet: Chalet;
  isFavorite?: boolean;
  onToggleFavorite?: (chalet: Chalet) => void;
  categoryBadge?: string;
  // Set false when the parent page already covers these cottages with an
  // ItemList schema (e.g. LocationTemplate) — avoids duplicate entities.
  withSchema?: boolean;
  // Compact density for narrow article columns (shortcode card grids).
  compact?: boolean;
  // Optional callback to open a quick-view modal on card click while keeping
  // the bottom-right CTA button as a direct outbound affiliate link.
  onQuickView?: (chalet: Chalet) => void;
};

export default function PropertyCard({ chalet, isFavorite, onToggleFavorite, categoryBadge, withSchema = true, compact = false, onQuickView }: PropertyCardProps) {
  const t = useTranslations();
  const badgeLabel = categoryBadge || (t.raw('badges') as Record<string, string>)[chalet.badge] || chalet.badge;
  const starCount = Math.min(5, Math.max(0, Math.round(chalet.rating || 0)));

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: chalet.name,
    image: chalet.image,
    address: {
      '@type': 'PostalAddress',
      addressLocality: chalet.location,
      addressCountry: 'CA',
    },
  };
  if (chalet.description) schema.description = chalet.description;
  if (chalet.vrboUrl && chalet.vrboUrl !== '#') schema.url = chalet.vrboUrl;
  if (chalet.province) schema.address.addressRegion = chalet.province;
  if (chalet.beds > 0) schema.numberOfRooms = chalet.beds;
  if (chalet.price > 0) schema.priceRange = `$${chalet.price} per night`;
  if (chalet.rating > 0 && chalet.reviews && chalet.reviews > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: chalet.rating,
      reviewCount: chalet.reviews,
    };
  }

  const ctaButton = chalet.price > 0 ? (
    <span className={`flex items-center justify-center rounded-full bg-[#0f51ec] text-white group-hover:bg-[#0d44c9] transition-colors ${compact ? 'w-6 h-6' : 'w-7 h-7'}`}>
      <ArrowUpRight className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
    </span>
  ) : (
    <span className="ml-auto px-3 py-1.5 rounded-full bg-[#0f51ec] text-white text-[11px] font-semibold group-hover:bg-[#0d44c9] transition-colors">
      {t('properties.checkPricing')}
    </span>
  );

  const cardInner = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={chalet.image}
          alt={chalet.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur text-[#191e3b] text-[10px] font-semibold">
          {badgeLabel}
        </div>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleFavorite(chalet); }}
            className="absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:bg-white transition-colors"
          >
            <Heart className={`w-3.5 h-3.5 transition-colors ${isFavorite ? 'text-[#0f51ec] fill-[#0f51ec]' : 'text-[#191e3b]'}`} />
          </button>
        )}
      </div>

      <div className={compact ? 'p-2' : 'p-2.5 sm:p-3'}>
        <h3 className={`font-semibold text-[#191e3b] leading-tight truncate mb-0.5 ${compact ? 'text-[11px]' : 'text-xs sm:text-sm'}`} style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>
          {chalet.name}
        </h3>
        <div className="flex items-center gap-0.5 text-slate-400 mb-1.5">
          <MapPin className="w-3 h-3" />
          <span className="text-[10px] truncate">{chalet.location}</span>
        </div>
        <div className="flex items-center gap-0.5 mb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              aria-hidden="true"
              className={`w-3.5 h-3.5 shrink-0 ${i < starCount ? 'text-amber-400' : 'text-slate-200'}`}
              fill="currentColor"
            >
              <polygon points="12,1.2 15.09,8.26 22.8,9.12 17.02,14.22 18.67,21.8 12,17.9 5.33,21.8 6.98,14.22 1.2,9.12 8.91,8.26" />
            </svg>
          ))}
          {chalet.reviews && chalet.reviews > 0 && (
            <span className="text-[10px] text-slate-400 ml-1">({t('properties.reviews', { count: chalet.reviews })})</span>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="min-w-0">
            {chalet.price > 0 && (
              <>
                <span className={`font-bold text-[#191e3b] ${compact ? 'text-xs' : 'text-sm'}`}>${chalet.price}</span>
                <span className="text-[10px] text-slate-400">{t('properties.perNight')}</span>
              </>
            )}
          </div>
          {onQuickView ? (
            <a
              href={chalet.vrboUrl}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={t('properties.checkPricing')}
              className={chalet.price > 0 ? 'shrink-0' : 'ml-auto'}
            >
              {ctaButton}
            </a>
          ) : (
            ctaButton
          )}
        </div>
      </div>
      {withSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      )}
    </>
  );

  const cardClassName = 'group block rounded-2xl overflow-hidden bg-white border border-slate-100 hover:shadow-md hover:border-slate-200 transition-all';

  if (onQuickView) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onQuickView(chalet)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickView(chalet);
          }
        }}
        className={`${cardClassName} cursor-pointer text-left`}
      >
        {cardInner}
      </div>
    );
  }

  return (
    <a
      href={chalet.vrboUrl}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      className={cardClassName}
    >
      {cardInner}
    </a>
  );
}
