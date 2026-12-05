import type { Metadata } from "next";
import { db } from '@/lib/db';
import { pages } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { getCached } from '@/lib/cache';
import { locales } from '@/i18n/routing';
import LocationTemplate from '@/templates/LocationTemplate';

export const revalidate = 3600;
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; slug: string }> };

const PROVINCE_SLUGS = new Set([
  'ontario', 'quebec', 'alberta', 'british-columbia', 'nova-scotia',
  'new-brunswick', 'manitoba', 'saskatchewan', 'pei', 'newfoundland',
]);

const SHORTCODE_REGEX = /\[([a-z0-9-]+),\s*([a-z0-9-]+)(?:,\s*([a-z0-9-]+))?(?:,\s*(\d+))?\]/;
const SORT_PARAMS = ['price', 'rating'];
const FILTER_MAP: Record<string, string> = {
  'hot-tub': 'hotTub', 'hottub': 'hotTub', 'spa': 'hotTub',
  'family': 'family', 'kids': 'family',
  'lakefront': 'lakefront', 'waterfront': 'lakefront', 'lake': 'lakefront',
  'luxury': 'luxury', 'luxe': 'luxury',
};

const DESTINATION_NAMES: Record<string, { en: string; fr: string }> = {
  ontario:          { en: 'Ontario', fr: "l'Ontario" },
  quebec:           { en: 'Quebec', fr: 'le Québec' },
  alberta:          { en: 'Alberta', fr: "l'Alberta" },
  'british-columbia': { en: 'British Columbia', fr: 'la Colombie-Britannique' },
  muskoka:          { en: 'Muskoka', fr: 'Muskoka' },
  haliburton:       { en: 'Haliburton', fr: 'Haliburton' },
  kawarthas:        { en: 'the Kawarthas', fr: 'les Kawarthas' },
  'bruce-peninsula': { en: 'the Bruce Peninsula', fr: 'la péninsule Bruce' },
  tobermory:        { en: 'Tobermory', fr: 'Tobermory' },
  'prince-edward-county': { en: 'Prince Edward County', fr: 'le comté de Prince-Édouard' },
  algonquin:        { en: 'Algonquin', fr: 'Algonquin' },
  'thousand-islands': { en: 'the Thousand Islands', fr: 'les Mille-Îles' },
  'mont-tremblant': { en: 'Mont-Tremblant', fr: 'Mont-Tremblant' },
  laurentides:      { en: 'the Laurentians', fr: 'les Laurentides' },
  'eastern-townships': { en: "the Eastern Townships", fr: "l'Estrie" },
  'cape-breton':    { en: 'Cape Breton', fr: 'le Cap-Breton' },
};

function getName(slug: string): { en: string; fr: string } {
  if (DESTINATION_NAMES[slug]) return DESTINATION_NAMES[slug];
  const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return { en: name, fr: name };
}

export async function generateStaticParams() {
  const pairs = new Map<string, { locale: string; slug: string }>();
  for (const locale of locales) {
    for (const slug of PROVINCE_SLUGS) {
      pairs.set(`${locale}:${slug}`, { locale, slug });
    }
  }
  try {
    const rows = await db
      .select({ slug: pages.slug, locale: pages.locale })
      .from(pages)
      .where(eq(pages.isPublished, true));
    for (const r of rows) {
      const loc = r.locale === 'fr' ? 'fr' : 'en';
      pairs.set(`${loc}:${r.slug}`, { locale: loc, slug: r.slug });
    }
  } catch {}

  return Array.from(pairs.values());
}

async function fetchPageRow(slug: string, locale: string) {
  // Métadonnées seulement (sans le contenu, jusqu'à 4 Mo) : le cache Redis
  // stocke ce qui est petit ; le corps n'est pas nécessaire pour ce template.
  const metaRows = await getCached<any[]>(`pages:meta:v3:${locale}:${slug}`, () =>
    db.select({
      locale: pages.locale,
      title: pages.title,
      seoTitle: pages.seoTitle,
      metaDescription: pages.metaDescription,
      faq: pages.faq,
      locationData: pages.locationData,
      isPublished: pages.isPublished,
      updatedAt: pages.updatedAt,
    }).from(pages).where(
      and(
        eq(pages.slug, slug),
        eq(pages.isPublished, true),
        inArray(pages.locale, ['fr', 'en']),
      ),
    ).limit(2),
  86400);
  const hasEn = metaRows.some((r: any) => r.locale === 'en');
  const hasFr = metaRows.some((r: any) => r.locale === 'fr');
  const row = metaRows.find((r: any) => r.locale === locale) || metaRows.find((r: any) => r.locale === 'en') || null;
  return { row, hasEn, hasFr };
}



export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const name = getName(slug);
  let row: any = null;
  let hasEn = false;
  let hasFr = false;
  try {
    const res = await fetchPageRow(slug, locale);
    row = res.row;
    hasEn = res.hasEn;
    hasFr = res.hasFr;
  } catch {}
  // Unknown non-province slugs with no CMS row render a thin fallback page.
  // With loading.tsx in the tree, Next 16 streams it as HTTP 200
  // (vercel/next.js#93008), so noindex here is what keeps them out of Google.
  const isUnknown = !row && !PROVINCE_SLUGS.has(slug);
  const isFallback = locale === 'fr' && !!row && row.locale !== 'fr';
  const fallbackTitle = locale === 'fr'
    ? `Location de chalets à ${name.fr}`
    : `Cottages to Rent in ${name.en} - Canadian Cottage Rentals`;
  const fallbackDescription = locale === 'fr'
    ? `Trouvez le chalet idéal à ${name.fr}. Comparez les locations de vacances et réservez en toute sécurité sur VRBO et Expedia.`
    : `Find your perfect cottage escape in ${name.en}. Browse premium lake houses, cabins, and wilderness retreats with secure VRBO booking.`;
  // CMS SEO fields (dashboard) take precedence over the generated fallbacks.
  const title = row?.seoTitle || fallbackTitle;
  const description = row?.metaDescription || fallbackDescription;

  const canonical = isFallback
    ? `https://chaletexpress.com/en/cottage-country/${slug}`
    : `https://chaletexpress.com/${locale}/cottage-country/${slug}`;

  const languages: Record<string, string> = {};
  if (!isFallback) {
    if (hasEn || !row) {
      languages['en'] = `https://chaletexpress.com/en/cottage-country/${slug}`;
      languages['x-default'] = languages['en'];
    }
    if (hasFr || !row) {
      languages['fr'] = `https://chaletexpress.com/fr/cottage-country/${slug}`;
    }
  }

  // OG image: the page's own hero image when available (cached via the
  // same key the page component uses), generic fallback otherwise.
  let ogImage = 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&q=80&w=1200';
  try {
    const hero = (row?.locationData as any)?.hero?.image;
    if (typeof hero === 'string' && (hero.startsWith('http') || hero.startsWith('/'))) ogImage = hero;
  } catch {}

  return {
    title,
    description,
    ...(isUnknown
      ? { robots: { index: false, follow: false } }
      : isFallback
        ? { robots: { index: false, follow: true } }
        : {}),
    alternates: isFallback
      ? { canonical }
      : { canonical, languages },
    openGraph: {
      type: 'website',
      siteName: 'Chalet Express',
      url: canonical,
      title,
      description,
      locale: locale === 'fr' ? 'fr_CA' : 'en_CA',
      images: [{
        url: ogImage,
        width: 1200,
        height: 630,
      }],
    },
  };
}

export default async function LocationPage({ params }: Props) {
  const { locale, slug } = await params;
  let cottages: any[] = [];
  let pageData = null;
  try {
    // Locale-preferred page row with EN fallback (shared cache with metadata).
    const res = await fetchPageRow(slug, locale);
    pageData = res.row;
  } catch (e) {
    console.error('Failed to fetch page data for', slug, e);
  }

  const shortcode = (pageData?.locationData as any)?.featured?.shortcode || '';
  const match = shortcode.match(SHORTCODE_REGEX);
  if (match) {
    const param1 = match[1].trim().toLowerCase();
    const param2 = (match[2] || '').trim().toLowerCase() || 'rating';
    const param3 = (match[3] || '').trim().toLowerCase();
    const limitStr = match[4];
    const parsedLimit = limitStr ? parseInt(limitStr, 10) : (param3 && /^\d+$/.test(param3) ? parseInt(param3, 10) : null);
    const limit = parsedLimit && parsedLimit > 24 ? 24 : parsedLimit;
    const actualParam3 = limitStr ? param3 : '';

    if (limit !== null && limit > 0) {
      try {
        const { getCottages } = await import('@/lib/cottages');
        const isSort = SORT_PARAMS.includes(param2);
        const isFeatured = param2 === 'featured';
        const isProvince = PROVINCE_SLUGS.has(param1);
        const sort = isSort ? param2 : 'rating';
        const category =
          !isSort && !isFeatured
            ? (FILTER_MAP[param2] || param2)
            : isFeatured && actualParam3
              ? (FILTER_MAP[actualParam3] || actualParam3)
              : '';
        cottages = await getCottages({
          slug: isProvince ? null : param1,
          province: isProvince ? param1 : null,
          limit,
          sort,
          categories: category ? [category] : [],
          featuredOnly: true,
        });
      } catch (e) {
        console.error('Failed to fetch cottages for', slug, e);
      }
    }
  }

  const name = getName(slug);

  return <LocationTemplate locale={locale} slug={slug} pageData={pageData} name={name} cottages={cottages} />;
}
