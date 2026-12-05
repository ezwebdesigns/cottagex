'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Edit, Trash2, Eye, Copy, MapPin } from 'lucide-react';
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

  useEffect(() => {
    fetch('/api/admin/pages').then(r => r.json()).then(d => setDestinations((d.pages || []).filter((p: any) => p.template === 'location')));
  }, []);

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

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Destinations"
        description="Manage cottage-country destination landing pages"
        badge={<AdminBadge tone="blue">{destinations.length} destinations</AdminBadge>}
        actions={
          <button
            type="button"
            onClick={() => router.push(`/${locale}/admin/destinations/new`)}
            className={ADMIN_BTN_PRIMARY}
          >
            <Plus className="w-3.5 h-3.5" /> Create New Destination
          </button>
        }
      />

      <AdminCard noPadding>
        {destinations.length === 0 ? (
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
                {destinations.map((dest) => (
                  <tr key={dest.id} className="border-b border-slate-100/80 last:border-b-0 hover:bg-[#f7f9ff] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#191e3b]">{dest.title}</td>
                    <td className="px-5 py-3.5">
                      <AdminBadge tone={dest.locale === 'fr' ? 'purple' : 'blue'}>
                        {dest.locale?.toUpperCase() || 'EN'}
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
                          onClick={() => window.open(`/${locale}/cottage-country/${dest.slug}?preview=true`, '_blank')}
                          className={ADMIN_BTN_ICON}
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
