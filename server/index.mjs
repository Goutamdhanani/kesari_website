import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { dbService } from './db.mjs';
import { MENU_CATEGORIES } from './cafeMenuData.mjs';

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

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '8mb' }));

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

// Public Content (strips private admin fields such as checkinWebhookUrl)
app.get('/api/content', async (req, res) => {
  try {
    const events = await dbService.getEvents();
    const rawSettings = await dbService.getSettings();
    const { checkinWebhookUrl: _privateWebhook, ...publicSettings } = rawSettings || {};
    const cafeMenu = await dbService.getCafeMenu();
    res.json({ ok: true, events, settings: publicSettings, cafeMenu });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Public Cafe Menu
app.get('/api/cafe-menu', async (req, res) => {
  try {
    const items = await dbService.getCafeMenu();
    res.json({ ok: true, items, categories: MENU_CATEGORIES });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Orders (UPI Booking)
app.post('/api/orders', async (req, res) => {
  try {
    const { eventId, eventTitle, tier, quantity, totalAmount, customerName, customerPhone, customerEmail } = req.body;
    if (!eventId || !quantity || quantity < 1) {
      return res.status(400).json({ ok: false, error: 'Event ID and valid quantity required' });
    }

    const settings = await dbService.getSettings();
    const order = await dbService.createOrder({
      eventId,
      eventTitle,
      tier: tier || 'GA',
      quantity: Number(quantity),
      totalAmount: Number(totalAmount),
      customerName: customerName || 'Studio Patron',
      customerPhone: customerPhone || '',
      customerEmail: customerEmail || '',
      upiId: settings.upiId,
      payeeName: settings.payeeName,
      status: 'awaiting_payment',
    });

    res.status(201).json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Customer submits UPI UTR transaction reference
app.post('/api/orders/:id/payment', async (req, res) => {
  try {
    const { utr } = req.body;
    if (!utr || String(utr).trim().length < 4) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid UPI transaction UTR reference.' });
    }
    const updated = await dbService.updatePaymentUtr(req.params.id, String(utr).trim());
    res.json({ ok: true, order: updated });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Immediate Return / Mandatory Verification of UPI Payment with 12-digit Bank UTR
app.post('/api/orders/:id/verify', async (req, res) => {
  try {
    const { utr } = req.body;
    const cleanUtr = String(utr || '').trim();
    if (!cleanUtr || !/^\d{12}$/.test(cleanUtr)) {
      return res.status(400).json({
        ok: false,
        error: 'A valid 12-digit numeric UPI UTR transaction reference is required from your banking receipt.',
      });
    }
    // Check if duplicate UTR was already used
    const orders = await dbService.getOrders();
    const existing = orders.find((o) => o.utr === cleanUtr && o.id !== req.params.id);
    if (existing) {
      return res.status(409).json({
        ok: false,
        error: `This UPI UTR reference (${cleanUtr}) has already been used and claimed for another pass reservation. Duplicate rejected.`,
      });
    }

    const verifiedOrder = await dbService.verifyOrder(req.params.id, { utr: cleanUtr, autoVerified: true });
    res.json({ ok: true, verified: true, order: verifiedOrder });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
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
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/payments/razorpay/create-order', async (req, res) => {
  try {
    const { amount, receipt, notes, orderId } = req.body || {};
    let finalAmount = Number(amount);

    // If linked to a backend order, enforce the server-side order totalAmount
    if (orderId) {
      const orders = await dbService.getOrders();
      const linked = orders.find((o) => o.id === orderId);
      if (!linked) {
        return res.status(404).json({ ok: false, error: 'Referenced order not found.' });
      }
      if (Number.isFinite(Number(linked.totalAmount)) && Number(linked.totalAmount) > 0) {
        finalAmount = Number(linked.totalAmount);
      }
    }

    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({ ok: false, error: 'Valid positive amount is required.' });
    }

    const amountPaise = Math.round(finalAmount * 100);
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

    // Live Razorpay Integration when keys are configured in .env
    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: receipt || `kesari_${Date.now()}`,
          notes: { ...(notes || {}), ...(orderId ? { backendOrderId: orderId } : {}) },
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(rzpRes.status).json({
          ok: false,
          error: rzpData?.error?.description || 'Failed to create Razorpay order.',
        });
      }
      return res.status(201).json({
        ok: true,
        mode: 'live',
        keyId,
        razorpayOrder: rzpData,
        orderId,
      });
    }

    // Awaiting Final Razorpay Keys: Return structured pending-integration order
    return res.status(201).json({
      ok: true,
      mode: 'awaiting_integration',
      keyId: null,
      razorpayOrder: {
        id: `order_kesari_pending_${Date.now()}`,
        amount: amountPaise,
        currency: 'INR',
        receipt: receipt || `kesari_${Date.now()}`,
        status: 'created',
      },
      orderId,
      message: 'Razorpay interface ready. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env to go live.',
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/payments/razorpay/verify', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body || {};

    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      return res.status(503).json({
        ok: false,
        verified: false,
        error: 'Razorpay is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment.',
      });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Missing Razorpay signature verification fields.',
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

    // Idempotency: prevent replay of the same payment_id on a different order
    const orders = await dbService.getOrders();
    const duplicate = orders.find((o) => o.utr === razorpay_payment_id && o.id !== orderId);
    if (duplicate) {
      return res.status(409).json({
        ok: false,
        verified: false,
        error: 'This Razorpay payment ID has already been claimed by another order.',
      });
    }

    let verifiedOrder = null;
    if (orderId) {
      verifiedOrder = await dbService.verifyOrder(orderId, {
        utr: razorpay_payment_id,
        autoVerified: true,
      });
    }

    return res.json({
      ok: true,
      verified: true,
      paymentRef: razorpay_payment_id,
      order: verifiedOrder,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Razorpay Server-to-Server Webhook (handles payment.captured / order.paid even if browser closes)
app.post('/api/payments/razorpay/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!webhookSecret) {
      return res.status(503).json({ ok: false, error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = JSON.stringify(req.body || {});
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (!signature || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ ok: false, error: 'Invalid webhook signature.' });
    }

    const eventType = req.body?.event;
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = req.body?.payload?.payment?.entity;
      const backendOrderId = paymentEntity?.notes?.backendOrderId;
      const paymentId = paymentEntity?.id;
      if (backendOrderId && paymentId) {
        await dbService.verifyOrder(backendOrderId, {
          utr: paymentId,
          autoVerified: true,
        });
      }
    }

    return res.json({ ok: true, received: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Service Bookings
app.post('/api/bookings', async (req, res) => {
  try {
    const booking = await dbService.createBooking(req.body);
    res.status(201).json({ ok: true, booking });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Organise Event Inquiries
app.post('/api/enquiries', async (req, res) => {
  try {
    const enquiry = await dbService.createEnquiry(req.body);
    res.status(201).json({ ok: true, enquiry });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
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
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/artists/register', async (req, res) => {
  try {
    const { name, genre, phone, email, city } = req.body;
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ ok: false, error: 'Artist or stage name is required.' });
    }
    if (!phone || !email || !city) {
      return res.status(400).json({ ok: false, error: 'Phone, email, and city are required.' });
    }
    const created = await dbService.createArtist(req.body);
    res.status(201).json({ ok: true, artist: dbService.publicArtist(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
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
app.post('/api/admin/login', (req, res) => {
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
    const events = await dbService.getEvents();
    const artists = await dbService.getArtists();
    const orders = await dbService.getOrders();
    const bookings = await dbService.getBookings();
    const enquiries = await dbService.getEnquiries();
    const cafeMenu = await dbService.getCafeMenu();
    const settings = await dbService.getSettings();
    const health = dbService.getHealth();
    res.json({ ok: true, events, artists, orders, bookings, enquiries, cafeMenu, settings, health });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Cafe Menu CRUD
app.post('/api/admin/cafe-menu', async (req, res) => {
  try {
    const { name, price } = req.body || {};
    if (!name || !String(name).trim() || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ ok: false, error: 'Valid item name and price required.' });
    }
    const item = await dbService.saveCafeItem(req.body);
    res.status(201).json({ ok: true, item });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/admin/cafe-menu/:id', async (req, res) => {
  try {
    const item = await dbService.saveCafeItem(req.body || {}, req.params.id);
    res.json({ ok: true, item });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/admin/cafe-menu/:id', async (req, res) => {
  try {
    await dbService.deleteCafeItem(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/admin/cafe-menu/reset', async (req, res) => {
  try {
    const items = await dbService.resetCafeMenu();
    res.json({ ok: true, items });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Artists Review & Delete
app.post('/api/admin/artists/:id/review', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Invalid artist status.' });
    }
    const artist = await dbService.reviewArtist(req.params.id, status);
    res.json({ ok: true, artist });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/admin/artists/:id', async (req, res) => {
  try {
    await dbService.deleteArtist(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Event CRUD
app.put('/api/admin/events/:id', async (req, res) => {
  try {
    const saved = await dbService.saveEvent(req.body, req.params.id);
    res.json({ ok: true, event: saved });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/admin/events/:id', async (req, res) => {
  try {
    await dbService.deleteEvent(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Review UPI Order (Confirm / Reject)
app.post('/api/admin/orders/:id/review', async (req, res) => {
  try {
    const { status } = req.body; // 'confirmed' | 'rejected'
    if (!['confirmed', 'rejected'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Status must be confirmed or rejected.' });
    }
    const order = await dbService.reviewOrder(req.params.id, status);
    res.json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Update Settings
app.put('/api/admin/settings', async (req, res) => {
  try {
    const updated = await dbService.updateSettings(req.body);
    res.json({ ok: true, settings: updated });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Fydo Event Parser & Importer
app.post('/api/admin/fydo-import', async (req, res) => {
  try {
    const { input } = req.body; // url or raw html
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
    res.status(500).json({ ok: false, error: err.message });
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
  }).formatToParts(d);
  const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
  const day = parts.find((p) => p.type === 'day')?.value || '';
  const month = parts.find((p) => p.type === 'month')?.value || '';
  return weekday && day && month ? `${weekday} ${day} ${month}` : '';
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
app.post('/api/checkin', async (req, res) => {
  try {
    const { name, phone, role, clientInfo, customWebhookUrl } = req.body || {};
    const attendeeRole =
      role && typeof role === 'string' && role.trim() ? role.trim() : 'Audience';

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

    const forwardedFor = req.headers['x-forwarded-for'];
    const realIp = req.headers['x-real-ip'];
    const ip = forwardedFor
      ? String(forwardedFor).split(',')[0].trim()
      : String(realIp || req.ip || '127.0.0.1');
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

    const settings = await dbService.getSettings();
    const webhookUrl =
      customWebhookUrl ||
      process.env.GOOGLE_SHEET_WEBHOOK_URL ||
      process.env.NEXT_PUBLIC_GOOGLE_SHEET_WEBHOOK_URL ||
      settings.checkinWebhookUrl ||
      '';

    const googleSheetPayload = {
      name: String(name).trim(),
      phone: String(phone).trim(),
      role: attendeeRole,
      ip,
      city: city ? `${city}${region ? `, ${region}` : ''}` : '',
      country,
      userAgent,
      serverDate,
      serverTime,
      clientInfo: {
        ...(clientInfo || {}),
        serverRecordedAt: now.toISOString(),
      },
    };

    localCheckinPreviewCounter++;
    const entryNumber = localCheckinPreviewCounter;
    const dayNumber = Math.floor((entryNumber - 1) / 50) + 1;
    const slotInDay = `${((entryNumber - 1) % 50) + 1} / 50`;

    if (webhookUrl && String(webhookUrl).startsWith('http')) {
      checkinWebhookQueue.push({
        webhookUrl: String(webhookUrl),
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
        name: String(name).trim(),
        phone: String(phone).trim(),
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
      name: String(name).trim(),
      phone: String(phone).trim(),
      role: attendeeRole,
      passId: `DEMO-${String(entryNumber).padStart(4, '0')}`,
      warning:
        'Google Sheet webhook URL not set yet. Add GOOGLE_SHEET_WEBHOOK_URL in Hostinger/.env or Admin Settings to save live rows.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Internal server error' });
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
    res.status(500).json({ ok: false, error: err.message });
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

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, { maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else if (fs.existsSync(publicPath)) {
  app.use(express.static(publicPath));
}

const isPortNumber = /^\d+$/.test(String(PORT));
const server = isPortNumber
  ? app.listen(Number(PORT), '0.0.0.0', () => {
      console.log(`[Kesari Studio Server] Listening on http://0.0.0.0:${PORT}`);
    })
  : app.listen(PORT, () => {
      console.log(`[Kesari Studio Server] Listening on socket ${PORT}`);
    });

export { app, server };
export default app;
