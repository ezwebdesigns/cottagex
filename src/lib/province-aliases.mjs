const PROVINCE_DATABASE_VALUES = Object.freeze({
  alberta: 'Alberta',
  'british-columbia': 'British Columbia',
  manitoba: 'Manitoba',
  'new-brunswick': 'New Brunswick',
  'nova-scotia': 'Nova Scotia',
  ontario: 'Ontario',
  pei: 'PEI',
  'prince-edward-island': 'PEI',
  quebec: 'Quebec',
  saskatchewan: 'Saskatchewan',
});

const PROVINCE_QUERY_ALIASES = Object.freeze({
  PEI: Object.freeze(['PEI', 'Pei', 'pei', 'Prince Edward Island']),
});

export function normalizeProvinceFilter(province) {
  if (typeof province !== 'string') return province;

  const value = province.trim();
  const slug = value.toLowerCase().replace(/\s+/g, '-');
  return PROVINCE_DATABASE_VALUES[slug] || value;
}

export function getProvinceQueryValues(province) {
  const normalized = normalizeProvinceFilter(province);
  if (typeof normalized !== 'string' || !normalized) return [];
  return PROVINCE_QUERY_ALIASES[normalized]
    ? [...PROVINCE_QUERY_ALIASES[normalized]]
    : [normalized];
}
