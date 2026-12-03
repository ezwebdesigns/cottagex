import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAuth } from '@/lib/api-auth';
import { invalidateCottages } from '@/lib/cache';
import { COTTAGE_CATEGORIES, type CottageCategory } from '@/lib/cottage-categories';
import { normalizeProvinceFilter, getProvinceQueryValues } from '@/lib/province-aliases.mjs';

const connectionString = process.env.DATABASE_URL;
const isLocalDb = /localhost|127\.0\.0\.1/.test(connectionString || '');
const pool = new Pool({
  connectionString,
  ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
});

const allowedCategories = new Set<string>(COTTAGE_CATEGORIES.map(({ value }) => value));

type CottageInput = {
  property_token?: string;
  name: string;
  slug: string;
  province: string;
  city: string | null;
  categories: CottageCategory[];
  price_cad: number | null;
  source: string;
  thumbnail: string | null;
  affiliate_url: string | null;
  is_featured: boolean;
  is_hidden: boolean;
  available: boolean;
};

class CottageInputError extends Error {}

function readBoolean(body: Record<string, unknown>, field: string): boolean {
  const value = body[field];
  if (typeof value !== 'boolean') throw new CottageInputError(`${field} must be true or false`);
  return value;
}

function parseHttpUrl(value: unknown, field: string): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string') throw new CottageInputError(`${field} must be a URL`);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new CottageInputError(`${field} must be a valid URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new CottageInputError(`${field} must use HTTP or HTTPS`);
  }
  return url.toString();
}

function parseCottageInput(value: unknown): CottageInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new CottageInputError('Invalid cottage data');
  }
  const body = value as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const rawProvince = typeof body.province === 'string' ? body.province.trim() : '';
  const province = rawProvince ? normalizeProvinceFilter(rawProvince) : '';
  const city = typeof body.city === 'string' ? body.city.trim() : '';
  const rawCategories = body.categories ?? [];
  if (!Array.isArray(rawCategories) || rawCategories.some((category) => (
    typeof category !== 'string' || !allowedCategories.has(category)
  ))) {
    throw new CottageInputError('Categories must be selected from the available options');
  }
  const categories = [...new Set(rawCategories as string[])] as CottageCategory[];
  const rawPrice = body.price_cad;
  let priceCad: number | null = null;
  if (rawPrice != null && rawPrice !== '') {
    if (typeof rawPrice !== 'number' || !Number.isFinite(rawPrice) || rawPrice < 0) {
      throw new CottageInputError('Price must be a non-negative number in CAD');
    }
    priceCad = rawPrice;
  }
  const source = typeof body.source === 'string' ? body.source.trim() : '';

  if (!name) throw new CottageInputError('Name is required');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new CottageInputError('Slug must contain only lowercase letters, numbers, and hyphens');
  }
  if (!province) throw new CottageInputError('Province is required');
  if (!source) throw new CottageInputError('Source is required');

  return {
    property_token: typeof body.property_token === 'string' ? body.property_token : undefined,
    name,
    slug,
    province,
    city: city || null,
    categories,
    price_cad: priceCad,
    source,
    thumbnail: parseHttpUrl(body.thumbnail, 'Photo'),
    affiliate_url: parseHttpUrl(body.affiliate_url, 'Affiliate URL'),
    is_featured: readBoolean(body, 'is_featured'),
    is_hidden: readBoolean(body, 'is_hidden'),
    available: readBoolean(body, 'available'),
  };
}

async function readCottageInput(request: Request): Promise<CottageInput> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new CottageInputError('Request body must be valid JSON');
  }
  return parseCottageInput(body);
}

async function requireExistingDestination(data: CottageInput) {
  const { rowCount } = await pool.query(
    'SELECT 1 FROM affiliatecottages WHERE slug = $1 AND province = ANY($2::text[]) LIMIT 1',
    [data.slug, getProvinceQueryValues(data.province)],
  );
  if (!rowCount) {
    throw new CottageInputError('Choose an existing destination for the selected province');
  }
}

async function refreshCottagePages() {
  try {
    await invalidateCottages();
  } catch (error) {
    console.error('Failed to invalidate cottage cache after admin save:', error);
  }
  revalidatePath('/', 'layout');
}

export async function POST(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  try {
    const data = await readCottageInput(request);
    await requireExistingDestination(data);
    const propertyToken = `manual-${randomUUID()}`;
    const id = `${data.slug}-${propertyToken}`;
    const availabilityReason = data.available ? null : 'manual';
    const { rows } = await pool.query(
      `INSERT INTO affiliatecottages (
        id, property_token, name, slug, province, city, source, type,
        categories, price_cad, thumbnail, photos, affiliate_url, is_featured, is_hidden,
        available, availability_reason, absence_count
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, 'cottage',
        $8::jsonb, $9, $10, CASE WHEN $10::text IS NULL THEN '[]'::jsonb ELSE jsonb_build_array($10::text) END,
        $11, $12, $13, $14, $15, 0
      )
      RETURNING property_token, name, slug, province, city, source, categories, price_cad::float8 AS price_cad, google_link, affiliate_url,
        is_featured, is_hidden, available, last_synced, last_pinged, last_ping_status,
        absence_count, availability_reason, thumbnail, ota_links, amenities`,
      [
        id,
        propertyToken,
        data.name,
        data.slug,
        data.province,
        data.city,
        data.source,
        JSON.stringify(data.categories),
        data.price_cad,
        data.thumbnail,
        data.affiliate_url,
        data.is_featured,
        data.is_hidden,
        data.available,
        availabilityReason,
      ],
    );

    await refreshCottagePages();
    return NextResponse.json({ cottage: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof CottageInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'A cottage with this identifier already exists' }, { status: 409 });
    }
    console.error('POST /api/admin/cottages failed:', error);
    return NextResponse.json({ error: 'Could not create cottage' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  try {
    const data = await readCottageInput(request);
    if (!data.property_token) {
      throw new CottageInputError('Property token is required');
    }
    await requireExistingDestination(data);

    const availabilityReason = data.available ? null : 'manual';
    const { rows } = await pool.query(
      `UPDATE affiliatecottages
       SET id = $1, name = $2, slug = $3, province = $4, city = $5, source = $6,
           categories = $7::jsonb, price_cad = $8, thumbnail = $9,
           photos = CASE WHEN $9::text IS NULL THEN '[]'::jsonb ELSE jsonb_build_array($9::text) END,
           affiliate_url = $10, is_featured = $11, is_hidden = $12,
           available = $13, availability_reason = $14,
           absence_count = CASE WHEN $13 THEN 0 ELSE absence_count END,
           updated_at = NOW()
       WHERE property_token = $15
       RETURNING property_token, name, slug, province, city, source, categories, price_cad::float8 AS price_cad, google_link, affiliate_url,
         is_featured, is_hidden, available, last_synced, last_pinged, last_ping_status,
         absence_count, availability_reason, thumbnail, ota_links, amenities`,
      [
        `${data.slug}-${data.property_token}`,
        data.name,
        data.slug,
        data.province,
        data.city,
        data.source,
        JSON.stringify(data.categories),
        data.price_cad,
        data.thumbnail,
        data.affiliate_url,
        data.is_featured,
        data.is_hidden,
        data.available,
        availabilityReason,
        data.property_token,
      ],
    );

    if (!rows[0]) return NextResponse.json({ error: 'Cottage not found' }, { status: 404 });
    await refreshCottagePages();
    return NextResponse.json({ cottage: rows[0] });
  } catch (error) {
    if (error instanceof CottageInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'A cottage with this identifier already exists' }, { status: 409 });
    }
    console.error('PATCH /api/admin/cottages failed:', error);
    return NextResponse.json({ error: 'Could not save cottage' }, { status: 500 });
  }
}
