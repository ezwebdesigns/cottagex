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
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const uploadImageFile = async (key: string, file: File): Promise<string | null> => {
    setUploadingKey(key);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      if (!res.ok) return null;
      const d = await res.json();
      return d.url || null;
    } finally {
      setUploadingKey(null);
    }
  };

  const updateHero = (patch: Partial<DestinationsHubData['hero']>) => {
    onChange({
      ...value,
      hero: { ...value.hero, ...patch },
    });
  };

  const updateEditorial = (patch: Partial<DestinationsHubData['editorial']>) => {
    onChange({
      ...value,
      editorial: { ...value.editorial, ...patch },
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
      name: '',
      badge: '',
      description: '',
      image: '',
      imageAlt: '',
      mapImage: '',
      mapImageAlt: '',
      ctaLabel: 'Explore',
      ctaLink: '/{locale}/cottage-country/',
      subLinks: [{ label: '', href: '/{locale}/search/' }],
    };
    onChange({ ...value, provinces: [...value.provinces, blank] });
    setOpenIndex(nextIdx);
  };

  return (
    <div className="space-y-4">
      {/* Section 1: Hero */}
      <AdminCard
        title="1 — Hero Section"
        subtitle="Top banner with left copy and right showcase image"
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
              <label className={ADMIN_LABEL_CLASS}>Hero Title (H1)</label>
              <input
                value={value.hero.title}
                onChange={(e) => updateHero({ title: e.target.value })}
                className={ADMIN_INPUT_CLASS}
                placeholder="Destinations Across Canada"
              />
            </div>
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

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <label className={ADMIN_LABEL_CLASS}>Hero Image</label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {value.hero.image && (
                <img
                  src={value.hero.image}
                  alt={value.hero.imageAlt || ''}
                  className="w-28 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                  loading="lazy"
                />
              )}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={value.hero.image}
                    onChange={(e) => updateHero({ image: e.target.value })}
                    className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[200px]`}
                    placeholder="https://..."
                  />
                  <label className={ADMIN_BTN_SECONDARY}>
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingKey === 'hero' ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadImageFile('hero', f);
                        if (url) updateHero({ image: url });
                      }}
                    />
                  </label>
                  {value.hero.image && (
                    <button
                      type="button"
                      onClick={() => updateHero({ image: '' })}
                      className="text-xs font-semibold text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  value={value.hero.imageAlt}
                  onChange={(e) => updateHero({ imageAlt: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Hero Image Alt Text (SEO)"
                  maxLength={255}
                />
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Section 2: Provinces Directory */}
      <AdminCard
        title={`2 — Provinces Directory (${value.provinces.length})`}
        subtitle="Each card renders cover photo, live or custom stay badge, uploaded province map image (or fallback silhouette), summary, sub-region links and destination CTA"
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
                        {card.slug || 'no-slug'} · {card.subLinks?.length || 0} links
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                        <label className={ADMIN_LABEL_CLASS}>Custom Badge (Optional)</label>
                        <input
                          value={card.badge}
                          onChange={(e) => updateProvince(i, { badge: e.target.value })}
                          className={ADMIN_INPUT_CLASS}
                          placeholder="Auto live DB count"
                        />
                      </div>
                    </div>

                    {/* Cover Image Uploader */}
                    <div className="p-3 rounded-2xl bg-white border border-slate-200/80 space-y-2.5">
                      <label className={ADMIN_LABEL_CLASS}>Province Cover Photo</label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        {card.image && (
                          <img
                            src={card.image}
                            alt={card.imageAlt || card.name}
                            className="h-16 w-24 rounded-xl object-cover border border-slate-100 shrink-0"
                            loading="lazy"
                          />
                        )}
                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              value={card.image}
                              onChange={(e) => updateProvince(i, { image: e.target.value })}
                              className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                              placeholder="https://..."
                            />
                            <label className={ADMIN_BTN_SECONDARY}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingKey === `cov-${i}` ? 'Uploading...' : 'Upload Photo'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await uploadImageFile(`cov-${i}`, f);
                                  if (url) updateProvince(i, { image: url });
                                }}
                              />
                            </label>
                            {card.image && (
                              <button
                                type="button"
                                onClick={() => updateProvince(i, { image: '' })}
                                className="text-xs font-semibold text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <input
                            value={card.imageAlt}
                            onChange={(e) => updateProvince(i, { imageAlt: e.target.value })}
                            className={ADMIN_INPUT_CLASS}
                            placeholder="Cover Photo Alt Text (SEO)"
                            maxLength={255}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Province Map Image Uploader (plus fallback silhouette selector) */}
                    <div className="p-3 rounded-2xl bg-white border border-slate-200/80 space-y-2.5">
                      <label className={ADMIN_LABEL_CLASS}>Province Map Image (Card Centerpiece)</label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="h-16 w-20 rounded-xl bg-[#f8faff] border border-slate-200/70 flex items-center justify-center p-1.5 shrink-0">
                          {card.mapImage ? (
                            <img
                              src={card.mapImage}
                              alt={card.mapImageAlt || `${card.name} map`}
                              className="h-full w-full object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <ProvinceSilhouette
                              code={card.silhouetteCode || card.slug}
                              className="h-12 w-14"
                            />
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              value={card.mapImage}
                              onChange={(e) => updateProvince(i, { mapImage: e.target.value })}
                              className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                              placeholder="Upload or paste province map image URL (empty = SVG silhouette)"
                            />
                            <label className={ADMIN_BTN_SECONDARY}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingKey === `map-${i}` ? 'Uploading...' : 'Upload Map'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await uploadImageFile(`map-${i}`, f);
                                  if (url) updateProvince(i, { mapImage: url });
                                }}
                              />
                            </label>
                            {card.mapImage && (
                              <button
                                type="button"
                                onClick={() => updateProvince(i, { mapImage: '' })}
                                className="text-xs font-semibold text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              value={card.mapImageAlt}
                              onChange={(e) => updateProvince(i, { mapImageAlt: e.target.value })}
                              className={ADMIN_INPUT_CLASS}
                              placeholder="Map Image Alt Text (SEO)"
                              maxLength={255}
                            />
                            <select
                              value={card.silhouetteCode || card.slug}
                              onChange={(e) => updateProvince(i, { silhouetteCode: e.target.value })}
                              className={ADMIN_SELECT_CLASS}
                              title="Fallback vector silhouette if no map image is uploaded"
                            >
                              {PROVINCE_SILHOUETTE_OPTIONS.map((opt) => (
                                <option key={opt.code} value={opt.code}>
                                  Fallback SVG: {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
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

      {/* Section 3: Editorial Content Showcase (Full-bleed primary blue bento layout) */}
      <AdminCard
        title="3 — Editorial Content Section"
        subtitle="Full-width primary blue showcase with editorial copy on the left and 3-photo bento grid on the right"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={ADMIN_LABEL_CLASS}>Badge</label>
              <input
                value={value.editorial.badge}
                onChange={(e) => updateEditorial({ badge: e.target.value })}
                className={ADMIN_INPUT_CLASS}
                placeholder="START EXPLORING"
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Section Title</label>
              <input
                value={value.editorial.title}
                onChange={(e) => updateEditorial({ title: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={ADMIN_LABEL_CLASS}>
              Paragraphs (separate paragraphs with a blank line)
            </label>
            <textarea
              value={value.editorial.body}
              onChange={(e) => updateEditorial({ body: e.target.value })}
              rows={6}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={ADMIN_LABEL_CLASS}>CTA Button Text</label>
              <input
                value={value.editorial.ctaText}
                onChange={(e) => updateEditorial({ ctaText: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>CTA Button Link</label>
              <input
                value={value.editorial.ctaLink}
                onChange={(e) => updateEditorial({ ctaLink: e.target.value })}
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Trust Badge Title</label>
              <input
                value={value.editorial.trustTitle}
                onChange={(e) => updateEditorial({ trustTitle: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Trust Badge Subtitle</label>
              <input
                value={value.editorial.trustSubtitle}
                onChange={(e) => updateEditorial({ trustSubtitle: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </div>

          {/* 3-Photo Bento Collage Controls */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Right Side — 3-Photo Bento Collage
            </h4>

            {/* Tall Left Card */}
            <div className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Left Tall Card (with bottom overlay card)
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {value.editorial.mainCard.image && (
                  <img
                    src={value.editorial.mainCard.image}
                    alt={value.editorial.mainCard.imageAlt || ''}
                    className="h-16 w-16 rounded-xl object-cover border border-slate-100 shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={value.editorial.mainCard.image}
                      onChange={(e) =>
                        updateEditorial({
                          mainCard: { ...value.editorial.mainCard, image: e.target.value },
                        })
                      }
                      className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                      placeholder="https://..."
                    />
                    <label className={ADMIN_BTN_SECONDARY}>
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKey === 'ed-main' ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImageFile('ed-main', f);
                          if (url) {
                            updateEditorial({
                              mainCard: { ...value.editorial.mainCard, image: url },
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={value.editorial.mainCard.title}
                      onChange={(e) =>
                        updateEditorial({
                          mainCard: { ...value.editorial.mainCard, title: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Overlay Title"
                    />
                    <input
                      value={value.editorial.mainCard.subtitle}
                      onChange={(e) =>
                        updateEditorial({
                          mainCard: { ...value.editorial.mainCard, subtitle: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Overlay Subtitle"
                    />
                    <input
                      value={value.editorial.mainCard.imageAlt}
                      onChange={(e) =>
                        updateEditorial({
                          mainCard: { ...value.editorial.mainCard, imageAlt: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Image Alt Text (SEO)"
                      maxLength={255}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Top-Right Card */}
            <div className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Top-Right Card
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {value.editorial.topCard.image && (
                  <img
                    src={value.editorial.topCard.image}
                    alt={value.editorial.topCard.imageAlt || ''}
                    className="h-16 w-20 rounded-xl object-cover border border-slate-100 shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={value.editorial.topCard.image}
                      onChange={(e) =>
                        updateEditorial({
                          topCard: { ...value.editorial.topCard, image: e.target.value },
                        })
                      }
                      className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                      placeholder="https://..."
                    />
                    <label className={ADMIN_BTN_SECONDARY}>
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKey === 'ed-top' ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImageFile('ed-top', f);
                          if (url) {
                            updateEditorial({
                              topCard: { ...value.editorial.topCard, image: url },
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={value.editorial.topCard.badge}
                      onChange={(e) =>
                        updateEditorial({
                          topCard: { ...value.editorial.topCard, badge: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Top-Right Pill Label"
                    />
                    <input
                      value={value.editorial.topCard.imageAlt}
                      onChange={(e) =>
                        updateEditorial({
                          topCard: { ...value.editorial.topCard, imageAlt: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Image Alt Text (SEO)"
                      maxLength={255}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom-Right Card */}
            <div className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Bottom-Right Card
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {value.editorial.bottomCard.image && (
                  <img
                    src={value.editorial.bottomCard.image}
                    alt={value.editorial.bottomCard.imageAlt || ''}
                    className="h-16 w-20 rounded-xl object-cover border border-slate-100 shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={value.editorial.bottomCard.image}
                      onChange={(e) =>
                        updateEditorial({
                          bottomCard: { ...value.editorial.bottomCard, image: e.target.value },
                        })
                      }
                      className={`${ADMIN_INPUT_CLASS} flex-1 min-w-[180px]`}
                      placeholder="https://..."
                    />
                    <label className={ADMIN_BTN_SECONDARY}>
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKey === 'ed-bottom' ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImageFile('ed-bottom', f);
                          if (url) {
                            updateEditorial({
                              bottomCard: { ...value.editorial.bottomCard, image: url },
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={value.editorial.bottomCard.badge}
                      onChange={(e) =>
                        updateEditorial({
                          bottomCard: { ...value.editorial.bottomCard, badge: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Bottom-Left Pill Label"
                    />
                    <input
                      value={value.editorial.bottomCard.imageAlt}
                      onChange={(e) =>
                        updateEditorial({
                          bottomCard: { ...value.editorial.bottomCard, imageAlt: e.target.value },
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                      placeholder="Image Alt Text (SEO)"
                      maxLength={255}
                    />
                  </div>
                </div>
              </div>
            </div>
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
