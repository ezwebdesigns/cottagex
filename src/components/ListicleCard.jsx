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
    price_cad,
    rating,
    reviews,
    sleeps,
    bedrooms,
    amenities = [],
    affiliate_url,
    google_link,
  } = cottage;

  const bookingUrl = affiliate_url || google_link || '#';
  const rawAmenities = Array.isArray(amenities) ? amenities.filter((a) => typeof a === 'string' && a.trim()) : [];

  const matchedPrimary = PRIMARY_AMENITIES.find((p) => rawAmenities.some((a) => p.pattern.test(a)));
  const primaryBadge = matchedPrimary
    ? (isFr ? matchedPrimary.fr : matchedPrimary.en)
    : rawAmenities[0]
      ? capitalizeLabel(rawAmenities[0])
      : null;

  const secondaryAmenities = [];
  const seenSecondary = new Set();
  for (const item of rawAmenities) {
    if (PRIMARY_AMENITIES.some((p) => p.pattern.test(item))) continue;
    const formatted = capitalizeLabel(item);
    const key = formatted.toLowerCase();
    if (!matchedPrimary && primaryBadge && key === primaryBadge.toLowerCase()) continue;
    if (seenSecondary.has(key)) continue;
    seenSecondary.add(key);
    secondaryAmenities.push(formatted);
    if (secondaryAmenities.length >= 6) break;
  }

  const locationText = formatCottageLocation(cottage.city, cottage.province, cottage.slug || '');

  return (
    <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-md hover:shadow-xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-[2fr_3fr]">
      <div className="relative h-52 sm:h-60 lg:h-auto lg:min-h-[210px] overflow-hidden bg-slate-100">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={name}
            loading={priority ? 'eager' : 'lazy'}
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
        ) : (
          <div className="w-full h-full lg:absolute lg:inset-0 bg-slate-200 flex items-center justify-center text-2xl">
            🏡
          </div>
        )}
        <div className="absolute top-3 left-3 w-8 h-8 bg-[#0B1B40] text-white rounded-full flex items-center justify-center font-bold text-sm shadow-lg">
          #{rank}
        </div>
      </div>

      <div className="p-5 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            {primaryBadge && (
              <span className="bg-blue-50 text-[#0f51ec] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                {primaryBadge}
              </span>
            )}
            {rating && (
              <div className="flex items-center gap-1 ml-auto">
                <StarRating rating={parseFloat(rating)} size={12} />
                <span className="text-xs font-bold text-[#0B1B40]">{parseFloat(rating).toFixed(1)}</span>
                {reviews > 0 && (
                  <span className="text-[11px] text-slate-400">({reviews})</span>
                )}
              </div>
            )}
          </div>

          <h3 className="text-lg font-bold text-[#0B1B40] mb-1.5 leading-tight">
            {name}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} className="text-[#0f51ec] shrink-0" />
              <span className="capitalize">{locationText}</span>
            </span>
            {bedrooms > 0 && (
              <span className="inline-flex items-center gap-1 font-medium normal-case text-slate-500">
                <BedDouble size={13} className="text-slate-400 shrink-0" />
                {bedrooms} {isFr ? (bedrooms > 1 ? 'chambres' : 'chambre') : (bedrooms > 1 ? 'beds' : 'bed')}
              </span>
            )}
            {sleeps > 0 && (
              <span className="inline-flex items-center gap-1 font-medium normal-case text-slate-500">
                <Users size={13} className="text-slate-400 shrink-0" />
                {sleeps} {isFr ? 'pers.' : 'guests'}
              </span>
            )}
          </div>

          {secondaryAmenities.length > 0 && (
            <div
              className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 mb-3"
              style={{ scrollbarWidth: 'none' }}
            >
              {secondaryAmenities.map((item) => (
                <span
                  key={item}
                  className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
              {isFr ? 'TARIF ESTIMÉ' : 'ESTIMATED RATE'}
            </p>
            {price_cad ? (
              <>
                <span className="text-xl font-black text-[#0f51ec]">${parseInt(price_cad)}</span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {isFr ? ' / nuit' : ' / night'}
                </span>
              </>
            ) : (
              <span className="text-xs text-slate-400">
                {isFr ? 'Voir le tarif' : 'Check price'}
              </span>
            )}
          </div>
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="bg-[#0f51ec] hover:bg-[#003cba] text-white px-4 py-2 rounded-full font-bold transition-all flex items-center gap-1.5 text-xs shadow-md"
          >
            {isFr ? 'Voir les disponibilités' : 'Check Availability'} <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
