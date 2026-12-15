export type DestinationsRegionCode = 'central' | 'west' | 'atlantic';

export type DestinationSubLink = {
  label: string;
  href: string;
};

export type DestinationProvinceCard = {
  slug: string;
  silhouetteCode: string;
  regionCode: DestinationsRegionCode;
  name: string;
  badge: string;
  description: string;
  keywords: string;
  image: string;
  imageAlt: string;
  ctaLabel: string;
  ctaLink: string;
  subLinks: DestinationSubLink[];
};

export type DestinationsHubData = {
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    regionLabels: {
      all: string;
      central: string;
      west: string;
      atlantic: string;
    };
  };
  provinces: DestinationProvinceCard[];
  editorial: {
    title: string;
    body: string;
  };
  bottomCta: {
    title: string;
    description: string;
    primaryText: string;
    primaryLink: string;
    secondaryText: string;
    secondaryLink: string;
  };
};

export const PROVINCE_SILHOUETTE_OPTIONS: { code: string; label: string }[] = [
  { code: 'ontario', label: 'Ontario' },
  { code: 'quebec', label: 'Quebec' },
  { code: 'british-columbia', label: 'British Columbia' },
  { code: 'alberta', label: 'Alberta' },
  { code: 'new-brunswick', label: 'New Brunswick' },
  { code: 'nova-scotia', label: 'Nova Scotia' },
  { code: 'pei', label: 'Prince Edward Island' },
  { code: 'manitoba', label: 'Manitoba' },
  { code: 'saskatchewan', label: 'Saskatchewan' },
];

const DEFAULT_EN: DestinationsHubData = {
  hero: {
    badge: '8 CANADIAN PROVINCES',
    title: 'Destinations Across Canada',
    subtitle:
      'Explore curated cottage country, alpine lodges, and oceanfront retreats across eight iconic provinces — from Pacific surf towns to Atlantic lighthouses.',
    searchPlaceholder: 'Search province or region...',
    regionLabels: {
      all: 'All Provinces',
      central: 'Central Canada',
      west: 'West & Prairies',
      atlantic: 'Atlantic Coast',
    },
  },
  provinces: [
    {
      slug: 'ontario',
      silhouetteCode: 'ontario',
      regionCode: 'central',
      name: 'Ontario',
      badge: '',
      description: 'Iconic freshwater lakes, pine-lined docks, and historic cottage country retreats.',
      keywords: 'ontario muskoka haliburton georgian bay wasaga beach lakes cottage country',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-7c781214-oi9XLCYhDNpFDHJpc5AF9wP0ve0iPs.jpg',
      imageAlt: 'Scenic lakefront cottage dock in Ontario cottage country',
      ctaLabel: 'Explore Ontario',
      ctaLink: '/{locale}/cottage-country/ontario',
      subLinks: [
        { label: 'Cottages in Muskoka', href: '/{locale}/search/ontario?city=Muskoka' },
        { label: 'Lakefront in Haliburton', href: '/{locale}/search/ontario?city=Haliburton' },
        { label: 'Georgian Bay Retreats', href: '/{locale}/search/ontario?city=Georgian%20Bay' },
        { label: 'Wasaga Beach Stays', href: '/{locale}/search/ontario?city=Wasaga%20Beach' },
      ],
    },
    {
      slug: 'quebec',
      silhouetteCode: 'quebec',
      regionCode: 'central',
      name: 'Quebec',
      badge: '',
      description: 'Four-season timber chalets, Nordic spas, and scenic St. Lawrence riverfront villages.',
      keywords: 'quebec charlevoix sutton mont-tremblant laurentians eastern townships chalets',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/settings-f2442248-UbelNJ2QP40W4Qj4MOUAZNDJnfFbWC.jpg',
      imageAlt: 'Timber chalet surrounded by forest and mountains in Quebec',
      ctaLabel: 'Explore Quebec',
      ctaLink: '/{locale}/cottage-country/quebec',
      subLinks: [
        { label: 'Chalets in Charlevoix', href: '/{locale}/search/quebec?city=Charlevoix' },
        { label: 'Getaways in Sutton', href: '/{locale}/search/quebec?city=Sutton' },
        { label: 'All Quebec Cottages', href: '/{locale}/search/quebec' },
        { label: 'Quebec Travel Guide', href: '/{locale}/cottage-country/quebec' },
      ],
    },
    {
      slug: 'british-columbia',
      silhouetteCode: 'british-columbia',
      regionCode: 'west',
      name: 'British Columbia',
      badge: '',
      description: 'Rainforest surf cabins, coastal island hideaways, alpine chalets, and vineyard retreats.',
      keywords: 'british columbia whistler vancouver island tofino okanagan mountains coast',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-4475fdf6-RnN8ueF8cLduKx2r30LJIuKxjfZqgl.jpg',
      imageAlt: 'Pacific coast and mountain cabin scenery in British Columbia',
      ctaLabel: 'Explore British Columbia',
      ctaLink: '/{locale}/cottage-country/british-columbia',
      subLinks: [
        { label: 'All BC Cottages', href: '/{locale}/search/british-columbia' },
        { label: 'Waterfront in BC', href: '/{locale}/search/lakefront?province=British%20Columbia' },
        { label: 'Mountain Lodges', href: '/{locale}/search/mountain?province=British%20Columbia' },
        { label: 'BC Destination Guide', href: '/{locale}/cottage-country/british-columbia' },
      ],
    },
    {
      slug: 'alberta',
      silhouetteCode: 'alberta',
      regionCode: 'west',
      name: 'Alberta',
      badge: '',
      description: 'Rocky Mountain alpine chalets, turquoise glacial lakes, and tranquil lakeside retreats.',
      keywords: 'alberta sylvan lake banff canmore jasper rockies alpine cabins',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/settings-6d038715-22Dw68a8twPXzJGdejEURiLqFEAwUd.png',
      imageAlt: 'Alpine lake and Canadian Rockies backdrop in Alberta',
      ctaLabel: 'Explore Alberta',
      ctaLink: '/{locale}/cottage-country/alberta',
      subLinks: [
        { label: 'Cottages at Sylvan Lake', href: '/{locale}/search/alberta?city=Sylvan%20Lake' },
        { label: 'All Alberta Cottages', href: '/{locale}/search/alberta' },
        { label: 'Hot Tub Cabins in AB', href: '/{locale}/search/hot-tub?province=Alberta' },
        { label: 'Alberta Travel Guide', href: '/{locale}/cottage-country/alberta' },
      ],
    },
    {
      slug: 'new-brunswick',
      silhouetteCode: 'new-brunswick',
      regionCode: 'atlantic',
      name: 'New Brunswick',
      badge: '',
      description: 'Bay of Fundy coastal cottages, Acadian beaches, and peaceful river valley cabins.',
      keywords: 'new brunswick bay of fundy shediac acadian coast forest cabins',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-cc333811-esipADHouBCaqBbM7VxyPsROVrCtgL.png',
      imageAlt: 'Scenic coastal cabin overlooking the water in New Brunswick',
      ctaLabel: 'Explore New Brunswick',
      ctaLink: '/{locale}/cottage-country/new-brunswick',
      subLinks: [
        { label: 'All New Brunswick Cottages', href: '/{locale}/search/new-brunswick' },
        { label: 'Pet-Friendly Stays in NB', href: '/{locale}/search/pet-friendly?province=New%20Brunswick' },
        { label: 'Family Cottages in NB', href: '/{locale}/search/family?province=New%20Brunswick' },
        { label: 'NB Destination Guide', href: '/{locale}/cottage-country/new-brunswick' },
      ],
    },
    {
      slug: 'nova-scotia',
      silhouetteCode: 'nova-scotia',
      regionCode: 'atlantic',
      name: 'Nova Scotia',
      badge: '',
      description: 'Rugged Atlantic cliffs, South Shore sandy coves, and Cabot Trail oceanfront cottages.',
      keywords: 'nova scotia south shore cape breton cabot trail lunenburg oceanfront',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-788c437d-laI6KjPpU2xoxQF32SqFcGsCRJpDEa.png',
      imageAlt: 'Oceanfront cottage overlooking rocky Atlantic shoreline in Nova Scotia',
      ctaLabel: 'Explore Nova Scotia',
      ctaLink: '/{locale}/cottage-country/nova-scotia',
      subLinks: [
        { label: 'All Nova Scotia Cottages', href: '/{locale}/search/nova-scotia' },
        { label: 'Hot Tub Retreats in NS', href: '/{locale}/search/hot-tub?province=Nova%20Scotia' },
        { label: 'Waterfront Cottages in NS', href: '/{locale}/search/lakefront?province=Nova%20Scotia' },
        { label: 'NS Destination Guide', href: '/{locale}/cottage-country/nova-scotia' },
      ],
    },
    {
      slug: 'pei',
      silhouetteCode: 'pei',
      regionCode: 'atlantic',
      name: 'Prince Edward Island',
      badge: '',
      description: 'Red-sand cliffside beaches, rolling green pastures, and charming coastal island homes.',
      keywords: 'pei prince edward island stanhope cavendish red sand beaches coastal',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-7862f42d-yI69T3b2QVL5adfxv6rz8nyZfX0HUG.jpg',
      imageAlt: 'Coastal red-sand shoreline and cottage scenery in Prince Edward Island',
      ctaLabel: 'Explore PEI',
      ctaLink: '/{locale}/cottage-country/pei',
      subLinks: [
        { label: 'Cottages in Stanhope', href: '/{locale}/search/pei?city=Stanhope' },
        { label: 'All PEI Cottages', href: '/{locale}/search/pei' },
        { label: 'Family Island Stays', href: '/{locale}/search/family?province=PEI' },
        { label: 'PEI Destination Guide', href: '/{locale}/cottage-country/pei' },
      ],
    },
    {
      slug: 'manitoba',
      silhouetteCode: 'manitoba',
      regionCode: 'west',
      name: 'Manitoba',
      badge: '',
      description: 'Canadian Shield granite lakes, boreal forest cabins, and wide golden prairie sunsets.',
      keywords: 'manitoba lake winnipeg gimli whiteshell riding mountain clear lake cabins',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-ec78b66b-naWCYc11ZmVRZSYVbahwsteRujYj06.png',
      imageAlt: 'Lakefront sunset and boreal pine cabin in Manitoba',
      ctaLabel: 'Explore Manitoba',
      ctaLink: '/{locale}/cottage-country/manitoba',
      subLinks: [
        { label: 'All Manitoba Cottages', href: '/{locale}/search/manitoba' },
        { label: 'Waterfront Cabins in MB', href: '/{locale}/search/lakefront?province=Manitoba' },
        { label: 'Hot Tub Stays in MB', href: '/{locale}/search/hot-tub?province=Manitoba' },
        { label: 'Manitoba Travel Guide', href: '/{locale}/cottage-country/manitoba' },
      ],
    },
  ],
  editorial: {
    title: 'How to Choose Your Canadian Cottage Destination',
    body:
      'Every Canadian province offers a distinct rhythm for cottage getaways. Central Canada pairs classic dockside summers and colourful autumn foliage in Ontario and Quebec with four-season chalets near ski hills and Nordic spas, while Western Canada rewards travelers with dramatic Pacific surf coastlines and alpine stays along the Rockies.\n\nOn the Atlantic coast, Nova Scotia, New Brunswick, and Prince Edward Island blend warm maritime hospitality with oceanfront decks, lighthouses, and red-sand beaches. Use the regional filters above to compare provinces, explore local sub-regions, and jump directly into verified VRBO and Expedia listings with zero extra booking fees from Chalet Express.',
  },
  bottomCta: {
    title: 'Ready to Compare Cottages Across Canada?',
    description:
      'Filter verified lakefront cabins, alpine chalets, and coastal retreats by amenities, bedrooms, and province across all eight destinations.',
    primaryText: 'Browse All Cottages',
    primaryLink: '/{locale}/search',
    secondaryText: 'Featured: Ontario',
    secondaryLink: '/{locale}/cottage-country/ontario',
  },
};

const DEFAULT_FR: DestinationsHubData = {
  hero: {
    badge: '8 PROVINCES CANADIENNES',
    title: 'Destinations de chalets au Canada',
    subtitle:
      'Explorez nos régions de villégiature, chalets alpins et retraites en bord de mer à travers huit provinces emblématiques — des plages du Pacifique aux phares de l’Atlantique.',
    searchPlaceholder: 'Rechercher une province ou région...',
    regionLabels: {
      all: 'Toutes les provinces',
      central: 'Centre du Canada',
      west: 'Ouest et Prairies',
      atlantic: 'Côte atlantique',
    },
  },
  provinces: [
    {
      slug: 'ontario',
      silhouetteCode: 'ontario',
      regionCode: 'central',
      name: 'Ontario',
      badge: '',
      description: 'Grands lacs d’eau douce, quais en bord de pinède et régions de villégiature emblématiques.',
      keywords: 'ontario muskoka haliburton georgian bay wasaga beach lacs chalets',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-7c781214-oi9XLCYhDNpFDHJpc5AF9wP0ve0iPs.jpg',
      imageAlt: 'Quai pittoresque au bord d’un lac en Ontario',
      ctaLabel: 'Explorer l’Ontario',
      ctaLink: '/{locale}/cottage-country/ontario',
      subLinks: [
        { label: 'Chalets à Muskoka', href: '/{locale}/search/ontario?city=Muskoka' },
        { label: 'Bord de l’eau à Haliburton', href: '/{locale}/search/ontario?city=Haliburton' },
        { label: 'Escapades à Georgian Bay', href: '/{locale}/search/ontario?city=Georgian%20Bay' },
        { label: 'Séjours à Wasaga Beach', href: '/{locale}/search/ontario?city=Wasaga%20Beach' },
      ],
    },
    {
      slug: 'quebec',
      silhouetteCode: 'quebec',
      regionCode: 'central',
      name: 'Québec',
      badge: '',
      description: 'Chalets en bois quatre saisons, spas nordiques et villages pittoresques le long du Saint-Laurent.',
      keywords: 'quebec charlevoix sutton mont-tremblant laurentides estrie chalets',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/settings-f2442248-UbelNJ2QP40W4Qj4MOUAZNDJnfFbWC.jpg',
      imageAlt: 'Chalet en bois entouré de forêts et de montagnes au Québec',
      ctaLabel: 'Explorer le Québec',
      ctaLink: '/{locale}/cottage-country/quebec',
      subLinks: [
        { label: 'Chalets à Charlevoix', href: '/{locale}/search/quebec?city=Charlevoix' },
        { label: 'Séjours à Sutton', href: '/{locale}/search/quebec?city=Sutton' },
        { label: 'Tous les chalets au Québec', href: '/{locale}/search/quebec' },
        { label: 'Guide Québec', href: '/{locale}/cottage-country/quebec' },
      ],
    },
    {
      slug: 'british-columbia',
      silhouetteCode: 'british-columbia',
      regionCode: 'west',
      name: 'Colombie-Britannique',
      badge: '',
      description: 'Cabines côtières face au Pacifique, îles boisées, chalets alpins et vignobles ensoleillés.',
      keywords: 'colombie-britannique british columbia whistler tofino ile de vancouver okanagan',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-4475fdf6-RnN8ueF8cLduKx2r30LJIuKxjfZqgl.jpg',
      imageAlt: 'Côte du Pacifique et montagnes en Colombie-Britannique',
      ctaLabel: 'Explorer la C.-B.',
      ctaLink: '/{locale}/cottage-country/british-columbia',
      subLinks: [
        { label: 'Tous les chalets en C.-B.', href: '/{locale}/search/british-columbia' },
        { label: 'Bord de l’eau en C.-B.', href: '/{locale}/search/lakefront?province=British%20Columbia' },
        { label: 'Chalets en montagne', href: '/{locale}/search/mountain?province=British%20Columbia' },
        { label: 'Guide Colombie-Britannique', href: '/{locale}/cottage-country/british-columbia' },
      ],
    },
    {
      slug: 'alberta',
      silhouetteCode: 'alberta',
      regionCode: 'west',
      name: 'Alberta',
      badge: '',
      description: 'Chalets alpins au cœur des Rocheuses, lacs glaciaires turquoise et retraites lacustres.',
      keywords: 'alberta sylvan lake banff canmore jasper rocheuses chalets alpins',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/settings-6d038715-22Dw68a8twPXzJGdejEURiLqFEAwUd.png',
      imageAlt: 'Lac alpin et montagnes Rocheuses en Alberta',
      ctaLabel: 'Explorer l’Alberta',
      ctaLink: '/{locale}/cottage-country/alberta',
      subLinks: [
        { label: 'Chalets à Sylvan Lake', href: '/{locale}/search/alberta?city=Sylvan%20Lake' },
        { label: 'Tous les chalets en Alberta', href: '/{locale}/search/alberta' },
        { label: 'Chalets avec spa en Alberta', href: '/{locale}/search/hot-tub?province=Alberta' },
        { label: 'Guide Alberta', href: '/{locale}/cottage-country/alberta' },
      ],
    },
    {
      slug: 'new-brunswick',
      silhouetteCode: 'new-brunswick',
      regionCode: 'atlantic',
      name: 'Nouveau-Brunswick',
      badge: '',
      description: 'Chalets côtiers sur la baie de Fundy, plages acadiennes et cabines paisibles en forêt.',
      keywords: 'nouveau-brunswick new brunswick baie de fundy shediac cote acadienne',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-cc333811-esipADHouBCaqBbM7VxyPsROVrCtgL.png',
      imageAlt: 'Chalet côtier face à la mer au Nouveau-Brunswick',
      ctaLabel: 'Explorer le N.-B.',
      ctaLink: '/{locale}/cottage-country/new-brunswick',
      subLinks: [
        { label: 'Tous les chalets au N.-B.', href: '/{locale}/search/new-brunswick' },
        { label: 'Animaux acceptés au N.-B.', href: '/{locale}/search/pet-friendly?province=New%20Brunswick' },
        { label: 'Chalets familiaux au N.-B.', href: '/{locale}/search/family?province=New%20Brunswick' },
        { label: 'Guide Nouveau-Brunswick', href: '/{locale}/cottage-country/new-brunswick' },
      ],
    },
    {
      slug: 'nova-scotia',
      silhouetteCode: 'nova-scotia',
      regionCode: 'atlantic',
      name: 'Nouvelle-Écosse',
      badge: '',
      description: 'Falaises sauvages de l’Atlantique, anses sablonneuses de la Côte-Sud et pistes du Cap-Breton.',
      keywords: 'nouvelle-ecosse nova scotia south shore cap breton cabot trail ocean',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-788c437d-laI6KjPpU2xoxQF32SqFcGsCRJpDEa.png',
      imageAlt: 'Chalet en bord d’océan sur la côte de la Nouvelle-Écosse',
      ctaLabel: 'Explorer la Nouvelle-Écosse',
      ctaLink: '/{locale}/cottage-country/nova-scotia',
      subLinks: [
        { label: 'Tous les chalets en N.-É.', href: '/{locale}/search/nova-scotia' },
        { label: 'Chalets avec spa en N.-É.', href: '/{locale}/search/hot-tub?province=Nova%20Scotia' },
        { label: 'Bord de l’eau en N.-É.', href: '/{locale}/search/lakefront?province=Nova%20Scotia' },
        { label: 'Guide Nouvelle-Écosse', href: '/{locale}/cottage-country/nova-scotia' },
      ],
    },
    {
      slug: 'pei',
      silhouetteCode: 'pei',
      regionCode: 'atlantic',
      name: 'Île-du-Prince-Édouard',
      badge: '',
      description: 'Plages de sable rouge, falaises côtières et maisons insulaires chaleureuses.',
      keywords: 'pei ile-du-prince-edouard stanhope cavendish sable rouge plages',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-7862f42d-yI69T3b2QVL5adfxv6rz8nyZfX0HUG.jpg',
      imageAlt: 'Littoral de sable rouge à l’Île-du-Prince-Édouard',
      ctaLabel: 'Explorer l’Î.-P.-É.',
      ctaLink: '/{locale}/cottage-country/pei',
      subLinks: [
        { label: 'Chalets à Stanhope', href: '/{locale}/search/pei?city=Stanhope' },
        { label: 'Tous les chalets à l’Î.-P.-É.', href: '/{locale}/search/pei' },
        { label: 'Séjours familiaux à l’Î.-P.-É.', href: '/{locale}/search/family?province=PEI' },
        { label: 'Guide Î.-P.-É.', href: '/{locale}/cottage-country/pei' },
      ],
    },
    {
      slug: 'manitoba',
      silhouetteCode: 'manitoba',
      regionCode: 'west',
      name: 'Manitoba',
      badge: '',
      description: 'Lacs granitiques du Bouclier canadien, forêt boréale et couchers de soleil sur les prairies.',
      keywords: 'manitoba lac winnipeg gimli whiteshell clear lake chalets',
      image: 'https://vlnh9d6siarbizgq.public.blob.vercel-storage.com/migrated/pages-ec78b66b-naWCYc11ZmVRZSYVbahwsteRujYj06.png',
      imageAlt: 'Coucher de soleil au bord d’un lac du Manitoba',
      ctaLabel: 'Explorer le Manitoba',
      ctaLink: '/{locale}/cottage-country/manitoba',
      subLinks: [
        { label: 'Tous les chalets au Manitoba', href: '/{locale}/search/manitoba' },
        { label: 'Bord de l’eau au Manitoba', href: '/{locale}/search/lakefront?province=Manitoba' },
        { label: 'Chalets avec spa au Manitoba', href: '/{locale}/search/hot-tub?province=Manitoba' },
        { label: 'Guide Manitoba', href: '/{locale}/cottage-country/manitoba' },
      ],
    },
  ],
  editorial: {
    title: 'Comment choisir votre destination de chalet au Canada',
    body:
      'Chaque province canadienne propose un rythme unique pour vos vacances en chalet. Le Centre du Canada allie étés au bord des lacs et couleurs d’automne en Ontario comme au Québec avec des chalets quatre saisons près des stations de ski et des spas nordiques, tandis que l’Ouest séduit par ses côtes du Pacifique et les paysages alpins des Rocheuses.\n\nSur la côte atlantique, la Nouvelle-Écosse, le Nouveau-Brunswick et l’Île-du-Prince-Édouard marient hospitalité maritime, terrasses face à l’océan, phares et plages de sable rouge. Utilisez les filtres régionaux ci-dessus pour comparer les provinces, explorer les sous-régions et accéder directement aux annonces vérifiées sur VRBO et Expedia sans frais supplémentaires.',
  },
  bottomCta: {
    title: 'Prêt à comparer les chalets partout au Canada ?',
    description:
      'Filtrez nos chalets en bord de lac, retraites alpines et maisons côtières par équipements, chambres et province à travers les huit destinations.',
    primaryText: 'Voir tous les chalets',
    primaryLink: '/{locale}/search',
    secondaryText: 'Vedette : Ontario',
    secondaryLink: '/{locale}/cottage-country/ontario',
  },
};

export function getDefaultDestinationsHubData(locale: 'en' | 'fr' = 'en'): DestinationsHubData {
  return JSON.parse(JSON.stringify(locale === 'fr' ? DEFAULT_FR : DEFAULT_EN));
}

export function normalizeDestinationsHubData(raw: unknown, locale: 'en' | 'fr' = 'en'): DestinationsHubData {
  const def = getDefaultDestinationsHubData(locale);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<DestinationsHubData>;

  const hero = {
    badge: r.hero?.badge ?? def.hero.badge,
    title: r.hero?.title ?? def.hero.title,
    subtitle: r.hero?.subtitle ?? def.hero.subtitle,
    searchPlaceholder: r.hero?.searchPlaceholder ?? def.hero.searchPlaceholder,
    regionLabels: {
      all: r.hero?.regionLabels?.all ?? def.hero.regionLabels.all,
      central: r.hero?.regionLabels?.central ?? def.hero.regionLabels.central,
      west: r.hero?.regionLabels?.west ?? def.hero.regionLabels.west,
      atlantic: r.hero?.regionLabels?.atlantic ?? def.hero.regionLabels.atlantic,
    },
  };

  const provinces: DestinationProvinceCard[] =
    Array.isArray(r.provinces) && r.provinces.length > 0
      ? r.provinces.map((p, idx) => {
          const fallback = def.provinces.find((d) => d.slug === p?.slug) || def.provinces[idx] || def.provinces[0];
          const region: DestinationsRegionCode =
            p?.regionCode === 'central' || p?.regionCode === 'west' || p?.regionCode === 'atlantic'
              ? p.regionCode
              : fallback.regionCode;
          return {
            slug: typeof p?.slug === 'string' ? p.slug : fallback.slug,
            silhouetteCode: typeof p?.silhouetteCode === 'string' && p.silhouetteCode ? p.silhouetteCode : (p?.slug || fallback.silhouetteCode),
            regionCode: region,
            name: typeof p?.name === 'string' ? p.name : fallback.name,
            badge: typeof p?.badge === 'string' ? p.badge : '',
            description: typeof p?.description === 'string' ? p.description : fallback.description,
            keywords: typeof p?.keywords === 'string' ? p.keywords : fallback.keywords,
            image: typeof p?.image === 'string' ? p.image : fallback.image,
            imageAlt: typeof p?.imageAlt === 'string' ? p.imageAlt : fallback.imageAlt,
            ctaLabel: typeof p?.ctaLabel === 'string' ? p.ctaLabel : fallback.ctaLabel,
            ctaLink: typeof p?.ctaLink === 'string' ? p.ctaLink : fallback.ctaLink,
            subLinks: Array.isArray(p?.subLinks)
              ? p.subLinks.map((l) => ({
                  label: typeof l?.label === 'string' ? l.label : '',
                  href: typeof l?.href === 'string' ? l.href : '',
                }))
              : fallback.subLinks,
          };
        })
      : def.provinces;

  const editorial = {
    title: r.editorial?.title ?? def.editorial.title,
    body: r.editorial?.body ?? def.editorial.body,
  };

  const bottomCta = {
    title: r.bottomCta?.title ?? def.bottomCta.title,
    description: r.bottomCta?.description ?? def.bottomCta.description,
    primaryText: r.bottomCta?.primaryText ?? def.bottomCta.primaryText,
    primaryLink: r.bottomCta?.primaryLink ?? def.bottomCta.primaryLink,
    secondaryText: r.bottomCta?.secondaryText ?? def.bottomCta.secondaryText,
    secondaryLink: r.bottomCta?.secondaryLink ?? def.bottomCta.secondaryLink,
  };

  return { hero, provinces, editorial, bottomCta };
}
