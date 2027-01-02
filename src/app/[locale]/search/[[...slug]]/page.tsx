import type { Metadata } from "next";
import { locales } from '@/i18n/routing';
import { getAllSettings } from '@/lib/cached-settings';
import SearchTemplate from '@/templates/SearchTemplate';

export const revalidate = 86400;
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PROVINCE_SLUGS = new Set([
  'ontario', 'quebec', 'alberta', 'british-columbia', 'nova-scotia',
  'new-brunswick', 'manitoba', 'saskatchewan', 'pei', 'newfoundland',
]);

const CATEGORY_IDS = new Set(['lakefront', 'hot-tub', 'family', 'luxury', 'pet-friendly', 'mountain', 'romantic', 'log-cabin', 'countryside', 'secluded', 'beach', 'resort', 'skiing', 'pools', 'hiking', 'coastal', 'waterfront']);

function firstParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

function parseSlug(segments: string[] | undefined): { locationSlug: string | null; querySlug: string | null } {
  if (!segments || segments.length === 0) {
    return { locationSlug: null, querySlug: null };
  }
  if (segments.length === 1) {
    const seg = segments[0];
    if (CATEGORY_IDS.has(seg) || seg === 'all') {
      return { locationSlug: null, querySlug: seg };
    }
    return { locationSlug: seg, querySlug: null };
  }
  const locationSlug = segments.slice(0, -1).join('-');
  const querySlug = segments[segments.length - 1];
  if (locationSlug === 'all') {
    return { locationSlug: null, querySlug };
  }
  return { locationSlug, querySlug };
}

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

function formatTitle(slug: string | null): string {
  if (!slug) return 'Search';
  if (slug === 'pet-friendly') return 'Pet Friendly';
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export async function generateStaticParams() {
  return locales.flatMap(locale => [{ locale, slug: undefined }]);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  const { locationSlug, querySlug } = parseSlug(slug);
  const query = formatTitle(querySlug);
  const location = formatTitle(locationSlug);

  const hasFilterParams = Boolean(
    firstParam(sp.province).trim() ||
    firstParam(sp.city).trim() ||
    firstParam(sp.maxPrice).trim() ||
    firstParam(sp.bedrooms).trim(),
  );
  const rawPage = parseInt(firstParam(sp.page) || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 1 ? rawPage : 1;

  const hasQuery = !!querySlug;
  const hasLocation = !!locationSlug;

  // FR templates are hand-written (slugs stay EN; DeepL can't translate
  // dynamic URL segments at runtime).
  const isFr = locale === 'fr';
  const queryFr = querySlug ? (CATEGORY_LABELS_FR[querySlug] || query) : '';
  const locFr = locationSlug ? (PROVINCE_NAMES_FR[locationSlug] || location) : '';
  const baseTitle = isFr
    ? hasQuery && hasLocation
      ? `Chalets à louer ${queryFr} — ${locFr} (2026)`
      : hasQuery
        ? `Chalets à louer ${queryFr} au Canada (2026)`
        : hasLocation
          ? `Chalets à louer — ${locFr} (2026)`
          : 'Recherche de chalets à louer au Canada (2026)'
    : hasQuery && hasLocation
      ? `${query} Cottage Rentals in ${location} (2026)`
      : hasQuery
        ? `${query} Cottage Rentals in Canada (2026) — Verified Cabins`
        : hasLocation
          ? `Cottage Rentals in ${location} (2026) — Verified Cabins`
          : 'Search Canadian Cottage Rentals (2026) — Lake Houses & Cabins';
  const title = page > 1 && !hasFilterParams ? `${baseTitle} — Page ${page}` : baseTitle;
  const description = isFr
    ? hasQuery && hasLocation
      ? `Trouvez des chalets ${queryFr} à louer — ${locFr}. Comparez les locations de vacances au Canada et réservez en toute sécurité sur VRBO et Expedia.`
      : hasQuery
        ? `Découvrez les meilleurs chalets ${queryFr} à louer au Canada. Comparez les prix, avis et disponibilités sur VRBO et Expedia.`
        : hasLocation
          ? `Comparez les chalets à louer — ${locFr}. Maisons au bord de l'eau, chalets avec spa et cabanes en nature avec réservation sécurisée VRBO.`
          : "Recherchez et comparez des locations de chalets partout au Canada. Maisons au bord d'un lac, chalets de montagne et cabanes en pleine nature."
    : hasQuery && hasLocation
      ? `Find ${query.toLowerCase()} cottage rentals in ${location}. Compare top-rated vacation cabins and book securely on VRBO and Expedia.`
      : hasQuery
        ? `Browse verified ${query.toLowerCase()} cottage rentals across Canada. Compare ratings, prices, and book securely on VRBO and Expedia.`
        : hasLocation
          ? `Browse cottage rentals in ${location}. Compare lake houses, hot tub cabins, and wilderness retreats with secure VRBO booking.`
          : 'Search and discover verified cottage rentals across Canada. Compare lake houses, mountain lodges, and wilderness cabins.';

  const path = slug ? slug.join('/') : '';
  const canonical = `https://chaletexpress.com/${locale}/search${path ? '/' + path : ''}`;

  let hasResults = true;
  let probe: any[] = [];
  try {
    const { getCottages } = await import('@/lib/cottages');
    const loc = locationSlug === 'canada' ? null : locationSlug;
    const probeCats = querySlug && querySlug !== 'all' ? [querySlug] : [];
    if (loc && PROVINCE_SLUGS.has(loc)) {
      probe = await getCottages({ province: loc, limit: 1, categories: probeCats });
    } else if (loc) {
      probe = await getCottages({ slug: loc, limit: 1, categories: probeCats });
    } else {
      probe = await getCottages({ limit: 1, categories: probeCats });
    }
    hasResults = probe.length > 0;
  } catch {
    hasResults = true;
  }
  const probeRow = probe[0] as any;
  const probeImage = probeRow
    ? (probeRow.thumbnail || (Array.isArray(probeRow.photos) && probeRow.photos[0]) || null)
    : null;

  return {
    title,
    description,
    robots: (!hasResults || hasFilterParams || page > 1) ? { index: false, follow: true } : { index: true, follow: true },
    alternates: {
      canonical,
      languages: {
        'en': `https://chaletexpress.com/en/search${path ? '/' + path : ''}`,
        'fr': `https://chaletexpress.com/fr/search${path ? '/' + path : ''}`,
        'x-default': `https://chaletexpress.com/en/search${path ? '/' + path : ''}`,
      },
    },
    openGraph: {
      title,
      description,
      locale: locale === 'fr' ? 'fr_CA' : 'en_CA',
      images: [{
        url: probeImage || 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&q=80&w=1200',
        width: 1200,
        height: 630,
      }],
    },
  };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  const { locationSlug, querySlug } = parseSlug(slug);

  const location = locationSlug === 'canada' ? null : locationSlug;
  const isProvinceRoute = !!(location && PROVINCE_SLUGS.has(location));

  const rawPage = parseInt(firstParam(sp.page) || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const selectedProvince = !isProvinceRoute ? firstParam(sp.province).trim() || null : null;
  const selectedCity = isProvinceRoute ? firstParam(sp.city).trim() || null : null;

  const rawMaxPrice = parseInt(firstParam(sp.maxPrice) || '', 10);
  const maxPrice = Number.isFinite(rawMaxPrice) && rawMaxPrice >= 100 ? rawMaxPrice : null;

  const rawBedrooms = parseInt(firstParam(sp.bedrooms) || '', 10);
  const minBedrooms = Number.isFinite(rawBedrooms) && rawBedrooms >= 1 && rawBedrooms <= 10 ? rawBedrooms : null;

  let allSettings: Record<string, any> = {};
  try {
    allSettings = await getAllSettings(locale);
  } catch (e) {
    console.error('Failed to fetch search settings', e);
  }
  const searchResults = allSettings.search_results ?? null;
  const sort = searchResults?.sort === 'rating' ? 'rating' : 'newest';

  const cats = querySlug && querySlug !== 'all' ? [querySlug] : [];
  const effectiveProvince = isProvinceRoute ? location : selectedProvince;
  const effectiveSlug = isProvinceRoute ? selectedCity : (location && !isProvinceRoute ? location : null);

  let pageResult: { cottages: any[]; total: number; page: number; pageSize: number } = {
    cottages: [],
    total: 0,
    page,
    pageSize: 24,
  };
  let facets: {
    total: number;
    priceCeil: number;
    provinces: { name: string; count: number }[];
    cities: { slug: string; count: number }[];
  } = {
    total: 0,
    priceCeil: 1000,
    provinces: [],
    cities: [],
  };

  try {
    const { getSearchCottagesPage, getSearchFacets } = await import('@/lib/cottages');
    [pageResult, facets] = await Promise.all([
      getSearchCottagesPage({
        province: effectiveProvince,
        slug: effectiveSlug,
        categories: cats,
        sort,
        maxPrice,
        minBedrooms,
        page,
        pageSize: 24,
      }),
      getSearchFacets({
        province: isProvinceRoute ? location : null,
        slug: !isProvinceRoute ? location : null,
        categories: cats,
        isProvincePage: isProvinceRoute,
      }),
    ]);
  } catch (e) {
    console.error('Failed to fetch paginated search data', slug, e);
  }

  const hero = allSettings.search_hero ?? null;
  const raw: any[] = allSettings.search_categories?.items ?? [];
  const categories = raw.map((item: any) => ({
    id: item.id,
    label: locale === 'fr' ? item.labelFr : item.labelEn,
    link: item.link || `/${locale}/search/${item.id}`,
  }));

  const searchCTA = allSettings.search_cta ?? null;
  const searchInspirations = allSettings.search_inspirations ?? null;
  const searchFaq: any = allSettings.search_faq ?? null;
  const slugStr = slug ? slug.join('/') : '';

  const faqRawLocation = locationSlug || (querySlug && !CATEGORY_IDS.has(querySlug) && querySlug !== 'canada' ? querySlug : null);
  const faqLocation = faqRawLocation ? formatTitle(faqRawLocation) : 'Canada';
  const faqProvince = faqRawLocation ? PROVINCE_NAMES[faqRawLocation] || PROVINCE_NAMES[pageResult.cottages[0]?.province] || '' : '';

  return (
    <SearchTemplate
      locale={locale}
      slug={slugStr}
      hero={hero}
      searchResults={searchResults}
      searchCTA={searchCTA}
      searchInspirations={searchInspirations}
      searchFaq={searchFaq}
      faqLocation={faqLocation}
      faqProvince={faqProvince}
      cottages={pageResult.cottages}
      totalCount={pageResult.total}
      currentPage={pageResult.page}
      pageSize={pageResult.pageSize}
      facets={facets}
      activeProvince={selectedProvince || 'all'}
      activeCity={selectedCity || 'all'}
      activeMaxPrice={maxPrice}
      activeMinBedrooms={minBedrooms}
      categories={categories}
    />
  );
}
