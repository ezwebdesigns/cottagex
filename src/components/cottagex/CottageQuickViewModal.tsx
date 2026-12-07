'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Maximize2,
  Users,
  X,
} from 'lucide-react';
import type { Chalet } from '@/components/cottagex/PropertyCard';

export type CottageDetail = {
  id: string;
  photos: string[];
  amenities: string[];
  excluded_amenities: string[];
  check_in_time: string | null;
  check_out_time: string | null;
  categories: string[];
  description: string | null;
  sqm: number | null;
  price_before_taxes: number | null;
  sleeps: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
};

const detailCache = new Map<string, CottageDetail>();

const PRIMARY_AMENITIES = [
  { en: 'Hot tub', fr: 'Spa', pattern: /hot.?tub|bain.?[aà].?remous|\bspa\b|jacuzzi/i },
  { en: 'Fireplace', fr: 'Foyer', pattern: /fireplace|chemin[eé]e|foyer/i },
  { en: 'Pet-friendly', fr: 'Animaux acceptés', pattern: /pet.?friendly|pets?.?allowed|animaux/i },
  { en: 'Wi-Fi', fr: 'Wi-Fi', pattern: /wi-?fi/i },
  { en: 'Air conditioning', fr: 'Climatisation', pattern: /air.?conditioning|climatis/i },
  { en: 'Pool', fr: 'Piscine', pattern: /\bpool\b|piscine/i },
  { en: 'Kid friendly', fr: 'Famille', pattern: /kid.?friendly|family|enfant/i },
];

function capitalizeLabel(str: string): string {
  const s = str.trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

type CottageQuickViewModalProps = {
  chalet: Chalet;
  locale: string;
  onClose: () => void;
};

export default function CottageQuickViewModal({ chalet, locale, onClose }: CottageQuickViewModalProps) {
  const isFr = locale === 'fr';
  const [detail, setDetail] = useState<CottageDetail | null>(() => detailCache.get(chalet.id) ?? null);
  const [loading, setLoading] = useState<boolean>(() => !detailCache.has(chalet.id));
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  const photos = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const src of [chalet.image, ...(detail?.photos ?? [])]) {
      if (typeof src !== 'string' || !src.trim()) continue;
      if (seen.has(src)) continue;
      seen.add(src);
      list.push(src);
    }
    return list;
  }, [chalet.image, detail?.photos]);

  useEffect(() => {
    setPhotoIdx(0);
    setShowAllAmenities(false);
    const cached = detailCache.get(chalet.id);
    if (cached) {
      setDetail(cached);
      setLoading(false);
      return;
    }
    setDetail(null);
    setLoading(true);
    const controller = new AbortController();
    fetch(`/api/cottages/${encodeURIComponent(chalet.id)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.detail) {
          detailCache.set(chalet.id, json.detail);
          setDetail(json.detail);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.error('[CottageQuickViewModal]', err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [chalet.id]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setPhotoIdx((prev) => (prev + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, photos.length]);

  const { primaryAmenities, otherAmenities } = useMemo(() => {
    const raw = detail?.amenities ?? [];
    const primary: string[] = [];
    const primarySeen = new Set<string>();
    for (const p of PRIMARY_AMENITIES) {
      if (raw.some((a) => p.pattern.test(a))) {
        const label = isFr ? p.fr : p.en;
        if (!primarySeen.has(label.toLowerCase())) {
          primarySeen.add(label.toLowerCase());
          primary.push(label);
        }
      }
    }
    const others: string[] = [];
    const otherSeen = new Set<string>();
    for (const item of raw) {
      if (PRIMARY_AMENITIES.some((p) => p.pattern.test(item))) continue;
      const label = capitalizeLabel(item);
      const key = label.toLowerCase();
      if (!label || otherSeen.has(key)) continue;
      otherSeen.add(key);
      others.push(label);
    }
    return { primaryAmenities: primary, otherAmenities: others };
  }, [detail?.amenities, isFr]);

  const guests = detail?.sleeps || chalet.guests || 0;
  const beds = detail?.bedrooms || chalet.beds || 0;
  const baths = detail?.bathrooms || chalet.baths || 0;
  const sqm = detail?.sqm || 0;
  const checkIn = detail?.check_in_time;
  const checkOut = detail?.check_out_time;

  const starCount = Math.min(5, Math.max(0, Math.round(chalet.rating || 0)));
  const totalAmenities = primaryAmenities.length + otherAmenities.length;
  const maxOtherInitial = Math.max(0, 12 - primaryAmenities.length);
  const visibleOthers = showAllAmenities ? otherAmenities : otherAmenities.slice(0, maxOtherInitial);
  const hiddenCount = otherAmenities.length - visibleOthers.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#191e3b]/60 backdrop-blur-xs sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={chalet.name}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] bg-slate-100 shrink-0 overflow-hidden">
          {photos[photoIdx] && (
            <img
              src={photos[photoIdx]}
              alt={chalet.name}
              className="w-full h-full object-cover"
            />
          )}

          {chalet.badge && (
            <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-[#191e3b] text-xs font-semibold shadow-sm">
              {chalet.badge}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur flex items-center justify-center text-[#191e3b] hover:bg-white shadow-sm transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length)}
                aria-label={isFr ? 'Photo précédente' : 'Previous photo'}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#191e3b] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPhotoIdx((prev) => (prev + 1) % photos.length)}
                aria-label={isFr ? 'Photo suivante' : 'Next photo'}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#191e3b] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-[#191e3b]/75 text-white text-[11px] font-medium tabular-nums">
                {photoIdx + 1} / {photos.length}
              </div>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    aria-label={`Photo ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === photoIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          <div>
            <h2
              className="text-lg sm:text-xl font-bold text-[#191e3b] leading-snug"
              style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
            >
              {chalet.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2">
              {chalet.location && (
                <div className="flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{chalet.location}</span>
                </div>
              )}
              {chalet.rating > 0 && (
                <div className="flex items-center gap-1">
                  <div className="flex items-center gap-0.5">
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
                  </div>
                  <span className="text-xs font-semibold text-[#191e3b] ml-0.5">{chalet.rating.toFixed(1)}</span>
                  {chalet.reviews && chalet.reviews > 0 && (
                    <span className="text-xs text-slate-400">
                      ({chalet.reviews} {isFr ? 'avis' : 'reviews'})
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {(guests > 0 || beds > 0 || baths > 0 || sqm > 0 || checkIn || checkOut) && (
            <div className="flex flex-wrap gap-2">
              {guests > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#191e3b]">
                  <Users className="w-3.5 h-3.5 text-[#0f51ec]" />
                  {guests} {isFr ? (guests > 1 ? 'voyageurs' : 'voyageur') : (guests > 1 ? 'guests' : 'guest')}
                </span>
              )}
              {beds > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#191e3b]">
                  <BedDouble className="w-3.5 h-3.5 text-[#0f51ec]" />
                  {beds} {isFr ? (beds > 1 ? 'chambres' : 'chambre') : (beds > 1 ? 'bedrooms' : 'bedroom')}
                </span>
              )}
              {baths > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#191e3b]">
                  <Bath className="w-3.5 h-3.5 text-[#0f51ec]" />
                  {baths} {isFr ? (baths > 1 ? 'salles de bain' : 'salle de bain') : (baths > 1 ? 'baths' : 'bath')}
                </span>
              )}
              {sqm > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#191e3b]">
                  <Maximize2 className="w-3.5 h-3.5 text-[#0f51ec]" />
                  {sqm} m²
                </span>
              )}
              {(checkIn || checkOut) && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#191e3b]">
                  <Clock className="w-3.5 h-3.5 text-[#0f51ec]" />
                  {[
                    checkIn ? `${isFr ? 'Arrivée' : 'Check-in'} ${checkIn}` : null,
                    checkOut ? `${isFr ? 'Départ' : 'Check-out'} ${checkOut}` : null,
                  ].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          )}

          {loading ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {isFr ? 'Équipements' : 'Amenities'}
              </p>
              <div className="flex flex-wrap gap-2">
                {[84, 72, 96, 68, 88, 76].map((w, i) => (
                  <span
                    key={i}
                    className="h-7 rounded-full bg-slate-100 animate-pulse"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            </div>
          ) : (
            totalAmenities > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  {isFr ? 'Équipements' : 'Amenities'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {primaryAmenities.map((item) => (
                    <span
                      key={`p-${item}`}
                      className="px-3 py-1 rounded-full bg-blue-50 text-[#0f51ec] border border-blue-100 text-xs font-semibold"
                    >
                      {item}
                    </span>
                  ))}
                  {visibleOthers.map((item) => (
                    <span
                      key={`o-${item}`}
                      className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium"
                    >
                      {item}
                    </span>
                  ))}
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllAmenities(true)}
                      className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#0f51ec] hover:border-[#0f51ec] transition-colors cursor-pointer"
                    >
                      +{hiddenCount} {isFr ? 'autres' : 'more'}
                    </button>
                  )}
                </div>
              </div>
            )
          )}

          {detail && detail.excluded_amenities.length > 0 && (
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-500">
                {isFr ? 'Non inclus : ' : 'Not included: '}
              </span>
              {detail.excluded_amenities.slice(0, 5).map(capitalizeLabel).join(' · ')}
            </p>
          )}

          {detail?.description && (
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {detail.description}
            </p>
          )}
        </div>

        <div className="border-t border-slate-100 px-5 sm:px-6 py-4 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {chalet.price > 0 ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl font-bold text-[#191e3b]">${chalet.price}</span>
                <span className="text-xs text-slate-500">{isFr ? '/ nuit' : '/ night'}</span>
                {detail?.price_before_taxes && detail.price_before_taxes > 0 && detail.price_before_taxes !== chalet.price && (
                  <span className="text-[11px] text-slate-400">
                    ({isFr ? `Hors taxes : $${detail.price_before_taxes}` : `Before taxes: $${detail.price_before_taxes}`})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#191e3b]">
                {isFr ? 'Tarifs en direct' : 'Live rates'}
              </span>
            )}
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isFr ? 'Réservation sécurisée sur VRBO / Expedia' : 'Secure booking via VRBO / Expedia'}
            </p>
          </div>

          <a
            href={chalet.vrboUrl}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0f51ec] hover:bg-[#0d44c9] text-white text-sm font-semibold transition-colors shrink-0"
          >
            {isFr ? 'Vérifier les disponibilités' : 'Check Availability'}
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
