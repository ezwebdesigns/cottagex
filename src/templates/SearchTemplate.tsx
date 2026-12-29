'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Home as HomeIcon, Sailboat, Bath, Users, Gem, PawPrint, Heart, Trees, TreePine, Umbrella, Building2, Snowflake, Waves, Footprints, Mountain, Kayak, ChevronLeft, ChevronRight } from 'lucide-react';
import PropertyCard, { type Chalet } from '@/components/cottagex/PropertyCard';
import CottageQuickViewModal from '@/components/cottagex/CottageQuickViewModal';
import CTASection from '@/components/cottagex/CTASection';
import SearchFaq from '@/components/cottagex/SearchFaq';
import SearchFilters from '@/components/cottagex/SearchFilters';
import MapSection from '@/components/cottagex/MapSection';
import SearchInspirations from '@/components/cottagex/SearchInspirations';
import CategoryScroller from '@/components/cottagex/CategoryScroller';
import SmartLink from '@/components/cottagex/SmartLink';
import { BreadcrumbSchema, ItemListSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import { formatCottageLocation } from '@/lib/cottage-location';

const categoryIconMap: Record<string, React.ElementType> = {
  lakefront: Kayak, 'hot-tub': Bath, family: Users, luxury: Gem,
  'pet-friendly': PawPrint, mountain: Mountain, romantic: Heart, 'log-cabin': HomeIcon,
  countryside: Trees, secluded: TreePine, beach: Umbrella, resort: Building2,
  skiing: Snowflake, pools: Waves, hiking: Footprints,
  coastal: Sailboat, waterfront: Kayak,
};

const CATEGORY_IDS = new Set(['lakefront', 'hot-tub', 'family', 'luxury', 'pet-friendly', 'mountain', 'romantic', 'log-cabin', 'countryside', 'secluded', 'beach', 'resort', 'skiing', 'pools', 'hiking', 'coastal', 'waterfront']);

const PROVINCE_SLUGS = new Set([
  'ontario', 'quebec', 'alberta', 'british-columbia', 'nova-scotia',
  'new-brunswick', 'manitoba', 'saskatchewan', 'pei', 'newfoundland',
]);

const PROVINCE_NAMES: Record<string, string> = {
  ontario: 'Ontario',
  quebec: 'Quebec',
  alberta: 'Alberta',
  'british-columbia': 'British Columbia',
  'new-brunswick': 'New Brunswick',
  'nova-scotia': 'Nova Scotia',
  manitoba: 'Manitoba',
  saskatchewan: 'Saskatchewan',
  pei: 'Prince Edward Island',
  'prince-edward-island': 'Prince Edward Island',
  newfoundland: 'Newfoundland and Labrador',
};

const PROVINCE_NAMES_FR: Record<string, string> = {
  ontario: 'Ontario',
  quebec: 'Québec',
  alberta: 'Alberta',
  'british-columbia': 'Colombie-Britannique',
  'new-brunswick': 'Nouveau-Brunswick',
  'nova-scotia': 'Nouvelle-Écosse',
  manitoba: 'Manitoba',
  saskatchewan: 'Saskatchewan',
  pei: 'Île-du-Prince-Édouard',
  'prince-edward-island': 'Île-du-Prince-Édouard',
  newfoundland: 'Terre-Neuve-et-Labrador',
};

const CATEGORY_LABELS_FR: Record<string, string> = {
  lakefront: "au bord d'un lac",
  'hot-tub': 'avec spa',
  family: 'familiaux',
  luxury: 'de luxe',
  'pet-friendly': 'acceptant les animaux',
  mountain: 'en montagne',
  romantic: 'romantiques',
  'log-cabin': 'en bois rond',
  countryside: 'à la campagne',
  secluded: 'isolés',
  beach: 'près de la plage',
  resort: 'en centre de villégiature',
  skiing: 'de ski',
  pools: 'avec piscine',
  hiking: 'de randonnée',
  coastal: 'côtiers',
  waterfront: "au bord de l'eau",
};

const DESTINATION_LABELS: Record<string, string> = {
  'mont-tremblant': 'Mont-Tremblant',
  'ste-adele': 'Ste-Adèle',
  'saint-sauveur': 'Saint-Sauveur',
  'saguenay-lac-st-jean': 'Saguenay–Lac-Saint-Jean',
  'eastern-townships': 'Eastern Townships',
  'pei-north-shore': 'PEI North Shore',
  'pei-points-east': 'PEI Points East',
  'victoria-pei': 'Victoria (PEI)',
  'south-shore-ns': 'South Shore (NS)',
  'yarmouth-ns': 'Yarmouth (NS)',
  'moncton-nb': 'Moncton (NB)',
  'sussex-nb': 'Sussex (NB)',
  'gull-lake-ab': 'Gull Lake (AB)',
  'st-andrews': 'St. Andrews',
};

const ACRONYMS = new Set(['pei', 'ns', 'nb', 'ab', 'bc']);

function formatDestinationSlug(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (DESTINATION_LABELS[key]) return DESTINATION_LABELS[key];
  return key
    .split('-')
    .filter(Boolean)
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function toSlugKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}

function buildPageList(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

interface Cottage {
  id: number | string;
  slug?: string | null;
  name: string;
  city?: string | null;
  province: string;
  price_cad: number | null;
  rating: number | null;
  reviews: number | null;
  type: string | null;
  thumbnail: string | null;
  photos: string[];
  affiliate_url: string | null;
  google_link: string | null;
  source: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sleeps: number | null;
  lat?: number | null;
  lng?: number | null;
}

interface Category {
  id: string;
  label: string;
  icon?: string;
  link: string;
}

type SearchFacets = {
  total: number;
  priceCeil: number;
  provinces: { name: string; count: number }[];
  cities: { slug: string; count: number }[];
};

type SearchTemplateProps = {
  locale: string;
  slug: string;
  hero?: Record<string, unknown>;
  searchResults?: Record<string, unknown>;
  searchCTA?: Record<string, unknown>;
  searchFaq?: Record<string, unknown>;
  faqLocation?: string;
  faqProvince?: string;
  searchInspirations?: Record<string, unknown>;
  cottages?: Cottage[];
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  facets?: SearchFacets;
  activeProvince?: string;
  activeCity?: string;
  activeMaxPrice?: number | null;
  activeMinBedrooms?: number | null;
  categories?: Category[];
};

export default function SearchTemplate({
  locale,
  slug,
  hero,
  searchResults,
  searchCTA,
  searchFaq,
  faqLocation,
  faqProvince,
  searchInspirations,
  cottages = [],
  totalCount,
  currentPage = 1,
  pageSize = 24,
  facets,
  activeProvince = 'all',
  activeCity = 'all',
  activeMaxPrice = null,
  activeMinBedrooms = null,
  categories,
}: SearchTemplateProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [quickViewChalet, setQuickViewChalet] = useState<Chalet | null>(null);

  const segments = slug.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1] || '';
  const fallbackName = lastSegment.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const locName = fallbackName || (segments.length === 0 ? 'Search' : '');

  const activeCategory = CATEGORY_IDS.has(lastSegment) ? lastSegment : null;
  const categoryLabel = activeCategory
    ? categories?.find((c: Category) => c.id === activeCategory)?.label || fallbackName
    : null;

  const isProvincePage = segments.some(seg => PROVINCE_SLUGS.has(seg));

  const isFr = locale === 'fr';
  const provinceSeg = segments.find(seg => PROVINCE_SLUGS.has(seg));
  const locationSegs = segments.filter(seg => !CATEGORY_IDS.has(seg) && seg !== 'all' && seg !== 'canada');
  const provinceLabelMap = isFr ? PROVINCE_NAMES_FR : PROVINCE_NAMES;
  const normalizedActiveProvince = activeProvince !== 'all' ? toSlugKey(activeProvince) : 'all';

  let dynamicLocationLabel = 'Canada';
  if (isProvincePage && activeCity !== 'all') {
    dynamicLocationLabel = formatDestinationSlug(activeCity);
  } else if (isProvincePage && provinceSeg) {
    dynamicLocationLabel = provinceLabelMap[provinceSeg] || formatDestinationSlug(provinceSeg);
  } else if (normalizedActiveProvince !== 'all') {
    dynamicLocationLabel = provinceLabelMap[normalizedActiveProvince] || formatDestinationSlug(normalizedActiveProvince);
  } else if (locationSegs.length > 0) {
    dynamicLocationLabel = formatDestinationSlug(locationSegs.join('-'));
  }

  const heroTitle = activeCategory && locationSegs.length > 0
    ? (isFr
      ? `Chalets ${CATEGORY_LABELS_FR[activeCategory] || categoryLabel} — ${dynamicLocationLabel}`
      : `${categoryLabel || fallbackName} Cottages in ${dynamicLocationLabel}`)
    : activeCategory
      ? (isFr
        ? `Chalets ${CATEGORY_LABELS_FR[activeCategory] || categoryLabel} au Canada`
        : `${categoryLabel || fallbackName} Cottages in Canada`)
      : locationSegs.length > 0
        ? (isFr
          ? `Chalets à louer — ${dynamicLocationLabel}`
          : `Cottages in ${dynamicLocationLabel}`)
        : ((hero?.title as string) || (isFr ? 'Recherche de chalets au Canada' : 'Search Canadian Cottages'));
  const heroSubtitle = (hero?.subtitle as string) || '';

  const basePath = `/${locale}/search${slug ? `/${slug}` : ''}`;

  const navigateWithParams = (
    patch: {
      province?: string;
      city?: string;
      maxPrice?: number | null;
      bedrooms?: number | null;
      page?: number;
    },
    scrollTop = false,
  ) => {
    const nextProvince = patch.province !== undefined ? patch.province : activeProvince;
    const nextCity = patch.city !== undefined ? patch.city : activeCity;
    const nextMaxPrice = patch.maxPrice !== undefined ? patch.maxPrice : activeMaxPrice;
    const nextBedrooms = patch.bedrooms !== undefined ? patch.bedrooms : activeMinBedrooms;
    const nextPage = patch.page !== undefined ? patch.page : 1;

    const qs = new URLSearchParams();
    if (!isProvincePage && nextProvince && nextProvince !== 'all') {
      qs.set('province', nextProvince);
    }
    if (isProvincePage && nextCity && nextCity !== 'all') {
      qs.set('city', nextCity);
    }
    if (nextMaxPrice != null && nextMaxPrice > 0) {
      qs.set('maxPrice', String(nextMaxPrice));
    }
    if (nextBedrooms != null && nextBedrooms > 0) {
      qs.set('bedrooms', String(nextBedrooms));
    }
    if (nextPage > 1) {
      qs.set('page', String(nextPage));
    }

    const q = qs.toString();
    const targetUrl = q ? `${basePath}?${q}` : basePath;
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
    if (scrollTop && typeof document !== 'undefined') {
      document.getElementById('search-results-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resultCards = useMemo(() => {
    return (cottages || []).map(c => ({
      id: String(c.id),
      name: c.name,
      location: formatCottageLocation(c.city, c.province),
      province: c.province || '',
      price: c.price_cad || 0,
      rating: c.rating || 0,
      reviews: c.reviews || 0,
      badge: c.type || 'Featured',
      image: c.thumbnail || (Array.isArray(c.photos) && c.photos[0]) || 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=800&q=80',
      description: '',
      vrboUrl: c.affiliate_url || c.google_link || '#',
      source: c.source || undefined,
      beds: c.bedrooms || 0,
      baths: c.bathrooms || 0,
      guests: c.sleeps || 0,
      lat: c.lat ?? null,
      lng: c.lng ?? null,
    }));
  }, [cottages]);

  const effectiveTotal = totalCount ?? resultCards.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = startIdx + resultCards.length;
  const pageButtons = buildPageList(safePage, totalPages);

  const facetProvinces = facets?.provinces ?? [];
  const facetCities = facets?.cities ?? [];
  const facetTotal = facets?.total ?? effectiveTotal;
  const priceCeil = facets?.priceCeil ?? 1000;

  const showProvinceDropdown = !isProvincePage && facetProvinces.length > 1;
  const showCityDropdown = isProvincePage && facetCities.length > 1;

  const filtersActive =
    activeMaxPrice != null ||
    activeMinBedrooms != null ||
    normalizedActiveProvince !== 'all' ||
    activeCity !== 'all';

  const searchPath = slug ? `/${locale}/search/${slug}` : `/${locale}/search`;

  const dynamicSubtitle = effectiveTotal === 0
    ? (isFr ? `0 chalet : ${dynamicLocationLabel}` : `0 cottages : ${dynamicLocationLabel}`)
    : effectiveTotal === 1
      ? (isFr ? `1 chalet : ${dynamicLocationLabel}` : `1 cottage : ${dynamicLocationLabel}`)
      : (isFr ? `Plus de ${effectiveTotal} chalets : ${dynamicLocationLabel}` : `Over ${effectiveTotal} cottages : ${dynamicLocationLabel}`);

  const destinationSelect = showProvinceDropdown ? {
    value: normalizedActiveProvince,
    ariaLabel: isFr ? 'Trier par province' : 'Sort by province',
    onChange: (val: string) => navigateWithParams({ province: val, page: 1 }),
    allLabel: isFr ? `Toutes les provinces (${facetTotal})` : `All Provinces (${facetTotal})`,
    options: facetProvinces.map((p) => {
      const key = toSlugKey(p.name);
      return { value: key, label: `${provinceLabelMap[key] || p.name} (${p.count})` };
    }),
  } : showCityDropdown ? {
    value: activeCity,
    ariaLabel: isFr ? 'Trier par ville' : 'Sort by city',
    onChange: (val: string) => navigateWithParams({ city: val, page: 1 }),
    allLabel: isFr ? `Toutes les villes (${facetTotal})` : `All Cities (${facetTotal})`,
    options: facetCities.map((c) => ({
      value: c.slug,
      label: `${formatDestinationSlug(c.slug)} (${c.count})`,
    })),
  } : null;

  const mobileDestinationSelect = destinationSelect ? (
    <select
      value={destinationSelect.value}
      disabled={isPending}
      onChange={(e) => destinationSelect.onChange(e.target.value)}
      aria-label={destinationSelect.ariaLabel}
      className="sm:hidden shrink-0 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec] disabled:opacity-60 whitespace-nowrap"
    >
      <option value="all">{destinationSelect.allLabel}</option>
      {destinationSelect.options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  ) : null;

  return (
    <div className="min-h-screen bg-white">
      <BreadcrumbSchema items={[
        { name: isFr ? 'Accueil' : 'Home', url: `/${locale}` },
        { name: activeCategory || locationSegs.length > 0 ? heroTitle : (isFr ? 'Recherche' : 'Search'), url: searchPath },
      ]} />

      {(cottages || []).length > 0 && (
        <ItemListSchema
          url={`https://chaletexpress.com${searchPath}`}
          items={(cottages || []).slice(0, 24).map((c) => ({
            name: c.name,
            image: c.thumbnail || (Array.isArray(c.photos) && c.photos[0]) || undefined,
            url: c.affiliate_url || c.google_link || undefined,
            price: c.price_cad ?? undefined,
            rating: c.rating ?? undefined,
            reviews: c.reviews ?? undefined,
          }))}
        />
      )}
      {Array.isArray((searchFaq as any)?.items) && (searchFaq as any).items.length > 0 && (
        <FAQPageSchema
          items={(searchFaq as any).items.map((item: any) => ({
            question: String(item.q || '')
              .replace(/\{location\}/g, faqLocation || '')
              .replace(/\{province\}/g, faqProvince || ''),
            answer: String(item.a || '')
              .replace(/\{location\}/g, faqLocation || '')
              .replace(/\{province\}/g, faqProvince || ''),
          }))}
        />
      )}

      <section className="pt-6 pb-4 sm:py-12 px-4 sm:px-6 lg:px-8 bg-white text-center">
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#191e3b]" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>{heroTitle}</h1>
        {heroSubtitle && <p className="text-base sm:text-lg text-slate-500 mt-2 max-w-2xl mx-auto">{heroSubtitle}</p>}
      </section>

      {categories && categories.length > 0 && (
        <section className="pb-2 sm:pb-6 px-4 sm:px-6 lg:px-8 bg-white">
          <CategoryScroller variant="light" className="flex justify-center gap-4 sm:gap-5 lg:gap-7 overflow-x-auto [&::-webkit-scrollbar]:hidden pb-1" style={{ scrollbarWidth: 'none' }}>
            {categories.map((cat: Category) => {
              const Icon = categoryIconMap[cat.id] || Mountain;
              return (
                <SmartLink key={cat.id} href={cat.link} className="flex flex-col items-center gap-1.5 flex-shrink-0 group min-w-[56px] sm:min-w-[64px]">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border border-[#0f51ec] bg-[#0f51ec] group-hover:bg-white group-hover:border-slate-200 flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5 text-white group-hover:text-slate-400 transition-colors" strokeWidth={1.5} />
                  </div>
                  <span className="text-[10px] sm:text-xs font-medium text-[#191e3b] group-hover:text-slate-500 transition-colors text-center whitespace-nowrap">
                    {cat.label}
                  </span>
                </SmartLink>
              );
            })}
          </CategoryScroller>
        </section>
      )}

      <section id="search-results-section" className="pt-3 pb-10 sm:pt-8 sm:pb-14 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3 sm:mb-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191e3b]" style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}>
              {effectiveTotal > 0
                ? ((searchResults?.title as string) || (isFr
                  ? `${effectiveTotal} résultat${effectiveTotal > 1 ? 's' : ''} trouvé${effectiveTotal > 1 ? 's' : ''}`
                  : `${effectiveTotal} result${effectiveTotal > 1 ? 's' : ''} found`))
                : (isFr ? 'Aucun résultat' : 'No results found')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">{dynamicSubtitle}</p>
          </div>

          {destinationSelect && (
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">
                {isFr ? 'Trier par destination' : 'Sort by Destination'}
              </span>
              <select
                value={destinationSelect.value}
                disabled={isPending}
                onChange={(e) => destinationSelect.onChange(e.target.value)}
                aria-label={destinationSelect.ariaLabel}
                className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec] disabled:opacity-60"
              >
                <option value="all">{destinationSelect.allLabel}</option>
                {destinationSelect.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mb-4 sm:mb-7">
          <SearchFilters
            locale={locale}
            priceCeil={priceCeil}
            filters={{ maxPrice: activeMaxPrice, minBedrooms: activeMinBedrooms }}
            disabled={isPending}
            leadingSlot={mobileDestinationSelect}
            onChange={(next) => navigateWithParams({
              maxPrice: next.maxPrice,
              bedrooms: next.minBedrooms,
              page: 1,
            })}
            onReset={() => navigateWithParams({
              province: 'all',
              city: 'all',
              maxPrice: null,
              bedrooms: null,
              page: 1,
            })}
            isActive={filtersActive}
          />
        </div>

        <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 transition-opacity ${isPending ? 'opacity-60' : ''}`}>
          {resultCards.map((chalet) => (
            <PropertyCard
              key={chalet.id}
              chalet={chalet}
              categoryBadge={categoryLabel || undefined}
              withSchema={false}
              onQuickView={setQuickViewChalet}
            />
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-slate-500">
              {resultCards.length > 0
                ? (isFr
                  ? `Affichage ${startIdx + 1}–${endIdx} sur ${effectiveTotal} chalets`
                  : `Showing ${startIdx + 1}–${endIdx} of ${effectiveTotal} cottages`)
                : (isFr ? 'Aucun chalet sur cette page' : 'No cottages on this page')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => navigateWithParams({ page: safePage - 1 }, true)}
                disabled={safePage <= 1 || isPending}
                aria-label={isFr ? 'Page précédente' : 'Previous page'}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-[#191e3b] hover:border-[#0f51ec] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {pageButtons.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-1.5 text-sm text-slate-400 select-none">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    disabled={isPending}
                    onClick={() => navigateWithParams({ page: item }, true)}
                    className={`w-9 h-9 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      item === safePage
                        ? 'bg-[#0f51ec] text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-[#191e3b] hover:border-[#0f51ec]'
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                onClick={() => navigateWithParams({ page: safePage + 1 }, true)}
                disabled={safePage >= totalPages || isPending}
                aria-label={isFr ? 'Page suivante' : 'Next page'}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-[#191e3b] hover:border-[#0f51ec] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        <MapSection chalets={resultCards} locale={locale} />
      </section>

      <CTASection
        locale={locale}
        title={searchCTA?.title as string | undefined}
        description={searchCTA?.description as string | undefined}
        buttonText={searchCTA?.buttonText as string | undefined}
        buttonLink={searchCTA?.buttonLink as string | undefined}
        image={searchCTA?.image as string | undefined}
        imageAlt={searchCTA?.imageAlt as string | undefined}
        fullWidth
      />

      <SearchFaq data={searchFaq as any} location={faqLocation} province={faqProvince} locale={locale} />

      <SearchInspirations data={searchInspirations as any} locale={locale} />

      {quickViewChalet && (
        <CottageQuickViewModal
          chalet={quickViewChalet}
          locale={locale}
          onClose={() => setQuickViewChalet(null)}
        />
      )}

    </div>
  );
}
