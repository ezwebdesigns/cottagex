'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Save, Loader2, Plus, Trash2 } from 'lucide-react';
import ImageUploader from '@/components/admin/ImageUploader';
import {
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminAccordion,
  AdminBadge,
  AdminLoadingState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

export default function AdminSearchPage() {
  const { locale } = useParams<{ locale: string }>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string>('hero');

  const [hero, setHero] = useState<any>(null);
  const [categories, setCategories] = useState<any>(null);
  const [results, setResults] = useState<any>(null);
  const [cta, setCta] = useState<any>(null);
  const [faq, setFaq] = useState<any>(null);
  const [inspirations, setInspirations] = useState<any>(null);

  const fetchSection = useCallback(async (section: string) => {
    const res = await fetch(`/api/admin/settings?section=${section}&locale=${locale}`);
    if (!res.ok) return null;
    const json = await res.json();
    return json.data;
  }, [locale]);

  useEffect(() => {
    fetchSection('search_hero').then(d => setHero(d ?? { title: '', subtitle: '' }));
    fetchSection('search_categories').then(d => setCategories(d ?? { items: [] }));
    fetchSection('search_results').then(d => setResults(d ?? { title: 'Results', subtitle: 'All locations', sort: 'newest' }));
    fetchSection('search_cta').then(d => setCta(d ?? { title: '', description: '', buttonText: '', buttonLink: '', image: '', imageAlt: '' }));
    fetchSection('search_faq').then(d => setFaq(d ?? { items: [], note: '' }));
    fetchSection('search_inspirations').then(d => setInspirations(d ?? { title: '', items: [] }));
  }, [fetchSection]);

  const saveSection = async (section: string, data: any) => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, data, locale }),
      });
      if (res.ok) {
        setSaved(true);
      } else {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        setError(err.error || 'Save failed');
      }
    } catch {
      setError('Network error — check console');
    } finally {
      setSaving(false);
    }
  };

  if (!hero) return <AdminLoadingState label="Loading search settings..." />;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Search"
        description="Configure the search results page content"
        actions={
          <>
            {saved && <AdminBadge tone="green">Saved</AdminBadge>}
            {error && <AdminBadge tone="red">{error}</AdminBadge>}
          </>
        }
      />

      <div className="space-y-4">
        {/* 1 — Hero */}
        <AdminAccordion
          title="1 — Hero"
          id="hero"
          isOpen={openSection === 'hero'}
          onToggle={() => setOpenSection(openSection === 'hero' ? '' : 'hero')}
        >
          <Field label="Title" value={hero.title} onChange={(v) => setHero({ ...hero, title: v })} />
          <Field label="Subtitle" value={hero.subtitle} onChange={(v) => setHero({ ...hero, subtitle: v })} textarea />
          <SaveButton onClick={() => saveSection('search_hero', hero)} saving={saving} />
        </AdminAccordion>

        {/* 2 — Categories */}
        {categories && (
          <AdminAccordion
            title="2 — Categories"
            id="categories"
            subtitle="These categories are independent from the homepage categories."
            isOpen={openSection === 'categories'}
            onToggle={() => setOpenSection(openSection === 'categories' ? '' : 'categories')}
          >
            <div className="space-y-3">
              {categories.items.map((item: any, i: number) => (
                <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Category {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const newItems = categories.items.filter((_: any, idx: number) => idx !== i);
                        setCategories({ ...categories, items: newItems });
                      }}
                      className={ADMIN_BTN_ICON_DANGER}
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      placeholder="ID (ex: lakefront)"
                      value={item.id}
                      onChange={(e) => {
                        const arr = [...categories.items]; arr[i] = { ...arr[i], id: e.target.value };
                        setCategories({ ...categories, items: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <select
                      value={item.icon}
                      onChange={(e) => {
                        const arr = [...categories.items]; arr[i] = { ...arr[i], icon: e.target.value };
                        setCategories({ ...categories, items: arr });
                      }}
                      className={ADMIN_SELECT_CLASS}
                    >
                      {['Sailboat', 'Bath', 'Users', 'Gem', 'PawPrint', 'Kayak', 'Mountain', 'Heart', 'Home', 'Trees', 'TreePine', 'Umbrella', 'Building2', 'Snowflake', 'Waves', 'Footprints', 'Compass', 'MapPin', 'Sunrise'].map(icon => (
                        <option key={icon} value={icon}>{icon}</option>
                      ))}
                    </select>
                    <input
                      placeholder="Label (English)"
                      value={item.labelEn}
                      onChange={(e) => {
                        const arr = [...categories.items]; arr[i] = { ...arr[i], labelEn: e.target.value };
                        setCategories({ ...categories, items: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <input
                      placeholder="Label (French)"
                      value={item.labelFr}
                      onChange={(e) => {
                        const arr = [...categories.items]; arr[i] = { ...arr[i], labelFr: e.target.value };
                        setCategories({ ...categories, items: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </div>
                  <input
                    placeholder="Link (ex: /en/search/lakefront)"
                    value={item.link}
                    onChange={(e) => {
                      const arr = [...categories.items]; arr[i] = { ...arr[i], link: e.target.value };
                      setCategories({ ...categories, items: arr });
                    }}
                    className={ADMIN_INPUT_CLASS}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setCategories({ ...categories, items: [...categories.items, { id: '', labelEn: '', labelFr: '', icon: 'Compass', link: '' }] })}
                className={ADMIN_BTN_SECONDARY}
              >
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            </div>
            <SaveButton onClick={() => saveSection('search_categories', categories)} saving={saving} />
          </AdminAccordion>
        )}

        {/* 3 — Results */}
        {results && (
          <AdminAccordion
            title="3 — Results"
            id="results"
            subtitle="Configure the header shown above the cottage grid. The cottage data comes from the database."
            isOpen={openSection === 'results'}
            onToggle={() => setOpenSection(openSection === 'results' ? '' : 'results')}
          >
            <Field label="Title" value={results.title} onChange={(v) => setResults({ ...results, title: v })} />
            <Field label="Subtitle" value={results.subtitle} onChange={(v) => setResults({ ...results, subtitle: v })} />
            <div>
              <label className={ADMIN_LABEL_CLASS}>Default Sort</label>
              <select
                value={results.sort}
                onChange={(e) => setResults({ ...results, sort: e.target.value })}
                className={ADMIN_SELECT_CLASS}
              >
                <option value="newest">Newest</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
            <SaveButton onClick={() => saveSection('search_results', results)} saving={saving} />
          </AdminAccordion>
        )}

        {/* 4 — CTA */}
        {cta && (
          <AdminAccordion
            title="4 — CTA Section"
            id="cta"
            subtitle="Content is independent from the destination pages. Title supports line breaks with \n."
            isOpen={openSection === 'cta'}
            onToggle={() => setOpenSection(openSection === 'cta' ? '' : 'cta')}
          >
            <Field label="Title" value={cta.title} onChange={(v) => setCta({ ...cta, title: v })} />
            <Field label="Description" value={cta.description} onChange={(v) => setCta({ ...cta, description: v })} textarea />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Button Text" value={cta.buttonText} onChange={(v) => setCta({ ...cta, buttonText: v })} />
              <Field label="Button Link" value={cta.buttonLink} onChange={(v) => setCta({ ...cta, buttonLink: v })} />
            </div>
            <ImageUploader label="Image" value={cta.image} onChange={(v) => setCta({ ...cta, image: v })} />
            <Field label="Image Alt Text (SEO)" value={cta.imageAlt} onChange={(v) => setCta({ ...cta, imageAlt: v })} maxLength={255} />
            <SaveButton onClick={() => saveSection('search_cta', cta)} saving={saving} />
          </AdminAccordion>
        )}

        {/* 5 — FAQ */}
        {faq && (
          <AdminAccordion
            title="5 — FAQ"
            id="faq"
            subtitle="Accordion between CTA and Inspirations. Use {location} and {province} placeholders — they are filled from the URL at render time."
            isOpen={openSection === 'faq'}
            onToggle={() => setOpenSection(openSection === 'faq' ? '' : 'faq')}
          >
            <div className={`${ADMIN_SUBCARD_CLASS} space-y-4`}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Right Panel (third column)</h4>
              <Field label="Panel Title (H2)" value={faq.noteTitle} onChange={(v) => setFaq({ ...faq, noteTitle: v })} />
              <Field label="Panel Text" value={faq.note} onChange={(v) => setFaq({ ...faq, note: v })} textarea />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ImageUploader label="Logo 1 (VRBO)" value={faq.logo1} onChange={(v) => setFaq({ ...faq, logo1: v })} />
                <ImageUploader label="Logo 2 (Expedia)" value={faq.logo2} onChange={(v) => setFaq({ ...faq, logo2: v })} />
              </div>
              <p className="text-[11px] text-slate-400">Tertiary-colour #77e1fb panel on the right, centred with logos below the text.</p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">FAQ Items</h4>
              <div className="space-y-3">
                {faq.items.map((item: any, i: number) => (
                  <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Question {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = faq.items.filter((_: any, idx: number) => idx !== i);
                          setFaq({ ...faq, items: newItems });
                        }}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      placeholder="Question"
                      value={item.q}
                      onChange={(e) => {
                        const arr = [...faq.items]; arr[i] = { ...arr[i], q: e.target.value };
                        setFaq({ ...faq, items: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <textarea
                      placeholder="Answer"
                      value={item.a}
                      onChange={(e) => {
                        const arr = [...faq.items]; arr[i] = { ...arr[i], a: e.target.value };
                        setFaq({ ...faq, items: arr });
                      }}
                      rows={3}
                      className={ADMIN_TEXTAREA_CLASS}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setFaq({ ...faq, items: [...(faq.items || []), { q: '', a: '' }] })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add FAQ Item
                </button>
              </div>
            </div>
            <SaveButton onClick={() => saveSection('search_faq', faq)} saving={saving} />
          </AdminAccordion>
        )}

        {/* 6 — Inspirations */}
        {inspirations && (
          <AdminAccordion
            title="6 — Inspirations"
            id="inspirations"
            isOpen={openSection === 'inspirations'}
            onToggle={() => setOpenSection(openSection === 'inspirations' ? '' : 'inspirations')}
          >
            <Field label="Title" value={inspirations.title} onChange={(v) => setInspirations({ ...inspirations, title: v })} />
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Inspiration Items</h4>
              <div className="space-y-3">
                {(inspirations.items ?? []).map((item: any, i: number) => (
                  <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Item {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = inspirations.items.filter((_: any, idx: number) => idx !== i);
                          setInspirations({ ...inspirations, items: newItems });
                        }}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        placeholder="City (e.g. Muskoka)"
                        value={item.city}
                        onChange={(e) => {
                          const arr = [...inspirations.items]; arr[i] = { ...arr[i], city: e.target.value };
                          setInspirations({ ...inspirations, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <input
                        placeholder="Category (e.g. Lakefront)"
                        value={item.category}
                        onChange={(e) => {
                          const arr = [...inspirations.items]; arr[i] = { ...arr[i], category: e.target.value };
                          setInspirations({ ...inspirations, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <input
                        placeholder="Tab (used to group items, e.g. Ontario)"
                        value={item.tab}
                        onChange={(e) => {
                          const arr = [...inspirations.items]; arr[i] = { ...arr[i], tab: e.target.value };
                          setInspirations({ ...inspirations, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <input
                        placeholder="Link (e.g. /en/search/muskoka)"
                        value={item.link}
                        onChange={(e) => {
                          const arr = [...inspirations.items]; arr[i] = { ...arr[i], link: e.target.value };
                          setInspirations({ ...inspirations, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setInspirations({ ...inspirations, items: [...(inspirations.items || []), { city: '', category: '', tab: '', link: '' }] })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>
            </div>
            <SaveButton onClick={() => saveSection('search_inspirations', inspirations)} saving={saving} />
          </AdminAccordion>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, textarea, maxLength }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean; maxLength?: number }) {
  return (
    <div>
      <label className={ADMIN_LABEL_CLASS}>{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={maxLength} className={ADMIN_TEXTAREA_CLASS} />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} className={ADMIN_INPUT_CLASS} />
      )}
    </div>
  );
}

function SaveButton({ onClick, saving }: { onClick: () => void; saving: boolean }) {
  return (
    <div className="pt-2">
      <button type="button" onClick={onClick} disabled={saving} className={ADMIN_BTN_PRIMARY}>
        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        Save
      </button>
    </div>
  );
}
