import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import SmartLink from '@/components/cottagex/SmartLink';

export type IntroSectionData = {
  title?: string;
  subtitle?: string;
  content?: string;
  paragraphs?: string[];
  ctaText?: string;
  ctaLink?: string;
  trustTitle?: string;
  trustSubtitle?: string;
  image?: string;
  imageAlt?: string;
};

type IntroSectionProps = {
  locale: string;
  data?: IntroSectionData | null;
};

const DEFAULT_AVATARS = [
  '/images/traveler-1.jpg',
  '/images/traveler-2.jpg',
  '/images/traveler-3.jpg',
];

const DEFAULTS: Record<'en' | 'fr', Required<Omit<IntroSectionData, 'content'>>> = {
  en: {
    title: 'Explore Canada, One Cottage at a Time',
    subtitle: 'Discover Canada’s most beautiful destinations and find the perfect cottage for your next getaway.',
    paragraphs: [
      'Canada is full of exceptional getaways, whether you’re dreaming of a lakeside cottage, a stay surrounded by nature, or a trip to the mountains. From the Muskoka region in Ontario to the landscapes of Mont-Tremblant in Quebec, through the Canadian Rockies and the shores of British Columbia, each region offers a unique experience.',
      'Canada Cottage Rentals helps you discover the best destinations and cottages for rent in Canada. With practical guides, tips, and cottage selections, explore what makes each region special, compare destinations by season, and read traveler reviews to help you make the best choice. We also provide direct links to listings on VRBO and Expedia to simplify your search and allow you to book through these platforms without any additional fees associated with our service. Our goal is simple: to help you find the right destination and the cottage that fits your travel style.',
    ],
    ctaText: 'Find your next getaway cottage',
    ctaLink: '/en/search',
    trustTitle: '240+ Verified Cottages',
    trustSubtitle: 'Across 9 Canadian provinces',
    image: '/images/canada-map-intro.jpg',
    imageAlt: 'Map of Canada cottage regions',
  },
  fr: {
    title: 'Explorez le Canada, un chalet à la fois',
    subtitle: 'Découvrez les plus belles destinations du Canada et trouvez le chalet idéal pour votre prochaine escapade.',
    paragraphs: [
      'Le Canada regorge d’escapades exceptionnelles, que vous rêviez d’un chalet au bord d’un lac, d’un séjour en pleine nature ou d’une virée à la montagne. De la région de Muskoka en Ontario aux paysages de Mont-Tremblant au Québec, en passant par les Rocheuses canadiennes et les côtes de la Colombie-Britannique, chaque région offre une expérience unique.',
      'Chalet Express vous aide à découvrir les meilleures destinations et les plus beaux chalets à louer au Canada. Grâce à nos guides pratiques, nos conseils et nos sélections de chalets, explorez ce qui rend chaque région unique, comparez les destinations selon les saisons et consultez les avis des voyageurs pour faire le meilleur choix. Nous proposons également des liens directs vers les annonces sur VRBO et Expedia pour simplifier vos recherches et vous permettre de réserver sur ces plateformes sans aucun frais supplémentaire lié à notre service. Notre objectif est simple : vous aider à trouver la bonne destination et le chalet adapté à votre style de voyage.',
    ],
    ctaText: 'Trouver votre prochain chalet',
    ctaLink: '/fr/search',
    trustTitle: '240+ chalets vérifiés',
    trustSubtitle: 'Dans 9 provinces canadiennes',
    image: '/images/canada-map-intro.jpg',
    imageAlt: 'Carte des régions de chalets au Canada',
  },
};

export default function IntroSection({ locale, data }: IntroSectionProps) {
  const isFr = locale === 'fr';
  const def = isFr ? DEFAULTS.fr : DEFAULTS.en;

  const title = data?.title || def.title;
  const subtitle = data?.subtitle || def.subtitle;
  const paragraphsFromContent =
    typeof data?.content === 'string' && data.content.trim().length > 0
      ? data.content
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean)
      : null;
  const paragraphs =
    paragraphsFromContent && paragraphsFromContent.length > 0
      ? paragraphsFromContent
      : Array.isArray(data?.paragraphs) && data.paragraphs.length > 0
        ? data.paragraphs
        : def.paragraphs;
  const ctaText = data?.ctaText || def.ctaText;
  const ctaLink = (data?.ctaLink || def.ctaLink).replace('{locale}', locale);
  const trustTitle = data?.trustTitle || def.trustTitle;
  const trustSubtitle = data?.trustSubtitle || def.trustSubtitle;
  const image = data?.image || def.image;
  const imageAlt = data?.imageAlt || def.imageAlt;

  return (
    <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 bg-white border-b border-slate-100">
      <div className="grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-8 lg:gap-12 items-center">
        <div>
          <h2
            className="text-2xl sm:text-4xl font-bold text-[#191e3b] tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-base sm:text-lg font-medium text-[#0f51ec] mt-2.5 leading-snug">
              {subtitle}
            </p>
          )}
          <div className="mt-5 space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-5">
            <SmartLink
              href={ctaLink}
              locale={locale}
              className="inline-flex items-center gap-2 bg-[#0f51ec] hover:bg-[#0d44c9] text-white px-6 py-3 rounded-full font-semibold text-sm transition-colors shadow-md shrink-0"
            >
              <span>{ctaText}</span>
              <ArrowUpRight className="w-4 h-4" />
            </SmartLink>

            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5 shrink-0">
                {DEFAULT_AVATARS.map((src, idx) => (
                  <Image
                    key={src}
                    src={src}
                    alt=""
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white bg-slate-100"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                ))}
              </div>
              <div className="leading-tight">
                <p className="text-xs sm:text-sm font-semibold text-[#191e3b]">{trustTitle}</p>
                <p className="text-xs text-slate-500">{trustSubtitle}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <Image
            src={image}
            alt={imageAlt}
            width={1000}
            height={800}
            className="w-full h-auto max-h-[340px] object-contain"
            sizes="(max-width: 1024px) 100vw, 30vw"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
