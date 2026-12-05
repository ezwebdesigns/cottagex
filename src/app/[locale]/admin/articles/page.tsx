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
  const [localeFilter, setLocaleFilter] = useState<'all' | 'en' | 'fr'>('all');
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
      const res = await fetch(`/api/admin/articles/${a.id}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publish: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.post?.id) {
        router.push(`/${locale}/admin/articles/${data.post.id}/edit`);
      } else {
        alert(data.error || 'Failed to create FR translation.');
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

  const frByKey = new Map<string, Post>();
  for (const p of posts) {
    if (p.locale === 'fr') {
      if (p.translationOf) frByKey.set(`id:${p.translationOf}`, p);
      if (p.slug) frByKey.set(`slug:${p.slug}`, p);
    }
  }

  const filtered = posts.filter((a) => {
    const matchesSearch = !search || a.title?.toLowerCase().includes(search.toLowerCase());
    const itemLocale = a.locale === 'fr' ? 'fr' : 'en';
    const matchesLocale = localeFilter === 'all' || itemLocale === localeFilter;
    return matchesSearch && matchesLocale;
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Articles"
        description="Manage your travel guides and blog posts"
        badge={<AdminBadge tone="blue">{filtered.length} articles</AdminBadge>}
        actions={
          <>
            <div className="flex items-center rounded-full bg-[#f3f2ff] p-1 border border-slate-200/70">
              {(['all', 'en', 'fr'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocaleFilter(l)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    localeFilter === l ? 'bg-[#003cba] text-white shadow-xs' : 'text-slate-500 hover:text-[#191e3b]'
                  }`}
                >
                  {l === 'all' ? 'All' : l.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/admin/articles/new`)}
              className={ADMIN_BTN_PRIMARY}
            >
              <Plus className="w-3.5 h-3.5" /> New Article
            </button>
          </>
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
          {filtered.map((a) => {
            const itemLocale = a.locale === 'fr' ? 'fr' : 'en';
            const frSibling = itemLocale === 'en'
              ? (frByKey.get(`id:${a.id}`) || frByKey.get(`slug:${a.slug}`))
              : undefined;
            return (
            <div key={a.id} className="bg-white/90 backdrop-blur-md p-4 rounded-[24px] border border-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AdminBadge tone={itemLocale === 'fr' ? 'purple' : 'blue'}>
                      {itemLocale.toUpperCase()}
                    </AdminBadge>
                    <AdminBadge tone="cyan">{a.category || 'Uncategorized'}</AdminBadge>
                  </div>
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
                    href={`/${itemLocale}/guides/${a.slug}?preview=1`}
                    target="_blank"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full bg-[#f7f9ff] hover:bg-[#eef4ff] text-xs font-semibold text-[#191e3b] hover:text-[#0f51ec] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </a>
                )}
                {itemLocale === 'en' && !a.translationOf && (
                  frSibling ? (
                    <button
                      type="button"
                      onClick={() => router.push(`/${locale}/admin/articles/${frSibling.id}/edit`)}
                      className="px-2.5 h-8 rounded-full inline-flex items-center justify-center text-[11px] font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors cursor-pointer"
                      title="Edit FR version"
                    >
                      FR
                    </button>
                  ) : (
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
                  )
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
            );
          })}
        </div>
      )}
    </div>
  );
}
