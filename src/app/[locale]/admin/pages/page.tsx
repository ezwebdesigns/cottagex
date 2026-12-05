'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Edit, Trash2, Eye, Languages, Loader2, FileText } from 'lucide-react';
import {
  ADMIN_BTN_ICON,
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

interface Page {
  id: string;
  title: string;
  slug: string;
  locale: string;
  template: string;
  isPublished: boolean;
  translationOf?: number | null;
  content?: string;
  seoTitle?: string;
  metaDescription?: string;
  featuredImage?: string;
  faq?: { question: string; answer: string }[];
  ctaTitle?: string;
  ctaButton?: string;
  ctaLink?: string;
  ctaDescription?: string;
  exploreTitle?: string;
  exploreSubtitle?: string;
  exploreDescription?: string;
  exploreItems?: ExploreItem[];
  locationData?: LocationData;
  publishedAt?: string | null;
}

interface ExploreItem {
  icon: string;
  title: string;
  description: string;
}

interface LocationData {
  hero: {
    tag: string;
    title: string;
    subtitle: string;
    image: string;
    imageAlt: string;
  };
  intro: {
    description: string;
    highlightsTitle: string;
    subtitle: string;
    highlights: { icon: string; title: string; description: string }[];
  };
  featured: {
    title: string;
    description: string;
  };
  explore: {
    items: { icon: string; title: string; description: string }[];
  };
  search: {
    title: string;
    description: string;
  };
}

export default function AdminPagesPage() {
  const router = useRouter(); const locale = useParams()?.locale as string;
  const [pages, setPages] = useState<Page[]>([]);
  const [localeFilter, setLocaleFilter] = useState<'all' | 'en' | 'fr'>('all');
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/pages');
    const data = await res.json();
    setPages((data.pages || []).filter((p: Page) => p.template !== 'location'));
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  async function remove(id: string) {
    if (!confirm('Delete this page?')) return;
    await fetch(`/api/admin/pages/${id}`, { method: 'DELETE' });
    setPages(pages.filter(p => p.id !== id));
  }

  async function translatePage(page: Page) {
    setTranslatingId(page.id);
    try {
      const res = await fetch(`/api/admin/pages/${page.id}`);
      if (!res.ok) return;
      const { page: full } = await res.json();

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

      const frSlug = `${page.slug}-fr`;
      const translated = {
        title: await translate(full.title),
        slug: frSlug,
        locale: 'fr',
        translationOf: full.id,
        template: full.template,
        content: full.content ? await translate(full.content) : full.content,
        seoTitle: full.seoTitle ? await translate(full.seoTitle) : full.seoTitle,
        metaDescription: full.metaDescription ? await translate(full.metaDescription) : full.metaDescription,
        featuredImage: full.featuredImage,
        faq: Array.isArray(full.faq) ? await Promise.all(full.faq.map(async (item: { question: string; answer: string }) => ({
          ...item,
          question: item.question ? await translate(item.question) : item.question,
          answer: item.answer ? await translate(item.answer) : item.answer,
        }))) : full.faq,
        ctaTitle: full.ctaTitle ? await translate(full.ctaTitle) : full.ctaTitle,
        ctaButton: full.ctaButton ? await translate(full.ctaButton) : full.ctaButton,
        ctaLink: full.ctaLink,
        ctaDescription: full.ctaDescription ? await translate(full.ctaDescription) : full.ctaDescription,
        exploreTitle: full.exploreTitle ? await translate(full.exploreTitle) : full.exploreTitle,
        exploreSubtitle: full.exploreSubtitle ? await translate(full.exploreSubtitle) : full.exploreSubtitle,
        exploreDescription: full.exploreDescription ? await translate(full.exploreDescription) : full.exploreDescription,
        exploreItems: full.exploreItems,
        locationData: full.locationData,
        isPublished: false,
        publishedAt: null,
      };

      const createRes = await fetch('/api/admin/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(translated),
      });
      if (createRes.ok) {
        const { page: newPage } = await createRes.json();
        router.push(`/${locale}/admin/pages/${newPage.id}/edit`);
      } else {
        alert('Failed to create FR translation — slug may already exist.');
      }
    } catch {
      alert('Translation failed.');
    }
    setTranslatingId(null);
  }

  const filtered = pages.filter(p => localeFilter === 'all' || p.locale === localeFilter);

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Pages"
        description="Manage static and standard pages"
        badge={<AdminBadge tone="blue">{filtered.length} pages</AdminBadge>}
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
              onClick={() => router.push(`/${locale}/admin/pages/new`)}
              className={ADMIN_BTN_PRIMARY}
            >
              <Plus className="w-3.5 h-3.5" /> Create New Page
            </button>
          </>
        }
      />

      <AdminCard noPadding>
        {filtered.length === 0 ? (
          <AdminEmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No pages yet"
            description="Create your first static or editorial page."
            action={
              <button
                type="button"
                onClick={() => router.push(`/${locale}/admin/pages/new`)}
                className={ADMIN_BTN_PRIMARY}
              >
                <Plus className="w-3.5 h-3.5" /> Create New Page
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#f8faff]/80 text-left text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Lang</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((page) => (
                  <tr key={page.id} className="border-b border-slate-100/80 last:border-b-0 hover:bg-[#f7f9ff] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#191e3b]">{page.title}</td>
                    <td className="px-5 py-3.5">
                      <AdminBadge tone={page.locale === 'fr' ? 'purple' : 'blue'}>
                        {page.locale?.toUpperCase() || 'EN'}
                      </AdminBadge>
                    </td>
                    <td className="px-5 py-3.5">
                      <AdminBadge tone={page.isPublished ? 'green' : 'slate'}>
                        {page.isPublished ? 'Published' : 'Draft'}
                      </AdminBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => window.open(`/${locale}/${page.slug}?preview=true`, '_blank')}
                          className={ADMIN_BTN_ICON}
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => router.push(`/${locale}/admin/pages/${page.id}/edit`)}
                          className={ADMIN_BTN_ICON}
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {(page.locale === 'en' || !page.locale) && !page.translationOf && (
                          <button
                            type="button"
                            onClick={() => translatePage(page)}
                            disabled={translatingId === page.id}
                            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-purple-600 hover:bg-purple-50 transition disabled:opacity-50 cursor-pointer"
                            title="Translate to FR"
                          >
                            {translatingId === page.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(page.id)}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
