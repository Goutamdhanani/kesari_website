export type ConsentLevel = 'analytics' | 'ads' | 'off';

export interface AttributionState {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  fbclid: string;
  referrer: string;
  landingPage: string;
}

export interface ActivityPayload {
  type:
    | 'page_view'
    | 'page_heartbeat'
    | 'ticket_button_click'
    | 'tier_select'
    | 'checkout_start'
    | 'razorpay_open'
    | 'razorpay_dismiss'
    | 'razorpay_failed'
    | 'payment_confirmed';
  page?: string;
  eventId?: string;
  eventTitle?: string;
  tier?: string;
  buttonLabel?: string;
  orderId?: string;
  quantity?: number;
  amountInr?: number;
  activeMs?: number;
  reason?: string;
}

const CONSENT_KEY = 'kesari_analytics_consent_v1';
const VISITOR_KEY = 'kesari_visitor_id_v1';
const SESSION_KEY = 'kesari_session_id_v1';
const ATTRIBUTION_KEY = 'kesari_attribution_v1';

let cachedPixelId = '';
let pixelLoaded = false;
let configPromise: Promise<string> | null = null;

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
  }
}

function randomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getConsentLevel(): ConsentLevel | null {
  try {
    const val = localStorage.getItem(CONSENT_KEY);
    if (val === 'analytics' || val === 'ads' || val === 'off') return val;
    return null;
  } catch {
    return null;
  }
}

export function setConsentLevel(level: ConsentLevel): void {
  try {
    localStorage.setItem(CONSENT_KEY, level);
  } catch {
    // ignore storage errors
  }

  void fetch('/api/ticket-analytics/preference', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      consent: level,
    }),
  }).catch(() => {});

  if (level === 'ads') {
    void ensureMetaPixelLoaded();
  }
}

export function hasAnalyticsConsent(): boolean {
  const c = getConsentLevel();
  return c === 'analytics' || c === 'ads';
}

export function hasAdsConsent(): boolean {
  return getConsentLevel() === 'ads';
}

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = randomId('vis');
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return randomId('vis');
  }
}

export function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = randomId('ses');
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return randomId('ses');
  }
}

export function captureAttributionFromUrl(): AttributionState {
  const currentPath =
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/';
  let existing: Partial<AttributionState> = {};
  try {
    const raw = sessionStorage.getItem(ATTRIBUTION_KEY);
    if (raw) existing = JSON.parse(raw);
  } catch {
    existing = {};
  }

  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

  const next: AttributionState = {
    utmSource: params.get('utm_source') || existing.utmSource || '',
    utmMedium: params.get('utm_medium') || existing.utmMedium || '',
    utmCampaign: params.get('utm_campaign') || existing.utmCampaign || '',
    utmContent: params.get('utm_content') || existing.utmContent || '',
    utmTerm: params.get('utm_term') || existing.utmTerm || '',
    fbclid: params.get('fbclid') || existing.fbclid || '',
    referrer:
      existing.referrer ||
      (typeof document !== 'undefined' && document.referrer && !document.referrer.includes(window.location.host)
        ? document.referrer
        : ''),
    landingPage: existing.landingPage || currentPath,
  };

  try {
    sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

export function getMetaIdentifiers(): { fbp: string; fbc: string } {
  if (!hasAdsConsent()) return { fbp: '', fbc: '' };
  const fbp = readCookie('_fbp');
  let fbc = readCookie('_fbc');
  if (!fbc) {
    const attr = captureAttributionFromUrl();
    if (attr.fbclid) {
      fbc = `fb.1.${Date.now()}.${attr.fbclid}`;
    }
  }
  return { fbp, fbc };
}

export function getOrderTrackingPayload() {
  const attr = captureAttributionFromUrl();
  const metaIds = getMetaIdentifiers();
  return {
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    consent: getConsentLevel() || 'off',
    utmSource: attr.utmSource,
    utmMedium: attr.utmMedium,
    utmCampaign: attr.utmCampaign,
    utmContent: attr.utmContent,
    utmTerm: attr.utmTerm,
    fbclid: attr.fbclid,
    referrer: attr.referrer,
    landingPage: attr.landingPage,
    fbp: metaIds.fbp,
    fbc: metaIds.fbc,
  };
}

export async function ensureMetaPixelLoaded(): Promise<string> {
  if (!hasAdsConsent() || typeof window === 'undefined') return '';
  if (pixelLoaded && cachedPixelId) return cachedPixelId;

  if (!configPromise) {
    configPromise = fetch('/api/ticket-analytics/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        cachedPixelId = String(data?.meta?.pixelId || '').trim();
        return cachedPixelId;
      })
      .catch(() => '');
  }

  const pixelId = await configPromise;
  if (!pixelId) return '';

  if (!window.fbq) {
    const fbqFn: any = function (...args: unknown[]) {
      if (fbqFn.callMethod) {
        fbqFn.callMethod(...args);
      } else {
        fbqFn.queue.push(args);
      }
    };
    fbqFn.push = fbqFn;
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.queue = [];
    window.fbq = fbqFn;
    window._fbq = fbqFn;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  if (!pixelLoaded) {
    window.fbq?.('init', pixelId);
    pixelLoaded = true;
  }
  return pixelId;
}

export async function trackMetaEvent(
  eventName: 'PageView' | 'ViewContent' | 'InitiateCheckout' | 'Purchase',
  params: Record<string, unknown> = {},
  eventId?: string
): Promise<void> {
  if (!hasAdsConsent() || typeof window === 'undefined') return;
  const pixelId = await ensureMetaPixelLoaded();
  if (!pixelId || !window.fbq) return;
  if (eventId) {
    window.fbq('track', eventName, params, { eventID: eventId });
  } else {
    window.fbq('track', eventName, params);
  }
}

export function trackTicketActivity(payload: ActivityPayload, useBeacon = false): void {
  const consent = getConsentLevel();
  if (consent !== 'analytics' && consent !== 'ads') return;

  const attr = captureAttributionFromUrl();
  const body = JSON.stringify({
    ...payload,
    page: payload.page || (typeof window !== 'undefined' ? window.location.pathname : '/'),
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    consent,
    ...attr,
    ts: Date.now(),
  });

  if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon('/api/ticket-analytics/activity', blob);
    return;
  }

  void fetch('/api/ticket-analytics/activity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {});
}
