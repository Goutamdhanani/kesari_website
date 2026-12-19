import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dbService } from './db.mjs';

const DAY = 86_400_000;
const REPORT_LIMIT = 50_000;
const eventPath = /^\/event\/([a-z0-9_-]{1,72})$/i;
const publicPaths = new Set(['/', '/schedule', '/search', '/events']);
const activityTypeMap = {
  page: 'page',
  page_view: 'page',
  page_heartbeat: 'page',
  ticket_options: 'ticket_options',
  ticket_button_click: 'ticket_options',
  tier_selected: 'tier_selected',
  tier_select: 'tier_selected',
  payment_step: 'payment_step',
  checkout_start: 'payment_step',
  razorpay_opened: 'razorpay_opened',
  razorpay_open: 'razorpay_opened',
  razorpay_closed: 'razorpay_closed',
  razorpay_dismiss: 'razorpay_closed',
  razorpay_failed: 'razorpay_failed',
  upi_opened: 'upi_opened',
  reservation: 'reservation',
  payment_confirmed: 'reservation',
};
const activityTypes = new Set(Object.values(activityTypeMap));

const localDirectory = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : fileURLToPath(new URL('./data/', import.meta.url));
const localFile = path.join(localDirectory, 'ticket_analytics.json');
let localRecords;
let indexes;

const token = (value, max = 96) =>
  typeof value === 'string' && /^[a-z0-9_.\-/]+$/i.test(value) ? value.slice(0, max) : '';
const uuid = (value) =>
  typeof value === 'string' && /^[a-z0-9_-]{8,64}$/i.test(value) ? value : '';
const boundedCookie = (value, pattern) =>
  typeof value === 'string' && value.length <= 300 && pattern.test(value) ? value : '';
const isRecent = (value, from) => value && new Date(value) >= from;

export function normalizeAttribution(input) {
  return {
    source: token(input?.source ?? input?.utmSource, 64),
    medium: token(input?.medium ?? input?.utmMedium, 64),
    campaign: token(input?.campaign ?? input?.utmCampaign, 96),
    creative: token(input?.creative ?? input?.utmContent, 96),
    referrer: token(input?.referrer, 96),
  };
}

export function ticketOrderTracking(input) {
  const visitorId = uuid(input?.visitorId);
  const sessionId = uuid(input?.sessionId);
  if (!visitorId || !sessionId) return undefined;
  return {
    visitorId,
    sessionId,
    attribution: normalizeAttribution(input?.attribution || input),
  };
}

export function sanitizeActivity(input, wallTime = new Date()) {
  const now = wallTime instanceof Date ? wallTime : new Date(wallTime || Date.now());
  const visitorId = uuid(input?.visitorId);
  const sessionId = uuid(input?.sessionId);
  const pointId = uuid(input?.pointId) || crypto.randomUUID();
  const mappedType = activityTypeMap[input?.type];
  const page = typeof input?.page === 'string' ? input.page : '/';
  if (
    !mappedType ||
    !activityTypes.has(mappedType) ||
    !visitorId ||
    !sessionId ||
    !pointId ||
    !(publicPaths.has(page) || eventPath.test(page))
  ) {
    return null;
  }

  const eventId =
    mappedType === 'page' ? eventPath.exec(page)?.[1] || '' : token(input.eventId, 72);
  if (mappedType !== 'page' && !eventId) return null;

  return {
    _id: `activity:${sessionId}:${pointId}`,
    type: mappedType,
    visitorId,
    sessionId,
    page,
    eventId,
    attribution: normalizeAttribution(input.attribution || input),
    ...(mappedType === 'tier_selected' && token(input.item ?? input.tier, 64)
      ? { item: token(input.item ?? input.tier, 64) }
      : {}),
    ...(mappedType === 'page'
      ? { activeMs: Math.max(0, Math.min(1_800_000, Math.round(Number(input.activeMs) || 0))) }
      : {}),
    recordedAt: now,
    expiresAt: new Date(now.getTime() + 90 * DAY),
  };
}

async function collection() {
  await dbService.ensureReady();
  if (!dbService.isUsingMongo) return null;
  const store = dbService.mongoDb.collection('ticket_analytics');
  indexes ??= Promise.all([
    store.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    store.createIndex(
      { recordedAt: -1 },
      { partialFilterExpression: { recordedAt: { $exists: true } } },
    ),
  ]).catch(() => {
    indexes = undefined;
  });
  return store;
}

function loadRecords() {
  if (!localRecords) {
    const rows = fs.existsSync(localFile)
      ? JSON.parse(fs.readFileSync(localFile, 'utf8'))
      : [];
    localRecords = new Map(rows.map((row) => [row._id, row]));
  }
  return localRecords;
}

function saveRecords(records) {
  const now = new Date();
  const active = [...records.values()].filter((row) => isRecent(row.expiresAt, now));
  fs.mkdirSync(localDirectory, { recursive: true });
  fs.writeFileSync(`${localFile}.tmp`, JSON.stringify(active), 'utf8');
  fs.renameSync(`${localFile}.tmp`, localFile);
  localRecords = new Map(active.map((row) => [row._id, row]));
}

async function savePrivate(record) {
  const store = await collection();
  if (store) {
    await store.replaceOne({ _id: record._id }, record, { upsert: true });
  } else {
    const rows = loadRecords();
    rows.set(record._id, record);
    saveRecords(rows);
  }
}

async function getPrivate(id) {
  const store = await collection();
  const record = store ? await store.findOne({ _id: id }) : loadRecords().get(id);
  return isRecent(record?.expiresAt, new Date()) ? record : null;
}

export async function recordPreference(input) {
  const visitorId = uuid(input?.visitorId);
  const choice = input?.choice ?? input?.consent;
  if (!visitorId || !['analytics', 'ads', 'off'].includes(choice)) return false;
  await savePrivate({
    _id: `preference:${visitorId}`,
    choice,
    expiresAt: new Date(Date.now() + 90 * DAY),
  });
  return true;
}

export async function rememberPurchaseMatch(orderId, tracking, input, userAgent) {
  const isAdsConsented = input?.marketing === true || input?.consent === 'ads' || tracking?.consent === 'ads';
  if (!tracking || !isAdsConsented || !metaConfig().pixelId) return false;
  const fbp = boundedCookie(input?.fbp || tracking?.fbp, /^fb\.\d+\.\d{10,13}\.\d+$/);
  const fbc = boundedCookie(input?.fbc || tracking?.fbc, /^fb\.\d+\.\d{10,13}\.[a-z0-9_-]+$/i);
  if ((!fbp && !fbc) || typeof userAgent !== 'string' || !userAgent) return false;
  await savePrivate({
    _id: `match:${orderId}`,
    visitorId: tracking.visitorId,
    userAgent: userAgent.slice(0, 512),
    ...(fbp ? { fbp } : {}),
    ...(fbc ? { fbc } : {}),
    expiresAt: new Date(Date.now() + 7 * DAY),
  });
  return true;
}

export async function recordActivity(activity) {
  const store = await collection();
  if (store) {
    const { activeMs, ...identity } = activity;
    const patch = {
      $setOnInsert: identity,
      ...(activeMs === undefined ? {} : { $max: { activeMs } }),
    };
    await store.updateOne({ _id: activity._id }, patch, { upsert: true });
    return;
  }
  const rows = loadRecords();
  const existing = rows.get(activity._id);
  if (existing) {
    if ((existing.activeMs || 0) >= (activity.activeMs || 0)) return;
    rows.set(activity._id, { ...existing, activeMs: activity.activeMs });
  } else {
    rows.set(activity._id, activity);
  }
  saveRecords(rows);
}

export function metaConfig() {
  const rawId = process.env.META_PIXEL_ID?.trim() || '';
  const rawVersion = process.env.META_GRAPH_API_VERSION?.trim() || 'v25.0';
  return {
    pixelId: /^\d{8,25}$/.test(rawId) ? rawId : '',
    accessToken: process.env.META_CAPI_ACCESS_TOKEN?.trim() || '',
    testCode: process.env.META_TEST_EVENT_CODE?.trim() || '',
    version: /^v\d+\.0$/.test(rawVersion) ? rawVersion : 'v25.0',
  };
}

export function metaPurchasePayload(order, match, testCode) {
  const paidAt = Date.parse(order.razorpayCapturedAt || order.verifiedAt || order.createdAt || new Date().toISOString());
  const paise = Number(order.razorpayCapturedPaise || order.capturedAmountPaise || Math.round((Number(order.totalAmount) || 0) * 100));
  const page = `/event/${encodeURIComponent(order.eventId)}`;
  return {
    data: [
      {
        event_name: 'Purchase',
        event_time: Math.floor(paidAt / 1000),
        event_id: `kesari-purchase-${order.id}`,
        action_source: 'website',
        event_source_url: `https://thekesari.com${page}`,
        user_data: {
          client_user_agent: match.userAgent,
          ...(match.fbp ? { fbp: match.fbp } : {}),
          ...(match.fbc ? { fbc: match.fbc } : {}),
        },
        custom_data: {
          value: paise / 100,
          currency: 'INR',
          order_id: order.id,
          content_type: 'product',
          content_ids: [order.eventId],
          num_items: Number(order.seatsCount || order.quantity || 1),
        },
      },
    ],
    ...(testCode ? { test_event_code: testCode } : {}),
  };
}

let flushing = false;
export async function flushMetaPurchases() {
  const config = metaConfig();
  if (flushing || !config.pixelId || !config.accessToken) return { sent: 0, skipped: 0, retried: 0 };
  flushing = true;
  let sent = 0;
  let skipped = 0;
  let retried = 0;
  try {
    await dbService.ensureReady();
    for (let i = 0; i < 12; i += 1) {
      const order = await dbService.claimMetaPurchase(Boolean(config.testCode));
      if (!order) break;
      const match = await getPrivate(`match:${order.id}`);
      const preference = match && (await getPrivate(`preference:${match.visitorId}`));
      const now = new Date().toISOString();
      if (!match || preference?.choice !== 'ads') {
        await dbService.finishMetaPurchase(order, {
          metaPurchaseState: 'skipped',
          metaPurchaseUpdatedAt: now,
        });
        skipped += 1;
        continue;
      }

      try {
        const response = await fetch(
          `https://graph.facebook.com/${config.version}/${config.pixelId}/events`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${config.accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(metaPurchasePayload(order, match, config.testCode)),
            signal: AbortSignal.timeout(6000),
          },
        );
        const result = await response.json().catch(() => null);
        if (!response.ok || Number(result?.events_received) !== 1) {
          throw new Error(
            `HTTP ${response.status}${Number.isInteger(result?.error?.code) ? ` / Meta ${result.error.code}` : ''}`,
          );
        }
        await dbService.finishMetaPurchase(order, {
          metaPurchaseState: config.testCode ? 'tested' : 'sent',
          metaPurchaseUpdatedAt: now,
          metaPurchaseError: '',
        });
        sent += 1;
      } catch (error) {
        const minutes = Math.min(60, 2 ** Math.min(order.metaPurchaseAttempts || 1, 6));
        await dbService.finishMetaPurchase(order, {
          metaPurchaseState: 'retry',
          metaPurchaseUpdatedAt: now,
          metaPurchaseNextAt: new Date(Date.now() + minutes * 60_000).toISOString(),
          metaPurchaseError: /^HTTP \d+( \/ Meta \d+)?$/.test(error.message)
            ? error.message
            : 'Meta request unavailable',
        });
        retried += 1;
      }
    }
  } finally {
    flushing = false;
  }
  return { sent, skipped, retried };
}

function countBy(rows, key) {
  const counts = new Map();
  for (const row of rows) {
    const label = key(row);
    if (label) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
}

const indiaDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const dateLabel = (value) => indiaDay.format(new Date(value));
const sourceName = (a) => a?.source || a?.referrer || 'Direct';

const STEP_LABELS = {
  page: 'Page view',
  ticket_options: 'Ticket options',
  tier_selected: 'Tier selected',
  payment_step: 'Checkout / Payment step',
  razorpay_opened: 'Razorpay opened',
  razorpay_closed: 'Razorpay dismissed',
  razorpay_failed: 'Razorpay failed',
  upi_opened: 'UPI opened',
  reservation: 'Seat reserved',
};

function matchesFilters(attribution, { source = '', campaign = '', variant = '' }) {
  if (source && sourceName(attribution).toLowerCase() !== source.toLowerCase()) return false;
  if (campaign && (attribution?.campaign || '').toLowerCase() !== campaign.toLowerCase()) return false;
  if (variant && (attribution?.creative || '').toLowerCase() !== variant.toLowerCase()) return false;
  return true;
}

export function summarizeTicketAnalytics(
  activities,
  paidOrders,
  { eventId = '', variant = '', source = '', campaign = '' } = {},
) {
  const allSessions = new Map();
  for (const point of activities) {
    const session = allSessions.get(point.sessionId) || [];
    session.push(point);
    allSessions.set(point.sessionId, session);
  }

  const sessions = [];
  const routes = [];
  for (const points of allSessions.values()) {
    const first = points[0];
    const attribution = first.attribution || {};
    if (!matchesFilters(attribution, { source, campaign, variant })) continue;
    const relevant = points.filter((point) => !eventId || point.eventId === eventId);
    if (eventId && !relevant.length) continue;
    const pages = points.filter((point) => point.type === 'page');
    for (let i = 1; i < pages.length; i += 1) {
      if (pages[i - 1].page !== pages[i].page) {
        routes.push(`${pages[i - 1].page} → ${pages[i].page}`);
      }
    }
    sessions.push({ first, attribution, points: relevant, pages });
  }

  const paid = paidOrders.filter(
    (order) =>
      !order.razorpayTestMode &&
      (!eventId || order.eventId === eventId) &&
      matchesFilters(order.tracking?.attribution, { source, campaign, variant }),
  );
  const paidSessions = new Set(paid.map((order) => order.tracking?.sessionId).filter(Boolean));
  const breakdown = new Map();
  const totalsByDay = new Map();

  const touchpoint = (a, noAttribution = false) => {
    const src = noAttribution ? 'Unattributed' : sourceName(a);
    const camp = a?.campaign || '';
    const creative = a?.creative || '';
    const medium = a?.medium || '';
    const key = JSON.stringify([src, medium, camp, creative]);
    if (!breakdown.has(key)) {
      breakdown.set(key, {
        source: src,
        medium,
        campaign: camp,
        creative,
        sessions: 0,
        checkouts: 0,
        paid: 0,
        tickets: 0,
        revenue: 0,
      });
    }
    return breakdown.get(key);
  };

  const dayTotals = (day) => {
    if (!totalsByDay.has(day)) {
      totalsByDay.set(day, { day, sessions: 0, paid: 0, tickets: 0, revenue: 0 });
    }
    return totalsByDay.get(day);
  };

  for (const session of sessions) {
    const row = touchpoint(session.attribution);
    row.sessions += 1;
    if (session.points.some((point) => point.type === 'payment_step')) row.checkouts += 1;
    dayTotals(dateLabel(session.first.recordedAt)).sessions += 1;
  }

const capturedPaiseOf = (order) =>
  Number(order?.razorpayCapturedPaise || order?.capturedAmountPaise || Math.round((Number(order?.totalAmount) || 0) * 100));
const capturedAtOf = (order) =>
  order?.razorpayCapturedAt || order?.verifiedAt || order?.createdAt || new Date().toISOString();

  for (const order of paid) {
    const row = touchpoint(order.tracking?.attribution, !order.tracking);
    row.paid += 1;
    row.tickets += Number(order.seatsCount || order.quantity || 0);
    const amt = capturedPaiseOf(order) / 100;
    row.revenue += amt;
    const d = dayTotals(dateLabel(capturedAtOf(order)));
    d.paid += 1;
    d.tickets += Number(order.seatsCount || order.quantity || 0);
    d.revenue += amt;
  }

  const allPages = sessions.flatMap((s) => s.pages);
  const points = sessions.flatMap((s) => s.points);
  const reached = (condition) => sessions.filter((session) => session.points.some(condition)).length;
  const active = allPages.reduce((total, p) => total + (p.activeMs || 0), 0);

  const funnelRaw = [
    { label: 'Event page viewed', count: reached((p) => p.type === 'page' && p.eventId) },
    { label: 'Ticket options opened', count: reached((p) => p.type === 'ticket_options') },
    { label: 'Checkout / Payment step', count: reached((p) => p.type === 'payment_step') },
    { label: 'Razorpay opened', count: reached((p) => p.type === 'razorpay_opened') },
    {
      label: 'Captured payment',
      count: sessions.filter((s) => paidSessions.has(s.first.sessionId)).length,
    },
  ];
  const funnel = funnelRaw.map((step, idx) => {
    const prev = idx > 0 ? funnelRaw[idx - 1].count : step.count;
    const dropOffPct =
      idx === 0 || prev === 0 ? 0 : Math.max(0, Math.round(((prev - step.count) / prev) * 100));
    return { id: `step_${idx}`, ...step, dropOffPct, dropoffPct: dropOffPct };
  });

  const stats = {
    visitors: new Set(sessions.map((session) => session.first.visitorId)).size,
    sessions: sessions.length,
    pageViews: allPages.length,
    averageActiveSeconds: sessions.length ? Math.round(active / sessions.length / 1000) : null,
    paidOrders: paid.length,
    tickets: paid.reduce((total, order) => total + Number(order.seatsCount || order.quantity || 0), 0),
    capturedRevenue: paid.reduce((total, order) => total + capturedPaiseOf(order) / 100, 0),
    razorpayOpened: reached((p) => p.type === 'razorpay_opened'),
    razorpayDismissed: reached((p) => p.type === 'razorpay_closed'),
    razorpayFailed: reached((p) => p.type === 'razorpay_failed'),
  };

  // Side-by-side poster comparison (Crimson vs Ivory)
  const buildPosterStats = (posterKey) => {
    const pSessions = sessions.filter((s) => s.attribution?.creative === posterKey);
    const pPaid = paid.filter((o) => o.tracking?.attribution?.creative === posterKey);
    const revenue = pPaid.reduce((t, o) => t + capturedPaiseOf(o) / 100, 0);
    return {
      variant: posterKey,
      creative: posterKey,
      browsers: new Set(pSessions.map((s) => s.first.visitorId)).size,
      visitors: new Set(pSessions.map((s) => s.first.visitorId)).size,
      sessions: pSessions.length,
      ticketClicks: pSessions.filter((s) => s.points.some((p) => p.type === 'ticket_options')).length,
      checkoutStarts: pSessions.filter((s) => s.points.some((p) => p.type === 'payment_step')).length,
      checkouts: pSessions.filter((s) => s.points.some((p) => p.type === 'payment_step')).length,
      paidOrders: pPaid.length,
      tickets: pPaid.reduce((t, o) => t + Number(o.seatsCount || o.quantity || 0), 0),
      revenue,
      revenueInr: revenue,
      conversionPct: pSessions.length ? Math.round((pPaid.length / pSessions.length) * 1000) / 10 : 0,
    };
  };

  const crimsonStats = buildPosterStats('crimson_stage');
  const ivoryStats = buildPosterStats('ivory_editorial');
  const entryCounts = countBy(sessions, (session) => (session.pages[0] || session.first).page);
  const exitCounts = countBy(sessions, (session) => {
    const last = session.points.at(-1) || session.pages.at(-1) || session.first;
    return last.type === 'page'
      ? last.page
      : `${last.page} · ${STEP_LABELS[last.type] || last.type}`;
  });
  const actionCounts = countBy(
    points.filter((point) => point.type !== 'page'),
    (point) => STEP_LABELS[point.type] || point.type,
  );
  const tierClickCounts = countBy(
    points.filter((point) => point.type === 'tier_selected' && point.item),
    (point) => point.item,
  );
  const dailySorted = [...totalsByDay.values()].sort((a, b) => a.day.localeCompare(b.day));

  return {
    ok: true,
    stats,
    summary: {
      browsers: stats.visitors,
      sessions: stats.sessions,
      avgActiveSecondsEstimate: stats.averageActiveSeconds || 0,
      ticketClicks: reached((p) => p.type === 'ticket_options'),
      checkoutStarts: reached((p) => p.type === 'payment_step'),
      razorpayOpens: stats.razorpayOpened,
      razorpayDismissals: stats.razorpayDismissed,
      razorpayFailures: stats.razorpayFailed,
      paidOrders: stats.paidOrders,
      ticketsSold: stats.tickets,
      revenueInr: stats.capturedRevenue,
    },
    funnel,
    posterComparison: {
      crimson_stage: crimsonStats,
      ivory_editorial: ivoryStats,
    },
    variants: [crimsonStats, ivoryStats],
    entries: entryCounts,
    topEntries: (Array.isArray(entryCounts) ? entryCounts : []).map((e) => ({ page: String(e.label || ''), count: Number(e.count || 0) })).slice(0, 10),
    exits: exitCounts,
    topExits: (Array.isArray(exitCounts) ? exitCounts : []).map((e) => ({ step: String(e.label || ''), count: Number(e.count || 0) })).slice(0, 10),
    pages: countBy(allPages, (point) => point.page),
    routes: countBy(routes, (route) => route),
    actions: actionCounts,
    buttonClicks: (Array.isArray(actionCounts) ? actionCounts : []).map((e) => ({ label: String(e.label || ''), count: Number(e.count || 0) })).slice(0, 10),
    tierClicks: (Array.isArray(tierClickCounts) ? tierClickCounts : []).map((e) => ({ tier: String(e.label || ''), count: Number(e.count || 0) })),
    ticketTiers: countBy(paid, (order) => order.tier),
    sources: [...breakdown.values()]
      .sort((a, b) => b.sessions - a.sessions || b.paid - a.paid)
      .slice(0, 100),
    daily: dailySorted.map((d) => ({
      ...d,
      date: d.day,
      browsers: d.sessions,
      ticketClicks: 0,
      checkoutStarts: 0,
      paidOrders: d.paid,
      revenueInr: d.revenue,
    })),
  };
}

export async function getTicketAnalytics(query) {
  const days = [1, 7, 14, 30, 90].includes(Number(query.days)) ? Number(query.days) : 7;
  const from = new Date(`${dateLabel(Date.now())}T00:00:00+05:30`);
  from.setTime(from.getTime() - (days - 1) * DAY);

  const store = await collection();
  const rows = store
    ? await store
        .find({ recordedAt: { $gte: from } })
        .sort({ recordedAt: -1 })
        .limit(REPORT_LIMIT + 1)
        .toArray()
    : [...loadRecords().values()]
        .filter((row) => isRecent(row.recordedAt, from))
        .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt))
        .slice(0, REPORT_LIMIT + 1);

  const paidOrders = await dbService.getCapturedTicketOrders(from.toISOString());
  const activities = rows.slice(0, REPORT_LIMIT).reverse();

  const eventId = token(query.eventId, 72);
  const variant = token(query.variant);
  const source = token(query.source, 64);
  const campaign = token(query.campaign, 96);

  const config = metaConfig();
  const matchingOrders = paidOrders.filter(
    (o) =>
      (!eventId || o.eventId === eventId) &&
      matchesFilters(o.tracking?.attribution, { source, campaign, variant }),
  );
  const latest =
    matchingOrders
      .filter((o) => o.metaPurchaseState === 'sent' || o.metaPurchaseState === 'tested')
      .map((o) => o.metaPurchaseUpdatedAt)
      .sort()
      .at(-1) || null;
  const metaErrors = matchingOrders.filter(
    (o) => o.metaPurchaseState === 'retry' && o.metaPurchaseError,
  );

  return {
    ...summarizeTicketAnalytics(activities, paidOrders, {
      eventId,
      variant,
      source,
      campaign,
    }),
    since: from.toISOString(),
    partial: rows.length > REPORT_LIMIT,
    filters: {
      sources: [
        ...new Set([
          ...activities.map((r) => sourceName(r.attribution)),
          ...paidOrders.map((o) => sourceName(o.tracking?.attribution)),
        ]),
      ]
        .filter(Boolean)
        .sort(),
      campaigns: [
        ...new Set([
          ...activities.map((r) => r.attribution?.campaign),
          ...paidOrders.map((o) => o.tracking?.attribution?.campaign),
        ]),
      ]
        .filter(Boolean)
        .sort(),
      variants: [
        ...new Set([
          ...activities.map((r) => r.attribution?.creative),
          ...paidOrders.map((o) => o.tracking?.attribution?.creative),
        ]),
      ]
        .filter(Boolean)
        .sort(),
    },
    meta: {
      pixelConfigured: Boolean(config.pixelId),
      capiConfigured: Boolean(config.pixelId && config.accessToken),
      serverConfigured: Boolean(config.pixelId && config.accessToken),
      testMode: Boolean(config.testCode),
      lastDelivered: latest,
      lastReceivedAt: latest || '',
      sentCount: matchingOrders.filter((o) => o.metaPurchaseState === 'sent' || o.metaPurchaseState === 'tested' || o.metaPurchase?.status === 'sent').length,
      pendingCount: matchingOrders.filter((o) => !o.metaPurchaseState && (o.metaPurchase?.status === 'pending' || !o.metaPurchase?.status)).length,
      statuses: countBy(matchingOrders, (o) => o.metaPurchaseState),
      failedCount: metaErrors.length,
      lastError:
        metaErrors.sort((a, b) =>
          String(b.metaPurchaseUpdatedAt).localeCompare(String(a.metaPurchaseUpdatedAt)),
        )[0]?.metaPurchaseError || '',
    },
  };
}
