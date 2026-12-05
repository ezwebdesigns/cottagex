'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Trash2, Eye, Languages, Loader2, Upload } from 'lucide-react';
import TiptapEditor from '@/components/admin/TiptapEditor';
import {
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminBadge,
  AdminCard,
  AdminLoadingState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type FAQ = { question: string; answer: string };
type ListicleItem = {
  id?: number;
  articleId?: number;
  rank?: number;
  title: string;
  description?: string;
  rating?: string;
  price?: string;
  image?: string;
  vibe?: string;
  vrboLink?: string;
};

export default function EditArticlePage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [category, setCategory] = useState('');
  const [author, setAuthor] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [ctaTitle, setCtaTitle] = useState('');
  const [ctaButton, setCtaButton] = useState('');
  const [ctaLink, setCtaLink] = useState('');
  const [faq, setFaq] = useState<FAQ[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [articleLocale, setArticleLocale] = useState<'en' | 'fr'>('en');
  const [translationOf, setTranslationOf] = useState<number | null>(null);
  const [translating, setTranslating] = useState(false);
  const [, setListicleItems] = useState<ListicleItem[]>([]);

  useEffect(() => {
    fetch(`/api/admin/articles/${params.id}`).then(r => r.json()).then(d => {
      const p = d.post;
      setTitle(p.title);
      setContent(p.content);
      setExcerpt(p.excerpt);
      setCategory(p.category);
      setAuthor(p.author);
      setFeaturedImage(p.featuredImage || p.imageUrl);
      setImageAlt(p.imageAlt || '');
      setSeoTitle(p.seoTitle);
      setSeoKeywords(p.seoKeywords || '');
      setCtaTitle(p.ctaTitle);
      setCtaButton(p.ctaButton);
      setCtaLink(p.ctaLink);
      setFaq(Array.isArray(p.faq) ? p.faq : []);
      setIsPublished(p.isPublished);
      setSlug(p.slug);
      setArticleLocale(p.locale || 'en');
      setTranslationOf(p.translationOf || null);
      if (Array.isArray(d.listicleItems)) setListicleItems(d.listicleItems);
      setLoading(false);
    });
  }, [params.id]);

  const translateArticle = async () => {
    if (articleLocale !== 'en' || translationOf) return;
    setTranslating(true);
    try {
      const res = await fetch(`/api/admin/articles/${params.id}`);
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

      // Same slug as EN so /fr/guides/<slug> serves the translation (hreflang parity).
      const frSlug = slug;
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
          full.faq.map(async (item: FAQ) => ({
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
    }
    setTranslating(false);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/admin/articles/${params.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, slug, content, excerpt, category, author, featuredImage, imageAlt, seoTitle, seoKeywords, ctaTitle, ctaButton, ctaLink, faq, isPublished }),
    });
    // Invalidate articles cache after save
    await fetch('/api/admin/cache/invalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'articles' }),
    }).catch(() => {});
    setSaving(false);
    router.push(`/${locale}/admin/articles`);
  }

  if (loading) return <AdminLoadingState label="Loading article..." />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AdminPageHeader
        title="Edit Article"
        description={slug ? `/guides/${slug}` : 'Update article content and metadata'}
        backHref={`/${locale}/admin/articles`}
        backLabel="Back to Articles"
        badge={
          <AdminBadge tone={articleLocale === 'fr' ? 'purple' : 'blue'}>
            {articleLocale.toUpperCase()}
          </AdminBadge>
        }
        actions={
          <>
            {articleLocale === 'en' && !translationOf && (
              <button
                type="button"
                onClick={translateArticle}
                disabled={translating}
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 px-4 py-2 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                title="Translate to FR"
              >
                {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5" />}
                Translate to FR
              </button>
            )}
            {slug && (
              <button
                type="button"
                onClick={() => window.open(`/${locale}/guides/${slug}?preview=true`, '_blank')}
                className={ADMIN_BTN_SECONDARY}
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            )}
            <button type="button" onClick={() => router.push(`/${locale}/admin/articles`)} className={ADMIN_BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={ADMIN_BTN_PRIMARY}>
              {saving ? 'Saving...' : 'Save Changes'}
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
                <input value={title} onChange={e => setTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Slug</label>
                <div className="flex gap-2 items-center">
                  <input value={slug} onChange={e => setSlug(e.target.value)} className={`${ADMIN_INPUT_CLASS} font-mono text-xs`} />
                  <button
                    type="button"
                    onClick={() => setSlug(title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, ''))}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    Auto
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Category</label>
                  <input value={category} onChange={e => setCategory(e.target.value)} className={ADMIN_INPUT_CLASS} />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Author</label>
                  <input value={author} onChange={e => setAuthor(e.target.value)} className={ADMIN_INPUT_CLASS} />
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
                <button type="button" onClick={() => router.push(`/${locale}/admin/articles`)} className={`${ADMIN_BTN_SECONDARY} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${ADMIN_BTN_PRIMARY} flex-1`}>
                  {saving ? 'Saving...' : 'Save Changes'}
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
                  {featuredImage ? 'Change' : 'Upload'}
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

          <AdminCard title="SEO" subtitle="Search engine title and keywords">
            <div className="space-y-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>SEO Title</label>
                <input value={seoTitle} onChange={e => setSeoTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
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
