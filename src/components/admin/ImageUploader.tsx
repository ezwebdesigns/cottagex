'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { ADMIN_BTN_PRIMARY, ADMIN_LABEL_CLASS } from '@/components/admin/AdminUI';

type ImageUploaderProps = {
  value: string;
  onChange: (url: string) => void;
  label?: string;
};

export default function ImageUploader({ value, onChange, label }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value?.startsWith('lib:')) {
      fetch(`/api/library/${value.slice(4)}`).then(r => r.ok && r.json()).then(d => setPreviewUrl(d?.url || '')).catch(() => setPreviewUrl(''));
    } else {
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => setPreviewUrl(value || ''), 0);
    }
  }, [value]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/library', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.image?.id) {
          onChange(`lib:${data.image.id}`);
        } else {
          onChange(data.image?.url || '');
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        setUploadError(errData.error || `Upload failed (${res.status})`);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      {label && <label className={ADMIN_LABEL_CLASS}>{label}</label>}
      <div className="flex items-start gap-4">
        <div className="w-24 h-24 rounded-2xl border border-slate-200/80 overflow-hidden flex-shrink-0 bg-[#f8faff] flex items-center justify-center">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="w-full h-full object-contain p-1" loading="lazy" />
          ) : (
            <span className="text-slate-300 text-xs text-center px-2">No image</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className={ADMIN_BTN_PRIMARY}>
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Uploading...' : 'Upload'}
            <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
          {uploadError && (
            <p className="text-xs text-red-600 font-medium">{uploadError}</p>
          )}
          {value && (
            <button type="button" onClick={() => onChange('')} className="text-xs text-red-500 hover:text-red-700 font-semibold text-left cursor-pointer">
              Remove image
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
