'use client';

import { BedDouble, ExternalLink, MapPin, Users } from 'lucide-react';
import { useLocale } from 'next-intl';
import StarRating from '@/components/StarRating';
import { formatCottageLocation } from '@/lib/cottage-location';

const PRIMARY_AMENITIES = [
  { en: 'Hot tub', fr: 'Spa', pattern: /hot.?tub|bain.?[aà].?remous|\bspa\b|jacuzzi/i },
  { en: 'Fireplace', fr: 'Foyer', pattern: /fireplace|chemin[eé]e|foyer/i },
  { en: 'Pet-friendly', fr: 'Animaux acceptés', pattern: /pet.?friendly|pets?.?allowed|animaux/i },
  { en: 'Wi-Fi', fr: 'Wi-Fi', pattern: /wi-?fi/i },
  { en: 'Air conditioning', fr: 'Climatisation', pattern: /air.?conditioning|climatis/i },
  { en: 'Pool', fr: 'Piscine', pattern: /\bpool\b|piscine/i },
  { en: 'Kid friendly', fr: 'Famille', pattern: /kid.?friendly|family|enfant/i },
];

function capitalizeLabel(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function ListicleCard({ cottage, rank = 1, priority = false }) {
  const locale = useLocale();
  const isFr = locale === 'fr';
  const {
    name,
    thumbnail,
    image_alt,
    price_cad,
    rating,
    reviews,
    sleeps,
    bedrooms,
    amenities = [],
    description,
    description_fr,
    affiliate_url,
    google_link,
    source,
  } = cottage;

  const bookingUrl = affiliate_url || google_link || '#';
  const rawAmenities = Array.isArray(amenities) ? amenities.filter((a) => typeof a === 'string' && a.trim()) : [];

  const orderedPills = [];
  const seen = new Set();

  for (const primary of PRIMARY_AMENITIES) {
    if (rawAmenities.some((a) => primary.pattern.test(a))) {
      const label = isFr ? primary.fr : primary.en;
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        orderedPills.push(label);
      }
    }
    if (orderedPills.length >= 5) break;
  }

  if (orderedPills.length < 5) {
    for (const item of rawAmenities) {
      if (PRIMARY_AMENITIES.some((p) => p.pattern.test(item))) continue;
      const label = capitalizeLabel(item);
      const key = label.toLowerCase();
      if (!label || seen.has(key)) continue;
      seen.add(key);
      orderedPills.push(label);
      if (orderedPills.length >= 5) break;
    }
  }

  const locationText = formatCottageLocation(cottage.city, cottage.province, cottage.slug || '');
  const numericRating = rating ? parseFloat(rating) : 0;
  const parsedPrice = price_cad ? parseInt(price_cad, 10) : 0;

  const localizedDesc = String((isFr ? (description_fr || description) : description) || '').trim();
  const descParagraphs = localizedDesc
    ? localizedDesc.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : [];

  const fallbackDesc = isFr
    ? `Séjournez dans ce chalet situé à ${locationText}${bedrooms > 0 ? `, doté de ${bedrooms} ${bedrooms > 1 ? 'chambres' : 'chambre'}` : ''}${sleeps > 0 ? ` pouvant accueillir jusqu'à ${sleeps} voyageurs` : ''}.`
    : `Stay at this cottage in ${locationText}${bedrooms > 0 ? ` featuring ${bedrooms} ${bedrooms > 1 ? 'bedrooms' : 'bedroom'}` : ''}${sleeps > 0 ? ` and space for up to ${sleeps} guests` : ''}.`;

  const partnerTarget = `${bookingUrl} ${source || ''}`;
  const isVrbo = /vrbo/i.test(partnerTarget);
  const isExpedia = /expedia/i.test(partnerTarget);

  return (
    <article className="py-8 first:pt-0 last:pb-0">
      {/* Header: Title, Location/Capacity & Price/Rating */}
      <h3
        className="text-xl sm:text-2xl font-bold text-[#0f51ec] tracking-tight leading-snug mb-1.5"
        style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
      >
        {name}
      </h3>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-sky-600">
        <span className="inline-flex items-center gap-1 capitalize">
          <MapPin size={13} className="text-[#0f51ec] shrink-0" />
          <span>{locationText}</span>
        </span>
        {bedrooms > 0 && (
          <span className="inline-flex items-center gap-1 text-slate-500">
            <BedDouble size={13} className="text-slate-400 shrink-0" />
            {bedrooms} {isFr ? (bedrooms > 1 ? 'chambres' : 'chambre') : (bedrooms > 1 ? 'beds' : 'bed')}
          </span>
        )}
        {sleeps > 0 && (
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Users size={13} className="text-slate-400 shrink-0" />
            {sleeps} {isFr ? 'voyageurs' : 'guests'}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-2 mb-5">
        <div className="flex items-baseline gap-1">
          {parsedPrice > 0 ? (
            <>
              <span className="text-[#003cba] font-bold text-base">
                {isFr ? `À partir de ${parsedPrice} $` : `From $${parsedPrice}`}
              </span>
              <span className="text-slate-500 text-xs font-medium">
                {isFr ? '/ nuit' : '/ night'}
              </span>
            </>
          ) : (
            <span className="text-slate-500 text-xs font-medium">
              {isFr ? 'Consulter les tarifs' : 'Check availability & rates'}
            </span>
          )}
        </div>

        {numericRating > 0 && (
          <div className="flex items-center gap-1.5">
            <StarRating rating={numericRating} size={14} />
            <span className="text-xs font-bold text-[#191e3b]">{numericRating.toFixed(1)}</span>
            {reviews > 0 && (
              <span className="text-xs text-slate-400">({reviews})</span>
            )}
          </div>
        )}
      </div>

      {/* 2-Column Editorial Split: Image | Description + Amenities + Branded CTA */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
        <div className="sm:col-span-6">
          <div className="relative rounded-2xl overflow-hidden h-56 sm:h-[225px] bg-slate-100 border border-slate-200/70">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={image_alt || name}
                loading={priority ? 'eager' : 'lazy'}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full bg-slate-100 flex items-center justify-center text-2xl">
                🏡
              </div>
            )}
            <span className="absolute top-3 left-3 px-2.5 py-0.5 bg-[#191e3b]/90 text-white rounded-full text-xs font-bold shadow-sm">
              #{rank}
            </span>
          </div>
        </div>

        <div className="sm:col-span-6 sm:min-h-[225px] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="space-y-2 text-sm leading-relaxed text-slate-600">
              {descParagraphs.length > 0 ? (
                descParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
              ) : (
                <p>{fallbackDesc}</p>
              )}
            </div>

            {orderedPills.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#191e3b] mb-1.5">
                  {isFr ? 'Équipements' : 'Amenities'}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {orderedPills.map((pill) => (
                    <span
                      key={pill}
                      className="px-3 py-1 rounded-full bg-[#f3f7ff] border border-blue-100 text-[#0f51ec] text-xs font-medium"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex items-center justify-center gap-2.5 w-full h-11 px-5 rounded-full bg-[#0f51ec] hover:bg-[#003cba] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {isVrbo ? (
                <>
                  <span>{isFr ? 'Voir les disponibilités sur' : 'Check Availability on'}</span>
                  <img
                    src="/images/Vrbo-Logo.svg"
                    alt="Vrbo"
                    className="h-8 w-auto brightness-0 invert -my-1"
                  />
                </>
              ) : isExpedia ? (
                <>
                  <span>{isFr ? 'Voir les disponibilités sur' : 'Check Availability on'}</span>
                  <img
                    src="/images/Expedia_Logo.svg"
                    alt="Expedia"
                    className="h-5 w-auto brightness-0 invert"
                  />
                </>
              ) : (
                <>
                  <span>{isFr ? 'Voir les disponibilités' : 'Check Availability'}</span>
                  <ExternalLink size={15} />
                </>
              )}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
