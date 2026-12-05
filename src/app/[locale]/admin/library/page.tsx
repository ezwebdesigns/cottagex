'use client';

import { useState, useEffect } from 'react';
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import {
  ADMIN_BTN_PRIMARY,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

export default function AdminLibraryPage() {
  const [images, setImages] = useState<{ id: string; name: string; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch('/api/admin/library')
      .then(r => r.json())
      .then(data => setImages(data.files || []))
      .catch(() => {});
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/library', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        setImages(prev => [{ id: data.image?.id || Date.now().toString(), name: file.name, url: data.image?.url || '' }, ...prev]);
      }
    } finally { setUploading(false); }
  }

  async function remove(id: string) {
    await fetch('/api/admin/library', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setImages(prev => prev.filter(img => img.id !== id));
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Media Library"
        description="Upload and manage shared images across pages and articles"
        badge={<AdminBadge tone="blue">{images.length} files</AdminBadge>}
        actions={
          <label className={ADMIN_BTN_PRIMARY}>
            <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Image'}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        }
      />

      <AdminCard>
        {images.length === 0 ? (
          <AdminEmptyState
            icon={<ImageIcon className="w-6 h-6" />}
            title="No images yet"
            description="Upload your first image to get started."
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
            {images.map((img) => (
              <div key={img.id} className="relative group aspect-square rounded-2xl overflow-hidden border border-slate-100 bg-[#f8faff]">
                <img src={img.url} alt={img.name} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-[#191e3b]/0 group-hover:bg-[#191e3b]/40 transition-colors flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => remove(img.id)}
                    className="w-9 h-9 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-md cursor-pointer"
                    title="Delete image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
