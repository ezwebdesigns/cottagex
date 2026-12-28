'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Trash2, Upload } from 'lucide-react';
import TiptapEditor from '@/components/admin/TiptapEditor';
import {
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminCard,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type FAQ = { question: string; answer: string };

const toSlug = (s: string) => s.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');

export default function NewArticlePage() {
  const router = useRouter();
  const locale = useParams()?.locale as string;
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [category, setCategory] = useState('News');
  const [author, setAuthor] = useState('Mitch D. - Content Manager');
  const [articleType, setArticleType] = useState<'standard' | 'listicle'>('standard');
  const [featuredImage, setFeaturedImage] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [ctaTitle, setCtaTitle] = useState('');
  const [ctaButton, setCtaButton] = useState('');
  const [ctaLink, setCtaLink] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [faq, setFaq] = useState<FAQ[]>([]);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, slug, content, excerpt, category, author, articleType, featuredImage, imageAlt, seoTitle, metaDescription, seoKeywords, ctaTitle, ctaButton, ctaLink, faq, isPublished }),
      });
      router.push(`/${locale}/admin/articles`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AdminPageHeader
        title="Create Article"
        description="Write and publish a new travel guide or blog post"
        backHref={`/${locale}/admin/articles`}
        backLabel="Back to Articles"
        actions={
          <>
            <button type="button" onClick={() => router.back()} className={ADMIN_BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={ADMIN_BTN_PRIMARY}>
              {saving ? 'Saving...' : isPublished ? 'Publish Article' : 'Save as Draft'}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start">
        {/* Left Column */}
        <div className="space-y-4 min-w-0">
          <AdminCard title="Article Content" subtitle="Headline, metadata and body copy">
            <div className="space-y-4">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Title</label>
                <input
                  value={title}
                  onChange={e => { setTitle(e.target.value); if (!slug) setSlug(toSlug(e.target.value)); }}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Article title"
                  required
                />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Slug</label>
                <div className="flex gap-2 items-center">
                  <input
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                    placeholder="article-slug"
                  />
                  <button type="button" onClick={() => setSlug(toSlug(title))} className={ADMIN_BTN_SECONDARY}>
                    Auto
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Category</label>
                  <input value={category} onChange={e => setCategory(e.target.value)} className={ADMIN_INPUT_CLASS} />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Author</label>
                  <input value={author} onChange={e => setAuthor(e.target.value)} className={ADMIN_INPUT_CLASS} />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Article Type</label>
                  <select
                    value={articleType}
                    onChange={e => setArticleType(e.target.value as 'standard' | 'listicle')}
                    className={ADMIN_SELECT_CLASS}
                  >
                    <option value="standard">Standard Article</option>
                    <option value="listicle">Listicle (Ranked Items)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Excerpt</label>
                <textarea value={excerpt} onChange={e => setExcerpt(e.target.value)} rows={3} className={ADMIN_TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Content</label>
                <TiptapEditor content={content} onChange={setContent} />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="FAQ" subtitle="Structured questions & answers for schema and reader guidance">
            <div className="space-y-3">
              {faq.map((item, i) => (
                <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Question {i + 1}</span>
                    <button type="button" onClick={() => setFaq(faq.filter((_, j) => j !== i))} className={ADMIN_BTN_ICON_DANGER} title="Remove FAQ">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    value={item.question}
                    onChange={e => { const f = [...faq]; f[i] = { ...f[i], question: e.target.value }; setFaq(f); }}
                    className={ADMIN_INPUT_CLASS}
                    placeholder="Question"
                  />
                  <textarea
                    value={item.answer}
                    onChange={e => { const f = [...faq]; f[i] = { ...f[i], answer: e.target.value }; setFaq(f); }}
                    rows={2}
                    className={ADMIN_TEXTAREA_CLASS}
                    placeholder="Answer"
                  />
                </div>
              ))}
              <button type="button" onClick={() => setFaq([...faq, { question: '', answer: '' }])} className={ADMIN_BTN_SECONDARY}>
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
          </AdminCard>
        </div>

        {/* Right Sticky Column */}
        <div className="space-y-4 xl:sticky xl:top-4">
          <AdminCard title="Publishing" subtitle="Visibility and save actions">
            <div className="space-y-4">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Status</label>
                <div className="grid grid-cols-2 gap-1 rounded-full bg-[#f3f2ff] p-1 border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setIsPublished(false)}
                    className={`py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${!isPublished ? 'bg-[#003cba] text-white shadow-xs' : 'text-slate-500 hover:text-[#191e3b]'}`}
                  >
                    Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPublished(true)}
                    className={`py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${isPublished ? 'bg-[#003cba] text-white shadow-xs' : 'text-slate-500 hover:text-[#191e3b]'}`}
                  >
                    Published
                  </button>
                </div>
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => router.back()} className={`${ADMIN_BTN_SECONDARY} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${ADMIN_BTN_PRIMARY} flex-1`}>
                  {saving ? 'Saving...' : isPublished ? 'Publish Article' : 'Save Draft'}
                </button>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Featured Image" subtitle="Cover image and SEO alt text">
            <div className="space-y-3">
              {featuredImage ? (
                <img src={featuredImage} alt="" className="w-full aspect-[16/10] rounded-2xl object-cover border border-slate-100" loading="lazy" />
              ) : (
                <div className="w-full aspect-[16/10] rounded-2xl bg-[#f8faff] border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  No cover image
                </div>
              )}
              <div className="flex items-center gap-2">
                <label className={ADMIN_BTN_SECONDARY}>
                  <Upload className="w-3.5 h-3.5" />
                  {featuredImage ? 'Change' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      const fd = new FormData(); fd.append('file', file);
                      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                      if (res.ok) { const d = await res.json(); setFeaturedImage(d.url); }
                    }}
                  />
                </label>
                {featuredImage && (
                  <button type="button" onClick={() => setFeaturedImage('')} className="text-xs font-semibold text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer">
                    Remove
                  </button>
                )}
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Image Alt Text (SEO)</label>
                <input
                  value={imageAlt}
                  onChange={e => setImageAlt(e.target.value)}
                  maxLength={255}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Describe the image for SEO & accessibility"
                />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="SEO" subtitle="Search engine title, meta description and keywords">
            <div className="space-y-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>SEO Title</label>
                <input value={seoTitle} onChange={e => setSeoTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className={ADMIN_LABEL_CLASS}>Meta Description</label>
                  <span className={`text-[11px] font-medium ${metaDescription.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                    {metaDescription.length} / 160
                  </span>
                </div>
                <textarea
                  value={metaDescription}
                  onChange={e => setMetaDescription(e.target.value)}
                  rows={3}
                  className={ADMIN_TEXTAREA_CLASS}
                  placeholder="140–160 characters summarizing this article for Google search results (falls back to Excerpt if empty)"
                />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>SEO Keywords</label>
                <input value={seoKeywords} onChange={e => setSeoKeywords(e.target.value)} className={ADMIN_INPUT_CLASS} placeholder="cottage, rental, ontario, ..." />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="CTA" subtitle="Call-to-action banner below article">
            <div className="space-y-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Title</label>
                <input value={ctaTitle} onChange={e => setCtaTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Button Text</label>
                <input value={ctaButton} onChange={e => setCtaButton(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Link</label>
                <input value={ctaLink} onChange={e => setCtaLink(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}
