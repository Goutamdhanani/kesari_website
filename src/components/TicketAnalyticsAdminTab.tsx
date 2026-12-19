import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StudioEvent, formatCurrencyINR } from '../utils/studioLogic';

interface FunnelStep {
  id: string;
  label: string;
  count: number;
  dropoffPct: number;
}

interface DailyRow {
  date: string;
  browsers: number;
  sessions: number;
  ticketClicks: number;
  checkoutStarts: number;
  paidOrders: number;
  tickets: number;
  revenueInr: number;
}

interface VariantRow {
  variant: string;
  browsers: number;
  sessions: number;
  ticketClicks: number;
  checkoutStarts: number;
  paidOrders: number;
  tickets: number;
  revenueInr: number;
  conversionPct: number;
}

interface TicketAnalyticsResponse {
  ok: boolean;
  summary: {
    browsers: number;
    sessions: number;
    avgActiveSecondsEstimate: number;
    ticketClicks: number;
    checkoutStarts: number;
    razorpayOpens: number;
    razorpayDismissals: number;
    razorpayFailures: number;
    paidOrders: number;
    ticketsSold: number;
    revenueInr: number;
  };
  funnel: FunnelStep[];
  daily: DailyRow[];
  variants: VariantRow[];
  topEntries: Array<{ page: string; count: number }>;
  topExits: Array<{ step: string; count: number }>;
  buttonClicks: Array<{ label: string; count: number }>;
  tierClicks: Array<{ tier: string; count: number }>;
  meta: {
    pixelConfigured: boolean;
    capiConfigured: boolean;
    lastReceivedAt: string;
    sentCount: number;
    pendingCount: number;
    failedCount: number;
    lastError: string;
  };
  filters: {
    sources: string[];
    campaigns: string[];
    variants: string[];
  };
}

interface TicketAnalyticsAdminTabProps {
  events: StudioEvent[];
}

function getAuthHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined' ? window.sessionStorage.getItem('kesari_admin_token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const TicketAnalyticsAdminTab: React.FC<TicketAnalyticsAdminTabProps> = ({ events = [] }) => {
  const [days, setDays] = useState('30');
  const [eventId, setEventId] = useState('');
  const [source, setSource] = useState('');
  const [campaign, setCampaign] = useState('');
  const [variant, setVariant] = useState('');
  const [data, setData] = useState<TicketAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryingMeta, setRetryingMeta] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('days', days);
    if (eventId) params.set('eventId', eventId);
    if (source) params.set('source', source);
    if (campaign) params.set('campaign', campaign);
    if (variant) params.set('variant', variant);
    return params.toString();
  }, [days, eventId, source, campaign, variant]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/ticket-analytics?${queryString}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as TicketAnalyticsResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ticket analytics');
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCsv = async () => {
    try {
      const res = await fetch(`/api/admin/ticket-analytics/export.csv?${queryString}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kesari-ticket-analytics-${days}d.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed');
    }
  };

  const handleRetryMeta = async () => {
    setRetryingMeta(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ticket-analytics/retry-meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || `Meta retry failed (${res.status})`);
      }
      await fetchAnalytics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Meta retry failed');
    } finally {
      setRetryingMeta(false);
    }
  };

  const crimson = data?.variants?.find((v) => v.variant === 'crimson_stage') || {
    variant: 'crimson_stage',
    browsers: 0,
    sessions: 0,
    ticketClicks: 0,
    checkoutStarts: 0,
    paidOrders: 0,
    tickets: 0,
    revenueInr: 0,
    conversionPct: 0,
  };
  const ivory = data?.variants?.find((v) => v.variant === 'ivory_editorial') || {
    variant: 'ivory_editorial',
    browsers: 0,
    sessions: 0,
    ticketClicks: 0,
    checkoutStarts: 0,
    paidOrders: 0,
    tickets: 0,
    revenueInr: 0,
    conversionPct: 0,
  };

  return (
    <section aria-label="Ticket Analytics" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">Ticket &amp; Ad Funnel Analytics</h3>
          <p className="text-xs text-white/60">
            Events &amp; workshops only (café, gifts, and products excluded). Active time is an estimate based on page visibility.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAnalytics()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D8FF48] text-[#050507] text-xs font-bold hover:brightness-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 p-3 rounded-2xl bg-white/[0.03] border border-white/10">
        <select
          aria-label="Date range"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0B10] border border-white/10 text-xs text-white"
        >
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>

        <select
          aria-label="Filter by event"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0B10] border border-white/10 text-xs text-white"
        >
          <option value="">All Events &amp; Workshops</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by channel"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0B10] border border-white/10 text-xs text-white"
        >
          <option value="">All Channels</option>
          {(data?.filters?.sources || []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by campaign"
          value={campaign}
          onChange={(e) => setCampaign(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0B10] border border-white/10 text-xs text-white"
        >
          <option value="">All Campaigns</option>
          {(data?.filters?.campaigns || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by poster variant"
          value={variant}
          onChange={(e) => setVariant(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0B10] border border-white/10 text-xs text-white"
        >
          <option value="">All Posters</option>
          <option value="crimson_stage">crimson_stage</option>
          <option value="ivory_editorial">ivory_editorial</option>
          {(data?.filters?.variants || [])
            .filter((v) => v !== 'crimson_stage' && v !== 'ivory_editorial')
            .map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading ticket analytics">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-white/[0.04] border border-white/10" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="h-28 rounded-2xl bg-white/[0.04] border border-white/10" />
            <div className="h-28 rounded-2xl bg-white/[0.04] border border-white/10" />
          </div>
          <div className="h-44 rounded-2xl bg-white/[0.04] border border-white/10" />
        </div>
      ) : (
        <>

      {/* Meta CAPI Delivery Status */}
      {data?.meta && (
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              {data.meta.failedCount > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#D8FF48]" />
              )}
              <span>Meta Conversions API (Purchase)</span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-white/80">
                Pixel: {data.meta.pixelConfigured ? 'Ready' : 'Not set'} · CAPI: {data.meta.capiConfigured ? 'Ready' : 'Not set'}
              </span>
            </div>
            <p className="text-xs text-white/60">
              Last received: {data.meta.lastReceivedAt ? new Date(data.meta.lastReceivedAt).toLocaleString() : 'Never'} · Sent: {data.meta.sentCount} · Pending: {data.meta.pendingCount} · Failed: {data.meta.failedCount}
              {data.meta.lastError ? ` · Last error: ${data.meta.lastError}` : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={retryingMeta}
            onClick={() => void handleRetryMeta()}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white disabled:opacity-50 transition"
          >
            {retryingMeta ? 'Retrying...' : 'Retry Meta CAPI'}
          </button>
        </div>
      )}

      {/* KPI Summary Grid */}
      {data?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <Users className="w-3.5 h-3.5" /> Browsers
            </div>
            <p className="text-lg font-bold text-white tabular-nums">{data.summary.browsers}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <Activity className="w-3.5 h-3.5" /> Sessions
            </div>
            <p className="text-lg font-bold text-white tabular-nums">{data.summary.sessions}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <ShoppingBag className="w-3.5 h-3.5" /> Paid Orders
            </div>
            <p className="text-lg font-bold text-white tabular-nums">{data.summary.paidOrders}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <BarChart3 className="w-3.5 h-3.5" /> Tickets Sold
            </div>
            <p className="text-lg font-bold text-white tabular-nums">{data.summary.ticketsSold}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <TrendingUp className="w-3.5 h-3.5" /> Captured Revenue
            </div>
            <p className="text-lg font-bold text-[#D8FF48] tabular-nums">
              {formatCurrencyINR(data.summary.revenueInr)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-white/55 mb-1">
              <Clock className="w-3.5 h-3.5" /> Active Time (est.)
            </div>
            <p className="text-lg font-bold text-white tabular-nums">
              {data.summary.avgActiveSecondsEstimate}s
            </p>
          </div>
        </div>
      )}

      {/* Crimson vs Ivory Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { label: 'Crimson Stage Poster (utm_content=crimson_stage)', row: crimson, accent: 'border-rose-500/35 bg-rose-500/[0.06]' },
          { label: 'Ivory Editorial Poster (utm_content=ivory_editorial)', row: ivory, accent: 'border-amber-200/30 bg-amber-100/[0.04]' },
        ].map(({ label, row, accent }) => (
          <div key={row.variant} className={`p-4 rounded-2xl border ${accent} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-white">{label}</h4>
              <span className="text-xs font-bold text-[#D8FF48] tabular-nums">
                {row.conversionPct}% CVR
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-white/50 text-[11px]">Sessions / Browsers</p>
                <p className="font-semibold text-white tabular-nums">
                  {row.sessions} / {row.browsers}
                </p>
              </div>
              <div>
                <p className="text-white/50 text-[11px]">Clicks / Checkouts</p>
                <p className="font-semibold text-white tabular-nums">
                  {row.ticketClicks} / {row.checkoutStarts}
                </p>
              </div>
              <div>
                <p className="text-white/50 text-[11px]">Paid / Revenue</p>
                <p className="font-semibold text-[#D8FF48] tabular-nums">
                  {row.paidOrders} · {formatCurrencyINR(row.revenueInr)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Funnel with Drop-offs */}
      {data?.funnel && (
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Conversion Funnel &amp; Drop-off
            </h4>
            {data.summary && (
              <span className="text-[11px] text-white/55">
                Razorpay Dismissals: {data.summary.razorpayDismissals} · Failures: {data.summary.razorpayFailures}
              </span>
            )}
          </div>
          <div className="space-y-2">
            {data.funnel.map((step, idx) => {
              const topCount = Math.max(1, data.funnel[0]?.count || 1);
              const widthPct = Math.min(100, Math.round((step.count / topCount) * 100));
              return (
                <div key={step.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/85 font-medium">{step.label}</span>
                    <span className="text-white/70 tabular-nums">
                      <strong className="text-white">{step.count}</strong>
                      {idx > 0 && step.dropoffPct > 0 ? (
                        <span className="ml-2 text-rose-300">(-{step.dropoffPct}% drop-off)</span>
                      ) : null}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D8FF48]"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Daily Traffic & Sales + Entry / Exit / Clicks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5 overflow-x-auto">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Daily Traffic &amp; Sales
          </h4>
          {!data?.daily?.length ? (
            <p className="text-xs text-white/50">No daily data in this range yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-white/45 border-b border-white/10">
                  <th className="py-1.5 pr-2">Date</th>
                  <th className="py-1.5 pr-2">Sessions</th>
                  <th className="py-1.5 pr-2">Clicks</th>
                  <th className="py-1.5 pr-2">Paid</th>
                  <th className="py-1.5 pr-2">Tickets</th>
                  <th className="py-1.5">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.daily.map((row) => (
                  <tr key={row.date} className="border-b border-white/5 text-white/85">
                    <td className="py-1.5 pr-2 tabular-nums whitespace-nowrap">{row.date}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{row.sessions}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{row.ticketClicks}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{row.paidOrders}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{row.tickets}</td>
                    <td className="py-1.5 text-[#D8FF48] tabular-nums">
                      {formatCurrencyINR(row.revenueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Top Entry Pages
            </h4>
            {!data?.topEntries?.length ? (
              <p className="text-xs text-white/50">No entries yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {data.topEntries.map((item, i) => {
                  const pageLabel = typeof item.page === 'string' ? item.page : String((item.count as any)?.label || item.page || '');
                  const cnt = typeof item.count === 'object' && item.count !== null ? Number((item.count as any).count || 0) : Number(item.count || 0);
                  return (
                    <li key={`${pageLabel}-${i}`} className="flex items-center justify-between gap-2 text-white/80">
                      <span className="truncate">{pageLabel}</span>
                      <span className="font-semibold text-white tabular-nums">{cnt}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Exits (Last Observed Step)
            </h4>
            {!data?.topExits?.length ? (
              <p className="text-xs text-white/50">No exits recorded yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {data.topExits.map((item, i) => {
                  const stepLabel = typeof item.step === 'string' ? item.step : String((item.count as any)?.label || item.step || '');
                  const cnt = typeof item.count === 'object' && item.count !== null ? Number((item.count as any).count || 0) : Number(item.count || 0);
                  return (
                    <li key={`${stepLabel}-${i}`} className="flex items-center justify-between gap-2 text-white/80">
                      <span className="truncate">{stepLabel}</span>
                      <span className="font-semibold text-white tabular-nums">{cnt}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Ticket Button Clicks
            </h4>
            {!data?.buttonClicks?.length ? (
              <p className="text-xs text-white/50">No clicks yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {data.buttonClicks.map((item, i) => {
                  const btnLabel = typeof item.label === 'string' ? item.label : String((item.count as any)?.label || item.label || '');
                  const cnt = typeof item.count === 'object' && item.count !== null ? Number((item.count as any).count || 0) : Number(item.count || 0);
                  return (
                    <li key={`${btnLabel}-${i}`} className="flex items-center justify-between gap-2 text-white/80">
                      <span className="truncate">{btnLabel}</span>
                      <span className="font-semibold text-white tabular-nums">{cnt}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Tier Clicks
            </h4>
            {!data?.tierClicks?.length ? (
              <p className="text-xs text-white/50">No tier selections yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {data.tierClicks.map((item, i) => {
                  const tierLabel = typeof item.tier === 'string' ? item.tier : String((item.count as any)?.label || item.tier || '');
                  const cnt = typeof item.count === 'object' && item.count !== null ? Number((item.count as any).count || 0) : Number(item.count || 0);
                  return (
                    <li key={`${tierLabel}-${i}`} className="flex items-center justify-between gap-2 text-white/80">
                      <span className="truncate">{tierLabel}</span>
                      <span className="font-semibold text-white tabular-nums">{cnt}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
        </>
      )}
    </section>
  );
};
