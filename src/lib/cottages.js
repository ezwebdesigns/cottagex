/**
 * lib/cottages.js
 * Requêtes PostgreSQL pour les cottages avec filtres et tri
 *
 * Usage:
 *   import { getCottages } from '@/lib/cottages'
 *   const cottages = await getCottages({ slug: 'muskoka', limit: 3 })
 */

import { Pool } from 'pg'
import { getCached } from '@/lib/cache'
import { normalizeProvinceFilter, getProvinceQueryValues } from './province-aliases.mjs'

let pool = null
function getPool() {
  if (!pool) {
    // Local Supabase (127.0.0.1 / localhost) has no SSL; remote DBs need it.
    const cs = process.env.DATABASE_URL || ''
    const useSsl = !/localhost|127\.0\.0\.1/.test(cs)
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    })
  }
  return pool
}

/**
 * Catégories disponibles et leurs conditions SQL
 * Basées sur les champs amenities (JSONB) et price_cad/rating
 */
const CATEGORY_CONDITIONS = {
  // --- 5 catégories de base ---
  family:        `(categories @> '["family"]' OR amenities @> '["Kid-friendly"]')`,
  hotTub:        `(categories @> '["hot-tub"]' OR amenities @> '["Hot tub"]' OR amenities @> '["Bain à remous"]' OR amenities @> '["Spa"]')`,
  'hot-tub':     `(categories @> '["hot-tub"]' OR amenities @> '["Hot tub"]' OR amenities @> '["Bain à remous"]' OR amenities @> '["Spa"]')`,
  lakefront:     `(categories @> '["lakefront"]' OR amenities @> '["Waterfront"]' OR amenities @> '["Beach access"]' OR amenities @> '["Accès à la plage"]' OR name ILIKE '%waterfront%' OR name ILIKE '%lakefront%' OR name ILIKE '%lake front%' OR name ILIKE '%beach access%' OR name ILIKE '%lakeside%' OR name ILIKE '%beachfront%' OR name ILIKE '%on the lake%' OR name ILIKE '%lake view%')`,
  luxury:        `(categories @> '["luxury"]' OR (rating >= 4.8 AND price_cad >= 600))`,
  'pet-friendly':`(categories @> '["pet-friendly"]' OR amenities @> '["Pet-friendly"]' OR amenities @> '["Accepte les animaux"]')`,
  all:           null,

  // --- 12 catégories complémentaires ---
  mountain:      `(categories @> '["mountain"]' OR name ILIKE '%mountain%' OR name ILIKE '%alpine%' OR name ILIKE '%chalet%' OR name ILIKE '%ski%' OR name ILIKE '%peaks%')`,
  romantic:      `(categories @> '["romantic"]' OR amenities @> '["Fireplace"]' OR amenities @> '["Cheminée"]' OR amenities @> '["Hot tub"]' OR amenities @> '["Bain à remous"]' OR name ILIKE '%cozy%' OR name ILIKE '%romantic%')`,
  'log-cabin':   `(categories @> '["log-cabin"]' OR name ILIKE '%log%' OR name ILIKE '%cabin%' OR name ILIKE '%wooden%' OR name ILIKE '%timber%' OR name ILIKE '%chalet%')`,
  countryside:   `(categories @> '["countryside"]' OR name ILIKE '%country%' OR name ILIKE '%farm%' OR name ILIKE '%acreage%' OR name ILIKE '%ranch%' OR name ILIKE '%valley%' OR name ILIKE '%meadow%')`,
  secluded:      `(categories @> '["secluded"]' OR name ILIKE '%secluded%' OR name ILIKE '%private%' OR name ILIKE '%quiet%' OR name ILIKE '%retreat%' OR name ILIKE '%peaceful%' OR name ILIKE '%hideaway%')`,
  beach:         `(categories @> '["beach"]' OR amenities @> '["Beach access"]' OR amenities @> '["Accès à la plage"]' OR name ILIKE '%beach%' OR name ILIKE '%shore%' OR name ILIKE '%coast%' OR name ILIKE '%seaside%')`,
  resort:        `(categories @> '["resort"]' OR name ILIKE '%resort%' OR name ILIKE '%village%' OR amenities @> '["Fitness center"]' OR amenities @> '["Centre de remise en forme"]' OR amenities @> '["Pool"]' OR amenities @> '["Piscine intérieure"]' OR amenities @> '["Piscine extérieure"]')`,
  skiing:        `(categories @> '["skiing"]' OR name ILIKE '%ski%' OR name ILIKE '%snow%' OR name ILIKE '%winter%' OR name ILIKE '%gondola%' OR name ILIKE '%slope%')`,
  pools:         `(categories @> '["pools"]' OR amenities @> '["Pool"]' OR amenities @> '["Piscine intérieure"]' OR amenities @> '["Piscine extérieure"]' OR amenities @> '["Pool intérieur"]' OR name ILIKE '%pool%' OR name ILIKE '%piscine%')`,
  hiking:        `(categories @> '["hiking"]' OR name ILIKE '%trail%' OR name ILIKE '%hiking%' OR name ILIKE '%park%' OR name ILIKE '%forest%' OR name ILIKE '%wilderness%' OR name ILIKE '%algonquin%')`,
  coastal:       `(categories @> '["coastal"]' OR name ILIKE '%ocean%' OR name ILIKE '%coast%' OR name ILIKE '%harbour%' OR name ILIKE '%harbor%' OR name ILIKE '%bay%' OR name ILIKE '%sea%' OR name ILIKE '%island%' OR name ILIKE '%marina%' OR name ILIKE '%waterfront%')`,
  waterfront:    `(categories @> '["waterfront"]' OR amenities @> '["Waterfront"]' OR amenities @> '["Beach access"]' OR amenities @> '["Accès à la plage"]' OR name ILIKE '%waterfront%' OR name ILIKE '%lakefront%' OR name ILIKE '%lake front%' OR name ILIKE '%lakeside%' OR name ILIKE '%beachfront%' OR name ILIKE '%oceanfront%' OR name ILIKE '%on the water%' OR name ILIKE '%sea view%')`,
}


function buildCacheKey(opts) {
  const parts = []
  if (opts.slug && opts.slug !== 'canada') parts.push(`slug:${opts.slug}`)
  else if (opts.province) parts.push(`province:${opts.province}`)
  else parts.push('all')
  if (opts.categories?.length) parts.push(`cats:${opts.categories.sort().join(',')}`)
  parts.push(`limit:${opts.limit || 3}`)
  parts.push(`sort:${opts.sort || 'rating'}`)
  parts.push(`feat:${opts.featuredOnly !== false}`)
  parts.push(`aff:${opts.affiliateOnly || false}`)
  return `cottages:${parts.join(':')}`
}

async function fetchCottagesFromDB(opts) {
  const {
    slug        = null,
    province    = null,
    limit       = 3,
    sort        = 'rating',
    categories  = [],
    featuredOnly = true,
    affiliateOnly = false,
  } = opts

  const conditions = ['is_hidden = false']
  conditions.push('available = true')
  const params     = []
  let   paramIndex = 1

  if (affiliateOnly) {
    conditions.push(`affiliate_url IS NOT NULL`)
  }

  if (slug && slug !== 'canada') {
    conditions.push(`slug = $${paramIndex++}`)
    params.push(slug)
  } else if (province) {
    const provinceValues = getProvinceQueryValues(province)
    if (provinceValues.length === 1) {
      conditions.push(`province = $${paramIndex++}`)
      params.push(provinceValues[0])
    } else if (provinceValues.length > 1) {
      conditions.push(`province = ANY($${paramIndex++}::text[])`)
      params.push(provinceValues)
    }
  }

  if (featuredOnly) {
    conditions.push(`is_featured = true`)
  }

  for (const cat of categories) {
    if (CATEGORY_CONDITIONS[cat]) {
      conditions.push(CATEGORY_CONDITIONS[cat])
    }
  }

  const orderBy = sort === 'price'
    ? 'price_cad ASC NULLS LAST'
    : sort === 'newest'
      ? 'created_at DESC NULLS LAST'
      : 'rating DESC NULLS LAST'

  conditions.push(`LIMIT $${params.length + 1}`)
  params.push(limit)

  const where = conditions
    .filter(c => !c.startsWith('LIMIT'))
    .join(' AND ')

  const limitClause = `LIMIT $${params.length}`

  const query = `
    SELECT
      id,
      slug,
      province,
      city,
      categories,
      name,
      type,
      source,
      thumbnail,
      -- First photo only: every consumer uses thumbnail || photos[0].
      -- Transferring full HD photo arrays (KBs/row) on every cache MISS
      -- is pure Supabase egress waste. Portable across jsonb/text columns.
      NULLIF(photos::text, '')::jsonb ->> 0 AS cover_photo,
      lat,
      lng,
      price_cad,
      price_before_taxes,
      rating,
      reviews,
      sleeps,
      bedrooms,
      bathrooms,
      amenities,
      check_in_time,
      check_out_time,
      google_link,
      affiliate_url,
      is_featured,
      available,
      image_alt,
      created_at
    FROM affiliatecottages
    WHERE ${where}
    ORDER BY ${orderBy}
    ${limitClause}
  `

  let client
  try {
    client = await getPool().connect()
    const { rows } = await client.query(query, params)
    return rows.map(row => ({
      ...row,
      rating:    row.rating    ? parseFloat(row.rating)    : null,
      price_cad: row.price_cad ? parseInt(row.price_cad)   : null,
      reviews:   row.reviews   ? parseInt(row.reviews)     : null,
      sleeps:    row.sleeps    ? parseInt(row.sleeps)      : null,
      bedrooms:  row.bedrooms  ? parseInt(row.bedrooms)  : null,
      bathrooms: row.bathrooms ? parseInt(row.bathrooms) : null,
      // node-pg returns NUMERIC as string — coerce for map/consumers.
      lat:       row.lat != null && row.lat !== '' ? parseFloat(row.lat) : null,
      lng:       row.lng != null && row.lng !== '' ? parseFloat(row.lng) : null,
      photos:    row.cover_photo ? [row.cover_photo] : [],
      amenities: typeof row.amenities === 'string' ? JSON.parse(row.amenities) : row.amenities || [],
      categories: typeof row.categories === 'string' ? JSON.parse(row.categories) : row.categories || [],
    }))
  } finally {
    if (client) client.release()
  }
}

const VALID_SORTS = new Set(['rating', 'price', 'newest'])
const MAX_LIMIT = 48

export async function getCottages(opts = {}) {
  // Normalize BEFORE key building + fetch: bounds cache cardinality
  // (unknown slugs/cats/sorts/limits used to create unique 24h keys
  // and could trigger giant LIMIT scans, e.g. ?limit=999999).
  const cats = Array.isArray(opts.categories)
    ? [...new Set(opts.categories)].filter((c) => CATEGORY_CONDITIONS[c]).sort()
    : []
  const normalized = {
    slug: opts.slug || null,
    province: normalizeProvinceFilter(opts.province) || null,
    limit: Math.min(Math.max(parseInt(opts.limit) || 3, 1), MAX_LIMIT),
    sort: VALID_SORTS.has(opts.sort) ? opts.sort : 'rating',
    categories: cats,
    featuredOnly: opts.featuredOnly !== false,
    affiliateOnly: !!opts.affiliateOnly,
  }
  const cacheKey = buildCacheKey(normalized)
  return getCached(cacheKey, () => fetchCottagesFromDB(normalized), 86400, { emptyTtlSeconds: 60 })
}

export async function getCottagesCount(opts = {}) {
  const cats = Array.isArray(opts.categories)
    ? [...new Set(opts.categories)].filter((c) => CATEGORY_CONDITIONS[c]).sort()
    : []
  const normalized = {
    slug: opts.slug || null,
    province: normalizeProvinceFilter(opts.province) || null,
    categories: cats,
    featuredOnly: opts.featuredOnly !== false,
    affiliateOnly: !!opts.affiliateOnly,
  }
  const parts = []
  if (normalized.slug && normalized.slug !== 'canada') parts.push(`slug:${normalized.slug}`)
  else if (normalized.province) parts.push(`province:${normalized.province}`)
  else parts.push('all')
  if (normalized.categories.length) parts.push(`cats:${normalized.categories.join(',')}`)
  parts.push(`feat:${normalized.featuredOnly}`)
  const cacheKey = `cottages-count:${parts.join(':')}`

  return getCached(cacheKey, async () => {
    const conditions = ['is_hidden = false', 'available = true']
    const params = []
    let i = 1
    if (normalized.affiliateOnly) conditions.push('affiliate_url IS NOT NULL')
    if (normalized.slug && normalized.slug !== 'canada') {
      conditions.push(`slug = $${i++}`)
      params.push(normalized.slug)
    } else if (normalized.province) {
      const provinceValues = getProvinceQueryValues(normalized.province)
      if (provinceValues.length === 1) {
        conditions.push(`province = $${i++}`)
        params.push(provinceValues[0])
      } else if (provinceValues.length > 1) {
        conditions.push(`province = ANY($${i++}::text[])`)
        params.push(provinceValues)
      }
    }
    if (normalized.featuredOnly) conditions.push('is_featured = true')
    for (const cat of normalized.categories) {
      if (CATEGORY_CONDITIONS[cat]) conditions.push(CATEGORY_CONDITIONS[cat])
    }
    let client
    try {
      client = await getPool().connect()
      const { rows } = await client.query(
        `SELECT COUNT(*)::int AS total FROM affiliatecottages WHERE ${conditions.join(' AND ')}`,
        params,
      )
      return rows[0]?.total ?? 0
    } finally {
      if (client) client.release()
    }
  }, 86400, { emptyTtlSeconds: 60 })
}