'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Search, Pencil, Trash2, Eye, FileText, Copy, Languages, Loader2 } from 'lucide-react';
import {
  ADMIN_BTN_ICON,
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  ADMIN_PILL_INPUT_CLASS,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  featuredImage: string;
  isPublished: boolean;
  author?: string;
  date?: string;
  locale?: string;
  translationOf?: number | null;
};

export default function AdminArticlesPage() {
  const router = useRouter();
  const { locale } = useParams<{ locale: string }>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [search, setSearch] = useState('');
  const [translatingId, setTranslatingId] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    async function fetchPosts() {
      try {
        const res = await fetch('/api/admin/articles');
        const data = await res.json();
        if (mounted) setPosts(data.posts || []);
      } catch {
        if (mounted) setPosts([]);
      }
    }
    fetchPosts();
    return () => { mounted = false; };
  }, []);

  async function translateArticle(a: Post) {
    const articleId = Number(a.id);
    setTranslatingId(articleId);
    try {
      const res = await fetch(`/api/admin/articles/${a.id}`);
      if (!res.ok) return;
      const { post: full } = await res.json();

      const translate = async (text: string) => {
        if (!text) return text;
        const r = await fetch('/api/admin/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, targetLang: 'FR', sourceLang: 'EN' }),
        });
        if (!r.ok) return text;
        const d = await r.json();
        return d.translated || text;
      };

      // Same slug as EN: locale+slug is unique, and hreflang points /fr/guides/<slug>.
      const frSlug = full.slug;
      const frTitle = await translate(full.title);
      const frExcerpt = full.excerpt ? await translate(full.excerpt) : full.excerpt;
      const frContent = full.content ? await translate(full.content) : full.content;
      const frSeoTitle = full.seoTitle ? await translate(full.seoTitle) : full.seoTitle;
      const frSeoKeywords = full.seoKeywords ? await translate(full.seoKeywords) : full.seoKeywords;
      const frCtaTitle = full.ctaTitle ? await translate(full.ctaTitle) : full.ctaTitle;
      const frCtaButton = full.ctaButton ? await translate(full.ctaButton) : full.ctaButton;

      let frFaq = full.faq;
      if (Array.isArray(full.faq) && full.faq.length > 0) {
        frFaq = await Promise.all(
          full.faq.map(async (item: { question: string; answer: string }) => ({
            ...item,
            question: item.question ? await translate(item.question) : item.question,
            answer: item.answer ? await translate(item.answer) : item.answer,
          }))
        );
      }

      const createRes = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: frTitle,
          slug: frSlug,
          locale: 'fr',
          translationOf: full.id,
          type: full.type,
          content: frContent,
          excerpt: frExcerpt,
          category: full.category,
          author: full.author,
          featuredImage: full.featuredImage,
          imageAlt: full.imageAlt,
          seoTitle: frSeoTitle,
          seoKeywords: frSeoKeywords,
          faq: frFaq,
          ctaTitle: frCtaTitle,
          ctaButton: frCtaButton,
          ctaLink: full.ctaLink,
          isPublished: false,
          publishedAt: null,
        }),
      });

      if (createRes.ok) {
        const { post: newPost } = await createRes.json();
        router.push(`/${locale}/admin/articles/${newPost.id}/edit`);
      } else {
        alert('Failed to create FR translation — slug may already exist.');
      }
    } catch {
      alert('Translation failed.');
    } finally {
      setTranslatingId(null);
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this article?')) return;
    await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
    // Refetch posts after delete
    try {
      const res = await fetch('/api/admin/articles');
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {
      setPosts([]);
    }
  }

  async function duplicate(id: string, currentSlug: string) {
    const newSlug = prompt('Enter slug for the copy:', `${currentSlug}-copy`);
    if (!newSlug) return;
    const res = await fetch(`/api/admin/articles/${id}`);
    if (!res.ok) return;
    const { post } = await res.json();
    const { ...rest } = post;
    const createRes = await fetch('/api/admin/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rest, slug: newSlug, title: `${rest.title} (copy)`, isPublished: false, publishedAt: null }),
    });
    if (createRes.ok) {
      const { post: newPost } = await createRes.json();
      router.push(`/${locale}/admin/articles/${newPost.id}/edit`);
    } else {
      alert('Failed to duplicate — slug may already exist.');
    }
  }

  const filtered = posts.filter(a => a.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Articles"
        description="Manage your travel guides and blog posts"
        badge={<AdminBadge tone="blue">{filtered.length} articles</AdminBadge>}
        actions={
          <button
            type="button"
            onClick={() => router.push(`/${locale}/admin/articles/new`)}
            className={ADMIN_BTN_PRIMARY}
          >
            <Plus className="w-3.5 h-3.5" /> New Article
          </button>
        }
      >
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles..."
            className={`${ADMIN_PILL_INPUT_CLASS} !pl-9`}
          />
        </div>
      </AdminPageHeader>

      {/* Card grid */}
      {filtered.length === 0 ? (
        <AdminCard>
          <AdminEmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No articles yet"
            description="Create your first article to get started"
            action={
              <button
                type="button"
                onClick={() => router.push(`/${locale}/admin/articles/new`)}
                className={ADMIN_BTN_PRIMARY}
              >
                <Plus className="w-3.5 h-3.5" /> New Article
              </button>
            }
          />
        </AdminCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((a) => (
            <div key={a.id} className="bg-white/90 backdrop-blur-md p-4 rounded-[24px] border border-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <AdminBadge tone="cyan">{a.category || 'Uncategorized'}</AdminBadge>
                  <AdminBadge tone={a.isPublished ? 'green' : 'amber'}>
                    {a.isPublished ? 'Published' : 'Draft'}
                  </AdminBadge>
                </div>
                <div className="w-full h-36 rounded-2xl bg-[#f8faff] overflow-hidden mb-3 border border-slate-100/80">
                  {a.featuredImage ? (
                    <img src={a.featuredImage} alt="" className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="w-7 h-7 text-slate-300" />
                    </div>
                  )}
                </div>
                <h3 className="font-semibold text-[#191e3b] text-sm leading-snug mb-1.5 line-clamp-2">{a.title}</h3>
                <p className="text-[11px] text-slate-400 mb-4">{a.author ? `by ${a.author}` : ''}{a.date ? ` · ${a.date}` : ''}</p>
              </div>
              <div className="flex items-center gap-1.5 pt-3 border-t border-slate-100">
                {a.slug && (
                  <a
                    href={`/${locale}/guides/${a.slug}?preview=true`}
                    target="_blank"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full bg-[#f7f9ff] hover:bg-[#eef4ff] text-xs font-semibold text-[#191e3b] hover:text-[#0f51ec] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </a>
                )}
                {!a.translationOf && (a.locale === 'en' || !a.locale) && (
                  <button
                    type="button"
                    onClick={() => translateArticle(a)}
                    disabled={translatingId === Number(a.id)}
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                    title="Translate to FR"
                  >
                    {translatingId === Number(a.id) ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Languages className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => router.push(`/${locale}/admin/articles/${a.id}/edit`)}
                  className={ADMIN_BTN_ICON}
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicate(a.id, a.slug)}
                  className={ADMIN_BTN_ICON}
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(a.id)}
                  className={ADMIN_BTN_ICON_DANGER}
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
