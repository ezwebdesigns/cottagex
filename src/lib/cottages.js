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
  return `cottages:v2:${parts.join(':')}`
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
      description,
      description_fr,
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

function buildSearchWhere(opts) {
  const conditions = ['is_hidden = false', 'available = true']
  const params = []
  let i = 1

  if (opts.affiliateOnly) {
    conditions.push('affiliate_url IS NOT NULL')
  }
  if (opts.province) {
    const provinceValues = getProvinceQueryValues(opts.province)
    if (provinceValues.length === 1) {
      conditions.push(`province = $${i++}`)
      params.push(provinceValues[0])
    } else if (provinceValues.length > 1) {
      conditions.push(`province = ANY($${i++}::text[])`)
      params.push(provinceValues)
    }
  }
  if (opts.slug && opts.slug !== 'canada') {
    conditions.push(`slug = $${i++}`)
    params.push(opts.slug)
  }
  if (opts.featuredOnly !== false) {
    conditions.push('is_featured = true')
  }
  for (const cat of opts.categories || []) {
    if (CATEGORY_CONDITIONS[cat]) {
      conditions.push(CATEGORY_CONDITIONS[cat])
    }
  }
  if (opts.maxPrice != null && opts.maxPrice > 0) {
    conditions.push(`price_cad > 0 AND price_cad <= $${i++}`)
    params.push(opts.maxPrice)
  }
  if (opts.minBedrooms != null && opts.minBedrooms > 0) {
    conditions.push(`bedrooms >= $${i++}`)
    params.push(opts.minBedrooms)
  }

  return { where: conditions.join(' AND '), params, nextIndex: i }
}

export async function getSearchCottagesPage(opts = {}) {
  const cats = Array.isArray(opts.categories)
    ? [...new Set(opts.categories)].filter((c) => CATEGORY_CONDITIONS[c]).sort()
    : []
  const pageSize = Math.min(Math.max(parseInt(opts.pageSize) || 24, 1), MAX_LIMIT)
  const page = Math.max(parseInt(opts.page) || 1, 1)
  const rawMax = opts.maxPrice != null ? parseInt(opts.maxPrice) : NaN
  const maxPrice = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : null
  const rawBeds = opts.minBedrooms != null ? parseInt(opts.minBedrooms) : NaN
  const minBedrooms = Number.isFinite(rawBeds) && rawBeds > 0 ? rawBeds : null

  const normalized = {
    province: normalizeProvinceFilter(opts.province) || null,
    slug: opts.slug ? String(opts.slug).trim() || null : null,
    categories: cats,
    sort: VALID_SORTS.has(opts.sort) ? opts.sort : 'rating',
    featuredOnly: opts.featuredOnly !== false,
    affiliateOnly: !!opts.affiliateOnly,
    maxPrice,
    minBedrooms,
    page,
    pageSize,
  }

  const runQuery = async () => {
    const { where, params, nextIndex } = buildSearchWhere(normalized)
    const orderBy = normalized.sort === 'price'
      ? 'price_cad ASC NULLS LAST'
      : normalized.sort === 'newest'
        ? 'created_at DESC NULLS LAST'
        : 'rating DESC NULLS LAST'

    const offset = (normalized.page - 1) * normalized.pageSize
    const dataQuery = `
      SELECT
        id, slug, province, city, name, type, source, thumbnail,
        NULLIF(photos::text, '')::jsonb ->> 0 AS cover_photo,
        lat, lng, price_cad, rating, reviews, sleeps, bedrooms, bathrooms,
        google_link, affiliate_url
      FROM affiliatecottages
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT $${nextIndex} OFFSET $${nextIndex + 1}
    `
    const countQuery = `SELECT COUNT(*)::int AS total FROM affiliatecottages WHERE ${where}`

    let client
    try {
      client = await getPool().connect()
      const [dataRes, countRes] = await Promise.all([
        client.query(dataQuery, [...params, normalized.pageSize, offset]),
        client.query(countQuery, params),
      ])
      const cottages = dataRes.rows.map(row => ({
        id: row.id,
        slug: row.slug,
        province: row.province,
        city: row.city,
        name: row.name,
        type: row.type,
        source: row.source,
        thumbnail: row.thumbnail,
        photos: row.cover_photo ? [row.cover_photo] : [],
        lat: row.lat != null && row.lat !== '' ? parseFloat(row.lat) : null,
        lng: row.lng != null && row.lng !== '' ? parseFloat(row.lng) : null,
        price_cad: row.price_cad ? parseInt(row.price_cad) : null,
        rating: row.rating ? parseFloat(row.rating) : null,
        reviews: row.reviews ? parseInt(row.reviews) : null,
        sleeps: row.sleeps ? parseInt(row.sleeps) : null,
        bedrooms: row.bedrooms ? parseInt(row.bedrooms) : null,
        bathrooms: row.bathrooms ? parseInt(row.bathrooms) : null,
        google_link: row.google_link,
        affiliate_url: row.affiliate_url,
      }))
      return {
        cottages,
        total: countRes.rows[0]?.total ?? 0,
        page: normalized.page,
        pageSize: normalized.pageSize,
      }
    } finally {
      if (client) client.release()
    }
  }

  // Only cache clean paginated route views (never pollute Redis with arbitrary slider values).
  const isCacheable = maxPrice == null && minBedrooms == null && page <= 15
  if (!isCacheable) return runQuery()

  const parts = ['search-page:v1']
  if (normalized.slug && normalized.slug !== 'canada') parts.push(`slug:${normalized.slug}`)
  if (normalized.province) parts.push(`prov:${normalized.province}`)
  if (normalized.categories.length) parts.push(`cats:${normalized.categories.join(',')}`)
  parts.push(`sort:${normalized.sort}`, `feat:${normalized.featuredOnly}`, `p:${normalized.page}`, `ps:${normalized.pageSize}`)
  return getCached(parts.join(':'), runQuery, 86400, { emptyTtlSeconds: 60 })
}

export async function getSearchFacets(opts = {}) {
  const cats = Array.isArray(opts.categories)
    ? [...new Set(opts.categories)].filter((c) => CATEGORY_CONDITIONS[c]).sort()
    : []
  const normalized = {
    province: normalizeProvinceFilter(opts.province) || null,
    slug: opts.slug && opts.slug !== 'canada' ? String(opts.slug).trim() || null : null,
    categories: cats,
    featuredOnly: opts.featuredOnly !== false,
    affiliateOnly: !!opts.affiliateOnly,
    isProvincePage: !!opts.isProvincePage,
  }

  const parts = ['search-facets:v1']
  if (normalized.slug) parts.push(`slug:${normalized.slug}`)
  if (normalized.province) parts.push(`prov:${normalized.province}`)
  if (normalized.categories.length) parts.push(`cats:${normalized.categories.join(',')}`)
  parts.push(`feat:${normalized.featuredOnly}`, `isProv:${normalized.isProvincePage}`)

  return getCached(parts.join(':'), async () => {
    const { where, params } = buildSearchWhere(normalized)
    let client
    try {
      client = await getPool().connect()
      const [aggRes, facetRes] = await Promise.all([
        client.query(
          `SELECT COUNT(*)::int AS total, MAX(price_cad)::int AS max_price FROM affiliatecottages WHERE ${where}`,
          params,
        ),
        normalized.isProvincePage
          ? client.query(
              `SELECT slug, COUNT(*)::int AS count FROM affiliatecottages WHERE ${where} AND slug IS NOT NULL AND slug <> '' GROUP BY slug ORDER BY slug ASC`,
              params,
            )
          : client.query(
              `SELECT province AS name, COUNT(*)::int AS count FROM affiliatecottages WHERE ${where} AND province IS NOT NULL AND province <> '' GROUP BY province ORDER BY province ASC`,
              params,
            ),
      ])
      const total = aggRes.rows[0]?.total ?? 0
      const rawMax = aggRes.rows[0]?.max_price ?? 0
      const priceCeil = rawMax > 0 ? Math.max(100, Math.ceil(rawMax / 50) * 50) : 1000
      return {
        total,
        priceCeil,
        provinces: normalized.isProvincePage ? [] : facetRes.rows,
        cities: normalized.isProvincePage ? facetRes.rows : [],
      }
    } finally {
      if (client) client.release()
    }
  }, 86400, { emptyTtlSeconds: 60 })
}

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

function dedupeStrings(arr, maxItems = Infinity, filterFn = null) {
  if (!Array.isArray(arr)) return []
  const seen = new Set()
  const out = []
  for (const item of arr) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    if (filterFn && !filterFn(trimmed)) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
    if (out.length >= maxItems) break
  }
  return out
}

function parsePositiveInt(val) {
  if (val == null) return null
  const n = parseInt(String(val), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

export async function getCottageDetailById(id) {
  if (typeof id !== 'string') return null
  const cleanId = id.trim()
  if (!cleanId || cleanId.length > 200) return null

  return getCached(`cottage-detail:v1:${cleanId}`, async () => {
    let client
    try {
      client = await getPool().connect()
      const { rows } = await client.query(
        `SELECT id, photos, amenities, excluded_amenities, check_in_time, check_out_time,
                categories, description, sqm, price_before_taxes, sleeps, bedrooms, bathrooms
         FROM affiliatecottages
         WHERE id = $1 AND is_hidden = false
         LIMIT 1`,
        [cleanId],
      )
      const row = rows[0]
      if (!row) return null
      const desc = typeof row.description === 'string' && row.description.trim() ? row.description.trim() : null
      const checkIn = typeof row.check_in_time === 'string' && row.check_in_time.trim() ? row.check_in_time.trim() : null
      const checkOut = typeof row.check_out_time === 'string' && row.check_out_time.trim() ? row.check_out_time.trim() : null

      return {
        id: row.id,
        photos: dedupeStrings(row.photos, 8, (s) => s.startsWith('http') || s.startsWith('/')),
        amenities: dedupeStrings(row.amenities),
        excluded_amenities: dedupeStrings(row.excluded_amenities, 8),
        check_in_time: checkIn,
        check_out_time: checkOut,
        categories: dedupeStrings(row.categories),
        description: desc,
        sqm: parsePositiveInt(row.sqm),
        price_before_taxes: parsePositiveInt(row.price_before_taxes),
        sleeps: parsePositiveInt(row.sleeps),
        bedrooms: parsePositiveInt(row.bedrooms),
        bathrooms: parsePositiveInt(row.bathrooms),
      }
    } finally {
      if (client) client.release()
    }
  }, 86400, { emptyTtlSeconds: 60 })
}