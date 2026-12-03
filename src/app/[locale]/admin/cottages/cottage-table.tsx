'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, Search, Star, ExternalLink, Pencil, X, Upload, Loader2, ChevronUp, ChevronDown, Eye, EyeOff, Power, Settings2 } from 'lucide-react';
import { updateCottage } from '@/lib/actions/cottages';
import { COTTAGE_CATEGORIES } from '@/lib/cottage-categories';
import { normalizeProvinceFilter } from '@/lib/province-aliases.mjs';
import type { Cottage } from './page';

const emptyForm = { property_token: '', name: '', slug: '', province: '', city: '', categories: [] as string[], priceCad: '', photo: '', source: 'VRBO', affiliateUrl: '', featured: false, hidden: false, available: true, availability_reason: null as string | null, absence_count: 0 };

export function CottageTable({ cottages: initial }: { cottages: Cottage[] }) {
  const [cottages, setCottages] = useState(initial);
  const [search, setSearch] = useState('');
  const [filterFeatured, setFilterFeatured] = useState('all');
  const [filterAvailability, setFilterAvailability] = useState('all');
  const [filterProvince, setFilterProvince] = useState('all');
  const [filterDestination, setFilterDestination] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showDetails, setShowDetails] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [sortProvince, setSortProvince] = useState<'asc' | 'desc' | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setPage(1);
  }, [search, filterFeatured, filterAvailability, filterProvince, filterDestination, filterCategory, sortProvince, pageSize]);

  const counts = useMemo(() => {
    const total = cottages.length;
    const active = cottages.filter(c => c.available === true && !c.is_hidden).length;
    const inactive = cottages.filter(c => c.available === false).length;
    const hidden = cottages.filter(c => c.is_hidden).length;
    const featured = cottages.filter(c => c.is_featured).length;
    return { total, active, inactive, hidden, featured, standard: total - featured };
  }, [cottages]);

  const provinceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of cottages) counts[c.province || '(none)'] = (counts[c.province || '(none)'] || 0) + 1;
    return counts;
  }, [cottages]);

  const provinces = useMemo(() => Object.keys(provinceCounts).sort(), [provinceCounts]);

  const destinationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of cottages) {
      if (filterProvince !== 'all' && c.province !== filterProvince) continue;
      counts[c.slug || '(none)'] = (counts[c.slug || '(none)'] || 0) + 1;
    }
    return counts;
  }, [cottages, filterProvince]);

  const destinations = useMemo(() => Object.keys(destinationCounts).sort(), [destinationCounts]);

  const categoryCounts = useMemo(() => {
    const byCategory: Record<string, number> = {};
    for (const cat of COTTAGE_CATEGORIES) byCategory[cat.value] = 0;
    let none = 0;
    for (const c of cottages) {
      const cats = Array.isArray(c.categories) ? c.categories : [];
      if (cats.length === 0) {
        none += 1;
      } else {
        for (const cat of cats) {
          byCategory[cat] = (byCategory[cat] || 0) + 1;
        }
      }
    }
    return { none, byCategory };
  }, [cottages]);

  const formDestinations = useMemo(
    () => {
      const targetProvince = normalizeProvinceFilter(form.province.trim());
      if (!targetProvince) return [];
      return [...new Set(
        cottages
          .filter(c => normalizeProvinceFilter((c.province || '').trim()) === targetProvince)
          .map(c => c.slug)
          .filter(Boolean),
      )].sort();
    },
    [cottages, form.province],
  );

  const filtered = cottages.filter(c =>
    (c.name?.toLowerCase()?.includes(search.toLowerCase()) ||
     c.slug?.includes(search.toLowerCase()) ||
     (Array.isArray(c.amenities) && c.amenities.some(a => a.toLowerCase().includes(search.toLowerCase())))) &&
    (filterFeatured === 'all' || (filterFeatured === 'featured' ? c.is_featured : !c.is_featured)) &&
    (filterAvailability === 'all' ||
      (filterAvailability === 'active' ? (c.available === true && !c.is_hidden) :
       filterAvailability === 'inactive' ? c.available === false :
       c.is_hidden === true)) &&
    (filterProvince === 'all' || c.province === filterProvince) &&
    (filterDestination === 'all' || c.slug === filterDestination) &&
    (filterCategory === 'all' ||
      (filterCategory === 'none'
        ? !Array.isArray(c.categories) || c.categories.length === 0
        : Array.isArray(c.categories) && c.categories.includes(filterCategory)))
  );

  const sorted = sortProvince
    ? [...filtered].sort((a, b) =>
        sortProvince === 'asc'
          ? a.province.localeCompare(b.province)
          : b.province.localeCompare(a.province))
    : filtered;

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  const openAdd = () => {
    setForm(emptyForm);
    setSaveError('');
    setUploadError('');
    setShowModal(true);
  };
  const openEdit = (c: Cottage) => {
    setForm({
      property_token: c.property_token,
      name: c.name || '',
      slug: c.slug || '',
      province: c.province || '',
      city: c.city || '',
      categories: c.categories || [],
      priceCad: c.price_cad == null ? '' : String(c.price_cad),
      photo: c.thumbnail || '',
      source: c.source || 'VRBO',
      affiliateUrl: c.affiliate_url || '',
      featured: c.is_featured,
      hidden: c.is_hidden,
      available: c.available,
      availability_reason: c.availability_reason,
      absence_count: c.absence_count,
    });
    setSaveError('');
    setUploadError('');
    setShowModal(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setUploadError('');
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/admin/upload', { method: 'POST', body });
      const result = await response.json() as { url?: string; error?: string };
      const url = result.url;
      if (!response.ok || !url) {
        throw new Error(result.error || 'Image upload failed');
      }
      setForm(current => ({ ...current, photo: url }));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Image upload failed');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const isNew = !form.property_token;
    const saveKey = form.property_token || 'new';
    setSaving(saveKey);
    setSaveError('');
    try {
      const response = await fetch('/api/admin/cottages', {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(form.property_token ? { property_token: form.property_token } : {}),
          name: form.name,
          slug: form.slug,
          province: form.province,
          city: form.city,
          categories: form.categories,
          price_cad: form.priceCad === '' ? null : Number(form.priceCad),
          source: form.source,
          thumbnail: form.photo || null,
          affiliate_url: form.affiliateUrl || null,
          is_featured: form.featured,
          is_hidden: form.hidden,
          available: form.available,
        }),
      });
      const result = await response.json() as { cottage?: Cottage; error?: string };
      if (!response.ok || !result.cottage) {
        throw new Error(result.error || 'Could not save cottage');
      }
      const savedCottage = result.cottage;
      setCottages(current => isNew
        ? [savedCottage, ...current]
        : current.map(c => c.property_token === form.property_token ? savedCottage : c));
      setShowModal(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save cottage');
    } finally {
      setSaving(null);
    }
  };

  const toggleFeatured = async (c: Cottage) => {
    setCottages(prev => prev.map(x => x.property_token === c.property_token ? { ...x, is_featured: !x.is_featured } : x));
    await updateCottage(c.property_token, { is_featured: !c.is_featured, is_hidden: c.is_hidden, available: c.available, affiliate_url: c.affiliate_url });
  };

  const toggleHidden = async (c: Cottage) => {
    setCottages(prev => prev.map(x => x.property_token === c.property_token ? { ...x, is_hidden: !x.is_hidden } : x));
    await updateCottage(c.property_token, { is_featured: c.is_featured, is_hidden: !c.is_hidden, available: c.available, affiliate_url: c.affiliate_url });
  };

  const toggleAvailable = async (c: Cottage) => {
    const next = !c.available;
    const nextReason = next ? null : 'manual';
    const nextAbsence = next ? 0 : c.absence_count;
    setCottages(prev => prev.map(x => x.property_token === c.property_token ? {
      ...x, available: next, availability_reason: nextReason, absence_count: nextAbsence,
    } : x));
    const res = await updateCottage(c.property_token, {
      available: next,
      availability_reason: nextReason,
      absence_count: nextAbsence,
      is_featured: c.is_featured,
      is_hidden: c.is_hidden,
      affiliate_url: c.affiliate_url,
    });
    if (!res.success) {
      setCottages(prev => prev.map(x => x.property_token === c.property_token ? {
        ...x, available: c.available, availability_reason: c.availability_reason, absence_count: c.absence_count,
      } : x));
      alert('Error: ' + res.error);
    }
  };

  const syncTitle = (c: Cottage) => {
    const lines = [`Last sync: ${c.last_synced ? new Date(c.last_synced).toISOString().split('T')[0] : '—'}`];
    if (c.last_pinged) {
      lines.push(`Last ping: ${new Date(c.last_pinged).toISOString().split('T')[0]}${c.last_ping_status ? ` (HTTP ${c.last_ping_status})` : ''}`);
    }
    if (c.absence_count > 0) lines.push(`Consecutive absences: ${c.absence_count}`);
    if (c.availability_reason) lines.push(`Reason: ${c.availability_reason}`);
    return lines.join('\n');
  };

  const otaLinksFor = (c: Cottage): { label: string; url: string }[] => {
    if (c.affiliate_url) return [{ label: 'Affiliate', url: c.affiliate_url }];
    const raw = c.ota_links as unknown;
    const arr: unknown[] = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object'
        ? Object.values(raw as Record<string, unknown>)
        : [];
    const out: { label: string; url: string }[] = [];
    for (const item of arr) {
      const url = typeof item === 'string'
        ? item
        : item && typeof item === 'object'
          ? String((item as { url?: unknown }).url || '')
          : '';
      const domain = item && typeof item === 'object'
        ? String((item as { domain?: unknown }).domain || '')
        : '';
      if (!url) continue;
      const host = domain || (() => { try { return new URL(url).hostname } catch { return '' } })();
      if (!/vrbo\.com|booking\.com|expedia\.(com|ca)/i.test(host)) continue;
      const label = /vrbo/i.test(host) ? 'VRBO' : /booking/i.test(host) ? 'Booking' : 'Expedia';
      if (!out.some(x => x.label === label)) out.push({ label, url });
    }
    return out;
  };

  return (
    <div>
      {/* Summary */}
      <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">{counts.total} total</span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{counts.active} active</span>
        <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 font-semibold">{counts.inactive} inactive</span>
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-semibold">{counts.hidden} hidden</span>
        <span className="ml-auto text-slate-400">{counts.featured} featured · {counts.standard} standard</span>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cottages..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
          />
        </div>
        <select
          value={filterFeatured}
          onChange={(e) => setFilterFeatured(e.target.value)}
          className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
        >
          <option value="all">All types</option>
          <option value="featured">Featured ({counts.featured})</option>
          <option value="standard">Standard ({counts.standard})</option>
        </select>
        <select
          value={filterAvailability}
          onChange={(e) => setFilterAvailability(e.target.value)}
          className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
        >
          <option value="all">Any status</option>
          <option value="active">Active ({counts.active})</option>
          <option value="inactive">Inactive ({counts.inactive})</option>
          <option value="hidden">Hidden ({counts.hidden})</option>
        </select>
        <select
          value={filterProvince}
          onChange={(e) => { setFilterProvince(e.target.value); setFilterDestination('all'); }}
          className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
        >
          <option value="all">All Provinces ({cottages.length})</option>
          {provinces.map(p => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)} ({provinceCounts[p]})</option>
          ))}
        </select>
        <select
          value={filterDestination}
          onChange={(e) => setFilterDestination(e.target.value)}
          className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
        >
          <option value="all">All Destinations ({destinations.length})</option>
          {destinations.map(d => (
            <option key={d} value={d}>{d} ({destinationCounts[d]})</option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
        >
          <option value="all">All Categories</option>
          {COTTAGE_CATEGORIES.map(cat => (
            <option key={cat.value} value={cat.value}>
              {cat.label} ({categoryCounts.byCategory[cat.value] || 0})
            </option>
          ))}
          <option value="none">None ({categoryCounts.none})</option>
        </select>
        <button
          onClick={() => setShowDetails(v => !v)}
          title="Toggle slug, category, price and source columns"
          className={`flex items-center gap-2 px-3 py-2.5 rounded-full border text-sm font-medium transition-colors ${showDetails ? 'border-[#0f51ec] text-[#0f51ec] bg-blue-50' : 'border-slate-200 text-slate-500 bg-white hover:bg-slate-50'}`}
        >
          <Settings2 className="w-4 h-4" /> Details
        </button>
        <button type="button" onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0f51ec] text-white text-sm font-semibold hover:bg-[#0d44c9] transition-colors min-h-[44px]">
          <Plus className="w-4 h-4" /> Add Cottage
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 text-left">
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Photo</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Name</th>
              {showDetails && <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Slug</th>}
              {showDetails && <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Categories</th>}
              {showDetails && <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Price/night</th>}
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell cursor-pointer select-none" onClick={() => setSortProvince(sp => sp === 'asc' ? 'desc' : sp === 'desc' ? null : 'asc')}>
                <span className="flex items-center gap-1">Province {sortProvince === 'asc' ? <ChevronUp className="w-3 h-3" /> : sortProvince === 'desc' ? <ChevronDown className="w-3 h-3" /> : null}</span>
              </th>
              {showDetails && <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Source</th>}
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Links</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Featured</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Visible</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">State</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((c) => (
              <tr key={c.property_token} className={`border-b border-slate-50 transition-colors ${c.is_hidden || c.available === false ? 'opacity-60 hover:opacity-80' : 'hover:bg-slate-50/50'}`}>
                <td className="px-4 py-3">
                  {c.thumbnail ? (
                    <img src={c.thumbnail} alt={c.name || ''} className="w-10 h-10 rounded-xl object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-slate-100" />
                  )}
                </td>
                <td className="px-4 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#191e3b]">{c.name}</span>
                      {c.is_hidden && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold uppercase tracking-wide">Hidden</span>
                      )}
                    </div>
                    {c.city && <p className="mt-0.5 text-xs text-slate-500">{c.city}</p>}
                  </div>
                </td>
                {showDetails && (
                  <td className="px-4 py-3 hidden md:table-cell">
                    <code className="text-xs text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md">{c.slug}</code>
                  </td>
                )}
                {showDetails && (
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="text-xs text-slate-600">
                      {c.categories?.length ? c.categories.join(', ') : '—'}
                    </span>
                  </td>
                )}
                {showDetails && (
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="text-xs text-slate-600">
                      {c.price_cad != null ? `$${c.price_cad} CAD` : '—'}
                    </span>
                  </td>
                )}
                <td className="px-4 py-3 hidden lg:table-cell">
                  <span className="text-xs text-slate-600 capitalize">{c.province}</span>
                </td>
                {showDetails && (
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="px-2 py-0.5 rounded-full bg-[#77e1fb]/20 text-[#191e3b] text-xs font-semibold">{c.source}</span>
                  </td>
                )}
                <td className="px-4 py-3 hidden lg:table-cell">
                  {(() => {
                    const links = otaLinksFor(c);
                    if (!links.length) {
                      return <span className="text-xs text-slate-300" title="No OTA link stored yet">—</span>;
                    }
                    return (
                      <div className="flex items-center gap-2">
                        {links.map((l, i) => (
                          <span key={l.label} className="flex items-center gap-1">
                            {i > 0 && <span className="text-slate-300">·</span>}
                            <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-[#0f51ec] hover:underline text-xs flex items-center gap-0.5">
                              {l.label} <ExternalLink className="w-3 h-3" />
                            </a>
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleFeatured(c)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${c.is_featured ? 'bg-amber-100' : 'bg-slate-100'}`}
                  >
                    <Star className={`w-4 h-4 ${c.is_featured ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleHidden(c)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${c.is_hidden ? 'bg-slate-200' : 'bg-slate-100'}`}
                    title={c.is_hidden ? 'Show on website' : 'Hide from website'}
                  >
                    {c.is_hidden ? (
                      <EyeOff className="w-4 h-4 text-slate-500" />
                    ) : (
                      <Eye className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${c.available === false ? 'bg-red-100 text-red-700' : c.is_hidden ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
                      {c.available === false ? 'Inactive' : c.is_hidden ? 'Hidden' : 'Active'}
                    </span>
                    <button
                      onClick={() => toggleAvailable(c)}
                      title={c.available === false ? 'Reactivate cottage' : 'Deactivate cottage'}
                      className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors"
                    >
                      <Power className={`w-3.5 h-3.5 ${c.available === false ? 'text-red-500' : 'text-slate-400'}`} />
                    </button>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400" title={syncTitle(c)}>
                    {c.last_synced ? `sync ${new Date(c.last_synced).toISOString().split('T')[0]}` : 'no sync'}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(c)} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors">
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-xs text-slate-500">
        <span>
          {sorted.length === 0 ? 'No result' : `Showing ${start + 1}–${Math.min(start + pageSize, sorted.length)} of ${sorted.length}`}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50"
          >
            Prev
          </button>
          <span className="font-semibold text-[#191e3b]">{safePage} / {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50"
          >
            Next
          </button>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="px-2 py-1.5 rounded-full border border-slate-200 bg-white"
          >
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-[2rem] w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-[2rem]">
              <h2 className="text-lg font-bold text-[#191e3b]">{form.property_token ? 'Edit Cottage' : 'Add Cottage'}</h2>
              <button onClick={() => setShowModal(false)} className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center">
                <X className="w-5 h-5 text-[#191e3b]" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Photo */}
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Photo</label>
                <div className="flex items-center gap-3">
                  {form.photo ? (
                    <img src={form.photo} alt="" className="w-16 h-16 rounded-2xl object-cover" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-slate-100" />
                  )}
                  <div className="flex flex-col items-start gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-slate-500" />}
                      {uploadingPhoto ? 'Uploading...' : form.photo ? 'Change image' : 'Upload image'}
                    </button>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                    />
                    {form.photo && (
                      <button type="button" onClick={() => setForm({ ...form, photo: '' })} className="text-xs text-red-600 hover:text-red-700">
                        Remove image
                      </button>
                    )}
                  </div>
                </div>
                {uploadError && <p role="alert" className="mt-2 text-sm text-red-600">{uploadError}</p>}
              </div>
              {/* Name + Destination */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Destination</label>
                  <select
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  >
                    <option value="">Select an existing destination</option>
                    {formDestinations.map(destination => (
                      <option key={destination} value={destination}>
                        {destination.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')}
                      </option>
                    ))}
                  </select>
                  {formDestinations.length === 0 && (
                    <p className="mt-1 text-xs text-amber-700">No existing destination for this province. Create the destination first.</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Sylvan Lake"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Province</label>
                  <input
                    type="text"
                    required
                    value={form.province}
                    onChange={(e) => setForm({ ...form, province: e.target.value, slug: '' })}
                    placeholder="e.g. Alberta"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Categories</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl border border-slate-200 p-3">
                  {COTTAGE_CATEGORIES.map(category => (
                    <label key={category.value} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.categories.includes(category.value)}
                        onChange={(e) => setForm(current => ({
                          ...current,
                          categories: e.target.checked
                            ? [...current.categories, category.value]
                            : current.categories.filter(value => value !== category.value),
                        }))}
                        className="w-4 h-4 rounded accent-[#0f51ec]"
                      />
                      {category.label}
                    </label>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-500">Select all that apply; these categories can be used in cottage shortcodes.</p>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Price per night (CAD)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.priceCad}
                  onChange={(e) => setForm({ ...form, priceCad: e.target.value })}
                  placeholder="e.g. 558"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                />
              </div>
              {/* Source + Affiliate URL */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Source</label>
                  <select
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  >
                    <option>VRBO</option>
                    <option>Booking.com</option>
                    <option>Airbnb</option>
                    <option>Direct</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Affiliate URL</label>
                  <input
                    type="url"
                    value={form.affiliateUrl}
                    onChange={(e) => setForm({ ...form, affiliateUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f51ec]"
                  />
                </div>
              </div>
              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="w-4 h-4 rounded accent-[#0f51ec]" />
                  <span className="text-sm text-[#191e3b]">Featured cottage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="w-4 h-4 rounded accent-[#0f51ec]" />
                  <span className="text-sm text-[#191e3b]">Available on website</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.hidden} onChange={(e) => setForm({ ...form, hidden: e.target.checked })} className="w-4 h-4 rounded accent-[#0f51ec]" />
                  <span className="text-sm text-[#191e3b]">Hide from website</span>
                </label>
              </div>
              {/* Actions */}
              {saveError && <p role="alert" className="text-sm text-red-600">{saveError}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-full border border-slate-200 text-sm font-semibold text-[#191e3b] hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={saving === (form.property_token || 'new') || uploadingPhoto} className="flex-1 py-2.5 rounded-full bg-[#0f51ec] text-white text-sm font-semibold hover:bg-[#0d44c9] transition-colors disabled:opacity-50">
                  {saving === (form.property_token || 'new') ? 'Saving...' : form.property_token ? 'Save Changes' : 'Add Cottage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
