'use client';

import { useEffect, useRef, useState } from 'react';

type Filters = {
  maxPrice: number | null;
  minBedrooms: number | null;
};

type SearchFiltersProps = {
  locale: string;
  priceCeil: number;
  filters: Filters;
  onChange: (f: Filters) => void;
  onReset: () => void;
  isActive: boolean;
  disabled?: boolean;
  leadingSlot?: React.ReactNode;
};

const selectCls =
  'shrink-0 px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-full border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#191e3b] focus:outline-none focus:ring-2 focus:ring-[#0f51ec] disabled:opacity-60 whitespace-nowrap';

export const EMPTY_FILTERS: Filters = {
  maxPrice: null,
  minBedrooms: null,
};

export default function SearchFilters({
  locale, priceCeil, filters, onChange, onReset, isActive, disabled = false, leadingSlot,
}: SearchFiltersProps) {
  const fr = locale === 'fr';
  const [draftMaxPrice, setDraftMaxPrice] = useState<number | null>(filters.maxPrice);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraftMaxPrice(filters.maxPrice);
  }, [filters.maxPrice]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const commitMaxPrice = (val: number | null) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (val !== filters.maxPrice) {
      onChange({ ...filters, maxPrice: val });
    }
  };

  const handleSliderChange = (rawVal: number) => {
    const next = rawVal >= priceCeil ? null : rawVal;
    setDraftMaxPrice(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      commitMaxPrice(next);
    }, 400);
  };

  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  return (
    <div
      className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-visible [&::-webkit-scrollbar]:hidden -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5"
      style={{ scrollbarWidth: 'none' }}
    >
      {leadingSlot}

      <label className="shrink-0 flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-full border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#191e3b] whitespace-nowrap">
        <span className="text-slate-500">{fr ? 'Prix max' : 'Max price'}</span>
        <input
          type="range"
          min={100}
          max={Math.max(100, priceCeil)}
          step={10}
          value={draftMaxPrice ?? Math.max(100, priceCeil)}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          onPointerUp={() => commitMaxPrice(draftMaxPrice)}
          onTouchEnd={() => commitMaxPrice(draftMaxPrice)}
          onKeyUp={() => commitMaxPrice(draftMaxPrice)}
          className="w-16 sm:w-24 accent-[#0f51ec] cursor-pointer"
          aria-label={fr ? 'Prix maximum' : 'Maximum price'}
        />
        <span className="font-semibold tabular-nums">
          {draftMaxPrice ? `$${draftMaxPrice}` : fr ? 'Tous' : 'Any'}
        </span>
      </label>

      <select
        value={filters.minBedrooms ?? ''}
        disabled={disabled}
        onChange={(e) => set({ minBedrooms: e.target.value ? Number(e.target.value) : null })}
        className={selectCls}
        aria-label={fr ? 'Chambres min.' : 'Min bedrooms'}
      >
        <option value="">{fr ? 'Chambres : toutes' : 'Any bedrooms'}</option>
        <option value="2">2+</option>
        <option value="3">3+</option>
        <option value="4">4+</option>
      </select>

      {isActive && (
        <button
          type="button"
          disabled={disabled}
          onClick={onReset}
          className="shrink-0 px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold text-[#0f51ec] hover:bg-[#0f51ec]/5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          {fr ? 'Réinitialiser' : 'Reset'}
        </button>
      )}
    </div>
  );
}
