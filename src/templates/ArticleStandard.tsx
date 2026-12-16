import { ArrowLeft, CalendarDays, Clock } from 'lucide-react';
import Link from 'next/link';
import { BreadcrumbSchema, ArticleSchema, FAQPageSchema } from '@/components/seo/SchemaOrg';
import { CottageShortcode } from '@/components/CottageShortcode';
import FAQAccordion from '@/components/FAQAccordion';
import TableOfContents from '@/components/TableOfContents';
import SidebarAd from '@/components/SidebarAd';
import ArticleExplorer from '@/components/ArticleExplorer';
import SidebarWidget from '@/components/SidebarWidget';
import Image from 'next/image';
import type { TocItem } from '@/lib/extract-toc';
import { qualifyExternalLinks } from '@/lib/qualify-links';
import { getCottagesForShortcode, parseSplitShortcode } from '@/lib/shortcode-cottages';

const shortcodeRegex = /\[([a-z0-9-]+),\s*([a-z0-9-]+)(?:,\s*([a-z0-9-]+))?(?:,\s*(\d+))?(?:,\s*(cards|grid|list))?\]/;
const EDITORIAL_AVATAR = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100&h=100';

function renderParagraph(text: string, key: number, cottagesMap?: Map<string, any[]>) {
  if (!shortcodeRegex.test(text)) {
    return <p key={key} className="text-base md:text-lg">{text}</p>;
  }
  const parts = text.split(shortcodeRegex);
  const hasShortcode = parts.length > 1;
  const Wrapper = hasShortcode ? 'div' : 'p';
  return (
    <Wrapper key={key} className="text-base md:text-lg">
      {parts.map((part: string, i: number) => {
        const mod = i % 6;
        if (mod === 0) return part ? <span key={i}>{part}</span> : null;
        if (mod === 1) {
          const parsed = parseSplitShortcode(parts, i);
          if (!parsed) return null;
          const cottages = cottagesMap ? getCottagesForShortcode(cottagesMap, parsed) : [];
          return <CottageShortcode key={i} cottages={cottages} layout={parsed.layout} />;
        }
        return null;
      })}
    </Wrapper>
  );
}

type RecentArticle = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  date: string;
};

type ArticleStandardProps = {
  locale: string;
  article: {
    title: string;
    content: string;
    excerpt: string;
    date: string;
    dateModified?: string;
    publishedIso?: string | null;
    updatedIso?: string | null;
    actualLocale?: string;
    readTime: string;
    category: string;
    image: string;
    imageAlt?: string;
    author?: string;
    metaDescription?: string;
    ctaTitle?: string;
    ctaButton?: string;
    ctaLink?: string;
    faq?: { question: string; answer: string }[];
    cottagesMap?: Map<string, any[]>;
  };
  isHtml?: boolean;
  toc?: TocItem[];
  enhancedContent?: string;
  recentArticles?: RecentArticle[];
  cottagesMap?: Map<string, any[]>;
  pathname?: string;
};

export default function ArticleStandard({ locale, article, isHtml, toc, enhancedContent, recentArticles, cottagesMap, pathname }: ArticleStandardProps) {
  const contentHtml = qualifyExternalLinks(enhancedContent || article.content);
  const isFr = locale === 'fr';
  const defaultAuthor = isFr ? 'Équipe éditoriale Chalet Express' : 'Chalet Express Editorial Team';
  const displayAuthor = !article.author || /editorial team/i.test(article.author) ? defaultAuthor : article.author;

  return (
    <div className="animate-in fade-in duration-300 max-w-7xl mx-auto px-4 py-10 overflow-x-hidden min-w-0">
      <BreadcrumbSchema items={[
        { name: isFr ? 'Accueil' : 'Home', url: `/${locale}` },
        { name: 'Guides', url: `/${locale}/guides` },
        { name: article.title, url: pathname ?? `/${locale}/guides` },
      ]} />
      <ArticleSchema
        title={article.title}
        description={article.metaDescription || article.excerpt || ''}
        image={article.image}
        date={article.publishedIso || article.date}
        dateModified={article.updatedIso || article.dateModified}
        author={article.author}
        url={`https://chaletexpress.com${pathname ?? `/${locale}/guides`}`}
        inLanguage={(article.actualLocale || locale) === 'fr' ? 'fr-CA' : 'en-CA'}
      />
      <Link
        href={`/${locale}/guides`}
        className="inline-flex items-center gap-2 text-slate-500 hover:text-[#0f51ec] font-semibold text-sm mb-8 transition-colors bg-white px-4 py-2 rounded-full border border-slate-100 shadow-sm"
      >
        <ArrowLeft size={16} /> {isFr ? 'Retour aux guides' : 'Back to Guides'}
      </Link>

      <div className="mb-8">
        <span className="text-xs font-bold text-[#0f51ec] uppercase tracking-wider bg-blue-50 px-3 py-1 rounded-full">
          {article.category}
        </span>
        <h1 className="text-3xl md:text-5xl font-bold text-[#0f51ec] mt-4 mb-6 leading-tight">
          {article.title}
        </h1>
        <div className="flex items-center gap-6 text-sm text-slate-500 border-y border-slate-100 py-4">
          <div className="flex items-center gap-2">
            <img src={EDITORIAL_AVATAR} alt={displayAuthor} className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200" />
            <span className="font-medium text-slate-700">{displayAuthor}</span>
          </div>
          <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
            <span className="flex items-center gap-1"><CalendarDays size={14} /> {article.date}</span>
            <span className="flex items-center gap-1"><Clock size={14} /> {article.readTime}</span>
          </div>
        </div>
      </div>

      <div className="relative h-[300px] md:h-[450px] rounded-[2rem] overflow-hidden mb-10 shadow-sm">
        <Image src={article.image} alt={article.imageAlt || article.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 1200px" priority />
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_260px] lg:gap-12">
        <div className="min-w-0">
          {isHtml ? (
            <div className="prose prose-lg text-slate-700 max-w-none leading-relaxed mb-12 w-full overflow-x-hidden break-words [&_pre]:whitespace-pre-wrap [&_code]:break-words">
              {(() => {
                const parts = contentHtml.split(shortcodeRegex);
                if (parts.length === 1) {
                  return <div dangerouslySetInnerHTML={{ __html: contentHtml }} />;
                }
                return parts.map((part: string, i: number) => {
                  const mod = i % 6;
                  if (mod === 0) {
                    return part ? <div key={i} dangerouslySetInnerHTML={{ __html: part }} /> : null;
                  }
                  if (mod === 1) {
                    const parsed = parseSplitShortcode(parts, i);
                    if (!parsed) return null;
                    const cottages = cottagesMap ? getCottagesForShortcode(cottagesMap, parsed) : [];
                    return <CottageShortcode key={i} cottages={cottages} layout={parsed.layout} />;
                  }
                  return null;
                });
              })()}
            </div>
          ) : (
            <div className="prose prose-lg text-slate-700 max-w-none leading-relaxed space-y-6 mb-12 w-full overflow-x-hidden break-words [&_pre]:whitespace-pre-wrap [&_code]:break-words">
              {article.content.split('\n\n').map((paragraph: string, index: number) => renderParagraph(paragraph, index, cottagesMap))}
            </div>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            {toc && toc.length > 0 && (
              <TableOfContents items={toc} />
            )}
            {recentArticles && recentArticles.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">{isFr ? 'Guides récents' : 'Recent Guides'}</p>
                <div className="space-y-3">
                  {recentArticles.map((a: RecentArticle) => (
                    <Link key={a.slug} href={`/${locale}/guides/${a.slug}`} className="flex gap-3 group">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <img src={a.image} alt={a.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-700 group-hover:text-[#0f51ec] transition-colors line-clamp-2 leading-snug">{a.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{a.date}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <SidebarAd />
            <ArticleExplorer locale={locale} category={article.category} />
            <SidebarAd scriptKey="sidebarScript2" />
            <SidebarWidget locale={locale} />
          </div>
        </aside>
      </div>

      {article.faq && article.faq.length > 0 && (
        <>
          <FAQPageSchema items={article.faq} />
          <FAQAccordion items={article.faq} locale={locale} />
        </>)}

      <div className="bg-[#191e3b] rounded-[2rem] p-8 text-white mt-16 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold mb-2">{article.ctaTitle || (isFr ? 'Inspiré par cette lecture ?' : 'Inspired by this reading?')}</h2>
          {!article.ctaTitle && <p className="text-blue-200 text-sm">{isFr ? 'Trouvez et comparez le chalet de vos rêves partout au Canada.' : 'Find and compare your dream cottage across Canada now.'}</p>}
        </div>
        {article.ctaLink ? (
          <a
            href={article.ctaLink}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            className="bg-[#0f51ec] hover:bg-[#0d44c9] text-white px-6 py-3 rounded-full font-bold transition-colors whitespace-nowrap text-sm"
          >
            {article.ctaButton || (isFr ? 'En savoir plus' : 'Learn More')}
          </a>
        ) : (
          <Link href={`/${locale}`} className="bg-[#0f51ec] hover:bg-[#0d44c9] text-white px-6 py-3 rounded-full font-bold transition-colors whitespace-nowrap text-sm">
            {isFr ? "Retour à l'accueil" : 'Back to Homepage'}
          </Link>
        )}
      </div>
    </div>
  );
}
