'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Home, FileText, MapPin, Mail, Eye, Users, TrendingDown,
  RefreshCw, Plus, ArrowUpRight, Layers,
} from 'lucide-react';

type StatItem = { key: string; value: number; total?: number; change: number | null };
type TimeseriesPoint = { date: string; visitors: number; pageViews: number };
type PageRow = { path: string; visitors: number; pageViews: number };
type ReferrerRow = { referrer: string; visitors: number; pageViews: number };
type Analytics = {
  provider?: string;
  days: number;
  visitors: { value: number; change: number | null };
  pageViews: { value: number; change: number | null };
  viewsPerVisitor: { value: number; change: number | null };
  bounceRate: { value: number; change: number | null } | null;
  timeseries: TimeseriesPoint[];
  pages: PageRow[];
  referrers: ReferrerRow[];
  hasComparison?: boolean;
};

const DAY_OPTIONS: readonly (7 | 14 | 30)[] = [7, 14, 30];

function formatShortUtcDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function TrafficChart({
  data,
  metric,
}: {
  data: TimeseriesPoint[];
  metric: 'visitors' | 'pageViews';
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="mt-4 rounded-[18px] bg-[#f7f9ff] border border-slate-100/90 h-[196px] flex items-center justify-center text-xs text-slate-400">
        No traffic data for this period
      </div>
    );
  }

  const width = 760;
  const height = 190;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = data.map((p) => (metric === 'visitors' ? p.visitors : p.pageViews));
  const rawMax = Math.max(...values, 0);
  const yMax = rawMax <= 0 ? 1 : rawMax;
  const yMid = rawMax <= 0 ? null : yMax % 2 === 0 ? yMax / 2 : Number((yMax / 2).toFixed(1));

  const xAt = (i: number) =>
    data.length === 1 ? padLeft + plotW / 2 : padLeft + (i / (data.length - 1)) * plotW;
  const yAt = (v: number) => padTop + plotH - (rawMax <= 0 ? 0 : (v / yMax) * plotH);

  const points = data.map((d, i) => ({ x: xAt(i), y: yAt(values[i]), d, v: values[i] }));
  const baselineY = padTop + plotH;

  const solidPoints = points.length >= 2 ? points.slice(0, -1) : points;
  const solidPath = solidPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const lastSegmentPath =
    points.length >= 2
      ? `M ${points[points.length - 2].x.toFixed(1)} ${points[points.length - 2].y.toFixed(1)} L ${points[points.length - 1].x.toFixed(1)} ${points[points.length - 1].y.toFixed(1)}`
      : '';

  const areaPath =
    points.length >= 2
      ? `${points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ')} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : '';

  const labelStep = Math.max(1, Math.ceil(data.length / 8));
  const xLabelIndices = data
    .map((_, i) => i)
    .filter((i) => i === 0 || i === data.length - 1 || i % labelStep === 0);

  const hovered = hoveredIndex != null && points[hoveredIndex] ? points[hoveredIndex] : null;
  const activeDot = hovered ?? points[points.length - 1];

  return (
    <div className="mt-4 rounded-[18px] bg-[#f7f9ff] border border-slate-100/90 p-3.5 md:p-4">
      <div className="flex items-center justify-between gap-2 min-h-[20px] mb-1">
        <span className="text-[11px] font-medium text-slate-500">
          {metric === 'visitors' ? 'Daily Visitors' : 'Daily Page Views'}
          <span className="text-slate-400 font-normal ml-1.5">&middot; Dashed segment = today</span>
        </span>
        {hovered ? (
          <span className="inline-flex items-center gap-2 text-[11px] font-medium text-[#191e3b] bg-white border border-slate-200/80 rounded-full px-2.5 py-0.5 shadow-2xs tabular-nums">
            <span className="text-slate-400">{formatShortUtcDate(hovered.d.date)}</span>
            <span>{hovered.d.visitors.toLocaleString()} visitors</span>
            <span className="text-slate-300">&middot;</span>
            <span>{hovered.d.pageViews.toLocaleString()} views</span>
          </span>
        ) : (
          <span className="text-[11px] text-slate-400 tabular-nums">
            Hover chart for daily details
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[180px] overflow-visible select-none"
        role="img"
        aria-label={metric === 'visitors' ? 'Daily visitors chart' : 'Daily page views chart'}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id="trafficAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f51ec" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0f51ec" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        <line x1={padLeft} y1={padTop} x2={width - padRight} y2={padTop} stroke="#e2e8f0" strokeWidth="1" />
        <line x1={padLeft} y1={padTop + plotH / 2} x2={width - padRight} y2={padTop + plotH / 2} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={padLeft} y1={baselineY} x2={width - padRight} y2={baselineY} stroke="#cbd5e1" strokeWidth="1" />

        {/* Y-axis labels */}
        <text x={padLeft - 8} y={padTop + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
          {yMax.toLocaleString()}
        </text>
        {yMid != null && (
          <text x={padLeft - 8} y={padTop + plotH / 2 + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
            {yMid.toLocaleString()}
          </text>
        )}
        <text x={padLeft - 8} y={baselineY + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
          0
        </text>

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill="url(#trafficAreaGrad)" />}

        {/* Solid line */}
        {solidPath && (
          <path d={solidPath} fill="none" stroke="#0f51ec" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Dashed last segment (today's in-progress bucket) */}
        {lastSegmentPath && (
          <path
            d={lastSegmentPath}
            fill="none"
            stroke="#0f51ec"
            strokeWidth="2"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
        )}

        {/* Hover guide line */}
        {hovered && (
          <line
            x1={hovered.x}
            y1={padTop}
            x2={hovered.x}
            y2={baselineY}
            stroke="#0f51ec"
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {/* Active / hovered point */}
        {activeDot && (
          <circle
            cx={activeDot.x}
            cy={activeDot.y}
            r={hovered ? 4.5 : 3.5}
            fill="white"
            stroke="#0f51ec"
            strokeWidth="2"
          />
        )}

        {/* X-axis labels */}
        {xLabelIndices.map((idx) => {
          const p = points[idx];
          const anchor = idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle';
          return (
            <text
              key={p.d.date}
              x={p.x}
              y={height - 6}
              textAnchor={anchor}
              fontSize="10"
              fill="#94a3b8"
            >
              {formatShortUtcDate(p.d.date)}
            </text>
          );
        })}

        {/* Invisible hit targets */}
        {points.map((p, i) => {
          const stepW = data.length > 1 ? plotW / (data.length - 1) : plotW;
          return (
            <rect
              key={`hit-${p.d.date}`}
              x={Math.max(padLeft, p.x - stepW / 2)}
              y={padTop}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoveredIndex(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}

function BreakdownList({
  title,
  items,
  emptyText,
  showViews,
}: {
  title: string;
  items: { label: string; visitors: number; pageViews: number }[];
  emptyText: string;
  showViews?: boolean;
}) {
  const maxVisitors = Math.max(...items.map((it) => it.visitors), 1);

  return (
    <div className="rounded-[18px] bg-[#f7f9ff] border border-slate-100/90 p-4 flex flex-col">
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200/60">
        <h3 className="text-xs font-semibold text-[#191e3b]">{title}</h3>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Visitors
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-6 text-xs text-slate-400 text-center">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-1.5">
          {items.map((item) => {
            const widthPct = Math.max(4, Math.round((item.visitors / maxVisitors) * 100));
            return (
              <div
                key={item.label}
                className="relative rounded-xl overflow-hidden bg-white/80 border border-slate-100 px-3 py-2 flex items-center justify-between gap-3"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#0f51ec]/8 pointer-events-none"
                  style={{ width: `${widthPct}%` }}
                />
                <span
                  className="relative z-10 text-xs font-medium text-[#191e3b] truncate"
                  title={item.label}
                >
                  {item.label}
                </span>
                <div className="relative z-10 flex items-center gap-2 flex-shrink-0 tabular-nums">
                  {showViews && (
                    <span className="text-[11px] text-slate-400">
                      {item.pageViews.toLocaleString()} {item.pageViews === 1 ? 'view' : 'views'}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#191e3b] min-w-[20px] text-right">
                    {item.visitors.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const SPARK_PATHS = {
  cottages: 'M2 22 C10 20 18 24 28 14 C38 4 48 24 58 18 C68 12 78 16 86 8',
  articles: 'M2 24 C14 22 24 14 36 18 C48 22 58 10 70 12 C78 13 82 9 86 6',
  destinations: 'M2 18 C16 18 24 12 36 14 C48 16 58 8 70 10 C78 11 82 9 86 9',
  messages: 'M2 22 C12 16 22 22 34 15 C46 8 56 18 68 11 C76 7 82 10 86 6',
} as const;

const STAT_META: Record<string, {
  label: string;
  icon: React.ElementType;
  sparkPath: string;
  sparkColor: string;
  path: string;
}> = {
  cottages: {
    label: 'Active Cottages',
    icon: Home,
    sparkPath: SPARK_PATHS.cottages,
    sparkColor: '#0f51ec',
    path: 'cottages',
  },
  articles: {
    label: 'Published Articles',
    icon: FileText,
    sparkPath: SPARK_PATHS.articles,
    sparkColor: '#006b7f',
    path: 'articles',
  },
  destinations: {
    label: 'Provinces Covered',
    icon: MapPin,
    sparkPath: SPARK_PATHS.destinations,
    sparkColor: '#4c5c8f',
    path: 'destinations',
  },
  messages: {
    label: 'Inbox Messages',
    icon: Mail,
    sparkPath: SPARK_PATHS.messages,
    sparkColor: '#0f51ec',
    path: 'messages',
  },
};

function MiniSpark({ path, color }: { path: string; color: string }) {
  const endPoint = path.trim().split(/\s+/).slice(-2);
  const cx = Number(endPoint[0]) || 86;
  const cy = Number(endPoint[1]) || 8;
  return (
    <svg width="90" height="30" viewBox="0 0 90 30" className="opacity-85">
      <path d={path} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="3" fill="white" stroke={color} strokeWidth="1.75" />
    </svg>
  );
}

function ChangeBadge({ change, invert, suffix }: { change: number | null; invert?: boolean; suffix?: string }) {
  if (change == null) return null;
  const good = invert ? change <= 0 : change >= 0;
  const formatted = `${change > 0 ? `+${change}` : change}${suffix ?? ''}`;
  return (
    <span
      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
        good ? 'bg-[#E6F4EA] text-[#1a7a2e]' : 'bg-[#FDECEA] text-[#a33]'
      }`}
    >
      {formatted}
    </span>
  );
}

function SkeletonCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-[20px] p-4 border border-slate-100/90 min-h-[124px] animate-pulse">
          <div className="flex justify-between items-start">
            <div className="w-8 h-8 rounded-full bg-slate-100" />
            <div className="w-20 h-6 rounded bg-slate-100" />
          </div>
          <div className="mt-5">
            <div className="h-3 w-24 bg-slate-100 rounded mb-2" />
            <div className="h-7 w-16 bg-slate-100 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DarkProgressBar({
  label,
  detail,
  percent,
  color,
}: {
  label: string;
  detail: string;
  percent: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/90 font-medium">{label}</span>
        <span className="text-white/65 tabular-nums">{detail}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2.5 rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${clamped}%`, backgroundColor: color }}
          />
        </div>
        <span className="w-9 text-right text-xs font-semibold text-white tabular-nums">{clamped}%</span>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || 'en';
  const { data: session } = useSession();

  const [stats, setStats] = useState<StatItem[] | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [redisOps, setRedisOps] = useState<number | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(7);
  const [chartMetric, setChartMetric] = useState<'visitors' | 'pageViews'>('visitors');
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/stats')
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Failed to load stats');
        if (cancelled) return;
        setStats(j.stats);
        setStatsError(null);
        if (typeof j.redisOpsMonth === 'number') setRedisOps(j.redisOpsMonth);
      })
      .catch((e) => {
        if (cancelled) return;
        setStatsError(e instanceof Error ? e.message : 'Failed to load stats');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/analytics?days=${days}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Analytics unavailable');
        if (cancelled) return;
        setAnalytics(j);
        setAnalyticsError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        setAnalyticsError(e instanceof Error ? e.message : 'Analytics unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setStatsError(null);
    setAnalyticsError(null);

    await Promise.all([
      fetch('/api/admin/stats')
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || 'Failed to load stats');
          setStats(j.stats);
          if (typeof j.redisOpsMonth === 'number') setRedisOps(j.redisOpsMonth);
        })
        .catch((e) => setStatsError(e instanceof Error ? e.message : 'Failed to load stats')),
      fetch(`/api/admin/analytics?days=${days}`)
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || 'Analytics unavailable');
          setAnalytics(j);
        })
        .catch((e) => setAnalyticsError(e instanceof Error ? e.message : 'Analytics unavailable')),
    ]);

    setRefreshing(false);
  }, [days]);

  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || '';

  const cottagesStat = stats?.find((s) => s.key === 'cottages');
  const destinationsStat = stats?.find((s) => s.key === 'destinations');

  const activeCottagesPct =
    cottagesStat && cottagesStat.total ? (cottagesStat.value / cottagesStat.total) * 100 : 0;
  const provinceCoveragePct =
    destinationsStat ? (destinationsStat.value / 10) * 100 : 0;
  const redisPct =
    redisOps != null ? (redisOps / 500000) * 100 : 0;

  const quickActions = [
    {
      label: 'Add Cottage',
      description: 'Manage catalogue & availability',
      href: `/${locale}/admin/cottages`,
      icon: Home,
    },
    {
      label: 'Write Article',
      description: 'Create a new editorial guide',
      href: `/${locale}/admin/articles/new`,
      icon: FileText,
    },
    {
      label: 'Manage Pages',
      description: 'Edit destination & static pages',
      href: `/${locale}/admin/pages`,
      icon: Layers,
    },
    {
      label: 'View Messages',
      description: 'Check contact form submissions',
      href: `/${locale}/admin/messages`,
      icon: Mail,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Hero Glass Card */}
      <section className="bg-white/90 backdrop-blur-md rounded-[24px] p-5 md:p-6 shadow-sm border border-white">
        <div className="flex justify-between items-start gap-4 flex-wrap">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[#191e3b]">
              Welcome back{firstName ? `, ${firstName}` : ''} 👋
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Catalogue overview &amp; traffic summary for Chalet Express
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push(`/${locale}/admin/cottages`)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-medium text-[#191e3b] shadow-sm hover:bg-slate-50 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Cottage
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0f51ec] hover:bg-[#003cba] text-white px-4 py-2 text-xs font-medium shadow-sm transition disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* 4 KPI Cards Grid */}
        {statsError ? (
          <div className="mt-5 rounded-2xl bg-[#FDECEA] border border-red-200/70 px-4 py-3 text-xs text-[#a33]">
            Stats unavailable: {statsError}
          </div>
        ) : !stats ? (
          <SkeletonCards />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
            {stats.map((stat) => {
              const meta = STAT_META[stat.key] || STAT_META.cottages;
              const Icon = meta.icon;
              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => router.push(`/${locale}/admin/${meta.path}`)}
                  className="bg-white rounded-[20px] p-4 border border-slate-100/90 shadow-[0_2px_10px_rgba(15,81,236,0.03)] hover:shadow-md hover:border-[#0f51ec]/25 transition-all text-left flex flex-col justify-between min-h-[124px] group"
                >
                  <div className="flex justify-between items-start w-full">
                    <div className="w-8 h-8 rounded-full bg-[#f3f2ff] text-[#003cba] group-hover:bg-[#0f51ec] group-hover:text-white transition-colors flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <MiniSpark path={meta.sparkPath} color={meta.sparkColor} />
                  </div>
                  <div className="mt-3 w-full">
                    <div className="text-[12px] text-slate-500 font-medium">{meta.label}</div>
                    <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                      <span className="text-[24px] font-semibold tracking-tight text-[#191e3b] tabular-nums">
                        {stat.value.toLocaleString()}
                      </span>
                      {stat.total != null && (
                        <span className="text-[11px] text-slate-400">of {stat.total.toLocaleString()}</span>
                      )}
                      <ChangeBadge change={stat.change} suffix=" / 7d" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Row 2 — Full-width Traffic & Performance Card */}
      <section className="bg-white/90 backdrop-blur-md rounded-[24px] p-5 md:p-6 shadow-sm border border-white">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-[16px] font-semibold text-[#191e3b]">Traffic &amp; Performance</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Vercel Web Analytics &middot; Last {days} days
              {analytics && analytics.hasComparison === false ? '' : ` vs previous ${days} days`}
            </p>
          </div>
          <div className="inline-flex items-center gap-0.5 rounded-full bg-[#f3f2ff] p-0.5">
            {DAY_OPTIONS.map((d) => {
              const active = d === days;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    if (d !== days) {
                      setAnalyticsError(null);
                      setAnalytics(null);
                      setDays(d);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#0f51ec] text-white shadow-2xs'
                      : 'text-[#003cba] hover:bg-white/70'
                  }`}
                >
                  {d}d
                </button>
              );
            })}
          </div>
        </div>

        {analyticsError ? (
          <div className="mt-5 rounded-[18px] bg-[#f7f9ff] border border-slate-100 p-4 text-xs text-slate-500">
            Analytics unavailable: {analyticsError}. Add VERCEL_TOKEN and VERCEL_PROJECT_ID in your Vercel environment variables to enable traffic stats.
          </div>
        ) : !analytics ? (
          <div className="mt-5 space-y-4 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-[18px] bg-[#f7f9ff] border border-slate-100 p-4">
                  <div className="w-8 h-8 rounded-full bg-slate-200/70 mb-3" />
                  <div className="h-6 w-14 bg-slate-200/70 rounded mb-1.5" />
                  <div className="h-3 w-20 bg-slate-200/70 rounded" />
                </div>
              ))}
            </div>
            <div className="rounded-[18px] bg-[#f7f9ff] border border-slate-100 h-[200px]" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-[18px] bg-[#f7f9ff] border border-slate-100 h-[140px]" />
              <div className="rounded-[18px] bg-[#f7f9ff] border border-slate-100 h-[140px]" />
            </div>
          </div>
        ) : (
          <>
            {/* 3 Summary Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
              <button
                type="button"
                onClick={() => setChartMetric('visitors')}
                className={`rounded-[18px] p-4 border text-left flex flex-col justify-between transition-all ${
                  chartMetric === 'visitors'
                    ? 'bg-white border-[#0f51ec]/40 ring-2 ring-[#0f51ec]/10 shadow-xs'
                    : 'bg-[#f7f9ff] border-slate-100/90 hover:border-[#0f51ec]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5 w-full">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      chartMetric === 'visitors'
                        ? 'bg-[#0f51ec] text-white'
                        : 'bg-white border border-slate-100 text-[#003cba] shadow-2xs'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                  </div>
                  <ChangeBadge change={analytics.visitors.change} suffix="%" />
                </div>
                <div>
                  <p className="text-[22px] font-semibold text-[#191e3b] tabular-nums leading-tight">
                    {analytics.visitors.value.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Visitors</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChartMetric('pageViews')}
                className={`rounded-[18px] p-4 border text-left flex flex-col justify-between transition-all ${
                  chartMetric === 'pageViews'
                    ? 'bg-white border-[#0f51ec]/40 ring-2 ring-[#0f51ec]/10 shadow-xs'
                    : 'bg-[#f7f9ff] border-slate-100/90 hover:border-[#0f51ec]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5 w-full">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      chartMetric === 'pageViews'
                        ? 'bg-[#0f51ec] text-white'
                        : 'bg-white border border-slate-100 text-[#003cba] shadow-2xs'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                  </div>
                  <ChangeBadge change={analytics.pageViews.change} suffix="%" />
                </div>
                <div>
                  <p className="text-[22px] font-semibold text-[#191e3b] tabular-nums leading-tight">
                    {analytics.pageViews.value.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Page Views</p>
                </div>
              </button>

              <div className="rounded-[18px] bg-[#f7f9ff] border border-slate-100/90 p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-2.5 w-full">
                  <div className="w-8 h-8 rounded-full bg-white shadow-2xs border border-slate-100 flex items-center justify-center text-[#003cba]">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                  {analytics.bounceRate ? (
                    <ChangeBadge change={analytics.bounceRate.change} invert suffix="%" />
                  ) : (
                    <span
                      title="Bounce Rate is only available in the Vercel dashboard UI — not exposed by Vercel's public REST API"
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-400 border border-slate-200/80"
                    >
                      API N/A
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-[22px] font-semibold text-[#191e3b] tabular-nums leading-tight">
                    {analytics.bounceRate ? `${analytics.bounceRate.value}%` : '—'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Bounce Rate
                    <span className="ml-1.5 text-slate-300">&middot;</span>
                    <span className="ml-1.5 tabular-nums">
                      Views / Visitor: {analytics.viewsPerVisitor.value.toFixed(1)}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Daily Trend Chart */}
            <TrafficChart data={analytics.timeseries} metric={chartMetric} />

            {/* Pages & Referrers Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              <BreakdownList
                title="Pages"
                items={analytics.pages.map((p) => ({
                  label: p.path,
                  visitors: p.visitors,
                  pageViews: p.pageViews,
                }))}
                emptyText="No pages recorded for this period"
                showViews
              />
              <BreakdownList
                title="Referrers"
                items={analytics.referrers.map((r) => ({
                  label: r.referrer,
                  visitors: r.visitors,
                  pageViews: r.pageViews,
                }))}
                emptyText="No referrers for selected period"
              />
            </div>
          </>
        )}
      </section>

      {/* Row 3 — 2-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4">
        {/* Left Card — Quick Actions */}
        <section className="bg-white/90 backdrop-blur-md rounded-[24px] p-5 md:p-6 shadow-sm border border-white flex flex-col justify-center">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Quick Actions</h3>
            <span className="text-[11px] text-slate-400">Locale: {locale.toUpperCase()}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => router.push(action.href)}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#f8faff] hover:bg-[#eef4ff] border border-slate-100 hover:border-[#0f51ec]/30 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-full bg-white border border-slate-100 text-[#0f51ec] flex items-center justify-center flex-shrink-0 shadow-2xs">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#191e3b] truncate">{action.label}</p>
                    <p className="text-[11px] text-slate-400 truncate">{action.description}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#0f51ec] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all flex-shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Card — Dark Navy Panel */}
        <section className="bg-[#191e3b] rounded-[24px] p-5 md:p-6 shadow-sm flex flex-col justify-between text-white">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-white">System &amp; Catalogue</h2>
                <p className="text-[11px] text-white/55 mt-0.5">Live health &amp; monthly quotas</p>
              </div>
              <button
                type="button"
                onClick={() => router.push(`/${locale}/admin/settings`)}
                title="Open Settings"
                aria-label="Open Settings"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition flex-shrink-0"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-5 mt-7">
              <DarkProgressBar
                label="Cottages Active"
                detail={cottagesStat ? `${cottagesStat.value.toLocaleString()} / ${(cottagesStat.total ?? cottagesStat.value).toLocaleString()}` : '—'}
                percent={activeCottagesPct}
                color="#0f51ec"
              />
              <DarkProgressBar
                label="Province Coverage"
                detail={destinationsStat ? `${destinationsStat.value} / 10 provinces` : '—'}
                percent={provinceCoveragePct}
                color="#07bedf"
              />
              {redisOps != null ? (
                <DarkProgressBar
                  label="Upstash Redis"
                  detail={`${redisOps.toLocaleString()} / 500k ops`}
                  percent={redisPct}
                  color="#0f51ec"
                />
              ) : (
                <div className="flex items-center justify-between text-xs text-white/55 pt-1">
                  <span>Upstash Redis</span>
                  <span>—</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
            <span>Editing {locale.toUpperCase()}</span>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/admin/cottages`)}
              className="text-[#77e1fb] hover:text-white font-medium transition-colors"
            >
              Cottages &rarr;
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
