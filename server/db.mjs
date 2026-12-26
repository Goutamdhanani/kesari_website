import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { DEFAULT_CAFE_MENU } from './cafeMenuData.mjs';
import {
  DEFAULT_BLOG_POSTS,
  estimateReadingTimeMinutes,
  slugifyBlog,
} from './blogData.mjs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const LOCAL_DATA_FILE = path.join(DATA_DIR, 'kesari_local.json');

export const MAA_DA_LAADLA_OFFER_TIERS = [
  { id: 'solo', name: 'Solo Pass', price: 349, seatsPerUnit: 1, allIn: true, perks: '1 entry · All-in (no extra fee)' },
  { id: 'duo', name: 'Duo Pass (For Two)', price: 599, seatsPerUnit: 2, allIn: true, perks: '2 entries · Save ₹99 · All-in' },
  { id: 'squad', name: 'Squad Pass (For Four)', price: 999, seatsPerUnit: 4, allIn: true, perks: '4 entries · Best value · All-in' },
];

export const DEFAULT_SETTINGS = {
  name: 'Kesari - The Memory Studio',
  tagline: 'MUSIC | EVENTS | MEETUPS | MEMORIES',
  upiId: 'kesari.memory@okhdfcbank',
  payeeName: 'Kesari Memory Studio',
  email: 'Kesari.memory@gmail.com',
  phone: '+917760539955',
  address: 'Kesari – The Memory Studio, #33, 60 Feet Road, KHB Colony, 5th Block, Koramangala, Bengaluru, Karnataka 560095',
  whatsappUrl: 'https://wa.me/917760539955',
  checkinWebhookUrl: process.env.GOOGLE_SHEET_WEBHOOK_URL || '',
  qrTargets: {
    cafe: '/cafe',
    events: '/schedule',
    artists: '/artists/register',
    checkin: '/checkin',
    home: '/',
  },
};

export const DEFAULT_EVENTS = [
  {
    id: 'amour',
    title: 'AMOUR – A Yash Raj Films Instrumental Tribute',
    artistOrHost: 'Amour String Ensemble',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'plum',
    venue: 'Kesari - The Memory Studio, Koramangala, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Sun 1 Nov',
    timeLabel: '12:30',
    basePrice: 1800,
    capacity: 40,
    sold: 28,
    isLive: true,
    imageUrl: 'https://dpak4w7tblqv8.cloudfront.net/EVENTS/dcbc1dbf-772d-4abb-9027-6f512bd5ba34.jpeg',
    description: "Some melodies never grow old. Amour brings the magic of Yash Raj Films' iconic musical universe to life through a live instrumental tribute at Kesari - The Memory Studio, Bengaluru.",
    tiers: [
      { id: 'couple', name: 'Couple Entry Pass', price: 1800, perks: 'Entry for 2 guests to live instrumental tribute' },
      { id: 'vip-couple', name: 'VIP Front Row Couple Pass', price: 2500, perks: 'Stage-front seating for 2 + 2 artisanal coffees & commemorative score' }
    ]
  },
  {
    id: 'laadla',
    title: 'Maa Da Laadla by Parminder',
    artistOrHost: 'Amour String Quartet Live',
    category: 'music',
    lineup: 'comedy-show',
    dateBucket: 'tonight',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Sun 1 Nov',
    timeLabel: '18:00',
    basePrice: 349,
    capacity: 40,
    sold: 22,
    isLive: true,
    imageUrl: '/assets/events/ev_sukoon.jpg',
    description: 'A soulful and vibrant live rendition of classic and contemporary melodies featuring Amour String Quartet Live at Kesari - The Memory Studio.',
    tiers: [
      { id: 'standard', name: 'Acoustic Hall Pass', price: 349, perks: 'Entry to live acoustic hall session' }
    ]
  },
  {
    id: 'soundwaves',
    title: 'Sunset Acoustic & Open Mic',
    artistOrHost: 'Sarah Vaughan Trio',
    category: 'music',
    lineup: 'open-mic',
    dateBucket: 'tonight',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '17:00',
    basePrice: 950,
    capacity: 25,
    sold: 18,
    isLive: true,
    imageUrl: '/assets/events/ev_openmic.jpg',
    description: 'Intimate acoustic guitar, candlelit wooden stage, and craft beverages under warm studio lights at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Open Mic Audience Pass', price: 950, perks: 'Studio lounge seating & welcome drink' },
      { id: 'vip', name: 'Performer + Table Pass', price: 1950, perks: 'Guaranteed 10-min mic performance slot + audio recording of set' }
    ]
  },
  {
    id: 'rock',
    title: 'Rock Legends Reunion',
    artistOrHost: 'The Velvet Echoes',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'tonight',
    theme: 'plum',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '19:00',
    basePrice: 1499,
    capacity: 60,
    sold: 52,
    isLive: true,
    imageUrl: '/assets/events/ev_rock.jpg',
    description: 'An electrifying night celebrating iconic guitar riffs, drum jams, and legendary rock anthems performed live at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'General Studio Pass', price: 1499, perks: 'Entry to live studio hall & acoustic lounge' },
      { id: 'vip', name: 'VIP Front Row Pass', price: 2999, perks: 'Front row seating, meet the band & welcome beverage' },
      { id: 'all', name: 'All-Access Backstage Pass', price: 5499, perks: 'Artist green room access, soundcheck invite, free studio jam hour' }
    ]
  },
  {
    id: 'jazz',
    title: 'Jazz & Blues Evening',
    artistOrHost: 'Miles Quartet',
    category: 'music',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'indigo',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Fri 30 Oct',
    timeLabel: '18:30',
    basePrice: 1250,
    capacity: 20,
    sold: 16,
    isLive: true,
    imageUrl: '/assets/events/ev_jazz.jpg',
    description: 'Immerse yourself in smooth saxophone melodies, soulful electric blues, and world-class live improvisation at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Studio Entry Pass', price: 1250, perks: 'Open seating in acoustic lounge' },
      { id: 'vip', name: 'Reserved Table Seating', price: 2450, perks: 'Reserved cafe table, complimentary artisanal coffee' },
      { id: 'all', name: 'VIP Studio Patron', price: 4250, perks: 'Front table, artist meet & greet, exclusive live vinyl recording' }
    ]
  },
  {
    id: 'hiphop',
    title: 'Hip Hop & Cypher Showcase',
    artistOrHost: 'Apex Rhymes & DJ Cipher',
    category: 'culture',
    lineup: 'open-mic',
    dateBucket: 'week',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Sat 14 Nov',
    timeLabel: '20:00',
    basePrice: 1350,
    capacity: 60,
    sold: 41,
    isLive: true,
    imageUrl: '/assets/concert_crowd.jpg',
    description: 'Freestyle cyphers, chart-topping lyricists, and high-energy 808 beats live on mic at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Cypher Entry', price: 1350, perks: 'Standing room & cypher floor' },
      { id: 'vip', name: 'VIP Mosh & Front Row', price: 2750, perks: 'Floor access right next to speakers & wireless mic cypher slot' },
      { id: 'all', name: 'Artist Backstage Circle', price: 4800, perks: 'Green room pass, open mic battle priority' }
    ]
  },
  {
    id: 'electronic',
    title: 'Modular Synth & Ambient Night',
    artistOrHost: 'Klangwelt Collective',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'NYE 31 Dec',
    timeLabel: '21:00',
    basePrice: 1850,
    capacity: 50,
    sold: 44,
    isLive: true,
    imageUrl: '/assets/fluid_art.jpg',
    description: 'An intimate 360-degree audio immersion with live analog modular synths, ambient light projections, and deep bass at Kesari Studio, Bangalore.',
    tiers: [
      { id: 'ga', name: 'Studio Entry Pass', price: 1850, perks: 'Full audio visual access' },
      { id: 'vip', name: 'VIP Acoustic Lounge Seat', price: 3600, perks: 'Front row studio seating, priority beverage service' },
      { id: 'all', name: 'All-Night Studio VIP', price: 6200, perks: 'All-night access, sound engineer session invite' }
    ]
  },
  {
    id: 'standup-comedy',
    title: 'Stand-Up Comedy & Storytelling Night',
    artistOrHost: 'Bangalore Comedy Collective Live',
    category: 'culture',
    lineup: 'open-mic',
    dateBucket: 'tonight',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '20:30',
    basePrice: 499,
    capacity: 50,
    sold: 38,
    isLive: true,
    imageUrl: '/assets/events/ev_comedy_kesari.jpg',
    description: 'Non-stop laughter, sharp observational humor, and hilarious storytelling live on the Kesari stage in Koramangala.',
    tiers: [
      { id: 'standard', name: 'Comedy Pass', price: 499, perks: 'Entry + front seating' }
    ]
  },
  {
    id: 'dance-workshop',
    title: 'Contemporary Dance Practice & Masterclass',
    artistOrHost: 'Rhythm Movement Crew',
    category: 'culture',
    lineup: 'workshops',
    dateBucket: 'week',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Bangalore',
    city: 'Bangalore',
    dateLabel: 'Sun 8 Nov',
    timeLabel: '11:00',
    basePrice: 799,
    capacity: 30,
    sold: 19,
    isLive: true,
    imageUrl: '/assets/events/ev_dance_kesari.jpg',
    description: 'Choreography, body isolations, and synchronized dance movement on our professional sprung wood floor at Kesari.',
    tiers: [
      { id: 'workshop', name: 'Workshop Pass', price: 799, perks: '2-hour masterclass + video footage' }
    ]
  }
];

export const TIER_MULTIPLIERS = {
  GA: 1,
  VIP: 1.65,
  Backstage: 2.4,
};

export const SERVICE_CATALOG = [
  { id: 'yamaha-dbr', kind: 'gear', name: 'Yamaha DBR Speaker', rate: 2500 },
  { id: 'press-on-tower', kind: 'gear', name: 'Press On Tower Speaker', rate: 3000 },
  { id: 'mixer-6ch', kind: 'gear', name: 'Mixer 6 Channel', rate: 1000 },
  { id: 'mixer-12ch', kind: 'gear', name: 'Mixer 12 Channel', rate: 2000 },
  { id: 'cordless-mic-set', kind: 'gear', name: 'Cordless Mic Set of 2', rate: 750 },
  { id: 'shure-wire-mic', kind: 'gear', name: 'Shure Wire Mic', rate: 400 },
  { id: 'mic-sm-58', kind: 'gear', name: 'Mic SM 58', rate: 500 },
  { id: 'mic-stand', kind: 'gear', name: 'Mic Stand', rate: 300 },
  { id: 'small-mic-stand', kind: 'gear', name: 'Small Mic Stand', rate: 200 },
  { id: 'guitar-stand', kind: 'gear', name: 'Guitar Stand', rate: 150 },
  { id: 'xlr-cable', kind: 'gear', name: 'XLR Cable', rate: 300 },
  { id: 'jack-to-jack', kind: 'gear', name: 'Jack to Jack Cable', rate: 250 },
  { id: 'sound-engineer', kind: 'gear', name: 'Sound Engineer', rate: 1500 },
  { id: 'mem-everyday', kind: 'membership', name: 'The Everyday', rate: 3000 },
  { id: 'mem-ritual', kind: 'membership', name: 'The Ritual', rate: 5000 },
  { id: 'mem-circle', kind: 'membership', name: 'The Circle VIP', rate: 7000 },
  { id: 'space-grove', kind: 'space', name: 'Grove Hall', rate: 1000 },
  { id: 'space-joy', kind: 'space', name: 'Joy Hall', rate: 1500 },
  { id: 'space-buyout', kind: 'space', name: 'Full Kesari Studio – Private Buyout', rate: 5000 },
  { id: 'space-cafe', kind: 'space', name: 'Café Area', rate: 2000 },
];

export function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isGoogleDriveUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'drive.google.com' || host === 'drive.usercontent.google.com';
  } catch {
    return false;
  }
}

export function generateServerCode(prefix, byteLen = 4) {
  return `${prefix}-${crypto.randomBytes(byteLen).toString('hex').toUpperCase()}`;
}

class DatabaseService {
  constructor() {
    this.mongoClient = null;
    this.mongoDb = null;
    this.isUsingMongo = false;
    this.localData = null;
    this.initPromise = this.init();
  }

  async ensureReady() {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  loadLocalFile() {
    try {
      if (fs.existsSync(LOCAL_DATA_FILE)) {
        const raw = fs.readFileSync(LOCAL_DATA_FILE, 'utf8');
        return JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[DB] Failed reading local cache, re-initializing defaults.', err.message);
    }
    return {
      events: [],
      artists: [],
      orders: [],
      cafeOrders: [],
      bookings: [],
      enquiries: [],
      blogPosts: DEFAULT_BLOG_POSTS,
      cafeMenu: DEFAULT_CAFE_MENU,
      settings: DEFAULT_SETTINGS,
    };
  }

  saveLocalFile() {
    try {
      fs.mkdirSync(path.dirname(LOCAL_DATA_FILE), { recursive: true });
      fs.writeFileSync(LOCAL_DATA_FILE, JSON.stringify(this.localData, null, 2), 'utf8');
    } catch (err) {
      console.error('[DB] Error writing local store file:', err.message);
    }
  }

  async init() {
    this.localData = this.loadLocalFile();
    if (!Array.isArray(this.localData.blogPosts)) {
      this.localData.blogPosts = DEFAULT_BLOG_POSTS.map((p) => ({ ...p }));
      this.saveLocalFile();
    }
    const uri = process.env.MONGODB_URI;
    this.lastMongoError = null;

    if (uri && uri.trim() !== '') {
      try {
        console.log('[DB] Connecting to MongoDB Atlas...');
        this.mongoClient = new MongoClient(uri.trim(), {
          serverSelectionTimeoutMS: 12000,
          family: 4,
        });
        await this.mongoClient.connect();
        const dbName = (process.env.MONGODB_DB_NAME || 'kesari_studio').trim();
        this.mongoDb = this.mongoClient.db(dbName);
        this.isUsingMongo = true;
        this.lastMongoError = null;
        console.log(`[DB] Connected successfully to MongoDB Atlas (${dbName})!`);

        const existingSettings = await this.mongoDb.collection('settings').findOne({ _id: 'main' });
        if (!existingSettings) {
          await this.mongoDb.collection('settings').insertOne({ ...DEFAULT_SETTINGS, _id: 'main' });
        }
        const cafeCount = await this.mongoDb.collection('cafe_menu').countDocuments();
        if (cafeCount === 0) {
          await this.mongoDb.collection('cafe_menu').insertMany(DEFAULT_CAFE_MENU);
        }
        const blogCount = await this.mongoDb.collection('blog_posts').countDocuments();
        const seededDoc = await this.mongoDb.collection('settings').findOne({ _id: 'blog_seeded' });
        if (blogCount === 0 && !seededDoc) {
          await this.mongoDb.collection('blog_posts').insertMany(
            DEFAULT_BLOG_POSTS.map((p) => ({ ...p }))
          );
          await this.mongoDb.collection('settings').updateOne(
            { _id: 'blog_seeded' },
            { $set: { seededAt: new Date().toISOString() } },
            { upsert: true }
          );
        }
      } catch (err) {
        this.lastMongoError = String(err.message || 'Unknown MongoDB connection error');
        console.warn('[DB] MongoDB Atlas connection warning:', this.lastMongoError);
        console.warn('[DB] Running on resilient local persistence engine until Atlas URI connects.');
        this.isUsingMongo = false;
      }
    } else {
      console.log('[DB] No MONGODB_URI found in environment. Using local JSON store.');
      console.log('[DB] (To connect MongoDB Atlas, set MONGODB_URI="mongodb+srv://..." in .env)');
    }
  }

  getHealth() {
    return {
      status: 'ok',
      engine: this.isUsingMongo ? 'MongoDB Atlas' : 'Local Persistent Engine',
      uriConfigured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
      connected: this.isUsingMongo,
      database: this.isUsingMongo ? (process.env.MONGODB_DB_NAME || 'kesari_studio').trim() : 'kesari_local.json',
    };
  }

  // --- EVENTS ---
  normalizeEventImage(evt) {
    if (!evt || typeof evt.image !== 'string') return evt;
    const normalized = evt.image.replace(
      /^https?:\/\/fydoprod\.s3\.ap-south-1\.amazonaws\.com\//i,
      'https://dpak4w7tblqv8.cloudfront.net/'
    );
    return normalized === evt.image ? evt : { ...evt, image: normalized };
  }

  async getEvents() {
    await this.ensureReady();
    if (this.isUsingMongo) {
      try {
        const items = await this.mongoDb.collection('events').find({}).toArray();
        if (items.length > 0) {
          return items.map(({ _id, ...rest }) => this.normalizeEventImage({ id: _id.toString(), ...rest }));
        }
      } catch (err) {
        console.warn('[DB] getEvents Mongo fallback:', err.message);
      }
    }
    const local = this.localData.events || [];
    if (local.length > 0) {
      return local.map((e) => this.normalizeEventImage(e));
    }
    return DEFAULT_EVENTS.map((e) => this.normalizeEventImage({ ...e }));
  }

  async getEventById(eventId) {
    await this.ensureReady();
    const cleanId = String(eventId || '').trim();
    if (!cleanId) return null;
    if (this.isUsingMongo) {
      const item = await this.mongoDb.collection('events').findOne({ id: cleanId });
      if (item) {
        const { _id, ...rest } = item;
        return this.normalizeEventImage({ id: _id.toString(), ...rest });
      }
    } else {
      const item = (this.localData.events || []).find((e) => e.id === cleanId);
      if (item) return this.normalizeEventImage(item);
    }
    const fallback = DEFAULT_EVENTS.find((e) => e.id === cleanId);
    return fallback ? this.normalizeEventImage({ ...fallback }) : null;
  }

  async reserveEventSeats(eventId, quantity) {
    const cleanId = String(eventId || '').trim();
    if (!cleanId || !Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, reason: 'invalid' };
    }

    if (this.isUsingMongo) {
      const col = this.mongoDb.collection('events');
      let existing = await col.findOne({ id: cleanId });
      if (!existing) {
        const fallback = DEFAULT_EVENTS.find((e) => e.id === cleanId);
        if (!fallback) return { ok: false, reason: 'not_found' };
        try {
          await col.insertOne({ ...fallback, updatedAt: new Date().toISOString() });
        } catch (err) {
          if (err?.code !== 11000) throw err;
        }
        existing = await col.findOne({ id: cleanId });
      }

      const updated = await col.findOneAndUpdate(
        {
          id: cleanId,
          $expr: {
            $lte: [
              { $add: [{ $ifNull: ['$sold', 0] }, quantity] },
              { $ifNull: ['$capacity', 0] },
            ],
          },
        },
        { $inc: { sold: quantity }, $set: { updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      if (!updated) {
        return { ok: false, reason: 'capacity_exceeded' };
      }
      const { _id, ...rest } = updated;
      return { ok: true, event: this.normalizeEventImage(rest) };
    }

    if (!Array.isArray(this.localData.events)) {
      this.localData.events = [];
    }
    let idx = this.localData.events.findIndex((e) => e.id === cleanId);
    if (idx < 0) {
      const fallback = DEFAULT_EVENTS.find((e) => e.id === cleanId);
      if (!fallback) return { ok: false, reason: 'not_found' };
      this.localData.events.unshift(JSON.parse(JSON.stringify(fallback)));
      idx = 0;
    }
    const target = this.localData.events[idx];
    const currentSold = Number(target.sold) || 0;
    const capacity = Number(target.capacity) || 0;
    if (currentSold + quantity > capacity) {
      return { ok: false, reason: 'capacity_exceeded' };
    }
    target.sold = currentSold + quantity;
    target.updatedAt = new Date().toISOString();
    this.saveLocalFile();
    return { ok: true, event: this.normalizeEventImage(target) };
  }

  async releaseEventSeats(eventId, quantity) {
    const cleanId = String(eventId || '').trim();
    const qty = Number(quantity);
    if (!cleanId || !Number.isInteger(qty) || qty < 1) {
      return { ok: false, reason: 'invalid' };
    }

    if (this.isUsingMongo) {
      const col = this.mongoDb.collection('events');
      const updated = await col.findOneAndUpdate(
        { id: cleanId },
        [
          {
            $set: {
              sold: {
                $max: [0, { $subtract: [{ $ifNull: ['$sold', 0] }, qty] }],
              },
              updatedAt: new Date().toISOString(),
            },
          },
        ],
        { returnDocument: 'after' }
      );
      if (!updated) return { ok: false, reason: 'not_found' };
      const { _id, ...rest } = updated;
      return { ok: true, event: this.normalizeEventImage(rest) };
    }

    const idx = (this.localData.events || []).findIndex((e) => e.id === cleanId);
    if (idx < 0) return { ok: false, reason: 'not_found' };
    const target = this.localData.events[idx];
    target.sold = Math.max(0, (Number(target.sold) || 0) - qty);
    target.updatedAt = new Date().toISOString();
    this.saveLocalFile();
    return { ok: true, event: this.normalizeEventImage(target) };
  }

  async saveEvent(eventData, eventId) {
    const { _id, ...cleanInput } = eventData || {};
    const id = eventId || cleanInput.id || `evt-${Date.now()}`;
    const payload = this.normalizeEventImage({ ...cleanInput, id, updatedAt: new Date().toISOString() });

    const unsetFields = {};
    if (typeof cleanInput.title === 'string') {
      if (!Array.isArray(cleanInput.shows) || cleanInput.shows.length === 0) {
        delete payload.shows;
        unsetFields.shows = '';
      }
      if (!Array.isArray(cleanInput.tiers) || cleanInput.tiers.length === 0) {
        delete payload.tiers;
        unsetFields.tiers = '';
      }
      if (!cleanInput.isRecurring) {
        payload.isRecurring = false;
        delete payload.recurrenceRule;
        unsetFields.recurrenceRule = '';
      }
      if (!cleanInput.badge) {
        delete payload.badge;
        unsetFields.badge = '';
      }
    }

    if (this.isUsingMongo) {
      const updateDoc = { $set: payload };
      if (Object.keys(unsetFields).length > 0) {
        updateDoc.$unset = unsetFields;
      }
      await this.mongoDb.collection('events').updateOne(
        { id },
        updateDoc,
        { upsert: true }
      );
      return payload;
    }

    const idx = (this.localData.events || []).findIndex(e => e.id === id);
    if (idx >= 0) {
      const merged = { ...this.localData.events[idx], ...payload };
      for (const k of Object.keys(unsetFields)) {
        delete merged[k];
      }
      this.localData.events[idx] = merged;
    } else {
      this.localData.events.unshift(payload);
    }
    this.saveLocalFile();
    return payload;
  }

  async deleteEvent(eventId) {
    if (this.isUsingMongo) {
      await this.mongoDb.collection('events').deleteOne({ id: eventId });
      return { ok: true };
    }
    this.localData.events = (this.localData.events || []).filter(e => e.id !== eventId);
    this.saveLocalFile();
    return { ok: true };
  }

  // --- ORDERS / UPI BOOKINGS ---
  async getOrders() {
    if (this.isUsingMongo) {
      const orders = await this.mongoDb.collection('orders').find({}).sort({ createdAt: -1 }).toArray();
      return orders.map(({ _id, ...rest }) => rest);
    }
    return this.localData.orders || [];
  }

  async getOrderById(orderId) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    if (this.isUsingMongo) {
      const order = await this.mongoDb.collection('orders').findOne({ id: cleanId });
      if (!order) return null;
      const { _id, ...clean } = order;
      return clean;
    }
    return (this.localData.orders || []).find((o) => o.id === cleanId) || null;
  }

  async getOrderByIdempotencyKey(idempotencyKey, eventId = '') {
    const cleanKey = String(idempotencyKey || '').trim();
    if (!cleanKey) return null;
    const cleanEventId = String(eventId || '').trim();
    if (this.isUsingMongo) {
      const query = { idempotencyKey: cleanKey };
      if (cleanEventId) query.eventId = cleanEventId;
      const order = await this.mongoDb.collection('orders').findOne(query, { sort: { createdAt: -1 } });
      if (!order) return null;
      const { _id, ...clean } = order;
      return clean;
    }
    return (
      (this.localData.orders || []).find(
        (o) => o.idempotencyKey === cleanKey && (!cleanEventId || o.eventId === cleanEventId)
      ) || null
    );
  }

  async createOrder(orderData) {
    const cleanKey = String(orderData.idempotencyKey || '').trim();
    if (cleanKey) {
      const existing = await this.getOrderByIdempotencyKey(cleanKey, orderData.eventId);
      if (existing && existing.status !== 'abandoned' && existing.status !== 'expired' && existing.status !== 'rejected') {
        return existing;
      }
    }

    const orderId = generateServerCode('ORD', 6);
    const reference = generateServerCode('KSR', 4);
    const nowIso = new Date().toISOString();
    const record = {
      id: orderId,
      reference,
      ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
      eventId: String(orderData.eventId || ''),
      eventTitle: String(orderData.eventTitle || ''),
      tier: String(orderData.tier || 'GA'),
      quantity: Number(orderData.quantity),
      seatsCount: Number(orderData.seatsCount || orderData.quantity || 1),
      unitPrice: Number(orderData.unitPrice),
      studioFee: Number(orderData.studioFee || 0),
      allIn: Boolean(orderData.allIn),
      totalAmount: Number(orderData.totalAmount),
      currency: String(orderData.currency || 'INR'),
      customerName: String(orderData.customerName || 'Studio Patron'),
      customerPhone: String(orderData.customerPhone || ''),
      customerEmail: String(orderData.customerEmail || ''),
      upiId: String(orderData.upiId || ''),
      payeeName: String(orderData.payeeName || ''),
      ...(orderData.tracking ? { tracking: orderData.tracking } : {}),
      ...(orderData.clientIp ? { clientIp: String(orderData.clientIp).slice(0, 64) } : {}),
      seatsReserved: orderData.seatsReserved !== false,
      seatsReleased: false,
      ...(orderData.expiresAt ? { expiresAt: orderData.expiresAt } : {}),
      status: 'awaiting_payment',
      checkedIn: false,
      createdAt: nowIso,
    };

    if (this.isUsingMongo) {
      await this.mongoDb.collection('orders').insertOne({ ...record });
    } else {
      if (!Array.isArray(this.localData.orders)) {
        this.localData.orders = [];
      }
      this.localData.orders.unshift(record);
      this.saveLocalFile();
    }
    return record;
  }

  async releaseOrderSeats(orderId, reason = 'abandoned') {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    const nextStatus = reason === 'expired' ? 'expired' : 'abandoned';
    const releasedAt = new Date().toISOString();

    if (this.isUsingMongo) {
      const col = this.mongoDb.collection('orders');
      const prev = await col.findOneAndUpdate(
        {
          id: cleanId,
          status: 'awaiting_payment',
          seatsReleased: { $ne: true },
        },
        {
          $set: {
            status: nextStatus,
            seatsReleased: true,
            releasedAt,
            updatedAt: releasedAt,
          },
        },
        { returnDocument: 'after' }
      );
      if (!prev) {
        return await this.getOrderById(cleanId);
      }
      if (prev.seatsReserved !== false && prev.eventId && (prev.seatsCount || prev.quantity)) {
        await this.releaseEventSeats(prev.eventId, Number(prev.seatsCount || prev.quantity));
      }
      const { _id, ...clean } = prev;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    if (order.status !== 'awaiting_payment' || order.seatsReleased === true) {
      return order;
    }
    order.status = nextStatus;
    order.seatsReleased = true;
    order.releasedAt = releasedAt;
    order.updatedAt = releasedAt;
    this.saveLocalFile();
    if (order.seatsReserved !== false && order.eventId && (order.seatsCount || order.quantity)) {
      await this.releaseEventSeats(order.eventId, Number(order.seatsCount || order.quantity));
    }
    return order;
  }

  async markOrderPendingVerification(orderId, { razorpayPaymentId = '', razorpayOrderId = '', reason = '' } = {}) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    const nowIso = new Date().toISOString();
    const patch = {
      status: 'pending_verification',
      paymentStatus: 'pending',
      ...(razorpayPaymentId ? { razorpayPaymentId: String(razorpayPaymentId).trim() } : {}),
      ...(razorpayOrderId ? { razorpayOrderId: String(razorpayOrderId).trim() } : {}),
      ...(reason ? { lastVerificationError: String(reason).slice(0, 300) } : {}),
      updatedAt: nowIso,
    };

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: cleanId, paymentStatus: { $ne: 'captured' } },
        { $set: patch },
        { returnDocument: 'after' }
      );
      if (!res) return await this.getOrderById(cleanId);
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    if (order.paymentStatus === 'captured') return order;
    Object.assign(order, patch);
    this.saveLocalFile();
    return order;
  }

  async releaseExpiredSeatReservations() {
    const nowIso = new Date().toISOString();
    let releasedCount = 0;
    if (this.isUsingMongo) {
      const expired = await this.mongoDb
        .collection('orders')
        .find({
          status: 'awaiting_payment',
          seatsReleased: { $ne: true },
          expiresAt: { $lte: nowIso },
        })
        .limit(50)
        .toArray();
      for (const order of expired) {
        const res = await this.releaseOrderSeats(order.id, 'expired');
        if (res?.seatsReleased) releasedCount += 1;
      }
      return releasedCount;
    }

    const expired = (this.localData.orders || []).filter(
      (o) =>
        o.status === 'awaiting_payment' &&
        o.seatsReleased !== true &&
        o.expiresAt &&
        o.expiresAt <= nowIso
    );
    for (const order of expired) {
      const res = await this.releaseOrderSeats(order.id, 'expired');
      if (res?.seatsReleased) releasedCount += 1;
    }
    return releasedCount;
  }

  async countActiveHeldSeats({ clientIp = '', visitorId = '' } = {}) {
    const cleanIp = String(clientIp || '').trim();
    const cleanVisitor = String(visitorId || '').trim();
    if (!cleanIp && !cleanVisitor) return 0;
    const nowIso = new Date().toISOString();

    if (this.isUsingMongo) {
      const orClauses = [];
      if (cleanVisitor) orClauses.push({ 'tracking.visitorId': cleanVisitor });
      if (cleanIp) orClauses.push({ clientIp: cleanIp });
      const active = await this.mongoDb
        .collection('orders')
        .find({
          status: 'awaiting_payment',
          seatsReleased: { $ne: true },
          $and: [
            { $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: nowIso } }] },
            { $or: orClauses },
          ],
        })
        .toArray();
      return active.reduce((sum, o) => sum + Number(o.seatsCount || o.quantity || 1), 0);
    }

    return (this.localData.orders || []).reduce((sum, o) => {
      if (o.status !== 'awaiting_payment' || o.seatsReleased === true) return sum;
      if (o.expiresAt && o.expiresAt <= nowIso) return sum;
      const matchesVisitor = Boolean(cleanVisitor && o.tracking?.visitorId === cleanVisitor);
      const matchesIp = Boolean(cleanIp && o.clientIp === cleanIp);
      if (!matchesVisitor && !matchesIp) return sum;
      return sum + Number(o.seatsCount || o.quantity || 1);
    }, 0);
  }

  async isRazorpayPaymentIdUsedByOtherOrder(paymentId, excludeOrderId = '') {
    const cleanPaymentId = String(paymentId || '').trim();
    const cleanExcludeId = String(excludeOrderId || '').trim();
    if (!cleanPaymentId) return false;

    if (this.isUsingMongo) {
      const ticketMatch = await this.mongoDb.collection('orders').findOne({
        razorpayPaymentId: cleanPaymentId,
        ...(cleanExcludeId ? { id: { $ne: cleanExcludeId } } : {}),
      });
      if (ticketMatch) return true;
      const cafeMatch = await this.mongoDb.collection('cafe_orders').findOne({
        razorpayPaymentId: cleanPaymentId,
        ...(cleanExcludeId ? { id: { $ne: cleanExcludeId } } : {}),
      });
      return Boolean(cafeMatch);
    }

    const ticketUsed = (this.localData.orders || []).some(
      (o) => o.razorpayPaymentId === cleanPaymentId && o.id !== cleanExcludeId
    );
    if (ticketUsed) return true;
    return (this.localData.cafeOrders || []).some(
      (o) => o.razorpayPaymentId === cleanPaymentId && o.id !== cleanExcludeId
    );
  }

  async confirmRazorpayCapture(order, payment = {}, testMode = false) {
    const cleanId = String(order?.id || '').trim();
    if (!cleanId) return { order: null, firstCapture: false };
    const nowIso = new Date().toISOString();
    const paymentId = String(payment.id || order.razorpayPaymentId || '').trim();
    const razorpayOrderId = String(payment.order_id || order.razorpayOrderId || '').trim();
    if (paymentId && (await this.isRazorpayPaymentIdUsedByOtherOrder(paymentId, cleanId))) {
      const err = new Error('This Razorpay payment ID has already been claimed by another order.');
      err.statusCode = 409;
      throw err;
    }
    const capturedAmountPaise = Number(payment.amount || Math.round((Number(order.totalAmount) || 0) * 100));
    const currency = String(payment.currency || order.currency || 'INR').toUpperCase();
    const passCode = order.passCode || generateServerCode('KSR-PASS', 4);
    const metaEventId = order.metaPurchase?.eventId || `kesari-purchase-${cleanId}`;

    if (this.isUsingMongo) {
      const col = this.mongoDb.collection('orders');
      const existing = await col.findOne({ id: cleanId });
      if (!existing) return { order: null, firstCapture: false };
      if (existing.status === 'confirmed' && existing.paymentStatus === 'captured') {
        const { _id, ...clean } = existing;
        return { order: clean, firstCapture: false };
      }

      const wasReleased = existing.seatsReleased === true;
      const patch = {
        status: 'confirmed',
        autoVerified: true,
        paymentStatus: 'captured',
        ...(paymentId ? { razorpayPaymentId: paymentId, utr: paymentId } : {}),
        ...(razorpayOrderId ? { razorpayOrderId } : {}),
        capturedAmountPaise,
        currency,
        verifiedAt: existing.verifiedAt || nowIso,
        updatedAt: nowIso,
        passCode,
        seatsReleased: false,
        metaPurchase: existing.metaPurchase || {
          eventName: 'Purchase',
          eventId: metaEventId,
          status: 'pending',
          attempts: 0,
          testMode: Boolean(testMode),
        },
      };

      const res = await col.findOneAndUpdate(
        { id: cleanId, paymentStatus: { $ne: 'captured' } },
        { $set: patch },
        { returnDocument: 'after' }
      );
      if (!res) {
        const latest = await this.getOrderById(cleanId);
        return { order: latest, firstCapture: false };
      }
      if (wasReleased && existing.eventId && (existing.seatsCount || existing.quantity)) {
        const seatsNeeded = Number(existing.seatsCount || existing.quantity);
        const rereserve = await this.reserveEventSeats(existing.eventId, seatsNeeded).catch(() => ({ ok: false, reason: 'error' }));
        if (!rereserve?.ok) {
          const oversoldPatch = {
            oversoldAfterRelease: true,
            seatsReserved: false,
            seatsReallocationNeeded: true,
            updatedAt: new Date().toISOString(),
          };
          await col.updateOne({ id: cleanId }, { $set: oversoldPatch });
          Object.assign(res, oversoldPatch);
        } else {
          await col.updateOne({ id: cleanId }, { $set: { seatsReserved: true } });
          res.seatsReserved = true;
        }
      }
      const { _id, ...clean } = res;
      return { order: clean, firstCapture: true };
    }

    const target = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!target) return { order: null, firstCapture: false };
    if (target.status === 'confirmed' && target.paymentStatus === 'captured') {
      return { order: target, firstCapture: false };
    }
    const wasReleased = target.seatsReleased === true;
    Object.assign(target, {
      status: 'confirmed',
      autoVerified: true,
      paymentStatus: 'captured',
      ...(paymentId ? { razorpayPaymentId: paymentId, utr: paymentId } : {}),
      ...(razorpayOrderId ? { razorpayOrderId } : {}),
      capturedAmountPaise,
      currency,
      verifiedAt: target.verifiedAt || nowIso,
      updatedAt: nowIso,
      passCode: target.passCode || passCode,
      seatsReleased: false,
      metaPurchase: target.metaPurchase || {
        eventName: 'Purchase',
        eventId: metaEventId,
        status: 'pending',
        attempts: 0,
        testMode: Boolean(testMode),
      },
    });
    if (wasReleased && target.eventId && (target.seatsCount || target.quantity)) {
      const seatsNeeded = Number(target.seatsCount || target.quantity);
      const rereserve = await this.reserveEventSeats(target.eventId, seatsNeeded).catch(() => ({ ok: false, reason: 'error' }));
      if (!rereserve?.ok) {
        target.oversoldAfterRelease = true;
        target.seatsReserved = false;
        target.seatsReallocationNeeded = true;
      } else {
        target.seatsReserved = true;
      }
    }
    this.saveLocalFile();
    return { order: target, firstCapture: true };
  }

  async getCapturedTicketOrders(sinceIso = '') {
    if (this.isUsingMongo) {
      const query = {
        status: 'confirmed',
        $or: [{ paymentStatus: 'captured' }, { autoVerified: true }],
      };
      if (sinceIso) {
        query.createdAt = { $gte: sinceIso };
      }
      const list = await this.mongoDb.collection('orders').find(query).sort({ createdAt: -1 }).toArray();
      return list.map(({ _id, ...rest }) => rest);
    }
    return (this.localData.orders || []).filter((o) => {
      const isCaptured = o.status === 'confirmed' && (o.paymentStatus === 'captured' || o.autoVerified === true);
      if (!isCaptured) return false;
      if (sinceIso && String(o.createdAt || '') < sinceIso) return false;
      return true;
    });
  }

  async claimMetaPurchase(testMode = false) {
    const nowIso = new Date().toISOString();
    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        {
          status: 'confirmed',
          $or: [{ paymentStatus: 'captured' }, { autoVerified: true }],
          'metaPurchase.status': { $in: ['pending', 'failed'] },
          'metaPurchase.attempts': { $lt: 5 },
          ...(testMode ? {} : { 'metaPurchase.testMode': { $ne: true } }),
        },
        {
          $set: { 'metaPurchase.status': 'sending', 'metaPurchase.lastAttemptAt': nowIso },
          $inc: { 'metaPurchase.attempts': 1 },
        },
        { returnDocument: 'after', sort: { createdAt: 1 } }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find(
      (o) =>
        o.status === 'confirmed' &&
        (o.paymentStatus === 'captured' || o.autoVerified === true) &&
        ['pending', 'failed'].includes(o.metaPurchase?.status) &&
        (Number(o.metaPurchase?.attempts) || 0) < 5 &&
        (testMode || o.metaPurchase?.testMode !== true)
    );
    if (!order) return null;
    order.metaPurchase.status = 'sending';
    order.metaPurchase.lastAttemptAt = nowIso;
    order.metaPurchase.attempts = (Number(order.metaPurchase.attempts) || 0) + 1;
    this.saveLocalFile();
    return order;
  }

  async finishMetaPurchase(order, patch = {}) {
    const cleanId = String(order?.id || '').trim();
    if (!cleanId) return null;
    const state = patch.metaPurchaseState || patch.status;
    const mappedStatus =
      state === 'tested' || state === 'sent'
        ? 'sent'
        : state === 'retry' || state === 'failed'
          ? 'failed'
          : state === 'skipped'
            ? 'skipped'
            : order.metaPurchase?.status || 'pending';
    const merged = {
      ...(order.metaPurchase || {}),
      ...patch,
      status: mappedStatus,
      ...(patch.metaPurchaseUpdatedAt ? { sentAt: mappedStatus === 'sent' ? patch.metaPurchaseUpdatedAt : order.metaPurchase?.sentAt } : {}),
      ...(patch.metaPurchaseError !== undefined ? { lastError: patch.metaPurchaseError } : {}),
    };
    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: cleanId },
        { $set: { metaPurchase: merged, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }
    const target = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!target) return null;
    target.metaPurchase = merged;
    target.updatedAt = new Date().toISOString();
    this.saveLocalFile();
    return target;
  }

  async setRazorpayOrderId(orderId, razorpayOrderId) {
    const cleanId = String(orderId || '').trim();
    const cleanRzpId = String(razorpayOrderId || '').trim();
    if (!cleanId || !cleanRzpId) return null;

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: cleanId },
        { $set: { razorpayOrderId: cleanRzpId, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    order.razorpayOrderId = cleanRzpId;
    order.updatedAt = new Date().toISOString();
    this.saveLocalFile();
    return order;
  }

  async isUtrUsedByOtherOrder(cleanUtr, orderId) {
    if (!cleanUtr) return false;
    if (this.isUsingMongo) {
      const existing = await this.mongoDb.collection('orders').findOne({
        utr: cleanUtr,
        id: { $ne: orderId },
      });
      return Boolean(existing);
    }
    return (this.localData.orders || []).some((o) => o.utr === cleanUtr && o.id !== orderId);
  }

  async updatePaymentUtr(orderId, utr) {
    const cleanUtr = String(utr || '').trim();
    const TERMINAL_STATUSES = ['confirmed', 'abandoned', 'expired', 'rejected'];
    if (await this.isUtrUsedByOtherOrder(cleanUtr, orderId)) {
      const err = new Error('This UPI UTR reference has already been used and claimed for another pass reservation. Duplicate rejected.');
      err.statusCode = 409;
      throw err;
    }

    const patch = {
      utr: cleanUtr,
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
    };

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: orderId, status: { $nin: TERMINAL_STATUSES } },
        { $set: patch },
        { returnDocument: 'after' }
      );
      if (!res) {
        const existing = await this.getOrderById(orderId);
        if (!existing) return null;
        const err = new Error(`Cannot submit payment for an order in status "${existing.status}".`);
        err.statusCode = 409;
        throw err;
      }
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === orderId);
    if (!order) return null;
    if (TERMINAL_STATUSES.includes(order.status)) {
      const err = new Error(`Cannot submit payment for an order in status "${order.status}".`);
      err.statusCode = 409;
      throw err;
    }
    Object.assign(order, patch);
    this.saveLocalFile();
    return order;
  }

  async reviewOrder(orderId, status) {
    const patch = {
      status, // 'confirmed' | 'rejected'
      reviewedAt: new Date().toISOString(),
    };
    if (status === 'confirmed') {
      patch.passCode = generateServerCode('KSR-PASS', 4);
    }

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: orderId },
        { $set: patch },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === orderId);
    if (!order) return null;
    Object.assign(order, patch);
    this.saveLocalFile();
    return order;
  }

  async verifyOrder(orderId, { utr, autoVerified = false } = {}) {
    const cleanUtr = utr ? String(utr).trim() : '';
    const TERMINAL_STATUSES = ['confirmed', 'abandoned', 'expired', 'rejected'];
    if (cleanUtr && (await this.isUtrUsedByOtherOrder(cleanUtr, orderId))) {
      const err = new Error('This UPI UTR reference has already been used and claimed for another pass reservation. Duplicate rejected.');
      err.statusCode = 409;
      throw err;
    }

    const isTrustedAuto = autoVerified === true;
    const patch = isTrustedAuto
      ? {
          status: 'confirmed',
          verifiedAt: new Date().toISOString(),
          autoVerified: true,
          passCode: generateServerCode('KSR-PASS', 4),
        }
      : {
          status: 'pending_review',
          submittedAt: new Date().toISOString(),
          autoVerified: false,
        };

    if (cleanUtr) {
      patch.utr = cleanUtr;
    }

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('orders').findOneAndUpdate(
        { id: orderId, status: { $nin: TERMINAL_STATUSES } },
        { $set: patch },
        { returnDocument: 'after' }
      );
      if (!res) {
        const existing = await this.getOrderById(orderId);
        if (!existing) return null;
        const err = new Error(`Cannot verify an order in status "${existing.status}".`);
        err.statusCode = 409;
        throw err;
      }
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.orders || []).find((o) => o.id === orderId);
    if (!order) return null;
    if (TERMINAL_STATUSES.includes(order.status)) {
      const err = new Error(`Cannot verify an order in status "${order.status}".`);
      err.statusCode = 409;
      throw err;
    }
    Object.assign(order, patch);
    this.saveLocalFile();
    return order;
  }

  async checkInOrder(orderId) {
    await this.ensureReady();
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return { status: 'not_found' };
    const nowMs = Date.now();
    const checkedInAt = new Date(nowMs).toISOString();

    const preCheck = await this.getOrderById(cleanId);
    if (!preCheck) return { status: 'not_found' };
    if (preCheck.status === 'expired') {
      return { status: 'expired', order: preCheck };
    }
    const events = await this.getEvents();
    const expiryMs = this.computeOrderExpiryMs(preCheck, events, nowMs);
    if (expiryMs !== null && nowMs >= expiryMs) {
      const expiresAt = new Date(expiryMs).toISOString();
      if (this.isUsingMongo) {
        await this.mongoDb.collection('orders').updateOne(
          { id: cleanId },
          { $set: { status: 'expired', expiredAt: checkedInAt, expiresAt } }
        );
      } else {
        const ord = (this.localData.orders || []).find((o) => o.id === cleanId);
        if (ord) {
          ord.status = 'expired';
          ord.expiredAt = checkedInAt;
          ord.expiresAt = expiresAt;
          this.saveLocalFile();
        }
      }
      return { status: 'expired', order: { ...preCheck, status: 'expired', expiredAt: checkedInAt, expiresAt } };
    }

    if (this.isUsingMongo) {
      const col = this.mongoDb.collection('orders');
      const res = await col.findOneAndUpdate(
        { id: cleanId, checkedIn: { $ne: true }, status: { $ne: 'expired' } },
        { $set: { checkedIn: true, checkedInAt } },
        { returnDocument: 'after' }
      );
      if (res) {
        const { _id, ...clean } = res;
        return { status: 'checked_in', order: clean };
      }
      const existing = await col.findOne({ id: cleanId });
      if (!existing) return { status: 'not_found' };
      const { _id, ...clean } = existing;
      return { status: 'already_checked_in', order: clean };
    }

    const order = (this.localData.orders || []).find((o) => o.id === cleanId);
    if (!order) return { status: 'not_found' };
    if (order.checkedIn === true) {
      return { status: 'already_checked_in', order };
    }
    order.checkedIn = true;
    order.checkedInAt = checkedInAt;
    this.saveLocalFile();
    return { status: 'checked_in', order };
  }

  parseDateTimeISTMs(dateLabel, timeLabel = '23:59', nowMs = Date.now()) {
    const raw = String(dateLabel || '').trim();
    if (!raw) return null;
    const months = {
      jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
      may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
      sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
    };
    const tRaw = String(timeLabel || '23:59').trim();
    let hours = 23;
    let minutes = 59;
    const ampm = tRaw.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
    if (ampm) {
      hours = parseInt(ampm[1], 10);
      minutes = ampm[2] ? parseInt(ampm[2], 10) : 0;
      const p = ampm[3].toUpperCase();
      if (p === 'PM' && hours < 12) hours += 12;
      if (p === 'AM' && hours === 12) hours = 0;
    } else {
      const hm = tRaw.match(/(\d{1,2}):(\d{2})/);
      if (hm) {
        hours = Math.min(23, Math.max(0, parseInt(hm[1], 10)));
        minutes = Math.min(59, Math.max(0, parseInt(hm[2], 10)));
      }
    }
    const hh = String(hours).padStart(2, '0');
    const min = String(minutes).padStart(2, '0');

    const istToday = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(nowMs)).split('-').map(Number);
    let year = istToday[0];
    let month = istToday[1] - 1;
    let day = istToday[2];
    const lower = raw.toLowerCase();

    if (lower === 'tonight' || lower === 'today') {
      // keep today
    } else if (lower === 'tomorrow') {
      const tmr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(nowMs + 86400000)).split('-').map(Number);
      year = tmr[0]; month = tmr[1] - 1; day = tmr[2];
    } else {
      const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})$/);
      if (iso) {
        year = parseInt(iso[1], 10); month = parseInt(iso[2], 10) - 1; day = parseInt(iso[3], 10);
      } else if (dmy) {
        day = parseInt(dmy[1], 10); month = parseInt(dmy[2], 10) - 1; year = parseInt(dmy[3], 10);
      } else {
        const mMatch = lower.match(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/);
        const dMatch = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
        const yMatch = lower.match(/\b(20\d{2})\b/);
        if (!mMatch || !dMatch) return null;
        month = months[mMatch[1]];
        day = parseInt(dMatch[1], 10);
        if (yMatch) {
          year = parseInt(yMatch[1], 10);
        } else {
          const testTs = Date.parse(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T${hh}:${min}:00+05:30`);
          if (Number.isFinite(testTs) && nowMs - testTs > 180 * 86400000) {
            year += 1;
          }
        }
      }
    }
    const ts = Date.parse(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T${hh}:${min}:00+05:30`);
    return Number.isFinite(ts) ? ts : null;
  }

  getEventLastShowMs(evt, nowMs = Date.now()) {
    if (!evt || evt.isRecurring) return null;
    const candidates = [];
    const primary = this.parseDateTimeISTMs(evt.dateLabel, evt.timeLabel || '23:59', nowMs);
    if (primary !== null) candidates.push(primary);
    if (Array.isArray(evt.shows)) {
      for (const s of evt.shows) {
        if (!s?.dateLabel) continue;
        const ts = this.parseDateTimeISTMs(s.dateLabel, s.endTime || s.timeLabel || evt.timeLabel || '23:59', nowMs);
        if (ts !== null) candidates.push(ts);
      }
    }
    return candidates.length > 0 ? Math.max(...candidates) : null;
  }

  computeOrderExpiryMs(order, events, nowMs = Date.now()) {
    const ONE_DAY_MS = 86400000;
    const linked = order?.eventId ? events.find((e) => e.id === order.eventId) : null;
    if (linked) {
      const lastMs = this.getEventLastShowMs(linked, nowMs);
      return lastMs !== null ? lastMs + ONE_DAY_MS : null;
    }
    if (order?.dateLabel) {
      const ms = this.parseDateTimeISTMs(order.dateLabel, order.timeLabel || '23:59', nowMs);
      return ms !== null ? ms + ONE_DAY_MS : null;
    }
    return null;
  }

  computeRecordExpiryMs(record, events, nowMs = Date.now()) {
    const ONE_DAY_MS = 86400000;
    if (record?.eventId) {
      const linked = events.find((e) => e.id === record.eventId);
      if (linked) {
        const lastMs = this.getEventLastShowMs(linked, nowMs);
        if (lastMs !== null) return lastMs + ONE_DAY_MS;
      }
    }
    const rawDate = record?.preferredDate || record?.eventDate || '';
    if (rawDate) {
      const ms = this.parseDateTimeISTMs(rawDate, '23:59', nowMs);
      if (ms !== null) return ms + ONE_DAY_MS;
    }
    return null;
  }

  async expireStaleRecords(nowMs = Date.now()) {
    await this.ensureReady();
    const events = await this.getEvents();
    const nowIso = new Date(nowMs).toISOString();
    let expiredOrders = 0;
    let expiredEnquiries = 0;
    let expiredBookings = 0;

    if (this.isUsingMongo) {
      const [orders, enquiries, bookings] = await Promise.all([
        this.mongoDb.collection('orders').find({ status: { $nin: ['expired', 'abandoned', 'rejected'] } }).toArray(),
        this.mongoDb.collection('enquiries').find({ status: { $ne: 'expired' } }).toArray(),
        this.mongoDb.collection('bookings').find({ status: { $ne: 'expired' } }).toArray(),
      ]);

      const orderOps = [];
      for (const o of orders) {
        const expMs = this.computeOrderExpiryMs(o, events, nowMs);
        if (expMs !== null && nowMs >= expMs) {
          orderOps.push({
            updateOne: {
              filter: { id: o.id },
              update: { $set: { status: 'expired', expiredAt: nowIso, expiresAt: new Date(expMs).toISOString() } },
            },
          });
        }
      }
      if (orderOps.length > 0) {
        await this.mongoDb.collection('orders').bulkWrite(orderOps);
        expiredOrders = orderOps.length;
      }

      const enqOps = [];
      for (const eq of enquiries) {
        const expMs = this.computeRecordExpiryMs(eq, events, nowMs);
        if (expMs !== null && nowMs >= expMs) {
          enqOps.push({
            updateOne: {
              filter: { id: eq.id },
              update: { $set: { status: 'expired', expiredAt: nowIso, expiresAt: new Date(expMs).toISOString() } },
            },
          });
        }
      }
      if (enqOps.length > 0) {
        await this.mongoDb.collection('enquiries').bulkWrite(enqOps);
        expiredEnquiries = enqOps.length;
      }

      const bookOps = [];
      for (const b of bookings) {
        const expMs = this.computeRecordExpiryMs(b, events, nowMs);
        if (expMs !== null && nowMs >= expMs) {
          bookOps.push({
            updateOne: {
              filter: { id: b.id },
              update: { $set: { status: 'expired', expiredAt: nowIso, expiresAt: new Date(expMs).toISOString() } },
            },
          });
        }
      }
      if (bookOps.length > 0) {
        await this.mongoDb.collection('bookings').bulkWrite(bookOps);
        expiredBookings = bookOps.length;
      }
      return { expiredOrders, expiredEnquiries, expiredBookings };
    }

    let dirty = false;
    for (const o of this.localData.orders || []) {
      if (['expired', 'abandoned', 'rejected'].includes(o.status)) continue;
      const expMs = this.computeOrderExpiryMs(o, events, nowMs);
      if (expMs !== null && nowMs >= expMs) {
        o.status = 'expired';
        o.expiredAt = nowIso;
        o.expiresAt = new Date(expMs).toISOString();
        expiredOrders += 1;
        dirty = true;
      }
    }
    for (const eq of this.localData.enquiries || []) {
      if (eq.status === 'expired') continue;
      const expMs = this.computeRecordExpiryMs(eq, events, nowMs);
      if (expMs !== null && nowMs >= expMs) {
        eq.status = 'expired';
        eq.expiredAt = nowIso;
        eq.expiresAt = new Date(expMs).toISOString();
        expiredEnquiries += 1;
        dirty = true;
      }
    }
    for (const b of this.localData.bookings || []) {
      if (b.status === 'expired') continue;
      const expMs = this.computeRecordExpiryMs(b, events, nowMs);
      if (expMs !== null && nowMs >= expMs) {
        b.status = 'expired';
        b.expiredAt = nowIso;
        b.expiresAt = new Date(expMs).toISOString();
        expiredBookings += 1;
        dirty = true;
      }
    }
    if (dirty) this.saveLocalFile();
    return { expiredOrders, expiredEnquiries, expiredBookings };
  }

  async deleteOrder(orderId) {
    await this.ensureReady();
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return false;
    if (this.isUsingMongo) {
      await this.mongoDb.collection('orders').deleteOne({ id: cleanId });
      return true;
    }
    this.localData.orders = (this.localData.orders || []).filter((o) => o.id !== cleanId);
    this.saveLocalFile();
    return true;
  }

  async clearOrders({ scope = 'expired', resetEventSold = false } = {}) {
    await this.ensureReady();
    let deletedCount = 0;
    if (this.isUsingMongo) {
      const filter = scope === 'all' ? {} : { status: 'expired' };
      const res = await this.mongoDb.collection('orders').deleteMany(filter);
      deletedCount = res.deletedCount || 0;
      if (scope === 'all' && resetEventSold) {
        await this.mongoDb.collection('events').updateMany({}, { $set: { sold: 0 } });
      }
      return { deletedCount, resetEventSold: scope === 'all' && resetEventSold };
    }
    const before = (this.localData.orders || []).length;
    this.localData.orders =
      scope === 'all' ? [] : (this.localData.orders || []).filter((o) => o.status !== 'expired');
    deletedCount = before - this.localData.orders.length;
    if (scope === 'all' && resetEventSold && Array.isArray(this.localData.events)) {
      this.localData.events = this.localData.events.map((e) => ({ ...e, sold: 0 }));
    }
    this.saveLocalFile();
    return { deletedCount, resetEventSold: scope === 'all' && resetEventSold };
  }

  async deleteEnquiry(enquiryId) {
    await this.ensureReady();
    const cleanId = String(enquiryId || '').trim();
    if (!cleanId) return false;
    if (this.isUsingMongo) {
      await this.mongoDb.collection('enquiries').deleteOne({ id: cleanId });
      return true;
    }
    this.localData.enquiries = (this.localData.enquiries || []).filter((e) => e.id !== cleanId);
    this.saveLocalFile();
    return true;
  }

  async clearEnquiries({ scope = 'expired' } = {}) {
    await this.ensureReady();
    if (this.isUsingMongo) {
      const filter = scope === 'all' ? {} : { status: 'expired' };
      const res = await this.mongoDb.collection('enquiries').deleteMany(filter);
      return { deletedCount: res.deletedCount || 0 };
    }
    const before = (this.localData.enquiries || []).length;
    this.localData.enquiries =
      scope === 'all' ? [] : (this.localData.enquiries || []).filter((e) => e.status !== 'expired');
    this.saveLocalFile();
    return { deletedCount: before - this.localData.enquiries.length };
  }

  async deleteBooking(bookingId) {
    await this.ensureReady();
    const cleanId = String(bookingId || '').trim();
    if (!cleanId) return false;
    if (this.isUsingMongo) {
      await this.mongoDb.collection('bookings').deleteOne({ id: cleanId });
      return true;
    }
    this.localData.bookings = (this.localData.bookings || []).filter((b) => b.id !== cleanId);
    this.saveLocalFile();
    return true;
  }

  async clearBookings({ scope = 'expired' } = {}) {
    await this.ensureReady();
    if (this.isUsingMongo) {
      const filter = scope === 'all' ? {} : { status: 'expired' };
      const res = await this.mongoDb.collection('bookings').deleteMany(filter);
      return { deletedCount: res.deletedCount || 0 };
    }
    const before = (this.localData.bookings || []).length;
    this.localData.bookings =
      scope === 'all' ? [] : (this.localData.bookings || []).filter((b) => b.status !== 'expired');
    this.saveLocalFile();
    return { deletedCount: before - this.localData.bookings.length };
  }

  async markNotificationsRead(kind, itemId) {
    await this.ensureReady();
    const nowIso = new Date().toISOString();
    const cleanId = itemId ? String(itemId).trim() : null;
    const collections =
      kind === 'orders'
        ? [{ col: 'orders', localKey: 'orders' }]
        : kind === 'bookings'
          ? [{ col: 'bookings', localKey: 'bookings' }]
          : [
              { col: 'enquiries', localKey: 'enquiries' },
              { col: 'bookings', localKey: 'bookings' },
            ];

    if (this.isUsingMongo) {
      for (const { col } of collections) {
        const filter = cleanId ? { id: cleanId } : { adminRead: { $ne: true } };
        await this.mongoDb.collection(col).updateMany(filter, {
          $set: { adminRead: true, adminReadAt: nowIso },
        });
      }
      return { ok: true };
    }

    for (const { localKey } of collections) {
      const arr = this.localData[localKey];
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (!cleanId || item.id === cleanId) {
          item.adminRead = true;
          item.adminReadAt = nowIso;
        }
      }
    }
    this.saveLocalFile();
    return { ok: true };
  }

  // --- SERVICE BOOKINGS & ENQUIRIES ---
  async getBookings() {
    if (this.isUsingMongo) {
      const list = await this.mongoDb.collection('bookings').find({}).sort({ createdAt: -1 }).toArray();
      return list.map(({ _id, ...rest }) => rest);
    }
    return this.localData.bookings || [];
  }

  async createBooking(bookingData) {
    const booking = {
      id: generateServerCode('SB', 5),
      bookingCode: generateServerCode('SVC', 3),
      ...(bookingData.serviceId ? { serviceId: String(bookingData.serviceId).trim() } : {}),
      kind: String(bookingData.kind || 'service').trim(),
      title: String(bookingData.title || '').trim(),
      detail: String(bookingData.detail || '').trim(),
      hoursOrMonths: Number(bookingData.hoursOrMonths),
      totalPaid: Number(bookingData.totalPaid) || 0,
      customerName: String(bookingData.customerName || '').trim(),
      customerPhone: String(bookingData.customerPhone || '').trim(),
      customerEmail: String(bookingData.customerEmail || '').trim(),
      scheduleNote: String(bookingData.scheduleNote || '').trim(),
      ...(bookingData.utr ? { utr: String(bookingData.utr).trim() } : {}),
      status: bookingData.status === 'pending_review' ? 'pending_review' : 'awaiting_payment',
      createdAt: new Date().toISOString(),
    };
    if (this.isUsingMongo) {
      await this.mongoDb.collection('bookings').insertOne({ ...booking });
    } else {
      if (!Array.isArray(this.localData.bookings)) {
        this.localData.bookings = [];
      }
      this.localData.bookings.unshift(booking);
      this.saveLocalFile();
    }
    return booking;
  }

  async getEnquiries() {
    if (this.isUsingMongo) {
      const list = await this.mongoDb.collection('enquiries').find({}).sort({ createdAt: -1 }).toArray();
      return list.map(({ _id, ...rest }) => rest);
    }
    return this.localData.enquiries || [];
  }

  async createEnquiry(enquiryData) {
    const item = {
      id: generateServerCode('ENQ', 5),
      bookingCode: generateServerCode('GFT', 3),
      type: String(enquiryData.type || 'general').trim(),
      title: String(enquiryData.title || '').trim(),
      detail: String(enquiryData.detail || '').trim(),
      customerName: String(enquiryData.customerName || '').trim(),
      customerPhone: String(enquiryData.customerPhone || '').trim(),
      customerEmail: String(enquiryData.customerEmail || '').trim(),
      ...(enquiryData.eventType ? { eventType: String(enquiryData.eventType).trim() } : {}),
      ...(enquiryData.preferredDate ? { preferredDate: String(enquiryData.preferredDate).trim() } : {}),
      ...(enquiryData.guestCount ? { guestCount: String(enquiryData.guestCount).trim() } : {}),
      ...(enquiryData.budget ? { budget: String(enquiryData.budget).trim() } : {}),
      ...(enquiryData.hamperId ? { hamperId: String(enquiryData.hamperId).trim() } : {}),
      ...(enquiryData.quantityTier ? { quantityTier: String(enquiryData.quantityTier).trim() } : {}),
      ...(enquiryData.brandingStyle ? { brandingStyle: String(enquiryData.brandingStyle).trim() } : {}),
      ...(enquiryData.companyOrOccasion ? { companyOrOccasion: String(enquiryData.companyOrOccasion).trim() } : {}),
      ...(enquiryData.notes ? { notes: String(enquiryData.notes).trim() } : {}),
      ...(enquiryData.artistId ? { artistId: String(enquiryData.artistId).trim() } : {}),
      ...(enquiryData.requestedArtistName ? { requestedArtistName: String(enquiryData.requestedArtistName).trim() } : {}),
      ...(enquiryData.requestedArtistPhone ? { requestedArtistPhone: String(enquiryData.requestedArtistPhone).trim() } : {}),
      ...(enquiryData.requestedArtistEmail ? { requestedArtistEmail: String(enquiryData.requestedArtistEmail).trim() } : {}),
      ...(enquiryData.requestedArtistCity ? { requestedArtistCity: String(enquiryData.requestedArtistCity).trim() } : {}),
      ...(enquiryData.requestedArtistGenre ? { requestedArtistGenre: String(enquiryData.requestedArtistGenre).trim() } : {}),
      ...(Number.isFinite(Number(enquiryData.requestedArtistFee)) && Number(enquiryData.requestedArtistFee) > 0
        ? { requestedArtistFee: Number(enquiryData.requestedArtistFee) }
        : {}),
      ...(enquiryData.requestedArtistVideoUrl ? { requestedArtistVideoUrl: String(enquiryData.requestedArtistVideoUrl).trim() } : {}),
      ...(enquiryData.assignedArtistId ? { assignedArtistId: String(enquiryData.assignedArtistId).trim() } : {}),
      ...(enquiryData.assignedArtistName ? { assignedArtistName: String(enquiryData.assignedArtistName).trim() } : {}),
      ...(enquiryData.assignedArtistPhone ? { assignedArtistPhone: String(enquiryData.assignedArtistPhone).trim() } : {}),
      ...(enquiryData.assignmentStatus ? { assignmentStatus: String(enquiryData.assignmentStatus).trim() } : {}),
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };
    if (this.isUsingMongo) {
      await this.mongoDb.collection('enquiries').insertOne({ ...item });
    } else {
      if (!Array.isArray(this.localData.enquiries)) {
        this.localData.enquiries = [];
      }
      this.localData.enquiries.unshift(item);
      this.saveLocalFile();
    }
    return item;
  }

  publicEnquiry(enquiry) {
    if (!enquiry || typeof enquiry !== 'object') return enquiry;
    const {
      requestedArtistName: _ran,
      requestedArtistPhone: _rap,
      requestedArtistEmail: _rae,
      requestedArtistVideoUrl: _rav,
      assignedArtistName: _aan,
      assignedArtistPhone: _aap,
      adminNotes: _an,
      ...safe
    } = enquiry;
    if (enquiry.type === 'artist_booking') {
      const genreLabel = enquiry.requestedArtistGenre ? ` (${enquiry.requestedArtistGenre})` : '';
      safe.title = `Book Artist: Kesari Artist${genreLabel}`;
    }
    return safe;
  }

  async updateEnquiry(enquiryId, patch = {}) {
    await this.ensureReady();
    const cleanId = String(enquiryId || '').trim();
    if (!cleanId) return null;
    const updates = { updatedAt: new Date().toISOString() };
    if (patch.assignedArtistId !== undefined) {
      updates.assignedArtistId = String(patch.assignedArtistId || '').trim().slice(0, 80);
    }
    if (patch.assignedArtistName !== undefined) {
      updates.assignedArtistName = String(patch.assignedArtistName || '').trim().slice(0, 120);
    }
    if (patch.assignedArtistPhone !== undefined) {
      updates.assignedArtistPhone = String(patch.assignedArtistPhone || '').trim().slice(0, 30);
    }
    if (patch.assignmentStatus !== undefined) {
      updates.assignmentStatus = String(patch.assignmentStatus || '').trim().slice(0, 60);
    }
    if (patch.adminNotes !== undefined) {
      updates.adminNotes = String(patch.adminNotes || '').trim().slice(0, 500);
    }

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('enquiries').findOneAndUpdate(
        { id: cleanId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...rest } = res;
      return rest;
    }

    const list = this.localData.enquiries || [];
    const idx = list.findIndex((e) => e.id === cleanId);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updates };
    this.saveLocalFile();
    return list[idx];
  }

  // --- SETTINGS ---
  async getSettings() {
    await this.ensureReady();
    if (this.isUsingMongo) {
      try {
        const settings = await this.mongoDb.collection('settings').findOne({ _id: 'main' });
        if (settings) {
          const { _id, ...rest } = settings;
          return rest;
        }
      } catch (err) {
        console.warn('[DB] getSettings Mongo fallback:', err.message);
      }
    }
    return this.localData.settings || DEFAULT_SETTINGS;
  }

  async updateSettings(patch) {
    await this.ensureReady();
    const { _id: _ignoreId, ...safePatch } = patch && typeof patch === 'object' ? patch : {};
    const now = new Date().toISOString();

    if (this.isUsingMongo) {
      await this.mongoDb.collection('settings').updateOne(
        { _id: 'main' },
        { $set: { ...safePatch, updatedAt: now } },
        { upsert: true }
      );
      const saved = await this.mongoDb.collection('settings').findOne({ _id: 'main' });
      if (saved) {
        const { _id, ...rest } = saved;
        return rest;
      }
      return { ...safePatch, updatedAt: now };
    }

    const updated = {
      ...(await this.getSettings()),
      ...safePatch,
      updatedAt: now,
    };
    this.localData.settings = updated;
    this.saveLocalFile();
    return updated;
  }

  // --- ARTISTS ---
  publicArtist(artist) {
    if (!artist) return null;
    const { name, phone, email, instagram, channel, ...safe } = artist;
    return {
      ...safe,
      displayName: 'Kesari Artist',
    };
  }

  async getArtists() {
    await this.ensureReady();
    if (this.isUsingMongo) {
      try {
        const list = await this.mongoDb.collection('artists').find({}).sort({ createdAt: -1 }).toArray();
        return list.map(({ _id, ...rest }) => rest);
      } catch (err) {
        console.warn('[DB] getArtists Mongo fallback:', err.message);
      }
    }
    return this.localData.artists || [];
  }

  async createArtist(data) {
    const rawPhoto = String(data.photoUrl || '').trim();
    const isSafeRasterDataUrl =
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawPhoto) &&
      rawPhoto.length <= 450_000;
    const safePhoto =
      !rawPhoto ||
      isValidHttpUrl(rawPhoto) ||
      (rawPhoto.startsWith('/') && !rawPhoto.startsWith('//')) ||
      isSafeRasterDataUrl
        ? rawPhoto
        : '';
    const rawVideo = String(data.videoUrl || '').trim();
    const safeVideo = rawVideo && isGoogleDriveUrl(rawVideo) ? rawVideo : '';
    const rawChannel = String(data.channel || '').trim();
    const safeChannel = rawChannel && isValidHttpUrl(rawChannel) ? rawChannel : '';
    const rawInsta = String(data.instagram || '').trim();
    const safeInsta =
      rawInsta && (isValidHttpUrl(rawInsta) || /^@?[a-zA-Z0-9._]{1,30}$/.test(rawInsta))
        ? rawInsta
        : '';

    const performanceFormats = Array.isArray(data.performanceFormats)
      ? data.performanceFormats.map((f) => String(f || '').trim()).filter(Boolean).slice(0, 10)
      : data.openMic
        ? ['Open Mic']
        : [];
    const languages = Array.isArray(data.languages)
      ? data.languages.map((l) => String(l || '').trim()).filter(Boolean).slice(0, 15)
      : [];
    const housePartyRate = Math.max(0, Number(data.housePartyRate) || 0);
    const regularEventRate = Math.max(0, Number(data.regularEventRate) || 0);
    const stagePerformanceRate = Math.max(0, Number(data.stagePerformanceRate) || 0);
    const fallbackCost = Math.max(0, Number(data.costPerEvent) || 0);
    const nonZeroRates = [housePartyRate, regularEventRate, stagePerformanceRate].filter((r) => r > 0);
    const costPerEvent = fallbackCost > 0 ? fallbackCost : regularEventRate || (nonZeroRates.length > 0 ? Math.min(...nonZeroRates) : 0);

    const artist = {
      id: generateServerCode('ART', 4),
      name: String(data.name || '').trim(),
      genre: String(data.genre || 'Singer / Vocalist').trim(),
      phone: String(data.phone || '').trim(),
      email: String(data.email || '').trim(),
      city: String(data.city || 'Bangalore').trim(),
      basedCity: String(data.basedCity || '').trim().slice(0, 80),
      languages,
      performanceFormats,
      housePartyRate,
      regularEventRate,
      stagePerformanceRate,
      photoUrl: safePhoto,
      videoUrl: safeVideo,
      instagram: safeInsta,
      channel: safeChannel,
      previousEvents: String(data.previousEvents || '').trim(),
      achievements: String(data.achievements || '').trim(),
      costPerEvent,
      openMic: performanceFormats.includes('Open Mic') || Boolean(data.openMic),
      singerWithGuitarist: Boolean(data.singerWithGuitarist),
      extraDetails: String(data.extraDetails || '').trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    if (this.isUsingMongo) {
      await this.mongoDb.collection('artists').insertOne({ ...artist });
    } else {
      if (!Array.isArray(this.localData.artists)) {
        this.localData.artists = [];
      }
      this.localData.artists.unshift(artist);
      this.saveLocalFile();
    }
    return artist;
  }

  async updateArtist(artistId, patch = {}) {
    const cleanId = String(artistId || '').trim();
    if (!cleanId) return null;
    const updates = { updatedAt: new Date().toISOString() };
    if (patch.name !== undefined) updates.name = String(patch.name).trim();
    if (patch.genre !== undefined) updates.genre = String(patch.genre).trim();
    if (patch.city !== undefined) updates.city = String(patch.city).trim();
    if (patch.basedCity !== undefined) updates.basedCity = String(patch.basedCity).trim().slice(0, 80);
    if (patch.phone !== undefined) updates.phone = String(patch.phone).trim();
    if (patch.email !== undefined) updates.email = String(patch.email).trim();
    if (patch.instagram !== undefined) updates.instagram = String(patch.instagram).trim();
    if (patch.videoUrl !== undefined) {
      const v = String(patch.videoUrl).trim();
      updates.videoUrl = !v || isValidHttpUrl(v) ? v : '';
    }
    if (patch.channel !== undefined) {
      const c = String(patch.channel).trim();
      updates.channel = !c || isValidHttpUrl(c) ? c : '';
    }
    if (patch.previousEvents !== undefined) updates.previousEvents = String(patch.previousEvents).trim();
    if (patch.achievements !== undefined) updates.achievements = String(patch.achievements).trim();
    if (patch.costPerEvent !== undefined) updates.costPerEvent = Math.max(0, Number(patch.costPerEvent) || 0);
    if (Array.isArray(patch.languages)) {
      updates.languages = patch.languages.map((l) => String(l || '').trim()).filter(Boolean).slice(0, 15);
    }
    if (Array.isArray(patch.performanceFormats)) {
      updates.performanceFormats = patch.performanceFormats.map((f) => String(f || '').trim()).filter(Boolean).slice(0, 10);
      updates.openMic = updates.performanceFormats.includes('Open Mic');
    }
    if (['pending', 'approved', 'rejected'].includes(patch.status)) {
      updates.status = patch.status;
    }
    if (patch.singerWithGuitarist !== undefined) {
      updates.singerWithGuitarist = Boolean(patch.singerWithGuitarist);
    }

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('artists').findOneAndUpdate(
        { id: cleanId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const idx = (this.localData.artists || []).findIndex((a) => a.id === cleanId);
    if (idx < 0) return null;
    this.localData.artists[idx] = { ...this.localData.artists[idx], ...updates };
    this.saveLocalFile();
    return this.localData.artists[idx];
  }

  async reviewArtist(artistId, status) {
    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('artists').findOneAndUpdate(
        { id: artistId },
        { $set: { status, reviewedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }
    const artist = (this.localData.artists || []).find((a) => a.id === artistId);
    if (artist) {
      artist.status = status;
      artist.reviewedAt = new Date().toISOString();
      this.saveLocalFile();
    }
    return artist;
  }

  // --- CAFE MENU ---
  async getCafeMenu({ strict = false } = {}) {
    await this.ensureReady();
    if (this.isUsingMongo) {
      try {
        const list = await this.mongoDb.collection('cafe_menu').find({}).toArray();
        if (list.length > 0) return list.map(({ _id, ...rest }) => rest);
        return DEFAULT_CAFE_MENU;
      } catch (err) {
        console.warn('[DB] getCafeMenu Mongo fallback:', err.message);
        if (strict) throw err;
      }
    }
    if (!Array.isArray(this.localData.cafeMenu) || this.localData.cafeMenu.length === 0) {
      this.localData.cafeMenu = DEFAULT_CAFE_MENU;
      this.saveLocalFile();
    }
    return this.localData.cafeMenu;
  }

  async saveCafeItem(itemData, itemId) {
    await this.ensureReady();
    const id = itemId || itemData.id || `cafe-${Date.now().toString(36)}`;
    let existing = null;

    if (itemId) {
      if (this.isUsingMongo) {
        const doc = await this.mongoDb.collection('cafe_menu').findOne({ id });
        if (doc) {
          const { _id, ...rest } = doc;
          existing = rest;
        }
      } else {
        const list = await this.getCafeMenu();
        existing = list.find((i) => i.id === id) || null;
      }
    }

    const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);
    const hasBadgeKey = hasOwn(itemData, 'badge');
    const cleanBadge = hasBadgeKey ? String(itemData.badge || '').trim() : existing?.badge;

    const item = {
      id,
      name: hasOwn(itemData, 'name') && String(itemData.name || '').trim()
        ? String(itemData.name).trim()
        : String(existing?.name || itemData.name || '').trim(),
      category: hasOwn(itemData, 'category') && String(itemData.category || '').trim()
        ? String(itemData.category).trim()
        : String(existing?.category || 'Mains').trim(),
      categoryId: hasOwn(itemData, 'categoryId') && String(itemData.categoryId || '').trim()
        ? String(itemData.categoryId).trim()
        : String(existing?.categoryId || 'mains').trim(),
      price: hasOwn(itemData, 'price') && Number.isFinite(Number(itemData.price))
        ? Number(itemData.price)
        : Number(existing?.price ?? 0),
      isVeg: hasOwn(itemData, 'isVeg') ? itemData.isVeg !== false : existing?.isVeg !== false,
      available: hasOwn(itemData, 'available')
        ? itemData.available !== false
        : existing?.available !== false,
      updatedAt: new Date().toISOString(),
    };

    if (cleanBadge) {
      item.badge = cleanBadge;
    }

    if (this.isUsingMongo) {
      const updateOp = { $set: item };
      if (hasBadgeKey && !cleanBadge) {
        updateOp.$unset = { badge: '' };
      }
      await this.mongoDb.collection('cafe_menu').updateOne(
        { id },
        updateOp,
        { upsert: true }
      );
      return item;
    }

    const list = await this.getCafeMenu();
    const idx = list.findIndex((i) => i.id === id);
    if (idx >= 0) {
      const nextItem = { ...list[idx], ...item };
      if (hasBadgeKey && !cleanBadge) {
        delete nextItem.badge;
      }
      list[idx] = nextItem;
    } else {
      list.unshift(item);
    }
    this.localData.cafeMenu = list;
    this.saveLocalFile();
    return item;
  }

  async deleteCafeItem(itemId) {
    await this.ensureReady();
    if (this.isUsingMongo) {
      await this.mongoDb.collection('cafe_menu').deleteOne({ id: itemId });
      return true;
    }
    const list = await this.getCafeMenu();
    this.localData.cafeMenu = list.filter((i) => i.id !== itemId);
    this.saveLocalFile();
    return true;
  }

  async applyCafeSnapshot(snapshotItems) {
    await this.ensureReady();
    const cleaned = (Array.isArray(snapshotItems) ? snapshotItems : []).map(({ _id, ...rest }) => ({
      ...rest,
      available: rest.available !== false,
    }));
    if (cleaned.length === 0) return { items: await this.getCafeMenu({ strict: true }), keptOffCount: 0 };

    // Never delete existing or extra-added menu items.
    // Only turn ON items that were ON in the snapshot; every other item
    // (including any extra items added later) stays in the menu and turns OFF.
    const current = await this.getCafeMenu({ strict: true });
    const onIds = new Set(cleaned.filter((i) => i.available !== false).map((i) => i.id));
    const snapIds = new Set(cleaned.map((i) => i.id));
    const currentById = new Map(current.map((item) => [item.id, item]));

    let keptOffCount = 0;
    const merged = current.map(({ _id, ...rest }) => {
      const isExtra = !snapIds.has(rest.id);
      const nextAvailable = onIds.has(rest.id);
      if (isExtra && !nextAvailable) keptOffCount += 1;
      return {
        ...rest,
        available: nextAvailable,
      };
    });

    for (const snapItem of cleaned) {
      if (!currentById.has(snapItem.id)) {
        merged.push({
          ...snapItem,
          available: snapItem.available !== false,
        });
      }
    }

    if (this.isUsingMongo) {
      const ops = merged.map((item) => ({
        updateOne: {
          filter: { id: item.id },
          update: { $set: item },
          upsert: true,
        },
      }));
      if (ops.length > 0) {
        await this.mongoDb.collection('cafe_menu').bulkWrite(ops);
      }
      return { items: merged, keptOffCount };
    }

    this.localData.cafeMenu = merged;
    this.saveLocalFile();
    return { items: this.localData.cafeMenu, keptOffCount };
  }

  resolveCafeDefaultSource(settings) {
    if (Array.isArray(settings?.cafeDefault) && settings.cafeDefault.length > 0) {
      return {
        source: 'saved-default',
        sourceName: 'Saved Default',
        profileId: null,
        updatedAt: settings.cafeDefaultUpdatedAt || null,
        items: settings.cafeDefault,
      };
    }

    const profiles = Array.isArray(settings?.cafeProfiles) ? settings.cafeProfiles : [];
    const defaultProfile = profiles.find(
      (p) =>
        String(p?.name || '').trim().toLowerCase() === 'default' &&
        Array.isArray(p?.items) &&
        p.items.length > 0
    );
    if (defaultProfile) {
      return {
        source: 'profile-default',
        sourceName: defaultProfile.name,
        profileId: defaultProfile.id || null,
        updatedAt: defaultProfile.updatedAt || null,
        items: defaultProfile.items,
      };
    }

    return {
      source: 'builtin-default',
      sourceName: 'Built-in Default',
      profileId: null,
      updatedAt: null,
      items: DEFAULT_CAFE_MENU,
    };
  }

  async getCafeDefaultInfo() {
    const settings = await this.getSettings();
    const resolved = this.resolveCafeDefaultSource(settings);
    return {
      source: resolved.source,
      sourceName: resolved.sourceName,
      profileId: resolved.profileId,
      updatedAt: resolved.updatedAt,
      count: resolved.items.length,
      onCount: resolved.items.filter((i) => i.available !== false).length,
    };
  }

  async setCafeDefault() {
    const current = await this.getCafeMenu({ strict: true });
    const snapshot = current.map(({ _id, ...rest }) => ({
      ...rest,
      available: rest.available !== false,
    }));
    const updatedAt = new Date().toISOString();
    await this.updateSettings({
      cafeDefault: snapshot,
      cafeDefaultUpdatedAt: updatedAt,
    });
    const onCount = snapshot.filter((i) => i.available !== false).length;
    return {
      count: snapshot.length,
      onCount,
      defaultInfo: {
        source: 'saved-default',
        sourceName: 'Saved Default',
        profileId: null,
        updatedAt,
        count: snapshot.length,
        onCount,
      },
    };
  }

  async resetCafeMenu() {
    const settings = await this.getSettings();
    const resolved = this.resolveCafeDefaultSource(settings);
    const { items, keptOffCount } = await this.applyCafeSnapshot(resolved.items);
    const onCount = items.filter((i) => i.available !== false).length;
    return {
      items,
      source: resolved.source,
      sourceName: resolved.sourceName,
      profileId: resolved.profileId,
      onCount,
      totalCount: items.length,
      keptOffCount,
      defaultInfo: {
        source: resolved.source,
        sourceName: resolved.sourceName,
        profileId: resolved.profileId,
        updatedAt: resolved.updatedAt,
        count: resolved.items.length,
        onCount: resolved.items.filter((i) => i.available !== false).length,
      },
    };
  }

  toPublicCafeProfile(profile) {
    if (!profile) return null;
    const { items, ...meta } = profile;
    return meta;
  }

  async getCafeProfiles({ includeItems = false } = {}) {
    const settings = await this.getSettings();
    const profiles = Array.isArray(settings?.cafeProfiles) ? settings.cafeProfiles : [];
    return includeItems ? profiles : profiles.map((p) => this.toPublicCafeProfile(p));
  }

  async saveCafeProfile(name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Profile name is required.');
    const current = await this.getCafeMenu({ strict: true });
    const snapshot = current.map(({ _id, ...rest }) => ({
      ...rest,
      available: rest.available !== false,
    }));
    const profiles = await this.getCafeProfiles({ includeItems: true });
    const existingIdx = profiles.findIndex(
      (p) => String(p.name || '').toLowerCase() === cleanName.toLowerCase()
    );
    const profile = {
      id: existingIdx >= 0 ? profiles[existingIdx].id : generateServerCode('PROF', 3),
      name: cleanName,
      updatedAt: new Date().toISOString(),
      onCount: snapshot.filter((i) => i.available !== false).length,
      totalCount: snapshot.length,
      items: snapshot,
    };
    const nextProfiles =
      existingIdx >= 0
        ? profiles.map((p, i) => (i === existingIdx ? profile : p))
        : [profile, ...profiles];
    await this.updateSettings({ cafeProfiles: nextProfiles });
    return {
      profile: this.toPublicCafeProfile(profile),
      profiles: nextProfiles.map((p) => this.toPublicCafeProfile(p)),
    };
  }

  async applyCafeProfile(profileId) {
    const profiles = await this.getCafeProfiles({ includeItems: true });
    const target = profiles.find((p) => p.id === profileId);
    if (!target || !Array.isArray(target.items)) return null;
    const { items, keptOffCount } = await this.applyCafeSnapshot(target.items);
    return {
      profile: this.toPublicCafeProfile(target),
      items,
      keptOffCount,
    };
  }

  async deleteCafeProfile(profileId) {
    const profiles = await this.getCafeProfiles({ includeItems: true });
    const nextProfiles = profiles.filter((p) => p.id !== profileId);
    await this.updateSettings({ cafeProfiles: nextProfiles });
    return nextProfiles.map((p) => this.toPublicCafeProfile(p));
  }

  async deleteArtist(artistId) {
    if (this.isUsingMongo) {
      await this.mongoDb.collection('artists').deleteOne({ id: artistId });
      return { ok: true };
    }
    this.localData.artists = (this.localData.artists || []).filter((a) => a.id !== artistId);
    this.saveLocalFile();
    return { ok: true };
  }

  // --- CAFE / FOOD ORDERS ---
  async getCafeOrders() {
    if (this.isUsingMongo) {
      const list = await this.mongoDb.collection('cafe_orders').find({}).sort({ createdAt: -1 }).toArray();
      return list.map(({ _id, ...rest }) => rest);
    }
    return this.localData.cafeOrders || [];
  }

  async getCafeOrderById(orderId) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    if (this.isUsingMongo) {
      const doc = await this.mongoDb.collection('cafe_orders').findOne({ id: cleanId });
      if (!doc) return null;
      const { _id, ...clean } = doc;
      return clean;
    }
    return (this.localData.cafeOrders || []).find((o) => o.id === cleanId) || null;
  }

  async createCafeOrder(orderData) {
    const id = generateServerCode('CAFE', 6);
    const orderCode = generateServerCode('CF', 4);
    const now = new Date().toISOString();
    const record = {
      id,
      orderCode,
      customerName: String(orderData.customerName || 'Guest').trim(),
      customerPhone: String(orderData.customerPhone || '').trim(),
      seatingLocation: String(orderData.seatingLocation || '').trim(),
      slotLabel: String(orderData.slotLabel || 'ASAP').trim(),
      specialNote: String(orderData.specialNote || '').trim(),
      items: Array.isArray(orderData.items) ? orderData.items : [],
      totalAmount: Number(orderData.totalAmount) || 0,
      paymentMethod: 'razorpay',
      paymentStatus: 'pending',
      razorpayOrderId: null,
      razorpayPaymentId: null,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    if (this.isUsingMongo) {
      await this.mongoDb.collection('cafe_orders').insertOne({ ...record });
    } else {
      if (!Array.isArray(this.localData.cafeOrders)) {
        this.localData.cafeOrders = [];
      }
      this.localData.cafeOrders.unshift(record);
      this.saveLocalFile();
    }
    return record;
  }

  async setCafeOrderRazorpayOrderId(orderId, razorpayOrderId) {
    const cleanId = String(orderId || '').trim();
    const cleanRzpId = String(razorpayOrderId || '').trim();
    if (!cleanId || !cleanRzpId) return null;
    const now = new Date().toISOString();

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('cafe_orders').findOneAndUpdate(
        { id: cleanId },
        { $set: { razorpayOrderId: cleanRzpId, updatedAt: now } },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.cafeOrders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    order.razorpayOrderId = cleanRzpId;
    order.updatedAt = now;
    this.saveLocalFile();
    return order;
  }

  async markCafeOrderPaid(orderId, { razorpayOrderId, razorpayPaymentId } = {}) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    const cleanPaymentId = razorpayPaymentId ? String(razorpayPaymentId).trim() : '';
    if (cleanPaymentId && (await this.isRazorpayPaymentIdUsedByOtherOrder(cleanPaymentId, cleanId))) {
      const err = new Error('This Razorpay payment ID has already been claimed by another order.');
      err.statusCode = 409;
      throw err;
    }
    const now = new Date().toISOString();

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('cafe_orders').findOneAndUpdate(
        { id: cleanId },
        {
          $set: {
            paymentStatus: 'paid',
            ...(razorpayOrderId ? { razorpayOrderId: String(razorpayOrderId) } : {}),
            ...(cleanPaymentId ? { razorpayPaymentId: cleanPaymentId } : {}),
            updatedAt: now,
          },
        },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.cafeOrders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    order.paymentStatus = 'paid';
    if (razorpayOrderId) order.razorpayOrderId = String(razorpayOrderId);
    if (cleanPaymentId) order.razorpayPaymentId = cleanPaymentId;
    order.updatedAt = now;
    this.saveLocalFile();
    return order;
  }

  async updateCafeOrder(orderId, patch = {}) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return null;
    const now = new Date().toISOString();
    const allowedStatuses = new Set(['active', 'preparing', 'ready', 'delivered', 'cancelled']);
    const updates = { updatedAt: now };

    if (typeof patch.status === 'string' && allowedStatuses.has(patch.status)) {
      updates.status = patch.status;
    }
    if (typeof patch.seatingLocation === 'string') {
      updates.seatingLocation = patch.seatingLocation.trim().slice(0, 80);
    }
    if (typeof patch.slotLabel === 'string') {
      updates.slotLabel = patch.slotLabel.trim().slice(0, 120);
    }
    if (typeof patch.specialNote === 'string') {
      updates.specialNote = patch.specialNote.trim().slice(0, 240);
    }

    if (this.isUsingMongo) {
      const res = await this.mongoDb.collection('cafe_orders').findOneAndUpdate(
        { id: cleanId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!res) return null;
      const { _id, ...clean } = res;
      return clean;
    }

    const order = (this.localData.cafeOrders || []).find((o) => o.id === cleanId);
    if (!order) return null;
    Object.assign(order, updates);
    this.saveLocalFile();
    return order;
  }

  async deleteCafeOrder(orderId) {
    const cleanId = String(orderId || '').trim();
    if (!cleanId) return { ok: false };
    if (this.isUsingMongo) {
      await this.mongoDb.collection('cafe_orders').deleteOne({ id: cleanId });
      return { ok: true };
    }
    this.localData.cafeOrders = (this.localData.cafeOrders || []).filter((o) => o.id !== cleanId);
    this.saveLocalFile();
    return { ok: true };
  }

  // --- SEO BLOG POSTS & MEDIA ---
  async getBlogPosts({ includeDrafts = false } = {}) {
    await this.ensureReady();
    let list = [];
    if (this.isUsingMongo) {
      const query = includeDrafts ? {} : { status: 'published' };
      const docs = await this.mongoDb
        .collection('blog_posts')
        .find(query)
        .sort({ publishedAt: -1, updatedAt: -1 })
        .toArray();
      list = docs.map(({ _id, ...rest }) => rest);
    } else {
      const all = Array.isArray(this.localData.blogPosts) ? this.localData.blogPosts : [];
      list = includeDrafts ? [...all] : all.filter((p) => p.status === 'published');
      list.sort((a, b) =>
        String(b.publishedAt || b.updatedAt || '').localeCompare(
          String(a.publishedAt || a.updatedAt || '')
        )
      );
    }
    return list;
  }

  async getBlogPostBySlug(slug, { includeDrafts = false } = {}) {
    await this.ensureReady();
    const cleanSlug = slugifyBlog(slug, '');
    if (!cleanSlug) return null;
    if (this.isUsingMongo) {
      const filter = includeDrafts ? { slug: cleanSlug } : { slug: cleanSlug, status: 'published' };
      const doc = await this.mongoDb.collection('blog_posts').findOne(filter);
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return rest;
    }
    const all = Array.isArray(this.localData.blogPosts) ? this.localData.blogPosts : [];
    const found = all.find(
      (p) => p.slug === cleanSlug && (includeDrafts || p.status === 'published')
    );
    return found || null;
  }

  async saveBlogPost(data = {}, postId = null) {
    await this.ensureReady();
    const now = new Date().toISOString();
    const allExisting = await this.getBlogPosts({ includeDrafts: true });
    const existing = postId
      ? allExisting.find((p) => p.id === String(postId).trim())
      : null;

    const id = existing?.id || String(postId || `blog-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`).trim();
    const title = String(data.title || existing?.title || '').trim().slice(0, 140);
    if (!title) {
      throw new Error('Blog title is required.');
    }

    const baseSlug = slugifyBlog(data.slug || existing?.slug || title, id);
    let slug = baseSlug;
    let suffix = 2;
    while (allExisting.some((p) => p.slug === slug && p.id !== id)) {
      slug = `${baseSlug.slice(0, 74)}-${suffix++}`;
    }

    const content = String(data.content ?? existing?.content ?? '').trim().slice(0, 60000);
    const plainSnippet = content
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*_`>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    const excerpt = String(data.excerpt ?? existing?.excerpt ?? plainSnippet).trim().slice(0, 280) || plainSnippet;
    const seoTitle = String(data.seoTitle ?? existing?.seoTitle ?? `${title} | Kesari – The Memory Studio`).trim().slice(0, 110);
    const metaDescription = String(data.metaDescription ?? existing?.metaDescription ?? excerpt).trim().slice(0, 200);
    const focusKeyword = String(data.focusKeyword ?? existing?.focusKeyword ?? '').trim().slice(0, 90);
    const category = String(data.category ?? existing?.category ?? 'Venue Guide').trim().slice(0, 50) || 'Venue Guide';
    const author = String(data.author ?? existing?.author ?? 'Kesari Editorial Team').trim().slice(0, 70) || 'Kesari Editorial Team';
    const tags = (Array.isArray(data.tags) ? data.tags : String(data.tags || '').split(','))
      .map((t) => String(t || '').trim().slice(0, 45))
      .filter(Boolean)
      .slice(0, 12);

    const rawCover = String(data.coverImage ?? existing?.coverImage ?? '/assets/venue/kesari_venue_16.jpg').trim();
    const isSafeCover =
      rawCover &&
      !/landing-surreal|fluid_art/i.test(rawCover) &&
      ((rawCover.startsWith('/') && !rawCover.startsWith('//')) || isValidHttpUrl(rawCover)) &&
      !rawCover.startsWith('data:');
    const coverImage = isSafeCover ? rawCover : '/assets/venue/kesari_venue_16.jpg';
    const coverAlt = String(data.coverAlt ?? existing?.coverAlt ?? `${title} — Kesari Studio Koramangala Bengaluru`).trim().slice(0, 180);

    const faqs = (Array.isArray(data.faqs) ? data.faqs : existing?.faqs || [])
      .map((f) => ({
        question: String(f?.question || '').trim().slice(0, 180),
        answer: String(f?.answer || '').trim().slice(0, 600),
      }))
      .filter((f) => f.question && f.answer)
      .slice(0, 12);

    const status = data.status === 'published' ? 'published' : 'draft';
    const readingTimeMin = estimateReadingTimeMinutes(content);
    const publishedAt =
      status === 'published'
        ? existing?.publishedAt || data.publishedAt || now
        : existing?.publishedAt || null;

    const record = {
      id,
      slug,
      title,
      seoTitle,
      metaDescription,
      excerpt,
      focusKeyword,
      tags,
      category,
      author,
      coverImage,
      coverAlt,
      content,
      faqs,
      status,
      readingTimeMin,
      publishedAt,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (this.isUsingMongo) {
      await this.mongoDb.collection('blog_posts').updateOne(
        { id },
        { $set: record },
        { upsert: true }
      );
      return record;
    }

    if (!Array.isArray(this.localData.blogPosts)) {
      this.localData.blogPosts = [];
    }
    const idx = this.localData.blogPosts.findIndex((p) => p.id === id);
    if (idx >= 0) {
      this.localData.blogPosts[idx] = record;
    } else {
      this.localData.blogPosts.unshift(record);
    }
    this.saveLocalFile();
    return record;
  }

  async deleteBlogPost(postId) {
    await this.ensureReady();
    const cleanId = String(postId || '').trim();
    if (!cleanId) return { ok: false };
    if (this.isUsingMongo) {
      const existing = await this.mongoDb.collection('blog_posts').findOne({ id: cleanId });
      await this.mongoDb.collection('blog_posts').deleteOne({ id: cleanId });
      return { ok: true, deleted: existing ? { id: existing.id, slug: existing.slug } : null };
    }
    const existing = (this.localData.blogPosts || []).find((p) => p.id === cleanId);
    this.localData.blogPosts = (this.localData.blogPosts || []).filter((p) => p.id !== cleanId);
    this.saveLocalFile();
    return { ok: true, deleted: existing ? { id: existing.id, slug: existing.slug } : null };
  }

  async saveBlogMedia(buffer, mimeType) {
    await this.ensureReady();
    const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    const ext = extMap[mimeType];
    if (!ext) throw new Error('Only JPG, PNG, or WebP images are supported.');
    const mediaId = `blogimg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const filename = `${mediaId}.${ext}`;

    if (this.isUsingMongo) {
      await this.mongoDb.collection('blog_media').insertOne({
        filename,
        mimeType,
        data: buffer.toString('base64'),
        createdAt: new Date().toISOString(),
      });
    } else {
      const mediaDir = path.join(DATA_DIR, 'blog-media');
      fs.mkdirSync(mediaDir, { recursive: true });
      fs.writeFileSync(path.join(mediaDir, filename), buffer);
    }
    return { filename, url: `/api/blog/media/${filename}`, mimeType };
  }

  async getBlogMedia(filename) {
    await this.ensureReady();
    const clean = path.basename(String(filename || ''));
    if (!/^blogimg-\d+-[a-f0-9]+\.(jpg|png|webp)$/i.test(clean)) return null;
    const ext = clean.split('.').pop().toLowerCase();
    const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

    if (this.isUsingMongo) {
      const doc = await this.mongoDb.collection('blog_media').findOne({ filename: clean });
      if (!doc || !doc.data) return null;
      return { buffer: Buffer.from(doc.data, 'base64'), mimeType: doc.mimeType || mimeType };
    }
    const filePath = path.join(DATA_DIR, 'blog-media', clean);
    if (!fs.existsSync(filePath)) return null;
    return { buffer: fs.readFileSync(filePath), mimeType };
  }
}

export const dbService = new DatabaseService();
