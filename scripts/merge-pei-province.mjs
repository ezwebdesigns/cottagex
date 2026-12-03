#!/usr/bin/env node
/**
 * Idempotent migration script to merge all PEI province variants
 * ('Pei', 'pei', 'Prince Edward Island', etc.) into canonical 'PEI'.
 *
 * Usage:
 *   node --env-file=.env scripts/merge-pei-province.mjs           # dry-run (default)
 *   node --env-file=.env scripts/merge-pei-province.mjs --write   # apply update + clear Redis cache
 */

import pg from 'pg';
import { Redis } from '@upstash/redis';

const WRITE = process.argv.includes('--write');
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Missing DATABASE_URL in environment.');
  process.exit(1);
}

const isLocalDb = /localhost|127\.0\.0\.1/.test(connectionString);
const pool = new pg.Pool({
  connectionString,
  ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
  max: 1,
});

async function clearCottageRedisCache() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.log('Redis cache clear skipped: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set.');
    return;
  }

  try {
    const redis = new Redis({ url, token });
    const patterns = ['chaletexpress:cottages:*', 'chaletexpress:cottages-count:*'];
    let deleted = 0;
    for (const pattern of patterns) {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
        deleted += keys.length;
      }
    }
    console.log(`Cleared ${deleted} Redis cache key(s).`);
  } catch (err) {
    console.warn('Redis cache clear failed (non-fatal):', err instanceof Error ? err.message : err);
  }
}

try {
  const { rows: currentBreakdown } = await pool.query(`
    SELECT province, COUNT(*)::int AS total
    FROM affiliatecottages
    WHERE LOWER(TRIM(province)) IN ('pei', 'prince edward island')
    GROUP BY province
    ORDER BY province
  `);

  const { rows: pendingRows } = await pool.query(`
    SELECT COUNT(*)::int AS to_update
    FROM affiliatecottages
    WHERE LOWER(TRIM(province)) IN ('pei', 'prince edward island')
      AND province IS DISTINCT FROM 'PEI'
  `);
  const toUpdate = pendingRows[0]?.to_update ?? 0;

  console.log('Current PEI breakdown in affiliatecottages:');
  console.log(JSON.stringify(currentBreakdown, null, 2));
  console.log(`Rows to update to 'PEI': ${toUpdate}`);

  if (!WRITE) {
    console.log('Dry-run mode: no changes written. Re-run with --write to apply.');
  } else {
    const updateRes = await pool.query(`
      UPDATE affiliatecottages
      SET province = 'PEI',
          updated_at = NOW()
      WHERE LOWER(TRIM(province)) IN ('pei', 'prince edward island')
        AND province IS DISTINCT FROM 'PEI'
    `);
    console.log(`Updated ${updateRes.rowCount ?? 0} row(s) to province = 'PEI'.`);

    const { rows: finalBreakdown } = await pool.query(`
      SELECT province, COUNT(*)::int AS total
      FROM affiliatecottages
      GROUP BY province
      ORDER BY province
    `);
    console.log('Final province breakdown in affiliatecottages:');
    console.log(JSON.stringify(finalBreakdown, null, 2));

    await clearCottageRedisCache();
  }
} catch (err) {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
