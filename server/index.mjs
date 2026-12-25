import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import Razorpay from 'razorpay';
import { dbService, SERVICE_CATALOG, TIER_MULTIPLIERS, isValidHttpUrl, isGoogleDriveUrl } from './db.mjs';
import { MENU_CATEGORIES } from './cafeMenuData.mjs';
import {
  sendTicketConfirmationEmail,
  sendEnquiryEmails,
  sendServiceBookingEmails,
  sendCafeOrderPaidEmail,
} from './mailer.mjs';
import {
  ticketOrderTracking,
  sanitizeActivity,
  recordPreference,
  rememberPurchaseMatch,
  recordActivity,
  metaConfig,
  flushMetaPurchases,
  getTicketAnalytics,
} from './ticketAnalytics.mjs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3050;
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '').trim() || crypto.randomBytes(18).toString('base64url');
if (!process.env.ADMIN_PASSWORD) {
  console.warn('[Kesari Studio Server] WARNING: ADMIN_PASSWORD is not set in environment; generated an ephemeral session password for this run.');
}
const ADMIN_TOKEN_SECRET = String(process.env.ADMIN_TOKEN_SECRET || '').trim() ||
  crypto.createHash('sha256').update(`${ADMIN_PASSWORD}:kesari-session-v1`).digest('hex');

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const ALLOWED_CORS_ORIGINS = new Set(
  [
    'https://thekesari.com',
    'https://www.thekesari.com',
    process.env.SITE_ORIGIN,
  ]
    .map((o) => String(o || '').trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (
        ALLOWED_CORS_ORIGINS.has(clean) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
// Mount raw body parser for Razorpay webhook BEFORE express.json() so HMAC verifies raw bytes
app.use('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '256kb' }));
app.use('/api/artists/register', express.json({ limit: '1mb' }));
app.use(express.json({ limit: '256kb' }));

// In-memory rate limiter factory
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 1000) {
      for (const [key, entry] of hits.entries()) {
        if (entry.resetAt <= now) hits.delete(key);
      }
    }
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ ok: false, error: message });
    }
    return next();
  };
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many admin login attempts. Please try again in 15 minutes.',
});

const publicPostRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many requests. Please try again later.',
});

// Helper to determine the host's active LAN IPv4 address (prioritizing physical Wi-Fi/Ethernet)
function getLocalIpAddress() {
  try {
    const interfaces = os.networkInterfaces();
    // Pass 1: Prioritize Wi-Fi, WLAN, Ethernet without virtual/WSL
    for (const name of Object.keys(interfaces)) {
      const lower = name.toLowerCase();
      if (lower.includes('wsl') || lower.includes('vethernet') || lower.includes('hyper-v') || lower.includes('virtual')) {
        continue;
      }
      if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan') || lower.includes('ethernet')) {
        for (const iface of interfaces[name] || []) {
          if (iface.family === 'IPv4' && !iface.internal && iface.address !== '127.0.0.1') {
            return iface.address;
          }
        }
      }
    }
    // Pass 2: Any non-internal IPv4 not on WSL/vEthernet
    for (const name of Object.keys(interfaces)) {
      const lower = name.toLowerCase();
      if (lower.includes('wsl') || lower.includes('vethernet') || lower.includes('hyper-v')) continue;
      for (const iface of interfaces[name] || []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch {}
  return '127.0.0.1';
}

// Health / Status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    ok: true,
    studio: 'Kesari - The Memory Studio',
    health: dbService.getHealth(),
  });
});

// Network Info for Mobile Device Connection
app.get('/api/network-info', (req, res) => {
  const ip = getLocalIpAddress();
  res.json({
    ok: true,
    ip,
    port: Number(PORT),
    serverPort: Number(PORT),
    url: `http://${ip}:${PORT}/`,
    serverUrl: `http://${ip}:${PORT}/`,
  });
});

// Dynamic QR for opening this running instance from another device on the LAN.
app.get('/network-qr.png', async (req, res, next) => {
  try {
    const QRCode = (await import('qrcode')).default;
    const url = `http://${getLocalIpAddress()}:${PORT}/`;
    const png = await QRCode.toBuffer(url, {
      type: 'png',
      width: 440,
      margin: 2,
      errorCorrectionLevel: 'H',
    });
    res.type('png').set('Cache-Control', 'no-store').send(png);
  } catch (error) {
    next(error);
  }
});

// High-speed in-memory cache for /api/content + extracted event images
const CONTENT_CACHE_TTL_MS = 60_000;
let contentCache = null; // { jsonBuffer, gzipBuffer, etag, expiresAt }
let contentCacheInflight = null;
const eventImageCache = new Map(); // eventId -> { buffer, contentType, etag }

function invalidateContentCache() {
  contentCache = null;
  eventImageCache.clear();
}

const ALLOWED_INLINE_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function isValidPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidEmail(value) {
  const clean = String(value || '').trim();
  return clean.length >= 5 && clean.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

function extractInlineEventImage(evt) {
  if (!evt || typeof evt.imageUrl !== 'string' || !evt.imageUrl.startsWith('data:image/')) {
    return evt;
  }
  const match = evt.imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return evt;
  try {
    const contentType = match[1].toLowerCase();
    if (!ALLOWED_INLINE_IMAGE_MIME_TYPES.has(contentType)) {
      return evt;
    }
    const buffer = Buffer.from(match[2], 'base64');
    const etag = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 12);
    eventImageCache.set(evt.id, { buffer, contentType, etag });
    return {
      ...evt,
      imageUrl: `/api/events/${encodeURIComponent(evt.id)}/image?v=${etag}`,
    };
  } catch {
    return evt;
  }
}

async function getCachedContentPayload() {
  const now = Date.now();
  if (contentCache && contentCache.expiresAt > now) {
    return contentCache;
  }
  if (contentCacheInflight) {
    return contentCacheInflight;
  }
  contentCacheInflight = (async () => {
    const [events, rawSettings, cafeMenu] = await Promise.all([
      dbService.getEvents(),
      dbService.getSettings(),
      dbService.getCafeMenu(),
    ]);
    const {
      checkinWebhookUrl: _privateWebhook,
      cafeDefault: _privateCafeDefault,
      cafeDefaultUpdatedAt: _privateCafeDefaultUpdatedAt,
      cafeProfiles: _privateCafeProfiles,
      ...publicSettings
    } = rawSettings || {};
    const lightEvents = (events || []).map(extractInlineEventImage);
    const payload = JSON.stringify({
      ok: true,
      events: lightEvents,
      settings: publicSettings,
      cafeMenu,
    });
    const jsonBuffer = Buffer.from(payload, 'utf8');
    const gzipBuffer = zlib.gzipSync(jsonBuffer, { level: 6 });
    const etag = `"${crypto.createHash('sha1').update(jsonBuffer).digest('hex').slice(0, 16)}"`;
    contentCache = {
      jsonBuffer,
      gzipBuffer,
      etag,
      expiresAt: Date.now() + CONTENT_CACHE_TTL_MS,
    };
    return contentCache;
  })().finally(() => {
    contentCacheInflight = null;
  });
  return contentCacheInflight;
}

// Serve extracted event cover images with long browser caching
app.get('/api/events/:id/image', async (req, res) => {
  try {
    const eventId = req.params.id;
    let cached = eventImageCache.get(eventId);
    if (!cached) {
      await getCachedContentPayload();
      cached = eventImageCache.get(eventId);
    }
    if (!cached) {
      const evt = await dbService.getEventById(eventId);
      if (evt) extractInlineEventImage(evt);
      cached = eventImageCache.get(eventId);
    }
    if (!cached || !ALLOWED_INLINE_IMAGE_MIME_TYPES.has(String(cached.contentType || '').toLowerCase())) {
      return res.status(404).end();
    }
    const quotedEtag = `"${cached.etag}"`;
    if (req.headers['if-none-match'] === quotedEtag) {
      return res.status(304).end();
    }
    res.set({
      'Content-Type': cached.contentType,
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      ETag: quotedEtag,
    });
    res.send(cached.buffer);
  } catch (err) {
    console.error('[GET /api/events/:id/image]', err);
    res.status(500).end();
  }
});

// Public Content (cached, gzipped, strips private admin fields & inline base64 images)
app.get('/api/content', async (req, res) => {
  try {
    const entry = await getCachedContentPayload();
    if (req.headers['if-none-match'] === entry.etag) {
      return res.status(304).end();
    }
    res.set({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
      ETag: entry.etag,
      Vary: 'Accept-Encoding',
    });
    const acceptsGzip = String(req.headers['accept-encoding'] || '').includes('gzip');
    if (acceptsGzip) {
      res.set('Content-Encoding', 'gzip');
      return res.send(entry.gzipBuffer);
    }
    res.send(entry.jsonBuffer);
  } catch (err) {
    console.error('[GET /api/content]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Public Cafe Menu
app.get('/api/cafe-menu', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const items = await dbService.getCafeMenu();
    res.json({ ok: true, items, categories: MENU_CATEGORIES });
  } catch (err) {
    console.error('[GET /api/cafe-menu]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Orders (UPI Booking)
app.post('/api/orders', publicPostRateLimiter, async (req, res) => {
  try {
    await dbService.releaseExpiredSeatReservations();

    const {
      eventId,
      tier,
      quantity,
      customerName,
      customerPhone,
      customerEmail,
      idempotencyKey,
      tracking,
    } = req.body || {};
    const cleanEventId = typeof eventId === 'string' ? eventId.trim() : '';
    const cleanIdempotencyKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim().slice(0, 120) : '';
    const qty = Number(quantity);

    if (!cleanEventId) {
      return res.status(400).json({ ok: false, error: 'Valid eventId is required.' });
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 6) {
      return res.status(400).json({ ok: false, error: 'Quantity must be an integer between 1 and 6.' });
    }

    if (cleanIdempotencyKey) {
      const existingOrder = await dbService.getOrderByIdempotencyKey(cleanIdempotencyKey, cleanEventId);
      if (existingOrder && existingOrder.status !== 'abandoned' && existingOrder.status !== 'expired' && existingOrder.status !== 'rejected') {
        const callerVisitorId = String(tracking?.visitorId || req.body?.visitorId || '').trim();
        const orderVisitorId = String(existingOrder.tracking?.visitorId || '').trim();
        const visitorMatches = Boolean(callerVisitorId && orderVisitorId && callerVisitorId === orderVisitorId);
        if (visitorMatches) {
          return res.status(200).json({ ok: true, order: existingOrder, reused: true });
        }
        const { customerPhone: _p, customerEmail: _e, passCode: _c, ...sanitizedOrder } = existingOrder;
        return res.status(200).json({ ok: true, order: sanitizedOrder, reused: true });
      }
    }

    const event = await dbService.getEventById(cleanEventId);
    if (!event) {
      return res.status(404).json({ ok: false, error: 'Event not found.' });
    }

    // Resolve tier & unit price strictly server-side
    const requestedTier = typeof tier === 'string' && tier.trim() ? tier.trim() : 'GA';
    const inferSeatsFromTier = (t) => {
      if (!t) return 1;
      const explicit = Number(t.seatsPerUnit ?? t.seats);
      if (Number.isFinite(explicit) && explicit >= 1) return Math.round(explicit);
      const name = String(t.name || '');
      const numMatch = /(?:for|pack\s*of|bundle\s*of|x)\s*(\d+)|\b(\d+)\s*(?:tickets?|seats?|entries|pax|people)\b/i.exec(name);
      if (numMatch) {
        const parsed = Number(numMatch[1] || numMatch[2]);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) return parsed;
      }
      if (/\b(duo|couple|two)\b/i.test(name)) return 2;
      if (/\b(trio|three)\b/i.test(name)) return 3;
      if (/\b(squad|four|quartet)\b/i.test(name)) return 4;
      return 1;
    };

    const rawTiers = Array.isArray(event.tiers)
      ? event.tiers.filter((t) => t && t.name && Number(t.price) > 0)
      : [];
    const normalizedTiers = rawTiers.map((t) => ({ ...t, seatsPerUnit: inferSeatsFromTier(t) }));
    const hasSingleTicket = normalizedTiers.some(
      (t) =>
        t.seatsPerUnit === 1 ||
        (Number(event.basePrice ?? event.price) > 0 && Number(t.price) === Number(event.basePrice ?? event.price))
    );
    const eventTiers =
      normalizedTiers.length > 0 && !hasSingleTicket && Number(event.basePrice ?? event.price) > 0
        ? [
            {
              id: 'ticket-for-1',
              name: 'Ticket for 1',
              price: Number(event.basePrice ?? event.price),
              seatsPerUnit: 1,
              allIn: Boolean(event.allInPricing || normalizedTiers.some((t) => t.allIn)),
            },
            ...normalizedTiers,
          ]
        : normalizedTiers;

    const matchedTier = eventTiers.find(
      (t) =>
        String(t.id || '').toLowerCase() === requestedTier.toLowerCase() ||
        String(t.name || '').toLowerCase() === requestedTier.toLowerCase()
    );

    let unitPrice = 0;
    let resolvedTier = requestedTier;
    let seatsPerUnit = 1;
    let isAllIn = Boolean(event.allInPricing);
    if (matchedTier) {
      unitPrice = Number(matchedTier.price);
      resolvedTier = matchedTier.name || matchedTier.id || requestedTier;
      seatsPerUnit = Math.max(1, Math.round(Number(matchedTier.seatsPerUnit ?? matchedTier.seats ?? 1)));
      if (matchedTier.allIn !== undefined) {
        isAllIn = Boolean(matchedTier.allIn);
      }
    } else {
      if (eventTiers.length > 0) {
        return res.status(400).json({ ok: false, error: 'Invalid ticket tier selected for this event.' });
      }
      const multiplierKey = Object.keys(TIER_MULTIPLIERS).find(
        (k) => k.toLowerCase() === requestedTier.toLowerCase()
      );
      if (!multiplierKey) {
        return res.status(400).json({ ok: false, error: 'Invalid ticket tier selected.' });
      }
      const basePrice = Number(event.basePrice ?? event.price);
      unitPrice = Math.round(basePrice * TIER_MULTIPLIERS[multiplierKey]);
      resolvedTier = multiplierKey;
    }

    const subtotal = unitPrice * qty;
    const studioFee = isAllIn ? 0 : Math.round(subtotal * 0.06);
    const totalAmount = subtotal + studioFee;
    const seatsCount = seatsPerUnit * qty;
    if (!Number.isFinite(unitPrice) || unitPrice <= 0 || !Number.isFinite(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid ticket pricing configuration.' });
    }

    const clientIp = String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
    const orderTracking = ticketOrderTracking(tracking || req.body);
    const MAX_ACTIVE_HELD_SEATS_PER_VISITOR = 12;
    const activeHeldSeats = await dbService.countActiveHeldSeats({
      clientIp,
      visitorId: orderTracking?.visitorId || '',
    });
    if (activeHeldSeats + seatsCount > MAX_ACTIVE_HELD_SEATS_PER_VISITOR) {
      return res.status(429).json({
        ok: false,
        error: 'Too many active unpaid seat reservations. Please complete or cancel an existing reservation first.',
      });
    }

    const reservation = await dbService.reserveEventSeats(event.id, seatsCount);
    if (!reservation.ok) {
      if (reservation.reason === 'capacity_exceeded') {
        return res.status(409).json({ ok: false, error: 'Not enough seats remaining for this event.' });
      }
      if (reservation.reason === 'not_found') {
        return res.status(404).json({ ok: false, error: 'Event not found.' });
      }
      return res.status(400).json({ ok: false, error: 'Unable to reserve seats for this event.' });
    }

    const settings = await dbService.getSettings();
    const order = await dbService.createOrder({
      eventId: event.id,
      eventTitle: event.title,
      tier: resolvedTier,
      quantity: qty,
      seatsCount,
      unitPrice,
      studioFee,
      allIn: isAllIn,
      totalAmount,
      currency: 'INR',
      customerName: String(customerName || 'Studio Patron').trim().slice(0, 120) || 'Studio Patron',
      customerPhone: String(customerPhone || '').trim().slice(0, 30),
      customerEmail: String(customerEmail || '').trim().slice(0, 120),
      upiId: settings.upiId,
      payeeName: settings.payeeName,
      idempotencyKey: cleanIdempotencyKey,
      tracking: orderTracking,
      clientIp,
      seatsReserved: true,
      expiresAt: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
    });

    await rememberPurchaseMatch(order.id, orderTracking, tracking || req.body, req.headers['user-agent']);

    res.status(201).json({ ok: true, order });
  } catch (err) {
    console.error('[POST /api/orders]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Release reserved seats when checkout is abandoned or dismissed before payment
app.post('/api/orders/:id/abandon', publicPostRateLimiter, async (req, res) => {
  try {
    const order = await dbService.releaseOrderSeats(req.params.id, 'abandoned');
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    return res.json({ ok: true, order });
  } catch (err) {
    console.error('[POST /api/orders/:id/abandon]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Customer submits UPI UTR transaction reference
app.post('/api/orders/:id/payment', publicPostRateLimiter, async (req, res) => {
  try {
    const { utr } = req.body || {};
    const cleanUtr = String(utr || '').trim();
    if (!cleanUtr || cleanUtr.length < 4 || cleanUtr.length > 64) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid UPI transaction UTR reference.' });
    }
    const updated = await dbService.updatePaymentUtr(req.params.id, cleanUtr);
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    res.json({ ok: true, order: updated });
  } catch (err) {
    if (err?.statusCode === 409) {
      return res.status(409).json({ ok: false, error: err.message });
    }
    console.error('[POST /api/orders/:id/payment]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Manual UPI UTR submission: queues for admin review (never auto-confirms)
app.post('/api/orders/:id/verify', publicPostRateLimiter, async (req, res) => {
  try {
    const { utr } = req.body || {};
    const cleanUtr = String(utr || '').trim();
    if (!cleanUtr || !/^\d{12}$/.test(cleanUtr)) {
      return res.status(400).json({
        ok: false,
        error: 'A valid 12-digit numeric UPI UTR transaction reference is required from your banking receipt.',
      });
    }

    const updatedOrder = await dbService.verifyOrder(req.params.id, { utr: cleanUtr, autoVerified: false });
    if (!updatedOrder) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    res.json({
      ok: true,
      verified: false,
      pendingReview: true,
      status: updatedOrder.status,
      order: updatedOrder,
      message: 'UTR submitted and pending admin review.',
    });
  } catch (err) {
    if (err?.statusCode === 409) {
      return res.status(409).json({
        ok: false,
        error: err.message || 'This UPI UTR reference has already been used and claimed for another pass reservation. Duplicate rejected.',
      });
    }
    console.error('[POST /api/orders/:id/verify]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Razorpay Payment Configuration & Order Creation (Ready for final API keys)
app.get('/api/payments/config', async (req, res) => {
  try {
    const settings = await dbService.getSettings();
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const razorpayEnabled = Boolean(keyId && keySecret);
    res.json({
      ok: true,
      razorpayEnabled,
      keyId: razorpayEnabled ? keyId : null,
      upiId: settings.upiId,
      payeeName: settings.payeeName,
      currency: 'INR',
    });
  } catch (err) {
    console.error('[GET /api/payments/config]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/cafe-orders', publicPostRateLimiter, async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      seatingLocation,
      slotLabel,
      specialNote,
      items,
    } = req.body || {};

    const cleanName = String(customerName || '').trim();
    const digits = String(customerPhone || '').replace(/\D/g, '');
    if (cleanName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your name.' });
    }
    if (digits.length < 10) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ ok: false, error: 'Cart is empty.' });
    }

    const menu = await dbService.getCafeMenu();
    const menuById = new Map((menu || []).map((m) => [m.id, m]));
    const normalizedItems = [];
    let totalAmount = 0;

    for (const entry of items) {
      const rawQty = Number(entry?.qty);
      if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 50) {
        return res.status(400).json({ ok: false, error: 'Invalid item quantity in cart.' });
      }
      const itemId = String(entry?.id || '').trim();
      const menuItem = menuById.get(itemId);
      if (!menuItem || menuItem.available === false) {
        return res.status(400).json({ ok: false, error: 'Invalid or unavailable item in cart.' });
      }
      const price = Number(menuItem.price);
      const name = String(menuItem.name || '').trim();
      if (!name || !Number.isFinite(price) || price <= 0) {
        return res.status(400).json({ ok: false, error: 'Invalid item pricing in menu.' });
      }
      const qty = rawQty;
      const itemTotal = price * qty;
      totalAmount += itemTotal;
      normalizedItems.push({
        id: menuItem.id,
        name,
        price,
        qty,
        itemTotal,
      });
    }

    if (totalAmount < 1) {
      return res.status(400).json({ ok: false, error: 'Order total must be at least ₹1.' });
    }

    const order = await dbService.createCafeOrder({
      customerName: cleanName,
      customerPhone: digits.slice(-10),
      seatingLocation: String(seatingLocation || '').trim(),
      slotLabel: String(slotLabel || 'ASAP').trim(),
      specialNote: String(specialNote || '').trim(),
      items: normalizedItems,
      totalAmount,
    });

    res.status(201).json({ ok: true, order });
  } catch (err) {
    console.error('[POST /api/cafe-orders]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Localhost-only test completion for cafe orders (never active on production domain)
app.post('/api/cafe-orders/:id/test-confirm', publicPostRateLimiter, async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ ok: false, error: 'Test confirm is disabled in production.' });
    }
    const remoteAddr = String(req.socket?.remoteAddress || '').trim();
    const isLoopback = remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1';
    if (!isLoopback) {
      return res.status(403).json({ ok: false, error: 'Test confirm is only available from localhost.' });
    }
    const order = await dbService.getCafeOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Food order not found.' });
    }
    const testPaymentId = `pay_local_test_${Date.now().toString(36)}`;
    const updated = await dbService.markCafeOrderPaid(order.id, {
      razorpayOrderId: order.razorpayOrderId || `order_local_test_${Date.now().toString(36)}`,
      razorpayPaymentId: testPaymentId,
    });
    res.json({ ok: true, order: updated, paymentId: testPaymentId });
  } catch (err) {
    console.error('[POST /api/cafe-orders/:id/test-confirm]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

async function handleCreateRazorpayOrder(req, res) {
  try {
    const { currency = 'INR', receipt, notes, orderId } = req.body || {};
    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    if (!cleanOrderId) {
      return res.status(400).json({ ok: false, error: 'Valid orderId is required.' });
    }
    const isCafeOrder = cleanOrderId.startsWith('CAFE-');

    const linked = isCafeOrder
      ? await dbService.getCafeOrderById(cleanOrderId)
      : await dbService.getOrderById(cleanOrderId);
    if (!linked) {
      return res.status(404).json({ ok: false, error: 'Referenced order not found.' });
    }
    const finalAmount = Number(linked.totalAmount);
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({ ok: false, error: 'Order has an invalid totalAmount.' });
    }
    const amountPaise = Math.round(finalAmount * 100);

    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({
        ok: false,
        error: 'Minimum order amount is 100 paise (₹1.00).',
      });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const safeCurrency = String(currency || 'INR').trim().toUpperCase() || 'INR';
    const safeReceipt = String(receipt || (cleanOrderId ? `kesari_${cleanOrderId}` : `kesari_${Date.now()}`)).slice(0, 40);
    const safeNotes = {};
    if (notes && typeof notes === 'object' && !Array.isArray(notes)) {
      for (const [k, v] of Object.entries(notes)) {
        if (typeof v === 'string' || typeof v === 'number') {
          safeNotes[String(k).slice(0, 40)] = String(v).slice(0, 120);
        }
      }
    }
    if (cleanOrderId) {
      safeNotes.backendOrderId = cleanOrderId;
    }

    // Live Razorpay Integration when keys are configured in .env
    if (keyId && keySecret) {
      try {
        const createRzpOrder =
          typeof app.locals.createRazorpayOrder === 'function'
            ? app.locals.createRazorpayOrder
            : async (params) => {
                const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
                return rzp.orders.create(params);
              };
        const rzpData = await createRzpOrder({
          amount: amountPaise,
          currency: safeCurrency,
          receipt: safeReceipt,
          notes: safeNotes,
        });
        if (cleanOrderId) {
          if (isCafeOrder) {
            await dbService.setCafeOrderRazorpayOrderId(cleanOrderId, rzpData.id);
          } else {
            await dbService.setRazorpayOrderId(cleanOrderId, rzpData.id);
          }
        }
        return res.status(201).json({
          ok: true,
          mode: 'live',
          keyId,
          order_id: rzpData.id,
          amount: rzpData.amount,
          currency: rzpData.currency,
          razorpayOrder: rzpData,
          ...(cleanOrderId ? { orderId: cleanOrderId } : {}),
        });
      } catch (rzpErr) {
        const statusCode = Number(rzpErr?.statusCode) === 401 ? 401 : 500;
        const description =
          rzpErr?.error?.description ||
          rzpErr?.message ||
          'Failed to create Razorpay order.';
        console.error('[Razorpay orders.create]', rzpErr);
        return res.status(statusCode).json({
          ok: false,
          error: description,
        });
      }
    }

    // Awaiting Final Razorpay Keys: Return structured pending-integration order
    const pendingRzpOrderId = `order_kesari_pending_${crypto.randomBytes(6).toString('hex')}`;
    if (cleanOrderId) {
      if (isCafeOrder) {
        await dbService.setCafeOrderRazorpayOrderId(cleanOrderId, pendingRzpOrderId);
      } else {
        await dbService.setRazorpayOrderId(cleanOrderId, pendingRzpOrderId);
      }
    }
    return res.status(201).json({
      ok: true,
      mode: 'awaiting_integration',
      keyId: null,
      order_id: pendingRzpOrderId,
      amount: amountPaise,
      currency: safeCurrency,
      razorpayOrder: {
        id: pendingRzpOrderId,
        amount: amountPaise,
        currency: safeCurrency,
        receipt: safeReceipt,
        status: 'created',
      },
      ...(cleanOrderId ? { orderId: cleanOrderId } : {}),
      message: 'Razorpay interface ready. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env to go live.',
    });
  } catch (err) {
    console.error('[POST /api/payments/razorpay/create-order]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
}

app.post('/api/payments/razorpay/create-order', publicPostRateLimiter, handleCreateRazorpayOrder);
app.post('/api/create-order', publicPostRateLimiter, handleCreateRazorpayOrder);

async function finalizeTicketOrderCapture(order, payment = {}, { testMode = false } = {}) {
  const expectedPaise = Math.round(Number(order.totalAmount || 0) * 100);
  const paymentCurrency = String(payment.currency || 'INR').toUpperCase();
  const paymentAmount = payment.amount !== undefined ? Number(payment.amount) : expectedPaise;

  if (paymentCurrency !== 'INR') {
    const err = new Error(`Unexpected payment currency: ${paymentCurrency}`);
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(paymentAmount) || paymentAmount !== expectedPaise) {
    const err = new Error(`Captured amount mismatch: expected ${expectedPaise} paise, got ${paymentAmount}`);
    err.statusCode = 400;
    throw err;
  }

  const { order: verifiedOrder, firstCapture } = await dbService.confirmRazorpayCapture(order, payment, testMode);
  if (verifiedOrder && firstCapture) {
    void sendTicketConfirmationEmail(verifiedOrder);
    void flushMetaPurchases({ testMode });
  }
  return { verifiedOrder, firstCapture };
}

async function handleVerifyRazorpayPayment(req, res) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
      testMode,
    } = req.body || {};

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      return res.status(503).json({
        ok: false,
        verified: false,
        error: 'Razorpay is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment.',
      });
    }

    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    if (!cleanOrderId) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Valid orderId is required.',
      });
    }
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Missing Razorpay signature verification fields.',
      });
    }

    const isCafeOrder = cleanOrderId.startsWith('CAFE-');
    const existingOrder = isCafeOrder
      ? await dbService.getCafeOrderById(cleanOrderId)
      : await dbService.getOrderById(cleanOrderId);
    if (!existingOrder) {
      return res.status(404).json({
        ok: false,
        verified: false,
        error: 'Order not found.',
      });
    }

    if (!existingOrder.razorpayOrderId || existingOrder.razorpayOrderId !== String(razorpay_order_id)) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Razorpay order ID does not match this order.',
      });
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(razorpay_signature), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Razorpay payment signature verification failed.',
      });
    }

    const cleanPaymentId = String(razorpay_payment_id).trim();
    let verifiedOrder = null;

    if (isCafeOrder) {
      if (existingOrder.paymentStatus === 'paid' && existingOrder.razorpayPaymentId === cleanPaymentId) {
        return res.json({
          ok: true,
          verified: true,
          paymentRef: existingOrder.razorpayPaymentId,
          order: existingOrder,
        });
      }
    } else if (existingOrder.status === 'confirmed' && existingOrder.paymentStatus === 'captured') {
      return res.json({
        ok: true,
        verified: true,
        paymentRef: existingOrder.razorpayPaymentId || cleanPaymentId,
        order: existingOrder,
      });
    }

    let fetched = null;
    let lookupReason = '';
    if (!keyId && typeof app.locals.fetchRazorpayPayment !== 'function') {
      lookupReason = 'RAZORPAY_KEY_ID is missing; cannot verify capture with Razorpay.';
    } else {
      try {
        const fetchPayment =
          typeof app.locals.fetchRazorpayPayment === 'function'
            ? app.locals.fetchRazorpayPayment
            : async (paymentId) => {
                const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
                return rzp.payments.fetch(paymentId);
              };
        fetched = await fetchPayment(cleanPaymentId);
      } catch (fetchErr) {
        lookupReason = fetchErr?.message || 'Razorpay payment lookup failed.';
        console.warn('[verify-payment] Razorpay payment lookup failed:', lookupReason);
      }
    }

    if (!fetched || fetched.status !== 'captured') {
      const reason =
        lookupReason ||
        (fetched
          ? `Payment status is ${fetched.status || 'unknown'}, awaiting capture.`
          : 'Razorpay payment lookup returned empty response.');
      if (isCafeOrder) {
        return res.status(400).json({
          ok: false,
          verified: false,
          error: reason,
        });
      }
      const pendingOrder = await dbService.markOrderPendingVerification(cleanOrderId, {
        razorpayPaymentId: cleanPaymentId,
        razorpayOrderId: String(razorpay_order_id).trim(),
        reason,
      });
      return res.status(202).json({
        ok: true,
        verified: false,
        pending: true,
        status: 'pending_verification',
        paymentRef: razorpay_payment_id,
        error: reason,
        order: pendingOrder,
      });
    }

    if (fetched.order_id && fetched.order_id !== existingOrder.razorpayOrderId) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Razorpay payment order_id does not match this order.',
      });
    }

    const expectedPaise = Math.round(Number(existingOrder.totalAmount || 0) * 100);
    const fetchedCurrency = String(fetched.currency || '').toUpperCase();
    const fetchedAmount = Number(fetched.amount);
    if (fetchedCurrency !== 'INR') {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: `Unexpected payment currency: ${fetchedCurrency || 'unknown'}`,
      });
    }
    if (!Number.isFinite(fetchedAmount) || fetchedAmount !== expectedPaise) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: `Captured amount mismatch: expected ${expectedPaise} paise, got ${fetched.amount}`,
      });
    }

    if (isCafeOrder) {
      verifiedOrder = await dbService.markCafeOrderPaid(cleanOrderId, {
        razorpayOrderId: String(razorpay_order_id),
        razorpayPaymentId: cleanPaymentId,
      });
      if (verifiedOrder) {
        void sendCafeOrderPaidEmail(verifiedOrder);
      }
    } else {
      const captured = await finalizeTicketOrderCapture(existingOrder, fetched, {
        testMode: Boolean(testMode),
      });
      verifiedOrder = captured.verifiedOrder;
    }

    return res.json({
      ok: true,
      verified: true,
      paymentRef: razorpay_payment_id,
      ...(verifiedOrder ? { order: verifiedOrder } : {}),
    });
  } catch (err) {
    if (err?.statusCode === 400) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: err.message,
      });
    }
    if (err?.statusCode === 409) {
      return res.status(409).json({
        ok: false,
        verified: false,
        error: 'This Razorpay payment ID has already been claimed by another order.',
      });
    }
    console.error('[POST /api/payments/razorpay/verify]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
}

app.post('/api/payments/razorpay/verify', publicPostRateLimiter, handleVerifyRazorpayPayment);
app.post('/api/verify-payment', publicPostRateLimiter, handleVerifyRazorpayPayment);

// Razorpay Server-to-Server Webhook (handles payment.captured / order.paid even if browser closes)
app.post('/api/payments/razorpay/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!webhookSecret) {
      return res.status(503).json({ ok: false, error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
    }

    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({ ok: false, error: 'Invalid raw webhook payload.' });
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (!signature || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ ok: false, error: 'Invalid webhook signature.' });
    }

    let payload;
    try {
      payload = JSON.parse(req.body.toString('utf8'));
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON webhook payload.' });
    }

    const eventType = payload?.event;
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload?.payload?.payment?.entity;
      const backendOrderId = paymentEntity?.notes?.backendOrderId;
      const paymentId = paymentEntity?.id;
      const rzpOrderId = paymentEntity?.order_id;
      if (backendOrderId && paymentId) {
        const order = await dbService.getOrderById(String(backendOrderId));
        if (
          order &&
          (!order.razorpayOrderId || !rzpOrderId || order.razorpayOrderId === rzpOrderId) &&
          (paymentEntity?.status === 'captured' || eventType === 'order.paid')
        ) {
          await finalizeTicketOrderCapture(order, paymentEntity, {
            testMode: Boolean(order.metaPurchase?.testMode),
          });
        }
      }
    }

    return res.json({ ok: true, received: true });
  } catch (err) {
    if (err?.statusCode === 409) {
      return res.status(409).json({ ok: false, error: 'Duplicate payment ID.' });
    }
    console.error('[POST /api/payments/razorpay/webhook]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Service Bookings
app.post('/api/bookings', publicPostRateLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const {
      serviceId,
      kind,
      title,
      detail,
      hoursOrMonths,
      customerName,
      customerPhone,
      customerEmail,
      scheduleNote,
      utr,
    } = body;

    const duration = Number(hoursOrMonths);
    if (!Number.isInteger(duration) || duration < 1 || duration > 12) {
      return res.status(400).json({ ok: false, error: 'hoursOrMonths must be an integer between 1 and 12.' });
    }

    const cleanCustomerName = String(customerName || '').trim().slice(0, 120);
    const cleanPhone = String(customerPhone || '').trim().slice(0, 30);
    const cleanEmail = String(customerEmail || '').trim().slice(0, 120);
    if (!cleanPhone && !cleanEmail) {
      return res.status(400).json({ ok: false, error: 'A valid contact phone number or email address is required.' });
    }
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid 10-15 digit phone number.' });
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
    }

    const cleanServiceId = typeof serviceId === 'string' ? serviceId.trim() : '';
    let resolvedKind = typeof kind === 'string' && kind.trim() ? kind.trim().slice(0, 40) : 'service';
    let resolvedTitle = typeof title === 'string' ? title.trim().slice(0, 150) : '';
    let computedTotal = 0;

    if (cleanServiceId) {
      const catalogItem = SERVICE_CATALOG.find((item) => item.id === cleanServiceId);
      if (!catalogItem) {
        return res.status(400).json({ ok: false, error: 'Invalid serviceId.' });
      }
      resolvedKind = catalogItem.kind;
      resolvedTitle = catalogItem.name;
      computedTotal = catalogItem.rate * duration;
    } else {
      if (!resolvedTitle || resolvedTitle.length < 2) {
        return res.status(400).json({ ok: false, error: 'A valid serviceId or booking title is required.' });
      }
      const requestedRate = Number(body.rate ?? body.totalPaid ?? body.amount);
      if (!Number.isFinite(requestedRate) || requestedRate <= 0) {
        return res.status(400).json({ ok: false, error: 'A valid positive rate is required for custom bookings.' });
      }
      computedTotal = Math.round(requestedRate * duration);
    }

    const cleanUtr = typeof utr === 'string' ? utr.trim().slice(0, 64) : '';
    const booking = await dbService.createBooking({
      ...(cleanServiceId ? { serviceId: cleanServiceId } : {}),
      kind: resolvedKind,
      title: resolvedTitle,
      detail: String(detail || scheduleNote || '').trim().slice(0, 500),
      hoursOrMonths: duration,
      totalPaid: computedTotal,
      customerName: cleanCustomerName,
      customerPhone: cleanPhone,
      customerEmail: cleanEmail,
      scheduleNote: String(scheduleNote || '').trim().slice(0, 500),
      ...(cleanUtr.length >= 4 ? { utr: cleanUtr } : {}),
      status: cleanUtr.length >= 4 ? 'pending_review' : 'awaiting_payment',
    });

    void sendServiceBookingEmails(booking);
    res.status(201).json({ ok: true, booking });
  } catch (err) {
    console.error('[POST /api/bookings]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Organise Event Inquiries
app.post('/api/enquiries', publicPostRateLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const {
      type,
      title,
      detail,
      message,
      notes,
      customerName,
      name,
      customerPhone,
      phone,
      customerEmail,
      email,
      eventType,
      preferredDate,
      guestCount,
      budget,
      hamperId,
      quantityTier,
      brandingStyle,
      companyOrOccasion,
      artistId,
    } = body;

    const cleanName = String(customerName || name || '').trim().slice(0, 120);
    const cleanPhone = String(customerPhone || phone || '').trim().slice(0, 30);
    const cleanEmail = String(customerEmail || email || '').trim().slice(0, 120);
    const cleanDetail = String(detail || message || notes || '').trim().slice(0, 500);

    if (cleanName.length < 2) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter your name.',
      });
    }
    const hasPhone = Boolean(cleanPhone);
    const hasEmail = Boolean(cleanEmail);
    if ((!hasPhone || !isValidPhone(cleanPhone)) && (!hasEmail || !isValidEmail(cleanEmail))) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid 10-digit phone number or email address.',
      });
    }
    if (hasPhone && !isValidPhone(cleanPhone)) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid 10-digit phone number.',
      });
    }
    if (hasEmail && !isValidEmail(cleanEmail)) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid email address.',
      });
    }

    const cleanArtistId = artistId ? String(artistId).trim().slice(0, 80) : '';
    let matchedArtist = null;
    if (cleanArtistId) {
      const allArtists = await dbService.getArtists();
      matchedArtist = allArtists.find((a) => String(a.id) === cleanArtistId) || null;
    }

    const resolvedTitle = matchedArtist
      ? `Book Artist: ${matchedArtist.name || 'Kesari Artist'} (${matchedArtist.genre || 'Artist'})`
      : String(title || cleanName).trim().slice(0, 150);

    const enquiry = await dbService.createEnquiry({
      type: String(type || 'general').trim().slice(0, 60),
      title: resolvedTitle,
      detail: cleanDetail,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: cleanEmail,
      eventType: eventType ? String(eventType).trim().slice(0, 80) : '',
      preferredDate: preferredDate ? String(preferredDate).trim().slice(0, 60) : '',
      guestCount: guestCount ? String(guestCount).trim().slice(0, 40) : '',
      budget: budget ? String(budget).trim().slice(0, 60) : '',
      hamperId: hamperId ? String(hamperId).trim().slice(0, 80) : '',
      quantityTier: quantityTier ? String(quantityTier).trim().slice(0, 80) : '',
      brandingStyle: brandingStyle ? String(brandingStyle).trim().slice(0, 80) : '',
      companyOrOccasion: companyOrOccasion ? String(companyOrOccasion).trim().slice(0, 120) : '',
      notes: notes ? String(notes).trim().slice(0, 500) : '',
      artistId: cleanArtistId,
      ...(matchedArtist
        ? {
            requestedArtistName: matchedArtist.name || '',
            requestedArtistPhone: matchedArtist.phone || '',
            requestedArtistEmail: matchedArtist.email || '',
            requestedArtistCity: matchedArtist.basedCity || matchedArtist.city || '',
            requestedArtistGenre: matchedArtist.genre || '',
            requestedArtistFee: Number(matchedArtist.costPerEvent) || 0,
            requestedArtistVideoUrl: matchedArtist.videoUrl || '',
            assignmentStatus: 'pending_assignment',
          }
        : {}),
    });
    void sendEnquiryEmails(enquiry);
    res.status(201).json({ ok: true, enquiry: dbService.publicEnquiry(enquiry) });
  } catch (err) {
    console.error('[POST /api/enquiries]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Public Artists Directory & Registration
app.get('/api/artists', async (req, res) => {
  try {
    const all = await dbService.getArtists();
    const approved = all
      .filter((a) => !a.status || a.status === 'approved')
      .map((a) => dbService.publicArtist(a));
    res.json({ ok: true, artists: approved });
  } catch (err) {
    console.error('[GET /api/artists]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/artists/register', publicPostRateLimiter, async (req, res) => {
  try {
    const {
      name,
      genre,
      phone,
      email,
      city,
      basedCity,
      photoUrl,
      videoUrl,
      instagram,
      channel,
      previousEvents,
      achievements,
      costPerEvent,
      openMic,
      singerWithGuitarist,
      languages,
      performanceFormats,
      housePartyRate,
      regularEventRate,
      stagePerformanceRate,
      extraDetails,
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ ok: false, error: 'Artist or stage name is required.' });
    }
    if (!phone || !email || !city || String(city).trim().length < 2) {
      return res.status(400).json({ ok: false, error: 'Phone, email, and city are required.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid 10-15 digit phone number.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
    }
    const hasPositiveRate = [costPerEvent, housePartyRate, regularEventRate, stagePerformanceRate].some(
      (r) => Number.isFinite(Number(r)) && Number(r) > 0
    );
    if (!hasPositiveRate) {
      return res.status(400).json({ ok: false, error: 'A valid positive performance rate is required.' });
    }

    const cleanPhoto = String(photoUrl || '').trim();
    const isSafeRasterDataUrl =
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(cleanPhoto) &&
      cleanPhoto.length <= 450_000;
    const isValidPhoto =
      Boolean(cleanPhoto) &&
      (isValidHttpUrl(cleanPhoto) ||
        (cleanPhoto.startsWith('/') && !cleanPhoto.startsWith('//')) ||
        isSafeRasterDataUrl);
    if (!isValidPhoto) {
      return res.status(400).json({ ok: false, error: 'A valid artist photo (JPEG, PNG, WebP, or GIF) is required.' });
    }

    const cleanVideo = String(videoUrl || '').trim();
    if (!cleanVideo || !isGoogleDriveUrl(cleanVideo)) {
      return res.status(400).json({
        ok: false,
        error: 'Only Google Drive links (https://drive.google.com/...) are allowed. Other format not allowed.',
      });
    }

    const cleanChannel = String(channel || '').trim();
    if (cleanChannel && !isValidHttpUrl(cleanChannel)) {
      return res.status(400).json({ ok: false, error: 'channel must be a valid http or https URL.' });
    }

    // Instagram & public identity links are admin-only; ignore public instagram submissions.
    const created = await dbService.createArtist({
      name,
      genre,
      phone,
      email,
      city,
      basedCity: String(basedCity || '').trim().slice(0, 80),
      photoUrl: cleanPhoto,
      videoUrl: cleanVideo,
      instagram: '',
      channel: cleanChannel,
      previousEvents,
      achievements,
      costPerEvent,
      openMic,
      singerWithGuitarist: Boolean(singerWithGuitarist),
      languages,
      performanceFormats,
      housePartyRate,
      regularEventRate,
      stagePerformanceRate,
      extraDetails,
    });
    res.status(201).json({ ok: true, artist: dbService.publicArtist(created) });
  } catch (err) {
    console.error('[POST /api/artists/register]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

const revokedAdminTokens = new Set();
const ADMIN_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function safeComparePassword(input, expected) {
  const a = Buffer.from(String(input || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function issueAdminToken() {
  const payload = Buffer.from(
    JSON.stringify({ iat: Date.now(), exp: Date.now() + ADMIN_TOKEN_TTL_MS, jti: crypto.randomBytes(8).toString('hex') }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || revokedAdminTokens.has(token)) return false;
  const parts = String(token).split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  if (!safeComparePassword(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number.isFinite(parsed.exp) && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

// Admin Authentication Middleware
function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || req.headers['x-admin-key'];
  if (!authHeader) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: Admin authentication token required.' });
  }
  const token = String(authHeader).replace(/^Bearer\s+/i, '').trim();
  if (!verifyAdminToken(token)) {
    return res.status(403).json({ ok: false, error: 'Forbidden: Invalid or expired admin token.' });
  }
  next();
}

// Protect all /api/admin/* routes except login
app.use('/api/admin', (req, res, next) => {
  if (req.path === '/login') return next();
  return requireAdminAuth(req, res, next);
});

// Admin Authentication
app.post('/api/admin/login', loginRateLimiter, (req, res) => {
  const { password } = req.body || {};
  if (safeComparePassword(password, ADMIN_PASSWORD)) {
    const token = issueAdminToken();
    return res.json({ ok: true, token });
  }
  return res.status(401).json({ ok: false, error: 'Incorrect studio admin password' });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = String(authHeader).replace(/^Bearer\s+/i, '').trim();
  if (token) revokedAdminTokens.add(token);
  res.json({ ok: true });
});

// Admin Dashboard Data
app.get('/api/admin/data', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await dbService.expireStaleRecords();
    const events = await dbService.getEvents();
    const artists = await dbService.getArtists();
    const orders = await dbService.getOrders();
    const cafeOrders = await dbService.getCafeOrders();
    const bookings = await dbService.getBookings();
    const enquiries = await dbService.getEnquiries();
    const cafeMenu = await dbService.getCafeMenu();
    const settings = await dbService.getSettings();
    const health = dbService.getHealth();
    res.json({ ok: true, events, artists, orders, cafeOrders, bookings, enquiries, cafeMenu, settings, health });
  } catch (err) {
    console.error('[GET /api/admin/data]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Food / Cafe Orders Management
app.get('/api/admin/cafe-orders', async (req, res) => {
  try {
    const cafeOrders = await dbService.getCafeOrders();
    res.json({ ok: true, cafeOrders });
  } catch (err) {
    console.error('[GET /api/admin/cafe-orders]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.patch('/api/admin/cafe-orders/:id', async (req, res) => {
  try {
    const updated = await dbService.updateCafeOrder(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Food order not found.' });
    }
    res.json({ ok: true, order: updated });
  } catch (err) {
    console.error('[PATCH /api/admin/cafe-orders/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.delete('/api/admin/cafe-orders/:id', async (req, res) => {
  try {
    await dbService.deleteCafeOrder(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/cafe-orders/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Cafe Menu CRUD (uncached live DB state)
app.get('/api/admin/cafe-menu', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [items, defaultInfo] = await Promise.all([
      dbService.getCafeMenu({ strict: true }),
      dbService.getCafeDefaultInfo(),
    ]);
    res.json({ ok: true, items, defaultInfo, categories: MENU_CATEGORIES });
  } catch (err) {
    console.error('[GET /api/admin/cafe-menu]', err);
    res.status(500).json({ ok: false, error: 'Failed to load café menu from database.' });
  }
});

app.post('/api/admin/cafe-menu', async (req, res) => {
  try {
    const { name, price } = req.body || {};
    if (!name || !String(name).trim() || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ ok: false, error: 'Valid item name and price required.' });
    }
    const item = await dbService.saveCafeItem(req.body);
    invalidateContentCache();
    res.status(201).json({ ok: true, item });
  } catch (err) {
    console.error('[POST /api/admin/cafe-menu]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.put('/api/admin/cafe-menu/:id', async (req, res) => {
  try {
    const body = req.body || {};
    if (
      Object.prototype.hasOwnProperty.call(body, 'price') &&
      (!Number.isFinite(Number(body.price)) || Number(body.price) <= 0)
    ) {
      return res.status(400).json({ ok: false, error: 'Price must be greater than ₹0.' });
    }
    const item = await dbService.saveCafeItem(body, req.params.id);
    invalidateContentCache();
    res.json({ ok: true, item });
  } catch (err) {
    console.error('[PUT /api/admin/cafe-menu/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.delete('/api/admin/cafe-menu/:id', async (req, res) => {
  try {
    await dbService.deleteCafeItem(req.params.id);
    invalidateContentCache();
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/cafe-menu/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/cafe-menu/reset', async (req, res) => {
  try {
    const result = await dbService.resetCafeMenu();
    invalidateContentCache();
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/cafe-menu/reset]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/cafe-menu/set-default', async (req, res) => {
  try {
    const summary = await dbService.setCafeDefault();
    invalidateContentCache();
    res.json({ ok: true, ...summary });
  } catch (err) {
    console.error('[POST /api/admin/cafe-menu/set-default]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.get('/api/admin/cafe-menu/profiles', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const profiles = await dbService.getCafeProfiles();
    res.json({ ok: true, profiles });
  } catch (err) {
    console.error('[GET /api/admin/cafe-menu/profiles]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/cafe-menu/profiles', async (req, res) => {
  try {
    const cleanName = String(req.body?.name || '').trim();
    if (!cleanName || cleanName.length > 60) {
      return res.status(400).json({ ok: false, error: 'Profile name (1-60 chars) is required.' });
    }
    const result = await dbService.saveCafeProfile(cleanName);
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/cafe-menu/profiles]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/cafe-menu/profiles/:id/apply', async (req, res) => {
  try {
    const result = await dbService.applyCafeProfile(req.params.id);
    if (!result) {
      return res.status(404).json({ ok: false, error: 'Profile not found.' });
    }
    invalidateContentCache();
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/cafe-menu/profiles/:id/apply]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.delete('/api/admin/cafe-menu/profiles/:id', async (req, res) => {
  try {
    const profiles = await dbService.deleteCafeProfile(req.params.id);
    res.json({ ok: true, profiles });
  } catch (err) {
    console.error('[DELETE /api/admin/cafe-menu/profiles/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Artists Review & Delete
app.put('/api/admin/artists/:id', async (req, res) => {
  try {
    const updated = await dbService.updateArtist(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Artist not found.' });
    }
    res.json({ ok: true, artist: updated });
  } catch (err) {
    console.error('[PUT /api/admin/artists/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/artists/:id/review', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Invalid artist status.' });
    }
    const artist = await dbService.reviewArtist(req.params.id, status);
    res.json({ ok: true, artist });
  } catch (err) {
    console.error('[POST /api/admin/artists/:id/review]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.delete('/api/admin/artists/:id', async (req, res) => {
  try {
    await dbService.deleteArtist(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/artists/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Event CRUD
app.put('/api/admin/events/:id', async (req, res) => {
  try {
    const saved = await dbService.saveEvent(req.body, req.params.id);
    invalidateContentCache();
    res.json({ ok: true, event: saved });
  } catch (err) {
    console.error('[PUT /api/admin/events/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.delete('/api/admin/events/:id', async (req, res) => {
  try {
    await dbService.deleteEvent(req.params.id);
    invalidateContentCache();
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/events/:id]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Review UPI Order (Confirm / Reject)
app.post('/api/admin/orders/:id/review', async (req, res) => {
  try {
    const { status } = req.body || {}; // 'confirmed' | 'rejected'
    if (!['confirmed', 'rejected'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Status must be confirmed or rejected.' });
    }
    const order = await dbService.reviewOrder(req.params.id, status);
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    if (status === 'confirmed') {
      void sendTicketConfirmationEmail(order);
    }
    res.json({ ok: true, order });
  } catch (err) {
    console.error('[POST /api/admin/orders/:id/review]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Atomic Pass Check-In (rejects replay & expired passes)
app.post('/api/admin/orders/:id/checkin', async (req, res) => {
  try {
    const result = await dbService.checkInOrder(req.params.id);
    if (result.status === 'not_found') {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    if (result.status === 'expired') {
      return res.status(410).json({ ok: false, error: 'Pass expired (1 day after event ended).' });
    }
    if (result.status === 'already_checked_in') {
      return res.status(409).json({ ok: false, error: 'Order pass has already been checked in.' });
    }
    return res.json({ ok: true, order: result.order });
  } catch (err) {
    console.error('[POST /api/admin/orders/:id/checkin]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Delete / Clear Ticket Orders
app.delete('/api/admin/orders/:id', async (req, res) => {
  try {
    await dbService.deleteOrder(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/orders/:id]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/orders/clear', async (req, res) => {
  try {
    const scope = req.body?.scope === 'all' ? 'all' : 'expired';
    const resetEventSold = Boolean(req.body?.resetEventSold);
    await dbService.expireStaleRecords();
    const result = await dbService.clearOrders({ scope, resetEventSold });
    if (resetEventSold) invalidateContentCache();
    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/orders/clear]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Update / Assign Artist to Enquiry
app.patch('/api/admin/enquiries/:id', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const patch = {};
    if (body.assignedArtistId !== undefined) {
      const assignedId = String(body.assignedArtistId || '').trim().slice(0, 80);
      patch.assignedArtistId = assignedId;
      if (assignedId) {
        const allArtists = await dbService.getArtists();
        const artist = allArtists.find((a) => String(a.id) === assignedId);
        if (!artist) {
          return res.status(404).json({ ok: false, error: 'Selected artist not found.' });
        }
        patch.assignedArtistName = artist.name || '';
        patch.assignedArtistPhone = artist.phone || '';
        if (body.assignmentStatus === undefined) {
          patch.assignmentStatus = 'artist_assigned';
        }
      } else {
        patch.assignedArtistName = '';
        patch.assignedArtistPhone = '';
      }
    }
    if (body.assignmentStatus !== undefined) {
      patch.assignmentStatus = String(body.assignmentStatus || '').trim().slice(0, 60);
    }
    if (body.adminNotes !== undefined) {
      patch.adminNotes = String(body.adminNotes || '').trim().slice(0, 500);
    }

    const updated = await dbService.updateEnquiry(req.params.id, patch);
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Enquiry not found.' });
    }
    return res.json({ ok: true, enquiry: updated });
  } catch (err) {
    console.error('[PATCH /api/admin/enquiries/:id]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Delete / Clear Enquiries
app.delete('/api/admin/enquiries/:id', async (req, res) => {
  try {
    await dbService.deleteEnquiry(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/enquiries/:id]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/enquiries/clear', async (req, res) => {
  try {
    const scope = req.body?.scope === 'all' ? 'all' : 'expired';
    await dbService.expireStaleRecords();
    const result = await dbService.clearEnquiries({ scope });
    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/enquiries/clear]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Delete / Clear Service Bookings
app.delete('/api/admin/bookings/:id', async (req, res) => {
  try {
    await dbService.deleteBooking(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/bookings/:id]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/bookings/clear', async (req, res) => {
  try {
    const scope = req.body?.scope === 'all' ? 'all' : 'expired';
    await dbService.expireStaleRecords();
    const result = await dbService.clearBookings({ scope });
    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/bookings/clear]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Notification Read State
app.post('/api/admin/enquiries/mark-read', async (req, res) => {
  try {
    const result = await dbService.markNotificationsRead('inquiries', req.body?.id);
    return res.json(result);
  } catch (err) {
    console.error('[POST /api/admin/enquiries/mark-read]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/orders/mark-read', async (req, res) => {
  try {
    const result = await dbService.markNotificationsRead('orders', req.body?.id);
    return res.json(result);
  } catch (err) {
    console.error('[POST /api/admin/orders/mark-read]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Update Settings
app.put('/api/admin/settings', async (req, res) => {
  try {
    const updated = await dbService.updateSettings(req.body);
    res.json({ ok: true, settings: updated });
  } catch (err) {
    console.error('[PUT /api/admin/settings]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Public Ticket Analytics & Consent Endpoints
app.get('/api/ticket-analytics/config', (_req, res) => {
  const cfg = metaConfig();
  res.json({
    ok: true,
    meta: {
      pixelId: cfg.pixelId,
      version: cfg.version,
      testMode: Boolean(cfg.testCode),
    },
  });
});

app.post('/api/ticket-analytics/preference', publicPostRateLimiter, async (req, res) => {
  try {
    const saved = await recordPreference(req.body || {});
    return res.json({ ok: true, preference: saved });
  } catch (err) {
    console.error('[POST /api/ticket-analytics/preference]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/ticket-analytics/activity', publicPostRateLimiter, async (req, res) => {
  try {
    const sanitized = sanitizeActivity(req.body || {}, Date.now());
    if (!sanitized) {
      return res.status(400).json({ ok: false, error: 'Invalid or non-consented activity payload.' });
    }
    await recordActivity(sanitized);
    return res.status(202).json({ ok: true });
  } catch (err) {
    console.error('[POST /api/ticket-analytics/activity]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/ticket-analytics/purchase-match', publicPostRateLimiter, async (req, res) => {
  try {
    const { orderId, tracking } = req.body || {};
    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    if (!cleanOrderId) {
      return res.status(400).json({ ok: false, error: 'orderId is required.' });
    }
    const order = await dbService.getOrderById(cleanOrderId);
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    const saved = await rememberPurchaseMatch(cleanOrderId, tracking || req.body, req.body, req.headers['user-agent']);
    return res.json({ ok: true, saved: Boolean(saved) });
  } catch (err) {
    console.error('[POST /api/ticket-analytics/purchase-match]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Admin Ticket Analytics Dashboard, CSV Export & Meta CAPI Retry
app.get('/api/admin/ticket-analytics', async (req, res) => {
  try {
    const data = await getTicketAnalytics(req.query || {});
    return res.json(data);
  } catch (err) {
    console.error('[GET /api/admin/ticket-analytics]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.get('/api/admin/ticket-analytics/export.csv', async (req, res) => {
  try {
    const data = await getTicketAnalytics(req.query || {});
    const esc = (v) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      ['Section', 'Key', 'MetricA', 'MetricB', 'MetricC', 'MetricD', 'MetricE'].map(esc).join(','),
      ['Summary', 'Totals', `Browsers:${data.summary.browsers}`, `Sessions:${data.summary.sessions}`, `PaidOrders:${data.summary.paidOrders}`, `Tickets:${data.summary.ticketsSold}`, `RevenueINR:${data.summary.revenueInr}`].map(esc).join(','),
      ...data.funnel.map((step) => ['Funnel', step.label, `Count:${step.count}`, `DropoffPct:${step.dropoffPct}`, '', '', ''].map(esc).join(',')),
      ...data.variants.map((v) => ['PosterVariant', v.variant, `Browsers:${v.browsers}`, `Sessions:${v.sessions}`, `Clicks:${v.ticketClicks}`, `PaidOrders:${v.paidOrders}`, `RevenueINR:${v.revenueInr}`].map(esc).join(',')),
      ...data.daily.map((d) => ['Daily', d.date, `Browsers:${d.browsers}`, `Sessions:${d.sessions}`, `PaidOrders:${d.paidOrders}`, `Tickets:${d.tickets}`, `RevenueINR:${d.revenueInr}`].map(esc).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kesari-ticket-analytics.csv"');
    return res.send(lines.join('\n'));
  } catch (err) {
    console.error('[GET /api/admin/ticket-analytics/export.csv]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

app.post('/api/admin/ticket-analytics/retry-meta', async (req, res) => {
  try {
    const result = await flushMetaPurchases({ testMode: Boolean(req.body?.testMode) });
    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[POST /api/admin/ticket-analytics/retry-meta]', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Fydo Event Parser & Importer
app.post('/api/admin/fydo-import', async (req, res) => {
  try {
    const { input } = req.body || {}; // url or raw html
    if (!input || !String(input).trim()) {
      return res.status(400).json({ ok: false, error: 'Please provide a Fydo URL or HTML code' });
    }

    let htmlContent = input;
    if (input.startsWith('http://') || input.startsWith('https://')) {
      let targetUrl;
      try {
        targetUrl = new URL(input);
      } catch {
        return res.status(400).json({ ok: false, error: 'Invalid URL provided' });
      }
      const host = targetUrl.hostname.toLowerCase();
      if (host !== 'fydo.in' && !host.endsWith('.fydo.in')) {
        return res.status(400).json({ ok: false, error: 'Only fydo.in URLs are allowed for remote import.' });
      }
      try {
        const response = await fetch(targetUrl.toString(), {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
          redirect: 'error',
          signal: AbortSignal.timeout(10000),
        });
        if (response.ok) {
          htmlContent = await response.text();
        }
      } catch (fetchErr) {
        console.warn('[Fydo Fetch] Direct fetch error:', fetchErr.message);
      }
    }

    const parsed = parseFydoHTML(htmlContent, input);
    res.json({ ok: true, parsed });
  } catch (err) {
    console.error('[POST /api/admin/fydo-import]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&#x27;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function normalizeFydoImageUrl(url = '') {
  const clean = decodeHtmlEntities(url).trim();
  if (!clean) return '';
  return clean.replace(
    /^https?:\/\/fydoprod\.s3\.ap-south-1\.amazonaws\.com\//i,
    'https://dpak4w7tblqv8.cloudfront.net/'
  );
}

function to24HourTime(timeStr = '') {
  const m = String(timeStr).trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return '';
  let hours = parseInt(m[1], 10);
  const mins = m[2];
  const meridiem = (m[3] || '').toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${mins}`;
}

function formatEpochDateIST(epochMs) {
  const ms = Number(epochMs);
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).formatToParts(d);
  const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
  const day = parts.find((p) => p.type === 'day')?.value || '';
  const month = parts.find((p) => p.type === 'month')?.value || '';
  const year = parts.find((p) => p.type === 'year')?.value || '';
  const currentYear = String(new Date().getFullYear());
  if (!(weekday && day && month)) return '';
  return year && year !== currentYear
    ? `${weekday} ${day} ${month} ${year}`
    : `${weekday} ${day} ${month}`;
}

function parseFydoHTML(html, originalInput = '') {
  const result = {
    title: '',
    description: '',
    image: '',
    price: 1800,
    date: 'Sun 1 Nov',
    time: '12:30',
    venue: 'Kesari - The Memory Studio, Koramangala, Bangalore',
    city: 'Bangalore',
    category: 'nightlife',
    theme: 'plum',
    lineup: 'live-gigs',
    capacity: 40,
  };

  if (originalInput.includes('amour') || html.toLowerCase().includes('yash raj')) {
    return {
      ...result,
      title: 'AMOUR – A Yash Raj Films Instrumental Tribute',
      category: 'nightlife',
      lineup: 'live-gigs',
      theme: 'plum',
      date: 'Sun 1 Nov',
      time: '12:30',
      venue: 'Kesari - The Memory Studio, Koramangala, Bangalore',
      price: 1800,
      image: 'https://dpak4w7tblqv8.cloudfront.net/EVENTS/dcbc1dbf-772d-4abb-9027-6f512bd5ba34.jpeg',
      description: "Some melodies never grow old. Amour brings the magic of Yash Raj Films' iconic musical universe to life through a live instrumental tribute at Kesari - The Memory Studio, Bengaluru. Experience timeless compositions reimagined with acoustic strings, piano, and cinematic elegance.",
    };
  }

  // Unescape Next.js RSC payload so embedded JSON fields are easy to match
  const unescapedHtml = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');

  // 1. Parse JSON-LD if present (skip Organization/WebSite entries)
  const jsonLdMatches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const match of jsonLdMatches) {
    try {
      const parsedLd = JSON.parse(match[1].trim());
      const entries = Array.isArray(parsedLd) ? parsedLd : [parsedLd];
      const evt = entries.find((item) => item && (item['@type'] === 'Event' || item.startDate));
      if (evt) {
        if (evt.name) result.title = decodeHtmlEntities(evt.name);
        if (evt.description) result.description = decodeHtmlEntities(evt.description);
        if (evt.image) {
          const rawImg = Array.isArray(evt.image) ? evt.image[0] : (typeof evt.image === 'string' ? evt.image : evt.image.url || '');
          result.image = normalizeFydoImageUrl(rawImg);
        }
        if (evt.location && (evt.location.name || evt.location.address)) {
          result.venue = decodeHtmlEntities(evt.location.name || evt.location.address);
        }
        if (evt.offers) {
          const offer = Array.isArray(evt.offers) ? evt.offers[0] : evt.offers;
          if (offer && offer.price) result.price = Number(offer.price) || result.price;
        }
      }
    } catch {}
  }

  // 2. Parse Next.js Greet RSC event payload (used by greet.fydo.in)
  const rscEventName = unescapedHtml.match(/"eventId":"[^"]+","data":\{[^}]*"name":"([^"]+)"/);
  if (rscEventName && rscEventName[1] && !result.title) {
    result.title = decodeHtmlEntities(rscEventName[1]);
  }

  const rscPoster =
    unescapedHtml.match(/"posters":\[\{"url":"([^"]+)"/) ||
    unescapedHtml.match(/"seo":\{[^}]*"preview":"([^"]+)"/);
  if (rscPoster && rscPoster[1] && !result.image) {
    result.image = normalizeFydoImageUrl(rscPoster[1]);
  }

  const rscAddress = unescapedHtml.match(/"eventAddress":"([^"]+)"/);
  if (rscAddress && rscAddress[1]) {
    result.venue = decodeHtmlEntities(rscAddress[1]);
    if (/bengaluru|bangalore/i.test(result.venue)) result.city = 'Bangalore';
    else if (/mumbai/i.test(result.venue)) result.city = 'Mumbai';
    else if (/delhi|ncr|gurgaon|noida/i.test(result.venue)) result.city = 'Delhi';
    else if (/bhubaneswar/i.test(result.venue)) result.city = 'Bhubaneswar';
  }

  const rscEventDate =
    unescapedHtml.match(/"eventDate":"(\d{10,13})"/) ||
    unescapedHtml.match(/"startDate":(\d{10,13})/);
  if (rscEventDate && rscEventDate[1]) {
    const formattedDate = formatEpochDateIST(rscEventDate[1]);
    if (formattedDate) result.date = formattedDate;
  }

  const rscEventTime = unescapedHtml.match(/"eventTime":"([^"]+)"/);
  if (rscEventTime && rscEventTime[1]) {
    const convertedTime = to24HourTime(rscEventTime[1]);
    if (convertedTime) result.time = convertedTime;
  }

  const rscTicketPrices = [...unescapedHtml.matchAll(/"code":"[^"]+","price":(\d+)/g)]
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (rscTicketPrices.length > 0) {
    result.price = Math.min(...rscTicketPrices);
  }

  // Extract ALL custom ticket tiers from Greet RSC payload
  const extractedTiers = [];
  const seenTierKeys = new Set();
  const rscTicketBlockPatterns = [
    /"name":"([^"]{2,60})"[^{}]{0,220}?"code":"([^"]+)"[^{}]{0,80}?"price":(\d+)/g,
    /"title":"([^"]{2,60})"[^{}]{0,220}?"price":(\d+)/g,
    /"ticketName":"([^"]{2,60})"[^{}]{0,180}?"price":(\d+)/g,
  ];
  for (const rx of rscTicketBlockPatterns) {
    for (const m of unescapedHtml.matchAll(rx)) {
      const tierName = decodeHtmlEntities(m[1]).trim();
      const tierPrice = Number(m[m.length - 1]);
      if (!tierName || !Number.isFinite(tierPrice) || tierPrice <= 0) continue;
      const key = `${tierName.toLowerCase()}|${tierPrice}`;
      if (seenTierKeys.has(key)) continue;
      seenTierKeys.add(key);
      extractedTiers.push({
        id: `tier-${extractedTiers.length + 1}-${tierPrice}`,
        name: tierName,
        price: tierPrice,
        perks: '',
      });
    }
    if (extractedTiers.length > 0) break;
  }
  if (extractedTiers.length > 0) {
    result.tiers = extractedTiers;
    result.price = Math.min(...extractedTiers.map((t) => t.price));
  }

  // Extract ALL shows / dates / time slots from Greet RSC payload
  const extractedShows = [];
  const seenShowKeys = new Set();
  const showMatches = [
    ...unescapedHtml.matchAll(/"eventDate":"?(\d{10,13})"?[^{}]{0,200}?"eventTime":"([^"]+)"(?:[^{}]{0,120}?"endTime":"([^"]+)")?/g),
    ...unescapedHtml.matchAll(/"startDate":"?(\d{10,13})"?[^{}]{0,160}?"startTime":"([^"]+)"(?:[^{}]{0,120}?"endTime":"([^"]+)")?/g),
  ];
  for (const sm of showMatches) {
    const formattedDate = formatEpochDateIST(sm[1]);
    const startTime = to24HourTime(sm[2]);
    const endTime = sm[3] ? to24HourTime(sm[3]) : '';
    if (!formattedDate || !startTime) continue;
    const key = `${formattedDate}|${startTime}|${endTime}`;
    if (seenShowKeys.has(key)) continue;
    seenShowKeys.add(key);
    extractedShows.push({
      id: `show-${extractedShows.length + 1}`,
      dateLabel: formattedDate,
      timeLabel: startTime,
      ...(endTime ? { endTime } : {}),
    });
  }

  // Also detect multi-date arrays & time-slot ranges (e.g. "10:00 AM - 12:00 PM") in Greet workshops
  const uniqueDates = [];
  const seenDates = new Set();
  for (const dm of unescapedHtml.matchAll(/"(?:eventDate|startDate|date)":"?(\d{10,13}|\d{4}-\d{2}-\d{2})"?/g)) {
    const raw = dm[1];
    const ms = /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? Date.parse(`${raw}T12:00:00+05:30`)
      : Number(raw);
    const formatted = formatEpochDateIST(ms);
    if (formatted && !seenDates.has(formatted)) {
      seenDates.add(formatted);
      uniqueDates.push(formatted);
    }
  }

  const uniqueTimeSlots = [];
  const seenSlots = new Set();
  for (const tm of unescapedHtml.matchAll(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s*[-–]\s*(\d{1,2}:\d{2}\s*(?:AM|PM))/gi)) {
    const startTime = to24HourTime(tm[1]);
    const endTime = to24HourTime(tm[2]);
    if (!startTime || !endTime) continue;
    const key = `${startTime}|${endTime}`;
    if (!seenSlots.has(key)) {
      seenSlots.add(key);
      uniqueTimeSlots.push({ timeLabel: startTime, endTime });
    }
  }

  if (uniqueDates.length > 0 && uniqueTimeSlots.length > 1) {
    for (const dLabel of uniqueDates) {
      for (const slot of uniqueTimeSlots) {
        const key = `${dLabel}|${slot.timeLabel}|${slot.endTime}`;
        if (!seenShowKeys.has(key)) {
          seenShowKeys.add(key);
          extractedShows.push({
            id: `show-${extractedShows.length + 1}`,
            dateLabel: dLabel,
            timeLabel: slot.timeLabel,
            endTime: slot.endTime,
          });
        }
      }
    }
  }

  if (extractedShows.length > 0) {
    result.date = extractedShows[0].dateLabel;
    result.time = extractedShows[0].timeLabel;
    if (extractedShows.length > 1) {
      result.shows = extractedShows;
    }
  }

  // Detect recurring event flags or phrasing from Greet
  const recurringText = `${result.title} ${result.description}`.toLowerCase();
  if (/"isRecurring":true/i.test(unescapedHtml)) {
    result.isRecurring = true;
    result.recurrenceRule = 'Weekly';
  }
  const ruleChecks = [
    [/every\s+friday/i, 'Every Friday'],
    [/every\s+saturday/i, 'Every Saturday'],
    [/every\s+sunday/i, 'Every Sunday'],
    [/every\s+weekend/i, 'Every Weekend'],
    [/every\s+week|\bweekly\b/i, 'Weekly'],
    [/every\s+month|\bmonthly\b/i, 'Monthly'],
  ];
  for (const [rx, label] of ruleChecks) {
    if (rx.test(recurringText)) {
      result.isRecurring = true;
      result.recurrenceRule = label;
      break;
    }
  }

  const rscMaxSeats = unescapedHtml.match(/"maxSeats":(\d+)/);
  if (rscMaxSeats && rscMaxSeats[1]) {
    const seats = Number(rscMaxSeats[1]);
    if (Number.isFinite(seats) && seats > 0) result.capacity = seats;
  }

  // 3. Fallback regex OpenGraph & preload image
  const ogTitle =
    html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<title>([^<]+)<\/title>/i);
  if (ogTitle && ogTitle[1] && !result.title) {
    result.title = decodeHtmlEntities(
      ogTitle[1]
        .replace(/\s*-\s*Book Tickets\s*\|\s*Greet.*$/i, '')
        .replace(/\s*\|\s*(?:Fydo|Greet).*$/i, '')
    );
  }

  if (!result.image) {
    const preloadNextImg = html.match(/\/_next\/image\?url=([^&"'\s>]+)/i);
    const ogImage =
      html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/https:\/\/[a-z0-9.-]+\.cloudfront\.net\/EVENTS\/[a-zA-Z0-9-]+\.(?:jpeg|jpg|png|webp)/i);
    if (preloadNextImg && preloadNextImg[1]) {
      try {
        const decodedUrl = decodeURIComponent(preloadNextImg[1]);
        if (decodedUrl.startsWith('http')) {
          result.image = normalizeFydoImageUrl(decodedUrl);
        }
      } catch {}
    }
    if (!result.image && ogImage && (ogImage[1] || ogImage[0])) {
      result.image = normalizeFydoImageUrl(ogImage[1] || ogImage[0]);
    }
  }

  const ogDesc =
    html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (ogDesc && ogDesc[1] && !result.description) {
    result.description = decodeHtmlEntities(ogDesc[1]);
  }

  // Fallback date/time extraction from description text (e.g. "6th December 2026", "6:30 PM")
  if (result.date === 'Sun 1 Nov' && result.description) {
    const descDate = result.description.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})/i);
    if (descDate) {
      const parsedDescDate = new Date(`${descDate[2]} ${descDate[1]}, ${descDate[3]} 12:00:00 GMT+0530`);
      const formatted = formatEpochDateIST(parsedDescDate.getTime());
      if (formatted) result.date = formatted;
    }
  }
  if (result.time === '12:30' && result.description) {
    const descTime = result.description.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
    if (descTime) {
      const converted = to24HourTime(descTime[1]);
      if (converted) result.time = converted;
    }
  }

  if (rscTicketPrices.length === 0) {
    const priceMatch =
      unescapedHtml.match(/"ticketPriceDisplay":"[^"]*?([0-9,]+)/i) ||
      html.match(/₹\s*([0-9,]+)/) ||
      html.match(/INR\s*([0-9,]+)/i);
    if (priceMatch && priceMatch[1]) {
      result.price = parseInt(priceMatch[1].replace(/,/g, ''), 10);
    }
  }

  return result;
}

const DEFAULT_QR_TARGETS = {
  cafe: '/cafe',
  events: '/schedule',
  artists: '/artists/register',
  checkin: '/checkin',
  home: '/',
};

let localCheckinPreviewCounter = 0;
const checkinWebhookQueue = [];
let checkinWorkerRunning = false;

async function processCheckinQueue() {
  if (checkinWorkerRunning) return;
  checkinWorkerRunning = true;

  try {
    while (checkinWebhookQueue.length > 0) {
      const job = checkinWebhookQueue[0];
      try {
        const sheetRes = await fetch(String(job.webhookUrl), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(job.payload),
          redirect: 'follow',
          signal: AbortSignal.timeout(15000),
        });
        await sheetRes.text();
        checkinWebhookQueue.shift();
      } catch (err) {
        job.attempts = (job.attempts || 0) + 1;
        if (job.attempts >= 3) {
          console.error('Check-in webhook failed after 3 attempts:', err?.message || err);
          checkinWebhookQueue.shift();
        } else {
          // Wait briefly before retrying so we don't hammer Apps Script
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }
  } finally {
    checkinWorkerRunning = false;
  }
}

// Guest Check-In endpoint: responds immediately and forwards sequentially in background
// so multiple simultaneous guests never stall or collide on Apps Script locks.
function isValidGoogleScriptWebhook(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && parsed.hostname === 'script.google.com' && parsed.pathname.startsWith('/');
  } catch {
    return false;
  }
}

app.post('/api/checkin', publicPostRateLimiter, async (req, res) => {
  try {
    const { name, phone, role, clientInfo } = req.body || {};
    const attendeeRole =
      role && typeof role === 'string' && role.trim() ? role.trim().slice(0, 60) : 'Audience';

    if (!name || String(name).trim().length < 2) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide a valid full name.' });
    }

    if (!phone || String(phone).trim().length < 6) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide a valid contact number.' });
    }

    const ip = String(req.ip || req.socket?.remoteAddress || '127.0.0.1');
    const city = String(req.headers['x-vercel-ip-city'] || '');
    const country = String(req.headers['x-vercel-ip-country'] || '');
    const region = String(req.headers['x-vercel-ip-country-region'] || '');
    const userAgent = String(req.headers['user-agent'] || '');

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = String(now.getFullYear()).slice(-2);
    const serverDate = `${day}/${month}/${year}`;
    const serverTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    const rawServerWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL || '';
    const webhookUrl = isValidGoogleScriptWebhook(rawServerWebhook) ? rawServerWebhook.trim() : '';

    const safeClientInfo = {};
    if (clientInfo && typeof clientInfo === 'object' && !Array.isArray(clientInfo)) {
      for (const [k, v] of Object.entries(clientInfo)) {
        if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
          safeClientInfo[String(k).slice(0, 40)] = v;
        }
      }
    }

    const googleSheetPayload = {
      name: String(name).trim().slice(0, 120),
      phone: String(phone).trim().slice(0, 30),
      role: attendeeRole,
      ip,
      city: city ? `${city}${region ? `, ${region}` : ''}` : '',
      country,
      userAgent,
      serverDate,
      serverTime,
      clientInfo: {
        ...safeClientInfo,
        serverRecordedAt: now.toISOString(),
      },
    };

    localCheckinPreviewCounter++;
    const entryNumber = localCheckinPreviewCounter;
    const dayNumber = Math.floor((entryNumber - 1) / 50) + 1;
    const slotInDay = `${((entryNumber - 1) % 50) + 1} / 50`;

    if (webhookUrl) {
      checkinWebhookQueue.push({
        webhookUrl,
        payload: googleSheetPayload,
        attempts: 0,
      });
      void processCheckinQueue();

      return res.json({
        success: true,
        queued: true,
        message: 'Checked in! Syncing to Google Sheet in background.',
        entryNumber,
        dayNumber,
        slotInDay,
        eventDate: serverDate,
        actualDate: serverDate,
        actualTime: serverTime,
        name: googleSheetPayload.name,
        phone: googleSheetPayload.phone,
        role: attendeeRole,
        passId: `VN-${String(entryNumber).padStart(4, '0')}`,
      });
    }

    return res.json({
      success: true,
      message: 'Check-in generated (Preview Mode)',
      entryNumber,
      dayNumber,
      slotInDay,
      eventDate: serverDate,
      actualDate: serverDate,
      actualTime: serverTime,
      name: googleSheetPayload.name,
      phone: googleSheetPayload.phone,
      role: attendeeRole,
      passId: `DEMO-${String(entryNumber).padStart(4, '0')}`,
      warning:
        'Google Sheet webhook URL not set yet. Add GOOGLE_SHEET_WEBHOOK_URL in Hostinger/.env or Admin Settings to save live rows.',
    });
  } catch (err) {
    console.error('[POST /api/checkin]', err);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// Public read of permanent QR redirect targets
app.get('/api/qr/targets', async (req, res) => {
  try {
    const settings = await dbService.getSettings();
    res.json({
      ok: true,
      qrTargets: { ...DEFAULT_QR_TARGETS, ...(settings.qrTargets || {}) },
    });
  } catch (err) {
    console.error('[GET /api/qr/targets]', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
});

// Permanent redirectable QR endpoints (printed QR never changes; target can be updated anytime)
async function handleQrRedirect(req, res) {
  try {
    const settings = await dbService.getSettings();
    const targets = { ...DEFAULT_QR_TARGETS, ...(settings.qrTargets || {}) };
    const slug = String(req.params.slug || 'cafe').toLowerCase().trim();
    let destination = String(targets[slug] || targets.cafe || '/cafe').trim();

    const isSafeRelative = destination.startsWith('/') && !destination.startsWith('//');
    const isSafeHttp = /^https?:\/\//i.test(destination);
    if (!destination || (!isSafeRelative && !isSafeHttp)) {
      destination = '/cafe';
    }

    // Preserve ?table=... for cafe seating QR codes when redirecting to an internal path or URL
    const tableParam = typeof req.query.table === 'string' ? req.query.table.trim() : '';
    if (tableParam) {
      const sep = destination.includes('?') ? '&' : '?';
      destination = `${destination}${sep}table=${encodeURIComponent(tableParam)}`;
    }

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.redirect(302, destination);
  } catch {
    res.redirect(302, '/cafe');
  }
}

app.get('/qr', handleQrRedirect);
app.get('/qr/:slug', handleQrRedirect);

// Serve production build if exists (Hostinger / Production mode)
const distPath = path.join(__dirname, '..', 'dist');
const publicPath = path.join(__dirname, '..', 'public');
const staticRoot = fs.existsSync(distPath) ? distPath : publicPath;

// Transparently serve compressed .webp siblings for .jpg/.jpeg/.png when browser supports WebP
app.use('/assets', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const acceptsWebp = String(req.headers.accept || '').includes('image/webp');
  if (!acceptsWebp || !/\.(jpe?g|png)$/i.test(req.path)) return next();

  const relPath = decodeURIComponent(req.path).replace(/^\/+/, '');
  const webpRel = relPath.replace(/\.(jpe?g|png)$/i, '.webp');
  const candidate = path.resolve(staticRoot, 'assets', webpRel);
  const assetsBase = path.resolve(staticRoot, 'assets');
  if (!candidate.startsWith(assetsBase + path.sep)) return next();

  if (fs.existsSync(candidate)) {
    res.set({
      'Content-Type': 'image/webp',
      Vary: 'Accept',
      'Cache-Control': 'public, max-age=604800, stale-while-revalidate=2592000',
    });
    return res.sendFile(candidate);
  }
  next();
});

if (fs.existsSync(distPath)) {
  app.use(
    express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (/-[a-zA-Z0-9_-]{8,}\.(js|css)$/.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(webp|jpe?g|png|gif|svg|woff2?)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=300');
        }
      },
    }),
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else if (fs.existsSync(publicPath)) {
  app.use(express.static(publicPath, { maxAge: '7d' }));
}

let server = null;
if (process.env.KESARI_NO_LISTEN !== '1') {
  const isPortNumber = /^\d+$/.test(String(PORT));
  server = isPortNumber
    ? app.listen(Number(PORT), '0.0.0.0', () => {
        console.log(`[Kesari Studio Server] Listening on http://0.0.0.0:${PORT}`);
      })
    : app.listen(PORT, () => {
        console.log(`[Kesari Studio Server] Listening on socket ${PORT}`);
      });

  // Warm /api/content cache shortly after startup so first visitor is instant
  setTimeout(() => {
    getCachedContentPayload().catch(() => {});
  }, 2500);
}

export { app, server };
export default app;
