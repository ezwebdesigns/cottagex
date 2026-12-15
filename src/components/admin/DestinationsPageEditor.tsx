'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import ProvinceSilhouette from '@/components/cottagex/ProvinceSilhouette';
import {
  ADMIN_BTN_ICON,
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminCard,
} from '@/components/admin/AdminUI';
import {
  DestinationProvinceCard,
  DestinationsHubData,
  DestinationsRegionCode,
  PROVINCE_SILHOUETTE_OPTIONS,
} from '@/lib/destinations-hub';

type DestinationsPageEditorProps = {
  value: DestinationsHubData;
  onChange: (next: DestinationsHubData) => void;
};

export default function DestinationsPageEditor({
  value,
  onChange,
}: DestinationsPageEditorProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const updateHero = (patch: Partial<DestinationsHubData['hero']>) => {
    onChange({
      ...value,
      hero: { ...value.hero, ...patch },
    });
  };

  const updateRegionLabel = (
    key: keyof DestinationsHubData['hero']['regionLabels'],
    text: string,
  ) => {
    onChange({
      ...value,
      hero: {
        ...value.hero,
        regionLabels: {
          ...value.hero.regionLabels,
          [key]: text,
        },
      },
    });
  };

  const updateProvince = (index: number, patch: Partial<DestinationProvinceCard>) => {
    const next = [...value.provinces];
    next[index] = { ...next[index], ...patch };
    onChange({ ...value, provinces: next });
  };

  const moveProvince = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= value.provinces.length) return;
    const next = [...value.provinces];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...value, provinces: next });
    setOpenIndex(target);
  };

  const removeProvince = (index: number) => {
    const next = value.provinces.filter((_, i) => i !== index);
    onChange({ ...value, provinces: next });
    setOpenIndex((curr) => (curr === index ? null : curr !== null && curr > index ? curr - 1 : curr));
  };

  const addProvince = () => {
    const nextIdx = value.provinces.length;
    const blank: DestinationProvinceCard = {
      slug: '',
      silhouetteCode: 'ontario',
      regionCode: 'central',
      name: '',
      badge: '',
      description: '',
      keywords: '',
      image: '',
      imageAlt: '',
      ctaLabel: 'Explore',
      ctaLink: '/{locale}/cottage-country/',
      subLinks: [{ label: '', href: '/{locale}/search/' }],
    };
    onChange({ ...value, provinces: [...value.provinces, blank] });
    setOpenIndex(nextIdx);
  };

  const uploadProvinceImage = async (index: number, file: File) => {
    setUploadingIndex(index);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const d = await res.json();
        if (d.url) updateProvince(index, { image: d.url });
      }
    } finally {
      setUploadingIndex(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Section 1: Hero & Filter Bar */}
      <AdminCard
        title="1 — Hero & Filter Bar Section"
        subtitle="Top banner, search input placeholder and regional filter pill labels"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={ADMIN_LABEL_CLASS}>Badge</label>
              <input
                value={value.hero.badge}
                onChange={(e) => updateHero({ badge: e.target.value })}
                className={ADMIN_INPUT_CLASS}
                placeholder="8 CANADIAN PROVINCES"
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Search Placeholder</label>
              <input
                value={value.hero.searchPlaceholder}
                onChange={(e) => updateHero({ searchPlaceholder: e.target.value })}
                className={ADMIN_INPUT_CLASS}
                placeholder="Search province or region..."
              />
            </div>
          </div>

          <div>
            <label className={ADMIN_LABEL_CLASS}>Hero Title (H1)</label>
            <input
              value={value.hero.title}
              onChange={(e) => updateHero({ title: e.target.value })}
              className={ADMIN_INPUT_CLASS}
              placeholder="Destinations Across Canada"
            />
          </div>

          <div>
            <label className={ADMIN_LABEL_CLASS}>Hero Subtitle</label>
            <textarea
              value={value.hero.subtitle}
              onChange={(e) => updateHero({ subtitle: e.target.value })}
              rows={3}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Region Filter Pill Labels
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className={ADMIN_LABEL_CLASS}>All Provinces</label>
                <input
                  value={value.hero.regionLabels.all}
                  onChange={(e) => updateRegionLabel('all', e.target.value)}
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Central</label>
                <input
                  value={value.hero.regionLabels.central}
                  onChange={(e) => updateRegionLabel('central', e.target.value)}
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>West &amp; Prairies</label>
                <input
                  value={value.hero.regionLabels.west}
                  onChange={(e) => updateRegionLabel('west', e.target.value)}
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div>
                <label className={ADMIN_LABEL_CLASS}>Atlantic Coast</label>
                <input
                  value={value.hero.regionLabels.atlantic}
                  onChange={(e) => updateRegionLabel('atlantic', e.target.value)}
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Section 2: Provinces Directory */}
      <AdminCard
        title={`2 — Provinces Directory (${value.provinces.length})`}
        subtitle="Each card renders photo, live or custom stay count, vector silhouette, summary, sub-region links and destination CTA"
      >
        <div className="space-y-3">
          {value.provinces.map((card, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={i} className={`${ADMIN_SUBCARD_CLASS} !p-0 overflow-hidden`}>
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-white/70">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-50 text-[#0f51ec] text-xs font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#191e3b] truncate">
                        {card.name || 'Untitled Province'}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">
                        {card.slug || 'no-slug'} · {card.regionCode} · {card.subLinks?.length || 0} links
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveProvince(i, -1)}
                      disabled={i === 0}
                      className={`${ADMIN_BTN_ICON} disabled:opacity-30`}
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProvince(i, 1)}
                      disabled={i === value.provinces.length - 1}
                      className={`${ADMIN_BTN_ICON} disabled:opacity-30`}
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProvince(i)}
                      className={ADMIN_BTN_ICON_DANGER}
                      title="Remove Province"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : i)}
                      className={ADMIN_BTN_ICON}
                      title={isOpen ? 'Collapse' : 'Expand'}
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="p-4 pt-3 border-t border-slate-100 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Province Name</label>
                        <input
                          value={card.name}
                          onChange={(e) => updateProvince(i, { name: e.target.value })}
                          className={ADMIN_INPUT_CLASS}
                          placeholder="Ontario"
                        />
                      </div>
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Province Slug</label>
                        <input
                          value={card.slug}
                          onChange={(e) => updateProvince(i, { slug: e.target.value })}
                          className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                          placeholder="ontario"
                        />
                      </div>
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Region Group</label>
                        <select
                          value={card.regionCode}
                          onChange={(e) =>
                            updateProvince(i, {
                              regionCode: e.target.value as DestinationsRegionCode,
                            })
                          }
                          className={ADMIN_SELECT_CLASS}
                        >
                          <option value="central">Central Canada</option>
                          <option value="west">West &amp; Prairies</option>
                          <option value="atlantic">Atlantic Coast</option>
                        </select>
                      </div>
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Custom Badge (Optional)</label>
                        <input
                          value={card.badge}
                          onChange={(e) => updateProvince(i, { badge: e.target.value })}
                          className={ADMIN_INPUT_CLASS}
                          placeholder="Auto live DB count"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4 items-center">
                      <div className="space-y-3">
                        <div>
                          <label className={ADMIN_LABEL_CLASS}>Silhouette Shape</label>
                          <select
                            value={card.silhouetteCode || card.slug}
                            onChange={(e) => updateProvince(i, { silhouetteCode: e.target.value })}
                            className={ADMIN_SELECT_CLASS}
                          >
                            {PROVINCE_SILHOUETTE_OPTIONS.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={ADMIN_LABEL_CLASS}>Cover Image URL</label>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              value={card.image}
                              onChange={(e) => updateProvince(i, { image: e.target.value })}
                              className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                              placeholder="https://..."
                            />
                            <label className={ADMIN_BTN_SECONDARY}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingIndex === i ? 'Uploading...' : 'Upload'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) uploadProvinceImage(i, f);
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-white border border-slate-200/80">
                        <ProvinceSilhouette
                          code={card.silhouetteCode || card.slug}
                          className="h-14 w-16 shrink-0"
                        />
                        {card.image && (
                          <img
                            src={card.image}
                            alt={card.imageAlt || card.name}
                            className="h-14 w-14 rounded-xl object-cover border border-slate-100 shrink-0"
                            loading="lazy"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Image Alt Text (SEO)</label>
                      <input
                        value={card.imageAlt}
                        onChange={(e) => updateProvince(i, { imageAlt: e.target.value })}
                        className={ADMIN_INPUT_CLASS}
                        maxLength={255}
                      />
                    </div>

                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Short Description</label>
                      <textarea
                        value={card.description}
                        onChange={(e) => updateProvince(i, { description: e.target.value })}
                        rows={2}
                        className={ADMIN_TEXTAREA_CLASS}
                      />
                    </div>

                    <div>
                      <label className={ADMIN_LABEL_CLASS}>Search Keywords (hidden helper for live filter)</label>
                      <input
                        value={card.keywords}
                        onChange={(e) => updateProvince(i, { keywords: e.target.value })}
                        className={ADMIN_INPUT_CLASS}
                        placeholder="ontario muskoka haliburton lakes..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Card CTA Label</label>
                        <input
                          value={card.ctaLabel}
                          onChange={(e) => updateProvince(i, { ctaLabel: e.target.value })}
                          className={ADMIN_INPUT_CLASS}
                          placeholder="Explore Ontario"
                        />
                      </div>
                      <div>
                        <label className={ADMIN_LABEL_CLASS}>Card CTA Link</label>
                        <input
                          value={card.ctaLink}
                          onChange={(e) => updateProvince(i, { ctaLink: e.target.value })}
                          className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                          placeholder="/{locale}/cottage-country/ontario"
                        />
                      </div>
                    </div>

                    {/* Sub-region Links */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Sub-Region Links
                      </h5>
                      {(card.subLinks || []).map((sub, si) => (
                        <div key={si} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
                          <input
                            placeholder="Label (e.g. Cottages in Muskoka)"
                            value={sub.label}
                            onChange={(e) => {
                              const nextLinks = [...(card.subLinks || [])];
                              nextLinks[si] = { ...nextLinks[si], label: e.target.value };
                              updateProvince(i, { subLinks: nextLinks });
                            }}
                            className={ADMIN_INPUT_CLASS}
                          />
                          <input
                            placeholder="URL (e.g. /{locale}/search/ontario?city=Muskoka)"
                            value={sub.href}
                            onChange={(e) => {
                              const nextLinks = [...(card.subLinks || [])];
                              nextLinks[si] = { ...nextLinks[si], href: e.target.value };
                              updateProvince(i, { subLinks: nextLinks });
                            }}
                            className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextLinks = (card.subLinks || []).filter((_, idx) => idx !== si);
                              updateProvince(i, { subLinks: nextLinks });
                            }}
                            className={ADMIN_BTN_ICON_DANGER}
                            title="Remove Link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateProvince(i, {
                            subLinks: [
                              ...(card.subLinks || []),
                              { label: '', href: `/{locale}/search/${card.slug || ''}` },
                            ],
                          })
                        }
                        className={ADMIN_BTN_SECONDARY}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Sub-Region Link
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <button type="button" onClick={addProvince} className={ADMIN_BTN_SECONDARY}>
            <Plus className="w-3.5 h-3.5" /> Add Province Card
          </button>
        </div>
      </AdminCard>

      {/* Section 3: Editorial Content */}
      <AdminCard
        title="3 — Editorial Content Section"
        subtitle="Displayed below the provinces grid for SEO and reader guidance (optional)"
      >
        <div className="space-y-4">
          <div>
            <label className={ADMIN_LABEL_CLASS}>Section Title</label>
            <input
              value={value.editorial.title}
              onChange={(e) =>
                onChange({ ...value, editorial: { ...value.editorial, title: e.target.value } })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </div>
          <div>
            <label className={ADMIN_LABEL_CLASS}>
              Paragraphs (separate paragraphs with a blank line)
            </label>
            <textarea
              value={value.editorial.body}
              onChange={(e) =>
                onChange({ ...value, editorial: { ...value.editorial, body: e.target.value } })
              }
              rows={6}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </div>
        </div>
      </AdminCard>

      {/* Section 4: Bottom CTA Banner */}
      <AdminCard
        title="4 — Bottom CTA Banner"
        subtitle="Call-to-action card displayed at the bottom of the destinations page"
      >
        <div className="space-y-4">
          <div>
            <label className={ADMIN_LABEL_CLASS}>CTA Title</label>
            <input
              value={value.bottomCta.title}
              onChange={(e) =>
                onChange({
                  ...value,
                  bottomCta: { ...value.bottomCta, title: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </div>
          <div>
            <label className={ADMIN_LABEL_CLASS}>CTA Description</label>
            <textarea
              value={value.bottomCta.description}
              onChange={(e) =>
                onChange({
                  ...value,
                  bottomCta: { ...value.bottomCta, description: e.target.value },
                })
              }
              rows={2}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={ADMIN_LABEL_CLASS}>Primary Button Text</label>
              <input
                value={value.bottomCta.primaryText}
                onChange={(e) =>
                  onChange({
                    ...value,
                    bottomCta: { ...value.bottomCta, primaryText: e.target.value },
                  })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Primary Button Link</label>
              <input
                value={value.bottomCta.primaryLink}
                onChange={(e) =>
                  onChange({
                    ...value,
                    bottomCta: { ...value.bottomCta, primaryLink: e.target.value },
                  })
                }
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Secondary Button Text (Optional)</label>
              <input
                value={value.bottomCta.secondaryText}
                onChange={(e) =>
                  onChange({
                    ...value,
                    bottomCta: { ...value.bottomCta, secondaryText: e.target.value },
                  })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Secondary Button Link</label>
              <input
                value={value.bottomCta.secondaryLink}
                onChange={(e) =>
                  onChange({
                    ...value,
                    bottomCta: { ...value.bottomCta, secondaryLink: e.target.value },
                  })
                }
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </div>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}
