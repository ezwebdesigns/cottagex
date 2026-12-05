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
  ADMIN_SELECT_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminBadge,
  AdminCard,
  AdminLoadingState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type FAQ = { question: string; answer: string };
type ExploreItem = { icon: string; title: string; description: string };

const EXPLORE_ICONS = ['Waves', 'Trees', 'Compass', 'MapPin', 'Mountain', 'TreePine', 'Sunrise'];

export default function EditPagePage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [slug, setSlug] = useState('');
  const [template, setTemplate] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [ctaTitle, setCtaTitle] = useState('');
  const [ctaDescription, setCtaDescription] = useState('');
  const [ctaButton, setCtaButton] = useState('');
  const [ctaLink, setCtaLink] = useState('');
  const [exploreTitle, setExploreTitle] = useState('');
  const [exploreSubtitle, setExploreSubtitle] = useState('');
  const [exploreDescription, setExploreDescription] = useState('');
  const [exploreItems, setExploreItems] = useState<ExploreItem[]>([]);
  const [locationData, setLocationData] = useState({
    hero: { tag: '', title: '', subtitle: '', image: '', imageAlt: '' },
    intro: { description: '', highlightsTitle: '', subtitle: '', highlights: [] as { icon: string; title: string; description: string }[] },
    featured: { title: '', description: '' },
    explore: { items: [] as { icon: string; title: string; description: string }[] },
    search: { title: '', description: '' },
  });
  const [faq, setFaq] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageLocale, setPageLocale] = useState<'en' | 'fr'>('en');
  const [translationOf, setTranslationOf] = useState<number | null>(null);
  const [translating, setTranslating] = useState(false);

  const translatePage = async () => {
    if (pageLocale !== 'en' || translationOf) return;
    setTranslating(true);
    try {
      const res = await fetch(`/api/admin/pages/${params.id}`);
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

      const frSlug = `${slug}-fr`;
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
        faq: Array.isArray(full.faq) ? await Promise.all(full.faq.map(async (item: FAQ) => ({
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
    setTranslating(false);
  };

  useEffect(() => {
    fetch(`/api/admin/pages/${params.id}`).then(r => r.json()).then(data => {
      const p = data.page;
      setTitle(p.title); setContent(p.content); setSlug(p.slug); setTemplate(p.template || '');
      setSeoTitle(p.seoTitle); setMetaDescription(p.metaDescription);
      setFeaturedImage(p.featuredImage || ''); setIsPublished(p.isPublished);
      setCtaTitle(p.ctaTitle || ''); setCtaDescription(p.ctaDescription || ''); setCtaButton(p.ctaButton || ''); setCtaLink(p.ctaLink || '');
      setExploreTitle(p.exploreTitle || ''); setExploreSubtitle(p.exploreSubtitle || ''); setExploreDescription(p.exploreDescription || '');
      setExploreItems(Array.isArray(p.exploreItems) ? p.exploreItems : []);
      setLocationData(typeof p.locationData === 'object' && p.locationData !== null ? p.locationData : { hero: {}, intro: { highlights: [] }, featured: {}, explore: { items: [] }, search: {} });
      setFaq(Array.isArray(p.faq) ? p.faq : []);
      setPageLocale(p.locale || 'en');
      setTranslationOf(p.translationOf || null);
      setLoading(false);
    });
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/admin/pages/${params.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, slug, content, seoTitle, metaDescription, featuredImage, ctaTitle, ctaDescription, ctaButton, ctaLink, exploreTitle, exploreSubtitle, exploreDescription, exploreItems, locationData, faq, isPublished }),
    });
    // Invalidate pages cache after save
    await fetch('/api/admin/cache/invalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'pages' }),
    }).catch(() => {});
    setSaving(false);
    router.push(`/${locale}/admin/pages`);
  }

  if (loading) return <AdminLoadingState label="Loading page..." />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AdminPageHeader
        title="Edit Page"
        description={slug ? `/${slug}` : 'Edit static or CMS page'}
        backHref={`/${locale}/admin/pages`}
        backLabel="Back to Pages"
        badge={
          <AdminBadge tone={pageLocale === 'fr' ? 'purple' : 'blue'}>
            {pageLocale.toUpperCase()}
          </AdminBadge>
        }
        actions={
          <>
            {pageLocale === 'en' && !translationOf && (
              <button
                type="button"
                onClick={translatePage}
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
                onClick={() => window.open(`/${locale}/${slug}?preview=true`, '_blank')}
                className={ADMIN_BTN_SECONDARY}
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            )}
            <button type="button" onClick={() => router.push(`/${locale}/admin/pages`)} className={ADMIN_BTN_SECONDARY}>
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
          <AdminCard title="Page Content" subtitle="Title, URL slug and body copy">
            <div className="space-y-4">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Title</label>
                <input value={title} onChange={e => setTitle(e.target.value)} className={ADMIN_INPUT_CLASS} required />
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
              <div>
                <label className={ADMIN_LABEL_CLASS}>Content</label>
                <TiptapEditor content={content} onChange={setContent} />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="FAQ" subtitle="Questions & answers displayed on the page">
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

          {template === 'location' && (
            <>
              <AdminCard title="Hero Section">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Tag</label>
                      <input value={locationData.hero?.tag ?? ''} onChange={e => setLocationData({ ...locationData, hero: { ...locationData.hero, tag: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                    </div>
                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Title</label>
                      <input value={locationData.hero?.title ?? ''} onChange={e => setLocationData({ ...locationData, hero: { ...locationData.hero, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                    </div>
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Subtitle</label>
                    <textarea value={locationData.hero?.subtitle ?? ''} onChange={e => setLocationData({ ...locationData, hero: { ...locationData.hero, subtitle: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Background Image</label>
                    <div className="flex items-center gap-3">
                      {locationData.hero?.image && <img src={locationData.hero.image} alt={locationData.hero?.imageAlt || ''} className="w-16 h-16 rounded-2xl object-cover border border-slate-100" loading="lazy" />}
                      <label className={ADMIN_BTN_SECONDARY}>
                        <Upload className="w-3.5 h-3.5" />
                        Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0]; if (!file) return;
                            const fd = new FormData(); fd.append('file', file);
                            const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                            if (res.ok) { const d = await res.json(); setLocationData({ ...locationData, hero: { ...locationData.hero, image: d.url } }); }
                          }}
                        />
                      </label>
                    </div>
                    <div className="mt-3">
                      <label className={ADMIN_LABEL_CLASS}>Image Alt Text (SEO)</label>
                      <input value={locationData.hero?.imageAlt ?? ''} onChange={e => setLocationData({ ...locationData, hero: { ...locationData.hero, imageAlt: e.target.value } })} maxLength={255} className={ADMIN_INPUT_CLASS} placeholder="Describe the hero image for SEO & accessibility" />
                    </div>
                  </div>
                </div>
              </AdminCard>

              <AdminCard title="Intro Section">
                <div className="space-y-4">
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Description</label>
                    <textarea value={locationData.intro?.description ?? ''} onChange={e => setLocationData({ ...locationData, intro: { ...locationData.intro, description: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Highlights Title</label>
                    <input value={locationData.intro?.highlightsTitle ?? ''} onChange={e => setLocationData({ ...locationData, intro: { ...locationData.intro, highlightsTitle: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Subtitle</label>
                    <textarea value={locationData.intro?.subtitle ?? ''} onChange={e => setLocationData({ ...locationData, intro: { ...locationData.intro, subtitle: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Highlight Cards</h4>
                    {(locationData.intro?.highlights ?? []).map((item: { icon: string; title: string; description: string }, i: number) => (
                      <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                        <div className="flex gap-2 items-center">
                          <select
                            value={item.icon}
                            onChange={(e) => {
                              const arr = [...(locationData.intro?.highlights || [])]; arr[i] = { ...arr[i], icon: e.target.value };
                              setLocationData({ ...locationData, intro: { ...locationData.intro, highlights: arr } });
                            }}
                            className={`${ADMIN_SELECT_CLASS} !w-auto`}
                          >
                            {EXPLORE_ICONS.map(icon => <option key={icon} value={icon}>{icon}</option>)}
                          </select>
                          <input
                            placeholder="Title"
                            value={item.title}
                            onChange={(e) => {
                              const arr = [...(locationData.intro?.highlights || [])]; arr[i] = { ...arr[i], title: e.target.value };
                              setLocationData({ ...locationData, intro: { ...locationData.intro, highlights: arr } });
                            }}
                            className={ADMIN_INPUT_CLASS}
                          />
                          <button
                            type="button"
                            onClick={() => setLocationData({ ...locationData, intro: { ...locationData.intro, highlights: (locationData.intro?.highlights || []).filter((_: any, idx: number) => idx !== i) } })}
                            className={ADMIN_BTN_ICON_DANGER}
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          placeholder="Description"
                          value={item.description}
                          onChange={(e) => {
                            const arr = [...(locationData.intro?.highlights || [])]; arr[i] = { ...arr[i], description: e.target.value };
                            setLocationData({ ...locationData, intro: { ...locationData.intro, highlights: arr } });
                          }}
                          rows={2}
                          className={ADMIN_TEXTAREA_CLASS}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setLocationData({ ...locationData, intro: { ...locationData.intro, highlights: [...(locationData.intro?.highlights || []), { icon: 'Compass', title: '', description: '' }] } })}
                      className={ADMIN_BTN_SECONDARY}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Card
                    </button>
                  </div>
                </div>
              </AdminCard>

              <AdminCard title="Featured Section">
                <div className="space-y-4">
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Title</label>
                    <input value={locationData.featured?.title ?? ''} onChange={e => setLocationData({ ...locationData, featured: { ...locationData.featured, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Description</label>
                    <textarea value={locationData.featured?.description ?? ''} onChange={e => setLocationData({ ...locationData, featured: { ...locationData.featured, description: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                </div>
              </AdminCard>

              <AdminCard title="Explore Section">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Title</label>
                      <input value={exploreTitle} onChange={e => setExploreTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
                    </div>
                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Subtitle</label>
                      <input value={exploreSubtitle} onChange={e => setExploreSubtitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
                    </div>
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Description</label>
                    <textarea value={exploreDescription} onChange={e => setExploreDescription(e.target.value)} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Items</h4>
                    {exploreItems.map((item, i) => (
                      <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                        <div className="flex gap-2 items-center">
                          <select
                            value={item.icon}
                            onChange={(e) => {
                              const arr = [...exploreItems]; arr[i] = { ...arr[i], icon: e.target.value };
                              setExploreItems(arr);
                            }}
                            className={`${ADMIN_SELECT_CLASS} !w-auto`}
                          >
                            {EXPLORE_ICONS.map(icon => <option key={icon} value={icon}>{icon}</option>)}
                          </select>
                          <input
                            placeholder="Title"
                            value={item.title}
                            onChange={(e) => {
                              const arr = [...exploreItems]; arr[i] = { ...arr[i], title: e.target.value };
                              setExploreItems(arr);
                            }}
                            className={ADMIN_INPUT_CLASS}
                          />
                          <button type="button" onClick={() => setExploreItems(exploreItems.filter((_, idx) => idx !== i))} className={ADMIN_BTN_ICON_DANGER} title="Remove">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          placeholder="Description"
                          value={item.description}
                          onChange={(e) => {
                            const arr = [...exploreItems]; arr[i] = { ...arr[i], description: e.target.value };
                            setExploreItems(arr);
                          }}
                          rows={2}
                          className={ADMIN_TEXTAREA_CLASS}
                        />
                      </div>
                    ))}
                    <button type="button" onClick={() => setExploreItems([...exploreItems, { icon: 'Compass', title: '', description: '' }])} className={ADMIN_BTN_SECONDARY}>
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  </div>
                </div>
              </AdminCard>

              <AdminCard title="Search Section">
                <div className="space-y-4">
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Title</label>
                    <input value={locationData.search?.title ?? ''} onChange={e => setLocationData({ ...locationData, search: { ...locationData.search, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Description</label>
                    <textarea value={locationData.search?.description ?? ''} onChange={e => setLocationData({ ...locationData, search: { ...locationData.search, description: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                  </div>
                </div>
              </AdminCard>
            </>
          )}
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
                <button type="button" onClick={() => router.push(`/${locale}/admin/pages`)} className={`${ADMIN_BTN_SECONDARY} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${ADMIN_BTN_PRIMARY} flex-1`}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Featured Image" subtitle="Cover visual for the page">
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
            </div>
          </AdminCard>

          <AdminCard title="SEO" subtitle="Search engine title and description">
            <div className="space-y-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>SEO Title</label>
                <input value={seoTitle} onChange={e => setSeoTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Meta Description</label>
                <textarea value={metaDescription} onChange={e => setMetaDescription(e.target.value)} rows={3} className={ADMIN_TEXTAREA_CLASS} />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="CTA" subtitle="Call-to-action section">
            <div className="space-y-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Title</label>
                <input value={ctaTitle} onChange={e => setCtaTitle(e.target.value)} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Description</label>
                <textarea value={ctaDescription} onChange={e => setCtaDescription(e.target.value)} rows={2} className={ADMIN_TEXTAREA_CLASS} />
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
