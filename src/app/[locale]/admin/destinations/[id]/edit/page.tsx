'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Eye, Plus, Trash2, Upload, Languages, Loader2 } from 'lucide-react';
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

const EXPLORE_ICONS = ['Waves', 'Trees', 'Compass', 'MapPin', 'Mountain', 'TreePine', 'Sunrise'];

export default function EditDestinationPage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [locationData, setLocationData] = useState<any>({ hero: {}, intro: { highlights: [] }, featured: {}, cta: {}, search: { columns: [] }, learnMore: { faq: [] }, about: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageLocale, setPageLocale] = useState<'en' | 'fr'>('en');
  const [translationOf, setTranslationOf] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  const translateDestination = async () => {
    if (pageLocale !== 'en' || translationOf) return;
    setTranslating(true);
    try {
      const res = await fetch(`/api/admin/pages/${params.id}/translate`, {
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
    }
    setTranslating(false);
  };

  useEffect(() => {
    fetch(`/api/admin/pages/${params.id}`).then(r => r.json()).then(data => {
      const p = data.page;
      setTitle(p.title); setSlug(p.slug);
      setSeoTitle(p.seoTitle); setMetaDescription(p.metaDescription);
      setFeaturedImage(p.featuredImage || ''); setIsPublished(p.isPublished);
      setPageLocale(p.locale || 'en');
      setTranslationOf(p.translationOf || null);
      setLocationData(typeof p.locationData === 'object' && p.locationData !== null ? p.locationData : { hero: {}, intro: { highlights: [] }, featured: {}, cta: {}, search: { columns: [] }, learnMore: { faq: [] }, about: {} });
      setLoading(false);
    });
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/admin/pages/${params.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, slug, seoTitle, metaDescription, featuredImage, locationData, isPublished }),
    });
    setSaving(false);
    router.push(`/${locale}/admin/destinations`);
  }

  if (loading) return <AdminLoadingState label="Loading destination..." />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AdminPageHeader
        title="Edit Destination"
        description={`Published at /cottage-country/${slug || '...'}`}
        backHref={`/${locale}/admin/destinations`}
        backLabel="Back to Destinations"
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
                onClick={translateDestination}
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
                onClick={() => window.open(`/${pageLocale}/cottage-country/${slug}?preview=1`, '_blank')}
                className={ADMIN_BTN_SECONDARY}
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            )}
            <button type="button" onClick={() => router.push(`/${locale}/admin/destinations`)} className={ADMIN_BTN_SECONDARY}>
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
          <AdminCard title="Destination Basics" subtitle="Name and URL slug">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Name</label>
                <input value={title} onChange={e => setTitle(e.target.value)} className={ADMIN_INPUT_CLASS} required />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Slug</label>
                <input value={slug} onChange={e => setSlug(e.target.value)} className={`${ADMIN_INPUT_CLASS} font-mono text-xs`} />
              </div>
            </div>
          </AdminCard>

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
                    <Upload className="w-3.5 h-3.5" /> Upload Image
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
              <div>
                <label className={ADMIN_LABEL_CLASS}>Intro Side Image</label>
                <div className="flex items-center gap-3">
                  {locationData.intro?.image && <img src={locationData.intro.image} alt={locationData.intro?.imageAlt || ''} className="w-16 h-16 rounded-2xl object-cover border border-slate-100" loading="lazy" />}
                  <label className={ADMIN_BTN_SECONDARY}>
                    <Upload className="w-3.5 h-3.5" /> Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]; if (!file) return;
                        const fd = new FormData(); fd.append('file', file);
                        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                        if (res.ok) { const d = await res.json(); setLocationData({ ...locationData, intro: { ...locationData.intro, image: d.url } }); }
                      }}
                    />
                  </label>
                </div>
                <div className="mt-2.5">
                  <label className={ADMIN_LABEL_CLASS}>Intro Image Alt Text (SEO)</label>
                  <input value={locationData.intro?.imageAlt ?? ''} onChange={e => setLocationData({ ...locationData, intro: { ...locationData.intro, imageAlt: e.target.value } })} maxLength={255} className={ADMIN_INPUT_CLASS} placeholder="Describe the intro image for SEO & accessibility" />
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Highlight Cards</h4>
                {(locationData.intro?.highlights ?? []).map((item: any, i: number) => (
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
              <div>
                <label className={ADMIN_LABEL_CLASS}>Shortcode <span className="text-slate-400 font-normal">(ex: <code className="text-[#0f51ec]">[ontario, rating, 6]</code>)</span></label>
                <input value={locationData.featured?.shortcode ?? ''} onChange={e => setLocationData({ ...locationData, featured: { ...locationData.featured, shortcode: e.target.value } })} className={`${ADMIN_INPUT_CLASS} font-mono text-xs`} placeholder="[province, category, limit]" />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Learn More Section">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-3 space-y-3">
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Title</label>
                  <input value={locationData.learnMore?.title ?? ''} onChange={e => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Subtitle</label>
                  <input value={locationData.learnMore?.subtitle ?? ''} onChange={e => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, subtitle: e.target.value } })} className={ADMIN_INPUT_CLASS} placeholder="A short subtitle above the title" />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Description</label>
                  <textarea value={locationData.learnMore?.description ?? ''} onChange={e => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, description: e.target.value } })} rows={4} className={ADMIN_TEXTAREA_CLASS} />
                </div>
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">FAQ Items</h4>
                  {(locationData.learnMore?.faq ?? []).map((item: any, i: number) => (
                    <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Question {i + 1}</span>
                        <button
                          type="button"
                          onClick={() => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, faq: (locationData.learnMore?.faq || []).filter((_: any, idx: number) => idx !== i) } })}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Remove FAQ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        placeholder="Question"
                        value={item.q}
                        onChange={(e) => {
                          const arr = [...(locationData.learnMore?.faq || [])]; arr[i] = { ...arr[i], q: e.target.value };
                          setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, faq: arr } });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <textarea
                        placeholder="Answer"
                        value={item.a}
                        onChange={(e) => {
                          const arr = [...(locationData.learnMore?.faq || [])]; arr[i] = { ...arr[i], a: e.target.value };
                          setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, faq: arr } });
                        }}
                        rows={3}
                        className={ADMIN_TEXTAREA_CLASS}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, faq: [...(locationData.learnMore?.faq || []), { q: '', a: '' }] } })}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add FAQ Item
                  </button>
                </div>
              </div>
              <div className="md:col-span-2 space-y-3">
                <label className={ADMIN_LABEL_CLASS}>Image</label>
                {locationData.learnMore?.image && <img src={locationData.learnMore.image} alt={locationData.learnMore?.imageAlt || ''} className="w-full aspect-[4/3] rounded-2xl object-cover border border-slate-100" loading="lazy" />}
                <div className="flex items-center gap-2">
                  <label className={ADMIN_BTN_SECONDARY}>
                    <Upload className="w-3.5 h-3.5" />
                    {locationData.learnMore?.image ? 'Change' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]; if (!file) return;
                        const fd = new FormData(); fd.append('file', file);
                        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                        if (res.ok) { const d = await res.json(); setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, image: d.url } }); }
                      }}
                    />
                  </label>
                  {locationData.learnMore?.image && <button type="button" onClick={() => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, image: '' } })} className="text-xs font-semibold text-red-500 cursor-pointer">Remove</button>}
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Image Alt Text (SEO)</label>
                  <input value={locationData.learnMore?.imageAlt ?? ''} onChange={e => setLocationData({ ...locationData, learnMore: { ...locationData.learnMore, imageAlt: e.target.value } })} maxLength={255} className={ADMIN_INPUT_CLASS} placeholder="Describe the image for SEO & accessibility" />
                </div>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="About Section">
            <div className="space-y-4">
              <div>
                <label className={ADMIN_LABEL_CLASS}>Title</label>
                <input value={locationData.about?.title ?? ''} onChange={e => setLocationData({ ...locationData, about: { ...locationData.about, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Content <span className="text-slate-400 font-normal">(displayed justified, full width)</span></label>
                <textarea value={locationData.about?.content ?? ''} onChange={e => setLocationData({ ...locationData, about: { ...locationData.about, content: e.target.value } })} rows={6} className={ADMIN_TEXTAREA_CLASS} />
              </div>
            </div>
          </AdminCard>

          <AdminCard title="CTA Section">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-3 space-y-3">
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Title</label>
                  <input value={locationData.cta?.title ?? ''} onChange={e => setLocationData({ ...locationData, cta: { ...locationData.cta, title: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Description</label>
                  <textarea value={locationData.cta?.description ?? ''} onChange={e => setLocationData({ ...locationData, cta: { ...locationData.cta, description: e.target.value } })} rows={3} className={ADMIN_TEXTAREA_CLASS} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Button Text</label>
                    <input value={locationData.cta?.buttonText ?? ''} onChange={e => setLocationData({ ...locationData, cta: { ...locationData.cta, buttonText: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={ADMIN_LABEL_CLASS}>Button Link</label>
                    <input value={locationData.cta?.buttonLink ?? ''} onChange={e => setLocationData({ ...locationData, cta: { ...locationData.cta, buttonLink: e.target.value } })} className={ADMIN_INPUT_CLASS} />
                  </div>
                </div>
              </div>
              <div className="md:col-span-2 space-y-3">
                <label className={ADMIN_LABEL_CLASS}>Image</label>
                {locationData.cta?.image && <img src={locationData.cta.image} alt={locationData.cta?.imageAlt || ''} className="w-full aspect-[4/3] rounded-2xl object-cover border border-slate-100" loading="lazy" />}
                <div className="flex items-center gap-2">
                  <label className={ADMIN_BTN_SECONDARY}>
                    <Upload className="w-3.5 h-3.5" />
                    {locationData.cta?.image ? 'Change' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]; if (!file) return;
                        const fd = new FormData(); fd.append('file', file);
                        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                        if (res.ok) { const d = await res.json(); setLocationData({ ...locationData, cta: { ...locationData.cta, image: d.url } }); }
                      }}
                    />
                  </label>
                  {locationData.cta?.image && <button type="button" onClick={() => setLocationData({ ...locationData, cta: { ...locationData.cta, image: '' } })} className="text-xs font-semibold text-red-500 cursor-pointer">Remove</button>}
                </div>
                <div>
                  <label className={ADMIN_LABEL_CLASS}>Image Alt Text (SEO)</label>
                  <input value={locationData.cta?.imageAlt ?? ''} onChange={e => setLocationData({ ...locationData, cta: { ...locationData.cta, imageAlt: e.target.value } })} maxLength={255} className={ADMIN_INPUT_CLASS} placeholder="Describe the image for SEO & accessibility" />
                </div>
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
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Columns (4 columns)</h4>
                {(locationData.search?.columns ?? []).map((col: any, ci: number) => (
                  <div key={ci} className={`${ADMIN_SUBCARD_CLASS} space-y-3`}>
                    <div className="flex items-center gap-2">
                      <input
                        placeholder="Column Title"
                        value={col.title}
                        onChange={(e) => {
                          const arr = [...(locationData.search?.columns || [])]; arr[ci] = { ...arr[ci], title: e.target.value };
                          setLocationData({ ...locationData, search: { ...locationData.search, columns: arr } });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={() => setLocationData({ ...locationData, search: { ...locationData.search, columns: (locationData.search?.columns || []).filter((_: any, idx: number) => idx !== ci) } })}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Remove Column"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Links</p>
                      {(col.links ?? []).map((link: any, li: number) => (
                        <div key={li} className="flex gap-2 items-center">
                          <input
                            placeholder="Text"
                            value={link.text}
                            onChange={(e) => {
                              const arr = [...(locationData.search?.columns || [])];
                              const links = [...(arr[ci].links || [])]; links[li] = { ...links[li], text: e.target.value };
                              arr[ci] = { ...arr[ci], links };
                              setLocationData({ ...locationData, search: { ...locationData.search, columns: arr } });
                            }}
                            className={ADMIN_INPUT_CLASS}
                          />
                          <input
                            placeholder="URL"
                            value={link.url}
                            onChange={(e) => {
                              const arr = [...(locationData.search?.columns || [])];
                              const links = [...(arr[ci].links || [])]; links[li] = { ...links[li], url: e.target.value };
                              arr[ci] = { ...arr[ci], links };
                              setLocationData({ ...locationData, search: { ...locationData.search, columns: arr } });
                            }}
                            className={`${ADMIN_INPUT_CLASS} font-mono`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const arr = [...(locationData.search?.columns || [])];
                              const links = (arr[ci].links || []).filter((_: any, idx: number) => idx !== li);
                              arr[ci] = { ...arr[ci], links };
                              setLocationData({ ...locationData, search: { ...locationData.search, columns: arr } });
                            }}
                            className={ADMIN_BTN_ICON_DANGER}
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const arr = [...(locationData.search?.columns || [])];
                          const links = [...(arr[ci].links || []), { text: '', url: '' }];
                          arr[ci] = { ...arr[ci], links };
                          setLocationData({ ...locationData, search: { ...locationData.search, columns: arr } });
                        }}
                        className={ADMIN_BTN_SECONDARY}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Link
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setLocationData({ ...locationData, search: { ...locationData.search, columns: [...(locationData.search?.columns || []), { title: '', links: [] }] } })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Column
                </button>
              </div>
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
                <button type="button" onClick={() => router.push(`/${locale}/admin/destinations`)} className={`${ADMIN_BTN_SECONDARY} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${ADMIN_BTN_PRIMARY} flex-1`}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Featured Image" subtitle="Cover visual for the destination">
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
        </div>
      </div>
    </form>
  );
}
