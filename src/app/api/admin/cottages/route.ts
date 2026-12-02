import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAuth } from '@/lib/api-auth';
import { invalidateCottages } from '@/lib/cache';

const connectionString = process.env.DATABASE_URL;
const isLocalDb = /localhost|127\.0\.0\.1/.test(connectionString || '');
const pool = new Pool({
  connectionString,
  ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
});

type CottageInput = {
  property_token?: string;
  name: string;
  slug: string;
  province: string;
  city: string | null;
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
  const province = typeof body.province === 'string' ? body.province.trim() : '';
  const city = typeof body.city === 'string' ? body.city.trim() : '';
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
    'SELECT 1 FROM affiliatecottages WHERE slug = $1 AND province = $2 LIMIT 1',
    [data.slug, data.province],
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
        thumbnail, photos, affiliate_url, is_featured, is_hidden,
        available, availability_reason, absence_count
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, 'cottage',
        $8, CASE WHEN $8::text IS NULL THEN '[]'::jsonb ELSE jsonb_build_array($8::text) END,
        $9, $10, $11, $12, $13, 0
      )
      RETURNING property_token, name, slug, province, city, source, google_link, affiliate_url,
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
           thumbnail = $7,
           photos = CASE WHEN $7::text IS NULL THEN '[]'::jsonb ELSE jsonb_build_array($7::text) END,
           affiliate_url = $8, is_featured = $9, is_hidden = $10,
           available = $11, availability_reason = $12,
           absence_count = CASE WHEN $11 THEN 0 ELSE absence_count END,
           updated_at = NOW()
       WHERE property_token = $13
       RETURNING property_token, name, slug, province, city, source, google_link, affiliate_url,
         is_featured, is_hidden, available, last_synced, last_pinged, last_ping_status,
         absence_count, availability_reason, thumbnail, ota_links, amenities`,
      [
        `${data.slug}-${data.property_token}`,
        data.name,
        data.slug,
        data.province,
        data.city,
        data.source,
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
