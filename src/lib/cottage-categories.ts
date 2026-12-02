export const COTTAGE_CATEGORIES = [
  { value: 'family', label: 'Family' },
  { value: 'hot-tub', label: 'Hot tub' },
  { value: 'lakefront', label: 'Lakefront' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'pet-friendly', label: 'Pet-friendly' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'romantic', label: 'Romantic' },
  { value: 'log-cabin', label: 'Log cabin' },
  { value: 'countryside', label: 'Countryside' },
  { value: 'secluded', label: 'Secluded' },
  { value: 'beach', label: 'Beach' },
  { value: 'resort', label: 'Resort' },
  { value: 'skiing', label: 'Skiing' },
  { value: 'pools', label: 'Pools' },
  { value: 'hiking', label: 'Hiking' },
  { value: 'coastal', label: 'Coastal' },
  { value: 'waterfront', label: 'Waterfront' },
] as const;

export type CottageCategory = (typeof COTTAGE_CATEGORIES)[number]['value'];
