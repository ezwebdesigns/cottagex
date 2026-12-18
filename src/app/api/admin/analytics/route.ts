import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-auth';

const VERCEL_ANALYTICS_BASE = 'https://api.vercel.com/v1/query/web-analytics';
const ALLOWED_DAYS = new Set([7, 14, 30]);
const DAY_MS = 86_400_000;

type VercelFetchResult = {
  ok: boolean;
  status: number;
  json: any;
  errorText: string;
};

/**
 * GET /api/admin/analytics?days=7|14|30 — Vercel Web Analytics traffic
 * for the admin dashboard (current window vs previous window), plus daily
 * timeseries, top pages, and top referrers.
 * Requires:
 *   VERCEL_TOKEN (or VERCEL_ANALYTICS_TOKEN)
 *   VERCEL_PROJECT_ID (prj_...)
 * Optional (required for Team projects):
 *   VERCEL_TEAM_ID (team_...)
 */
export async function GET(request: NextRequest) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  const token = process.env.VERCEL_ANALYTICS_TOKEN || process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;

  const missing = [
    !token && 'VERCEL_TOKEN',
    !projectId && 'VERCEL_PROJECT_ID',
  ].filter(Boolean);

  if (missing.length) {
    return NextResponse.json(
      { error: `Vercel Analytics API not configured (missing: ${missing.join(', ')})` },
      { status: 503 },
    );
  }

  const rawDays = Number(request.nextUrl.searchParams.get('days'));
  const days = ALLOWED_DAYS.has(rawDays) ? rawDays : 7;

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  // Use tomorrow's UTC midnight as exclusive `until` so today's traffic is included.
  const curUntil = new Date(todayUtc + DAY_MS).toISOString();
  const curSince = new Date(todayUtc - (days - 1) * DAY_MS).toISOString();
  const prevUntil = curSince;
  const prevSince = new Date(todayUtc - (2 * days - 1) * DAY_MS).toISOString();

  const fetchVercelAnalytics = async (
    path: string,
    params: Record<string, string>,
  ): Promise<VercelFetchResult> => {
    const url = new URL(`${VERCEL_ANALYTICS_BASE}/${path}`);
    url.searchParams.set('projectId', projectId!);
    url.searchParams.set('filter', "environment eq 'production'");
    if (teamId) url.searchParams.set('teamId', teamId);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      return { ok: false, status: res.status, json: null, errorText };
    }

    const json = await res.json();
    return { ok: true, status: res.status, json, errorText: '' };
  };

  const emptyResult: VercelFetchResult = { ok: false, status: 0, json: null, errorText: '' };

  try {
    const [curRes, prevRes, dailyRes, pagesRes, referrersRes] = await Promise.all([
      fetchVercelAnalytics('visits/count', { since: curSince, until: curUntil }),
      fetchVercelAnalytics('visits/count', { since: prevSince, until: prevUntil }).catch(
        () => emptyResult,
      ),
      fetchVercelAnalytics('visits/aggregate', {
        since: curSince,
        until: curUntil,
        by: 'day',
        limit: String(days + 2),
      }).catch(() => emptyResult),
      fetchVercelAnalytics('visits/aggregate', {
        since: curSince,
        until: curUntil,
        by: 'requestPath',
        limit: '8',
      }).catch(() => emptyResult),
      fetchVercelAnalytics('visits/aggregate', {
        since: curSince,
        until: curUntil,
        by: 'referrerHostname',
        limit: '8',
      }).catch(() => emptyResult),
    ]);

    if (!curRes.ok) {
      if (curRes.status === 401) {
        throw new Error('Invalid or expired VERCEL_TOKEN');
      }
      if (curRes.status === 403) {
        throw new Error(
          'Vercel API access denied (403): check token scope, VERCEL_PROJECT_ID, and VERCEL_TEAM_ID',
        );
      }
      if (curRes.status === 404) {
        throw new Error('Vercel project not found: verify VERCEL_PROJECT_ID');
      }
      let detail = curRes.errorText.slice(0, 300);
      try {
        const j = JSON.parse(curRes.errorText);
        const msg = j?.error?.message || j?.message;
        if (typeof msg === 'string' && msg.length) detail = msg.slice(0, 300);
      } catch {}
      throw new Error(`Vercel Analytics API HTTP ${curRes.status}: ${detail}`);
    }

    const readCounts = (json: any) => {
      const d = json?.data ?? json;
      const pageViews = Number(d?.pageviews ?? 0) || 0;
      const visitors = Number(d?.visitors ?? 0) || 0;
      const viewsPerVisitor =
        visitors > 0 ? Math.round((pageViews / visitors) * 10) / 10 : 0;
      return { pageViews, visitors, viewsPerVisitor };
    };

    const pct = (c: number, p: number) =>
      p === 0 ? null : Math.round(((c - p) / p) * 1000) / 10;

    const cur = readCounts(curRes.json);
    const prev = prevRes.ok ? readCounts(prevRes.json) : null;

    const todayIso = new Date(todayUtc).toISOString().slice(0, 10);
    const timeseries =
      dailyRes.ok && Array.isArray(dailyRes.json?.data)
        ? dailyRes.json.data
            .filter((row: any) => typeof row?.timestamp === 'string' && row.timestamp.length >= 10)
            .map((row: any) => ({
              date: String(row.timestamp).slice(0, 10),
              visitors: Number(row?.visitors ?? 0) || 0,
              pageViews: Number(row?.pageviews ?? 0) || 0,
            }))
            .filter((row: { date: string }) => row.date <= todayIso)
            .sort((a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date))
        : [];

    const pages =
      pagesRes.ok && Array.isArray(pagesRes.json?.data)
        ? pagesRes.json.data
            .filter(
              (row: any) =>
                typeof row?.requestPath === 'string' && row.requestPath.trim().length > 0,
            )
            .map((row: any) => ({
              path: String(row.requestPath),
              visitors: Number(row?.visitors ?? 0) || 0,
              pageViews: Number(row?.pageviews ?? 0) || 0,
            }))
        : [];

    const referrers =
      referrersRes.ok && Array.isArray(referrersRes.json?.data)
        ? referrersRes.json.data
            .filter(
              (row: any) =>
                typeof row?.referrerHostname === 'string' &&
                row.referrerHostname.trim().length > 0,
            )
            .map((row: any) => ({
              referrer: row.referrerHostname.trim(),
              visitors: Number(row?.visitors ?? 0) || 0,
              pageViews: Number(row?.pageviews ?? 0) || 0,
            }))
        : [];

    return NextResponse.json({
      provider: 'vercel',
      days,
      visitors: {
        value: Math.round(cur.visitors),
        change: prev ? pct(cur.visitors, prev.visitors) : null,
      },
      pageViews: {
        value: Math.round(cur.pageViews),
        change: prev ? pct(cur.pageViews, prev.pageViews) : null,
      },
      viewsPerVisitor: {
        value: cur.viewsPerVisitor,
        change: prev ? pct(cur.viewsPerVisitor, prev.viewsPerVisitor) : null,
      },
      // Vercel's public /v1/query/web-analytics REST API does not expose bounceRate.
      bounceRate: null,
      timeseries,
      pages,
      referrers,
      hasComparison: prev !== null,
      period: prev ? `${days}d vs previous ${days}d` : `Last ${days}d`,
      generatedAt: now.toISOString(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
