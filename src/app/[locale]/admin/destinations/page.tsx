'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Edit, Trash2, Eye, Copy, MapPin, Languages, Loader2 } from 'lucide-react';
import {
  ADMIN_BTN_ICON,
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

export default function AdminDestinationsPage() {
  const router = useRouter();
  const { locale } = useParams<{ locale: string }>();
  const [destinations, setDestinations] = useState<any[]>([]);
  const [localeFilter, setLocaleFilter] = useState<'all' | 'en' | 'fr'>('all');
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/pages').then(r => r.json()).then(d => setDestinations((d.pages || []).filter((p: any) => p.template === 'location')));
  }, []);

  async function translateDestination(dest: any) {
    setTranslatingId(dest.id);
    try {
      const res = await fetch(`/api/admin/pages/${dest.id}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publish: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.page?.id) {
        router.push(`/${locale}/admin/destinations/${data.page.id}/edit`);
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
    if (!confirm('Delete this destination?')) return;
    await fetch(`/api/admin/pages/${id}`, { method: 'DELETE' });
    setDestinations(destinations.filter(p => p.id !== id));
  }

  async function duplicate(id: string, currentSlug: string) {
    const newSlug = prompt('Enter slug for the copy:', `${currentSlug}-copy`);
    if (!newSlug) return;
    const res = await fetch(`/api/admin/pages/${id}`);
    if (!res.ok) return;
    const { page } = await res.json();
    const { ...rest } = page;
    const createRes = await fetch('/api/admin/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rest, slug: newSlug, title: `${rest.title} (copy)`, template: 'location', isPublished: false, publishedAt: null }),
    });
    if (createRes.ok) {
      const { page: newPage } = await createRes.json();
      router.push(`/${locale}/admin/destinations/${newPage.id}/edit`);
    } else {
      alert('Failed to duplicate — slug may already exist.');
    }
  }

  const frByKey = new Map<string, any>();
  for (const d of destinations) {
    if (d.locale === 'fr') {
      if (d.translationOf) frByKey.set(`id:${d.translationOf}`, d);
      if (d.slug) frByKey.set(`slug:${d.slug}`, d);
    }
  }

  const filtered = destinations.filter(d => localeFilter === 'all' || (d.locale || 'en') === localeFilter);

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Destinations"
        description="Manage cottage-country destination landing pages"
        badge={<AdminBadge tone="blue">{filtered.length} destinations</AdminBadge>}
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
              onClick={() => router.push(`/${locale}/admin/destinations/new`)}
              className={ADMIN_BTN_PRIMARY}
            >
              <Plus className="w-3.5 h-3.5" /> Create New Destination
            </button>
          </>
        }
      />

      <AdminCard noPadding>
        {filtered.length === 0 ? (
          <AdminEmptyState
            icon={<MapPin className="w-6 h-6" />}
            title="No destinations yet"
            description="Create your first cottage-country landing page."
            action={
              <button
                type="button"
                onClick={() => router.push(`/${locale}/admin/destinations/new`)}
                className={ADMIN_BTN_PRIMARY}
              >
                <Plus className="w-3.5 h-3.5" /> Create New Destination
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
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((dest) => {
                  const itemLocale = dest.locale === 'fr' ? 'fr' : 'en';
                  const frSibling = itemLocale === 'en'
                    ? (frByKey.get(`id:${dest.id}`) || frByKey.get(`slug:${dest.slug}`))
                    : undefined;
                  return (
                  <tr key={dest.id} className="border-b border-slate-100/80 last:border-b-0 hover:bg-[#f7f9ff] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#191e3b]">{dest.title}</td>
                    <td className="px-5 py-3.5">
                      <AdminBadge tone={itemLocale === 'fr' ? 'purple' : 'blue'}>
                        {itemLocale.toUpperCase()}
                      </AdminBadge>
                    </td>
                    <td className="px-5 py-3.5">
                      <code className="text-xs text-slate-500 bg-[#f7f9ff] px-2.5 py-0.5 rounded-full font-mono">{dest.slug}</code>
                    </td>
                    <td className="px-5 py-3.5">
                      <AdminBadge tone={dest.isPublished ? 'green' : 'slate'}>
                        {dest.isPublished ? 'Published' : 'Draft'}
                      </AdminBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => window.open(`/${itemLocale}/cottage-country/${dest.slug}?preview=1`, '_blank')}
                          className={ADMIN_BTN_ICON}
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {itemLocale === 'en' && !dest.translationOf && (
                          frSibling ? (
                            <button
                              type="button"
                              onClick={() => router.push(`/${locale}/admin/destinations/${frSibling.id}/edit`)}
                              className="px-2.5 h-8 rounded-full inline-flex items-center justify-center text-[11px] font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 transition cursor-pointer"
                              title="Edit FR version"
                            >
                              FR
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => translateDestination(dest)}
                              disabled={translatingId === dest.id}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-purple-600 hover:bg-purple-50 transition disabled:opacity-50 cursor-pointer"
                              title="Translate to FR"
                            >
                              {translatingId === dest.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => router.push(`/${locale}/admin/destinations/${dest.id}/edit`)}
                          className={ADMIN_BTN_ICON}
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicate(dest.id, dest.slug)}
                          className={ADMIN_BTN_ICON}
                          title="Duplicate"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(dest.id)}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
