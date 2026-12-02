const PROVINCE_DATABASE_VALUES = Object.freeze({
  alberta: 'Alberta',
  'british-columbia': 'British Columbia',
  manitoba: 'Manitoba',
  'new-brunswick': 'New Brunswick',
  'nova-scotia': 'Nova Scotia',
  ontario: 'Ontario',
  pei: 'Prince Edward Island',
  quebec: 'Quebec',
  saskatchewan: 'Saskatchewan',
});

export function normalizeProvinceFilter(province) {
  if (typeof province !== 'string') return province;

  const value = province.trim();
  const slug = value.toLowerCase().replace(/\s+/g, '-');
  return PROVINCE_DATABASE_VALUES[slug] || value;
}
