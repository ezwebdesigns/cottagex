export function formatCottageLocation(
  city?: string | null,
  province?: string | null,
  fallback = '',
): string {
  const parts = [city?.trim(), province?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : fallback;
}
