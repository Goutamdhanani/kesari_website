export type EventCategory = 'music' | 'nightlife' | 'culture';
export type LineupType = 'all' | 'comedy-show' | 'open-mic' | 'jam-sessions' | 'workshops';
export type DateBucket = 'all' | 'tonight' | 'week' | 'past';
export type GradientTheme = 'plum' | 'indigo' | 'cerulean' | 'ember';
export type TicketTier = 'GA' | 'VIP' | 'Backstage';
export type ServiceKind = 'gear' | 'membership' | 'space';

export interface EventTierOption {
  id: string;
  name: string;
  price: number;
  perks: string;
  seatsPerUnit?: number;
  allIn?: boolean;
}

export const MAA_DA_LAADLA_OFFER_TIERS: EventTierOption[] = [
  { id: 'solo', name: 'Solo Pass', price: 349, seatsPerUnit: 1, allIn: true, perks: '1 entry · All-in (no extra fee)' },
  { id: 'duo', name: 'Duo Pass (For Two)', price: 599, seatsPerUnit: 2, allIn: true, perks: '2 entries · Save ₹99 · All-in' },
  { id: 'squad', name: 'Squad Pass (For Four)', price: 999, seatsPerUnit: 4, allIn: true, perks: '4 entries · Best value · All-in' },
];

export interface EventShow {
  id: string;
  dateLabel: string;
  timeLabel: string;
  endTime?: string;
  venue?: string;
}

export interface StudioEvent {
  id: string;
  title: string;
  artistOrHost: string;
  category: EventCategory;
  lineup: Exclude<LineupType, 'all'>;
  dateBucket: Exclude<DateBucket, 'all'>;
  theme: GradientTheme;
  venue: string;
  city: string;
  dateLabel: string;
  timeLabel: string;
  basePrice: number;
  capacity: number;
  sold: number;
  isLive: boolean;
  imageUrl: string;
  description: string;
  badge?: string;
  featured?: boolean;
  room?: string;
  decibels?: string;
  tiers?: EventTierOption[];
  shows?: EventShow[];
  isRecurring?: boolean;
  allInPricing?: boolean;
  metaTrackingEnabled?: boolean;
  metaCampaign?: string;
  recurrenceRule?: string;
  externalUrl?: string;
}

export interface TicketPass {
  id: string;
  eventId: string;
  eventTitle: string;
  venue: string;
  dateLabel: string;
  timeLabel: string;
  tier: TicketTier | string;
  quantity: number;
  totalPaid: number;
  passCode: string;
  checkedIn: boolean;
  theme: GradientTheme;
  purchasedAt: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  utr?: string;
  status?: 'confirmed' | 'pending_review' | 'awaiting_payment' | 'rejected' | 'expired' | 'abandoned';
  expiresAt?: string;
  expiredAt?: string;
  adminRead?: boolean;
}

export interface StudioBooking {
  id: string;
  kind: ServiceKind;
  title: string;
  detail: string;
  hoursOrMonths: number;
  totalPaid: number;
  bookingCode: string;
  createdAt: string;
  status?: 'pending' | 'pending_review' | 'awaiting_payment' | 'confirmed' | 'rejected' | 'expired';
  adminRead?: boolean;
}

export interface StudioNotification {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
}

export interface CreateEventInput {
  title: string;
  artistOrHost: string;
  category: EventCategory;
  lineup?: Exclude<LineupType, 'all'>;
  theme: GradientTheme;
  venue: string;
  city: string;
  dateLabel: string;
  timeLabel: string;
  basePrice: number;
  capacity: number;
  description: string;
  imageUrl?: string;
  badge?: string;
  featured?: boolean;
  tiers?: EventTierOption[];
  shows?: EventShow[];
  isRecurring?: boolean;
  allInPricing?: boolean;
  metaTrackingEnabled?: boolean;
  metaCampaign?: string;
  recurrenceRule?: string;
}

export interface TicketQuote {
  unitPrice: number;
  subtotal: number;
  studioFee: number;
  total: number;
}

export interface StudioMetrics {
  grossRevenue: number;
  totalSold: number;
  totalCapacity: number;
  activeEventsCount: number;
  checkedInPasses: number;
  totalPasses: number;
  attendanceRate: number;
}

export const TIER_MULTIPLIERS: Record<TicketTier, number> = {
  GA: 1,
  VIP: 1.65,
  Backstage: 2.4,
};

// Kesari Studio Core Contact & UPI Details
export const KESARI_CONTACT = {
  name: 'Kesari - The Memory Studio',
  tagline: 'MUSIC | EVENTS | MEETUPS | MEMORIES',
  location: 'Koramangala, Bangalore',
  fullAddress: 'Kesari - The Memory Studio, 80 Feet Rd, 4th Block, Koramangala, Bangalore, Karnataka 560034',
  phone: '+917760539955',
  whatsappNumber: '917760539955',
  upiId: 'kesari.memory@okhdfcbank',
  payeeName: 'Kesari Memory Studio',
  email: 'Kesari.memory@gmail.com',
  whatsappUrl: (msg: string) => `https://wa.me/917760539955?text=${encodeURIComponent(msg)}`,
};

export interface ServiceOption {
  id: string;
  kind: ServiceKind;
  name: string;
  subtitle: string;
  badge?: string;
  worthLabel?: string;
  rate: number;
  unitLabel: string;
  theme: GradientTheme;
  availableCount?: number;
  imageUrl?: string;
  perks?: string[];
  specs?: string;
}

// Complete Official Kesari Catalog: Sound Gear (13 items), Memberships (3 tiers), Space Rentals (4 spaces)
export const SERVICE_CATALOG: Record<ServiceKind, ServiceOption[]> = {
  gear: [
    {
      id: 'yamaha-dbr',
      kind: 'gear',
      name: 'Yamaha DBR Speaker',
      subtitle: '2 available · High output powered active PA loudspeaker with crystal projection',
      badge: 'Speakers',
      rate: 2500,
      unitLabel: 'each/day',
      availableCount: 2,
      imageUrl: '/assets/gear/yamaha-dbr.jpg',
      theme: 'plum',
    },
    {
      id: 'press-on-tower',
      kind: 'gear',
      name: 'Press On Tower Speaker',
      subtitle: '1 available · Portable vertical tower sound column with 2 wireless mics included',
      badge: 'Speakers',
      rate: 3000,
      unitLabel: 'day (w/ 2 mics)',
      availableCount: 1,
      imageUrl: '/assets/gear/press-on-tower.jpg',
      theme: 'indigo',
    },
    {
      id: 'mixer-6ch',
      kind: 'gear',
      name: 'Mixer 6 Channel',
      subtitle: '1 available · Compact 6-channel analog mixing console with EQ & phantom power',
      badge: 'Mixers',
      rate: 1000,
      unitLabel: 'day',
      availableCount: 1,
      imageUrl: '/assets/gear/mixer-6ch.jpg',
      theme: 'cerulean',
    },
    {
      id: 'mixer-12ch',
      kind: 'gear',
      name: 'Mixer 12 Channel',
      subtitle: '1 available · Pro 12-channel live mixer with SPX digital effects & aux sends',
      badge: 'Mixers',
      rate: 2000,
      unitLabel: 'day',
      availableCount: 1,
      imageUrl: '/assets/gear/mixer-12ch.jpg',
      theme: 'ember',
    },
    {
      id: 'cordless-mic-set',
      kind: 'gear',
      name: 'Cordless Mic Set of 2',
      subtitle: '1 set · Dual handheld wireless microphone system with digital anti-drop receiver',
      badge: 'Mics',
      rate: 750,
      unitLabel: 'set/day',
      availableCount: 1,
      imageUrl: '/assets/gear/cordless-mic-set.jpg',
      theme: 'indigo',
    },
    {
      id: 'shure-wire-mic',
      kind: 'gear',
      name: 'Shure Wire Mic',
      subtitle: '2 available · Industry standard dynamic wired microphone for vocals & speech',
      badge: 'Mics',
      rate: 400,
      unitLabel: 'each/day',
      availableCount: 2,
      imageUrl: '/assets/gear/shure-wire-mic.jpg',
      theme: 'cerulean',
    },
    {
      id: 'mic-sm-58',
      kind: 'gear',
      name: 'Mic SM 58',
      subtitle: '4 available · Legendary Shure SM58 vocal dynamic cardioid microphone',
      badge: 'Mics',
      rate: 500,
      unitLabel: 'each/day',
      availableCount: 4,
      imageUrl: '/assets/gear/mic-sm-58.jpg',
      theme: 'plum',
    },
    {
      id: 'mic-stand',
      kind: 'gear',
      name: 'Mic Stand',
      subtitle: '3 available · Heavy-duty adjustable boom tripod floor stand',
      badge: 'Stands',
      rate: 300,
      unitLabel: 'each/day',
      availableCount: 3,
      imageUrl: '/assets/gear/mic-stand.jpg',
      theme: 'ember',
    },
    {
      id: 'small-mic-stand',
      kind: 'gear',
      name: 'Small Mic Stand',
      subtitle: '1 available · Desktop / amplifier compact low-profile microphone stand',
      badge: 'Stands',
      rate: 200,
      unitLabel: 'each/day',
      availableCount: 1,
      imageUrl: '/assets/gear/small-mic-stand.jpg',
      theme: 'indigo',
    },
    {
      id: 'guitar-stand',
      kind: 'gear',
      name: 'Guitar Stand',
      subtitle: '2 available · Cushioned universal folding A-frame guitar stand',
      badge: 'Stands',
      rate: 150,
      unitLabel: 'each/day',
      availableCount: 2,
      imageUrl: '/assets/gear/guitar-stand.jpg',
      theme: 'cerulean',
    },
    {
      id: 'xlr-cable',
      kind: 'gear',
      name: 'XLR Cable',
      subtitle: '6 available · Balanced oxygen-free copper XLR male to female patch cable',
      badge: 'Cables',
      rate: 300,
      unitLabel: 'each/day',
      availableCount: 6,
      imageUrl: '/assets/gear/xlr-cable.jpg',
      theme: 'plum',
    },
    {
      id: 'jack-to-jack',
      kind: 'gear',
      name: 'Jack to Jack Cable',
      subtitle: '6 available · Low-noise shielded 1/4" mono instrument cable for guitars & keys',
      badge: 'Cables',
      rate: 250,
      unitLabel: 'each/day',
      availableCount: 6,
      imageUrl: '/assets/gear/jack-to-jack.jpg',
      theme: 'ember',
    },
    {
      id: 'sound-engineer',
      kind: 'gear',
      name: 'Sound Engineer',
      subtitle: '1 available · Experienced live audio engineer to mix, calibrate acoustics & record',
      badge: 'Service',
      rate: 1500,
      unitLabel: 'session',
      availableCount: 1,
      imageUrl: '/assets/gear/sound-engineer.jpg',
      theme: 'indigo',
    },
  ],
  membership: [
    {
      id: 'mem-everyday',
      kind: 'membership',
      name: 'The Everyday',
      subtitle: '10 Workdays (75+ hours) · 15 Artisan Teas/Coffees · Community Events',
      badge: 'Starter',
      worthLabel: 'Worth ₹22,050 (86% OFF)',
      rate: 3000,
      unitLabel: 'mo',
      theme: 'cerulean',
      perks: [
        '10 Workdays Access (Mon–Thu 10am–6pm, Fri 10am–3pm)',
        '15 Complimentary Artisan Teas or Coffees (₹120 value each)',
        'Acoustic Studio Desks & High-Speed Fiber WiFi',
        'Access to Regular Community Jam & Acoustic Evenings',
      ],
    },
    {
      id: 'mem-ritual',
      kind: 'membership',
      name: 'The Ritual',
      subtitle: '20 Workdays (150+ hours) · 30 Coffees · ₹700 Dining Credit · 10% Off Gear',
      badge: 'Most Loved',
      worthLabel: 'Worth ₹44,300 (89% OFF)',
      rate: 5000,
      unitLabel: 'mo',
      theme: 'ember',
      perks: [
        '20 Full Workdays Access (Mon–Fri Coworking Schedule)',
        '30 Complimentary Teas or Coffees (1 Daily Craft Brew)',
        '₹700 Café Dining Credit for Artisanal Food & Bites',
        'Special Member Privileges & Priority Event RSVP',
        '10% Discount on Sound Equipment & Space Rental',
      ],
    },
    {
      id: 'mem-circle',
      kind: 'membership',
      name: 'The Circle VIP',
      subtitle: 'Unlimited Workdays · 60 Teas/Coffees · ₹2,000 Dining · Guest Privileges · 2h Jam Room',
      badge: 'Ultimate VIP',
      worthLabel: 'Worth ₹53,700 (87% OFF)',
      rate: 7000,
      unitLabel: 'mo',
      theme: 'plum',
      perks: [
        'Unlimited Workdays during Café Coworking Hours',
        '60 Complimentary Teas or Coffees (₹7,200 value alone!)',
        '₹2,000 Café Dining Credit for Meals & Beverages',
        'Priority Event Reservations & VIP Seating',
        'Guest Privileges (Bring collaborators & friends to cowork)',
        'Free 2 Hours Studio Jam / Recording Room Access',
      ],
    },
  ],
  space: [
    {
      id: 'space-grove',
      kind: 'space',
      name: 'Grove Hall',
      subtitle: 'Seating capacity: 120 people · Dance capacity: Up to 30 people · Live stage with sound system',
      badge: 'From ₹1,000/hr',
      rate: 1000,
      unitLabel: 'hr',
      theme: 'plum',
      specs: 'Ideal for: Dance rehearsals, music sessions, performances, band practices and creative workshops.',
      perks: [
        'Seating capacity: 120 people',
        'Dance capacity: Up to 30 people',
        'Live stage with sound system',
        'Ideal for: Dance rehearsals, music sessions, performances, band practices and creative workshops.',
      ],
    },
    {
      id: 'space-joy',
      kind: 'space',
      name: 'Joy Hall',
      subtitle: 'Seating capacity: 35 people · Comfortable group seating',
      badge: 'From ₹1,500/hr',
      rate: 1500,
      unitLabel: 'hr',
      theme: 'ember',
      specs: 'Ideal for: Group meetings, workshops, discussions, team gatherings and intimate events.',
      perks: [
        'Seating capacity: 35 people',
        'Comfortable group seating',
        'Ideal for: Group meetings, workshops, discussions, team gatherings and intimate events.',
      ],
    },
    {
      id: 'space-buyout',
      kind: 'space',
      name: 'Full Kesari Studio – Private Buyout',
      subtitle: 'Capacity: Up to 150 people · Live stage with sound system · Exclusive access to the entire studio',
      badge: 'From ₹5,000/hr',
      rate: 5000,
      unitLabel: 'hr',
      theme: 'indigo',
      specs: 'Ideal for: Book launches, cricket team announcements, corporate events, product launches and large private gatherings.',
      perks: [
        'Capacity: Up to 150 people',
        'Live stage with sound system',
        'Exclusive access to the entire studio',
        'Ideal for: Book launches, cricket team announcements, corporate events, product launches and large private gatherings.',
      ],
    },
    {
      id: 'space-cafe',
      kind: 'space',
      name: 'Café Area',
      subtitle: 'Seating capacity: Up to 20 people · Relaxed café-style ambience',
      badge: 'From ₹2,000/hr',
      rate: 2000,
      unitLabel: 'hr',
      theme: 'cerulean',
      specs: 'Ideal for: Work sessions, casual meetups, board games, group discussions and chill-out gatherings.',
      perks: [
        'Seating capacity: Up to 20 people',
        'Relaxed café-style ambience',
        'Ideal for: Work sessions, casual meetups, board games, group discussions and chill-out gatherings.',
      ],
    },
  ],
};

export const INITIAL_EVENTS: StudioEvent[] = [
  {
    id: 'amour',
    title: 'AMOUR – A Yash Raj Films Instrumental Tribute',
    artistOrHost: 'Amour String Ensemble',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'plum',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Sun 1 Nov',
    timeLabel: '12:30',
    basePrice: 1800,
    capacity: 40,
    sold: 28,
    isLive: true,
    imageUrl: 'https://dpak4w7tblqv8.cloudfront.net/EVENTS/dcbc1dbf-772d-4abb-9027-6f512bd5ba34.jpeg',
    badge: '🎻 Yash Raj Films Tribute',
    featured: true,
    room: 'Acoustic Chamber (40 Pax)',
    decibels: '74 dB Symphony · Candlelight',
    description: "Some melodies never grow old. Experience Yash Raj Films' iconic musical universe live with acoustic strings, piano, and cinematic elegance at Kesari - The Memory Studio.",
    tiers: [
      { id: 'couple', name: 'Couple Entry Pass', price: 1800, perks: 'Entry for 2 guests to live tribute session' },
      { id: 'vip-couple', name: 'VIP Front Row Couple Pass', price: 2500, perks: 'Stage-front seating for 2 + 2 artisanal coffees & commemorative score' }
    ],
  },
  {
    id: 'laadla',
    title: 'Maa Da Laadla by Parminder',
    artistOrHost: 'Amour String Quartet Live',
    category: 'music',
    lineup: 'comedy-show',
    dateBucket: 'tonight',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Sun 1 Nov',
    timeLabel: '18:00',
    basePrice: 349,
    capacity: 40,
    sold: 22,
    isLive: true,
    imageUrl: '/assets/events/ev_sukoon.jpg',
    badge: 'Live Music Gig',
    featured: false,
    room: 'Acoustic Hall (40 Pax)',
    decibels: '82 dB Live Energy',
    description: 'A soulful and vibrant live rendition of classic and contemporary melodies featuring Amour String Quartet Live at Kesari - The Memory Studio.',
    tiers: [
      { id: 'standard', name: 'Acoustic Hall Pass', price: 349, perks: 'Entry to live acoustic hall session' }
    ],
  },
  {
    id: 'soundwaves',
    title: 'Sunset Acoustic & Open Mic',
    artistOrHost: 'Sarah Vaughan Trio',
    category: 'music',
    lineup: 'open-mic',
    dateBucket: 'tonight',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '17:00',
    basePrice: 950,
    capacity: 25,
    sold: 18,
    isLive: true,
    imageUrl: '/assets/events/ev_openmic.jpg',
    badge: '🌿 Studio Unplugged',
    featured: false,
    room: 'Acoustic Lounge (8–15 Pax)',
    decibels: '72 dB Acoustic · Warm',
    description: 'Intimate acoustic guitar, candlelit wooden stage, and craft beverages under warm studio lights at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Open Mic Audience Pass', price: 950, perks: 'Studio lounge seating & welcome drink' },
      { id: 'vip', name: 'Performer + Table Pass', price: 1950, perks: 'Guaranteed 10-min mic performance slot + set audio recording' }
    ],
  },
  {
    id: 'rock',
    title: 'Rock Legends Reunion',
    artistOrHost: 'The Velvet Echoes',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'tonight',
    theme: 'plum',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '19:00',
    basePrice: 1499,
    capacity: 60,
    sold: 52,
    isLive: true,
    imageUrl: '/assets/events/ev_rock.jpg',
    badge: '⚡ Past Legend Set',
    featured: false,
    room: 'Main Stage (40–60 Pax)',
    decibels: '98 dB Peak · High Energy',
    description: 'An electrifying night celebrating iconic guitar riffs, drum jams, and legendary rock anthems performed live at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'General Studio Pass', price: 1499, perks: 'Entry to live studio hall & acoustic lounge' },
      { id: 'vip', name: 'VIP Front Row Pass', price: 2999, perks: 'Front row seating, meet the band & welcome beverage' },
      { id: 'all', name: 'All-Access Backstage Pass', price: 5499, perks: 'Artist green room access, soundcheck invite, free studio jam hour' }
    ],
  },
  {
    id: 'jazz',
    title: 'Jazz & Blues Evening',
    artistOrHost: 'Miles Quartet',
    category: 'music',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'indigo',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Fri 30 Oct',
    timeLabel: '18:30',
    basePrice: 1250,
    capacity: 20,
    sold: 16,
    isLive: true,
    imageUrl: '/assets/events/ev_jazz.jpg',
    badge: '🎷 Intimate Studio Session',
    featured: true,
    room: 'Acoustic Lounge (8–15 Pax)',
    decibels: '78 dB Mellow · Vinyl Tone',
    description: 'Immerse yourself in smooth saxophone melodies, soulful electric blues, and world-class live improvisation at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Studio Entry Pass', price: 1250, perks: 'Open seating in acoustic lounge' },
      { id: 'vip', name: 'Reserved Table Seating', price: 2450, perks: 'Reserved cafe table, complimentary artisanal coffee' },
      { id: 'all', name: 'VIP Studio Patron', price: 4250, perks: 'Front table, artist meet & greet, exclusive live vinyl recording' }
    ],
  },
  {
    id: 'hiphop',
    title: 'Hip Hop & Cypher Showcase',
    artistOrHost: 'Apex Rhymes & DJ Cipher',
    category: 'culture',
    lineup: 'open-mic',
    dateBucket: 'week',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Sat 14 Nov',
    timeLabel: '20:00',
    basePrice: 1350,
    capacity: 60,
    sold: 41,
    isLive: true,
    imageUrl: '/assets/concert_crowd.jpg',
    badge: '🎤 Live Cypher Session',
    featured: false,
    room: 'Main Stage (40–60 Pax)',
    decibels: '94 dB 808s · Sub Bass',
    description: 'Freestyle cyphers, chart-topping lyricists, and high-energy 808 beats live on mic at Kesari - The Memory Studio.',
    tiers: [
      { id: 'ga', name: 'Cypher Entry', price: 1350, perks: 'Standing room & cypher floor' },
      { id: 'vip', name: 'VIP Mosh & Front Row', price: 2750, perks: 'Floor access next to speakers & wireless mic cypher slot' },
      { id: 'all', name: 'Artist Backstage Circle', price: 4800, perks: 'Green room pass, open mic battle priority' }
    ],
  },
  {
    id: 'electronic',
    title: 'Modular Synth & Ambient Night',
    artistOrHost: 'Klangwelt Collective',
    category: 'nightlife',
    lineup: 'jam-sessions',
    dateBucket: 'week',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'NYE 31 Dec',
    timeLabel: '21:00',
    basePrice: 1850,
    capacity: 50,
    sold: 44,
    isLive: true,
    imageUrl: '/assets/fluid_art.jpg',
    badge: '🎆 Studio NYE Special',
    featured: true,
    room: '360° Studio Hall (50 Pax)',
    decibels: '96 dB Analog · Sub Bass',
    description: 'An intimate 360-degree audio immersion with live analog modular synths, ambient light projections, and deep bass at Kesari Studio, Bangalore.',
    tiers: [
      { id: 'ga', name: 'Studio Entry Pass', price: 1850, perks: 'Full audio visual access' },
      { id: 'vip', name: 'VIP Acoustic Lounge Seat', price: 3600, perks: 'Front row studio seating, priority beverage service' },
      { id: 'all', name: 'All-Night Studio VIP', price: 6200, perks: 'All-night access, sound engineer session invite' }
    ],
  },
  {
    id: 'standup-comedy',
    title: 'Stand-Up Comedy & Storytelling Night',
    artistOrHost: 'Bangalore Comedy Collective Live',
    category: 'culture',
    lineup: 'comedy-show',
    dateBucket: 'tonight',
    theme: 'ember',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '20:30',
    basePrice: 499,
    capacity: 50,
    sold: 38,
    isLive: true,
    imageUrl: '/assets/events/ev_comedy_kesari.jpg',
    badge: '😂 Stand-Up Comedy',
    featured: true,
    room: 'Main Acoustic Hall (50 Pax)',
    decibels: '84 dB Comedy & Laughter',
    description: 'Non-stop laughter, sharp observational humor, and hilarious storytelling live on the Kesari stage in Koramangala.',
    tiers: [
      { id: 'standard', name: 'Comedy Pass', price: 499, perks: 'Entry + front seating' }
    ],
  },
  {
    id: 'dance-workshop',
    title: 'Contemporary Dance Practice & Masterclass',
    artistOrHost: 'Rhythm Movement Crew',
    category: 'culture',
    lineup: 'workshops',
    dateBucket: 'week',
    theme: 'cerulean',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    dateLabel: 'Sun 8 Nov',
    timeLabel: '11:00',
    basePrice: 799,
    capacity: 30,
    sold: 19,
    isLive: true,
    imageUrl: '/assets/events/ev_dance_kesari.jpg',
    badge: '💃 Dance Studio Session',
    featured: false,
    room: 'Studio Rehearsal Floor (30 Pax)',
    decibels: '80 dB Groove & Rhythm',
    description: 'Choreography, body isolations, and synchronized dance movement on our professional sprung wood floor at Kesari.',
    tiers: [
      { id: 'workshop', name: 'Workshop Pass', price: 799, perks: '2-hour masterclass + video footage' }
    ],
  },
  {
    id: 'evt-neon-monolith',
    title: 'Monolith AV Live',
    artistOrHost: 'Kora & Vektor',
    category: 'nightlife',
    lineup: 'workshops',
    dateBucket: 'tonight',
    theme: 'plum',
    venue: 'Main Studio Hall · Kesari',
    city: 'Bangalore',
    dateLabel: 'Tonight',
    timeLabel: '22:00',
    basePrice: 1499,
    capacity: 220,
    sold: 182,
    isLive: true,
    imageUrl: '/src/assets/images/event_electronic_stage_1794904551209.jpg',
    badge: 'Electronic Stage',
    featured: false,
    description: 'Spatial warehouse electronic showcase with synchronized laser monoliths and analog modular synthesis at Kesari Studio.',
  },
];

export const INITIAL_PASSES: TicketPass[] = [
  {
    id: 'pass-seed-1',
    eventId: 'amour',
    eventTitle: 'AMOUR – A Yash Raj Films Instrumental Tribute',
    venue: 'Kesari - The Memory Studio, Koramangala',
    dateLabel: 'Sun 1 Nov',
    timeLabel: '12:30',
    tier: 'Couple Entry Pass',
    quantity: 1,
    totalPaid: 1908,
    passCode: 'KSR-8201',
    checkedIn: true,
    theme: 'plum',
    purchasedAt: '2026-11-16T18:10:00Z',
    status: 'confirmed',
  },
  {
    id: 'pass-seed-2',
    eventId: 'soundwaves',
    eventTitle: 'Sunset Acoustic & Open Mic',
    venue: 'Kesari - The Memory Studio, Koramangala',
    dateLabel: 'Tonight',
    timeLabel: '17:00',
    tier: 'GA',
    quantity: 1,
    totalPaid: 1007,
    passCode: 'KSR-3924',
    checkedIn: false,
    theme: 'ember',
    purchasedAt: '2026-11-16T21:30:00Z',
    status: 'confirmed',
  },
];

export const INITIAL_NOTIFICATIONS: StudioNotification[] = [
  {
    id: 'notif-1',
    title: 'AMOUR Yash Raj Tribute Passes Live',
    detail: 'Acoustic quartet & candlelit score confirmed at Kesari Koramangala.',
    timeLabel: '10m ago',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'Sunset Acoustic Tonight',
    detail: 'Doors open at 16:30 for open mic check-in at Kesari Studio.',
    timeLabel: '1h ago',
    read: false,
  },
];

export function calculateTicketQuote(
  basePrice: number,
  tier: TicketTier | string,
  quantity: number
): TicketQuote {
  const safeQty = Math.max(1, Math.min(6, Math.round(quantity)));
  const safeBase = Math.max(0, basePrice);
  const multiplier = (TIER_MULTIPLIERS as Record<string, number>)[tier] ?? 1.0;
  const unitPrice = Math.round(safeBase * multiplier);
  const subtotal = unitPrice * safeQty;
  const studioFee = Math.round(subtotal * 0.06);
  return {
    unitPrice,
    subtotal,
    studioFee,
    total: subtotal + studioFee,
  };
}

export function inferSeatsFromTier(tier: Partial<EventTierOption> | null | undefined): number {
  if (!tier) return 1;
  const explicit = Number(tier.seatsPerUnit);
  if (Number.isFinite(explicit) && explicit >= 1) return Math.round(explicit);
  const name = String(tier.name || '');
  const numMatch = /(?:for|pack\s*of|bundle\s*of|x)\s*(\d+)|\b(\d+)\s*(?:tickets?|seats?|entries|pax|people)\b/i.exec(name);
  if (numMatch) {
    const parsed = Number(numMatch[1] || numMatch[2]);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) return parsed;
  }
  if (/\b(duo|couple|two)\b/i.test(name)) return 2;
  if (/\b(trio|three)\b/i.test(name)) return 3;
  if (/\b(squad|four|quartet)\b/i.test(name)) return 4;
  return 1;
}

export function getEffectiveEventTiers(
  event: Pick<StudioEvent, 'basePrice' | 'tiers' | 'allInPricing'>
): EventTierOption[] {
  const raw = Array.isArray(event.tiers) ? event.tiers.filter((t) => t && t.name && Number(t.price) > 0) : [];
  if (raw.length === 0) return [];
  const normalized = raw.map((t) => ({
    ...t,
    seatsPerUnit: inferSeatsFromTier(t),
  }));
  const hasSingleTicket = normalized.some(
    (t) =>
      t.seatsPerUnit === 1 ||
      (Number(event.basePrice) > 0 && Number(t.price) === Number(event.basePrice))
  );
  if (!hasSingleTicket && Number(event.basePrice) > 0) {
    const anyAllIn = Boolean(event.allInPricing || normalized.some((t) => t.allIn));
    return [
      {
        id: 'ticket-for-1',
        name: 'Ticket for 1',
        price: Number(event.basePrice),
        perks: '1 entry',
        seatsPerUnit: 1,
        allIn: anyAllIn,
      },
      ...normalized,
    ];
  }
  return normalized;
}

export function calculateEventTierQuote(
  event: Pick<StudioEvent, 'basePrice' | 'tiers'> & { allInPricing?: boolean },
  tierIdOrName: string,
  quantity: number
): TicketQuote & { seatsPerUnit: number; seatsCount: number; allIn: boolean } {
  const safeQty = Math.max(1, Math.min(6, Math.round(quantity)));
  const effectiveTiers = getEffectiveEventTiers(event);
  const customTier = effectiveTiers.find(
    (t) =>
      t.id.toLowerCase() === String(tierIdOrName || '').toLowerCase() ||
      t.name.toLowerCase() === String(tierIdOrName || '').toLowerCase()
  );
  if (customTier) {
    const seatsPerUnit = inferSeatsFromTier(customTier);
    const allIn = Boolean(customTier.allIn ?? event.allInPricing);
    const unitPrice = Number(customTier.price);
    const subtotal = unitPrice * safeQty;
    const studioFee = allIn ? 0 : Math.round(subtotal * 0.06);
    return {
      unitPrice,
      subtotal,
      studioFee,
      total: subtotal + studioFee,
      seatsPerUnit,
      seatsCount: seatsPerUnit * safeQty,
      allIn,
    };
  }
  const baseQuote = calculateTicketQuote(event.basePrice, tierIdOrName, safeQty);
  return {
    ...baseQuote,
    seatsPerUnit: 1,
    seatsCount: safeQty,
    allIn: false,
  };
}

export function getRemainingSeats(event: StudioEvent): number {
  return Math.max(0, event.capacity - event.sold);
}

export function filterEvents(
  events: StudioEvent[],
  category: EventCategory | 'all',
  query: string,
  lineup: LineupType = 'all',
  dateBucket: DateBucket = 'all',
  includePast: boolean = false
): StudioEvent[] {
  const normalizedQuery = query.trim().toLowerCase();
  const nowMs = Date.now();

  const filtered = events.filter((evt) => {
    const past = isPastEvent(evt, nowMs);

    if (dateBucket === 'past') {
      if (!past) return false;
    } else if (!includePast) {
      if (past || !evt.isLive) return false;
    }

    if (category !== 'all' && evt.category !== category) {
      return false;
    }
    if (lineup !== 'all' && evt.lineup !== lineup) {
      return false;
    }
    if (dateBucket !== 'all' && dateBucket !== 'past' && evt.dateBucket !== dateBucket) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = `${evt.title} ${evt.artistOrHost} ${evt.venue} ${evt.city} ${evt.category} ${evt.lineup}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return filtered.sort((a, b) => {
    const ta = parseEventStartTimestamp(a, nowMs) ?? 0;
    const tb = parseEventStartTimestamp(b, nowMs) ?? 0;
    return dateBucket === 'past' ? tb - ta : ta - tb;
  });
}

export function toggleSavedId(savedIds: string[], eventId: string): string[] {
  return savedIds.includes(eventId)
    ? savedIds.filter((id) => id !== eventId)
    : [eventId, ...savedIds];
}

function random4Digit(): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return 1000 + (arr[0] % 9000);
  }
  return 1000 + Math.floor(Math.random() * 9000);
}

export function generatePassCode(_seedIndex?: number): string {
  return `DST-${random4Digit()}`;
}

export function purchaseTickets(
  events: StudioEvent[],
  passes: TicketPass[],
  params: {
    eventId: string;
    tier: TicketTier | string;
    quantity: number;
    timestamp?: string;
    utr?: string;
    status?: 'confirmed' | 'pending_review';
  }
): { ok: true; events: StudioEvent[]; passes: TicketPass[]; mintedPass: TicketPass } | { ok: false; error: string } {
  const target = events.find((e) => e.id === params.eventId);
  if (!target) {
    return { ok: false, error: 'Event not found.' };
  }
  if (!target.isLive) {
    return { ok: false, error: 'Ticket sales are currently paused for this event.' };
  }
  if (!Number.isInteger(params.quantity) || params.quantity < 1 || params.quantity > 6) {
    return { ok: false, error: 'Select between 1 and 6 tickets per booking.' };
  }
  const remaining = getRemainingSeats(target);
  if (params.quantity > remaining) {
    return { ok: false, error: `Only ${remaining} seats left for ${target.title}.` };
  }

  // Check if custom tier matches
  const customTier = target.tiers?.find(t => t.id === params.tier || t.name === params.tier);
  const quote = calculateEventTierQuote(target, params.tier, params.quantity);
  const total = quote.total;

  const mintedPass: TicketPass = {
    id: `pass-${Date.now()}-${passes.length + 1}`,
    eventId: target.id,
    eventTitle: target.title,
    venue: target.venue,
    dateLabel: target.dateLabel,
    timeLabel: target.timeLabel,
    tier: customTier ? customTier.name : params.tier,
    quantity: quote.seatsCount,
    totalPaid: total,
    passCode: generatePassCode(passes.length + target.sold + quote.seatsCount),
    checkedIn: false,
    theme: target.theme,
    purchasedAt: params.timestamp ?? new Date().toISOString(),
    utr: params.utr,
    status: params.status || 'confirmed',
  };

  const nextEvents = events.map((e) =>
    e.id === target.id ? { ...e, sold: e.sold + params.quantity } : e
  );
  const nextPasses = [mintedPass, ...passes];

  return { ok: true, events: nextEvents, passes: nextPasses, mintedPass };
}

export function createServiceBooking(
  bookings: StudioBooking[],
  params: {
    option: ServiceOption;
    duration: number;
    scheduleNote: string;
    status?: StudioBooking['status'];
  }
): { ok: true; bookings: StudioBooking[]; created: StudioBooking } | { ok: false; error: string } {
  if (!Number.isInteger(params.duration) || params.duration < 1 || params.duration > 12) {
    return { ok: false, error: 'Duration must be between 1 and 12.' };
  }
  const safeDuration = params.duration;
  const totalPaid = params.option.rate * safeDuration;
  const created: StudioBooking = {
    id: `svc-${Date.now()}-${bookings.length + 1}`,
    kind: params.option.kind,
    title: params.option.name,
    detail:
      params.scheduleNote.trim() ||
      `${safeDuration} ${params.option.unitLabel} reservation at Kesari Studio`,
    hoursOrMonths: safeDuration,
    totalPaid,
    bookingCode: `SVC-${random4Digit()}`,
    createdAt: new Date().toISOString(),
    status: params.status ?? 'pending_review',
  };
  return { ok: true, bookings: [created, ...bookings], created };
}

export function togglePassCheckIn(passes: TicketPass[], passId: string): TicketPass[] {
  return passes.map((p) => (p.id === passId ? { ...p, checkedIn: true } : p));
}

export function toggleEventLiveStatus(events: StudioEvent[], eventId: string): StudioEvent[] {
  return events.map((e) => (e.id === eventId ? { ...e, isLive: !e.isLive } : e));
}

export function incrementEventCheckInOrSold(
  events: StudioEvent[],
  eventId: string,
  delta: number
): StudioEvent[] {
  return events.map((e) => {
    if (e.id !== eventId) return e;
    const nextSold = Math.max(0, Math.min(e.capacity, e.sold + delta));
    return { ...e, sold: nextSold };
  });
}

const THEME_DEFAULT_IMAGE: Record<GradientTheme, string> = {
  plum: '/assets/events/kesari_stage_inside.jpg',
  indigo: '/assets/events/kesari_stage_inside.jpg',
  cerulean: '/assets/events/kesari_stage_inside.jpg',
  ember: '/assets/events/kesari_stage_inside.jpg',
};

export function createStudioEvent(
  events: StudioEvent[],
  input: CreateEventInput
): { ok: true; events: StudioEvent[]; created: StudioEvent } | { ok: false; error: string } {
  const title = input.title.trim();
  const venue = input.venue.trim();
  const dateLabel = input.dateLabel.trim();
  const timeLabel = input.timeLabel.trim();

  if (title.length < 3) {
    return { ok: false, error: 'Event title must be at least 3 characters.' };
  }
  if (venue.length < 2) {
    return { ok: false, error: 'Venue name is required.' };
  }
  if (!dateLabel || !timeLabel) {
    return { ok: false, error: 'Date and time are required.' };
  }
  if (!Number.isFinite(input.basePrice) || input.basePrice < 100) {
    return { ok: false, error: 'Ticket price must be at least ₹100.' };
  }
  if (!Number.isFinite(input.capacity) || input.capacity < 10) {
    return { ok: false, error: 'Capacity must be at least 10 guests.' };
  }

  const created: StudioEvent = {
    id: `evt-${Date.now()}`,
    title,
    artistOrHost: input.artistOrHost.trim() || 'Kesari Resident Artist',
    category: input.category,
    lineup: input.lineup ?? 'open-mic',
    dateBucket: 'week',
    theme: input.theme,
    venue,
    city: input.city.trim() || 'Bangalore',
    dateLabel,
    timeLabel,
    basePrice: Math.round(input.basePrice),
    capacity: Math.round(input.capacity),
    sold: 0,
    isLive: true,
    imageUrl: input.imageUrl || THEME_DEFAULT_IMAGE[input.theme],
    description:
      input.description.trim() ||
      'Curated live session hosted at Kesari - The Memory Studio with acoustic treatment, stage lighting, and intimate seating.',
    badge: input.badge,
    featured: input.featured,
    tiers: input.tiers && input.tiers.length > 0 ? input.tiers : undefined,
    shows: input.shows && input.shows.length > 0 ? input.shows : undefined,
    isRecurring: Boolean(input.isRecurring),
    recurrenceRule: input.isRecurring ? (input.recurrenceRule?.trim() || 'Weekly') : undefined,
  };

  return { ok: true, events: [created, ...events], created };
}

export function computeStudioMetrics(events: StudioEvent[], passes: TicketPass[]): StudioMetrics {
  const grossRevenue = events.reduce((sum, evt) => sum + evt.sold * evt.basePrice, 0);
  const totalSold = events.reduce((sum, evt) => sum + evt.sold, 0);
  const totalCapacity = events.reduce((sum, evt) => sum + evt.capacity, 0);
  const activeEventsCount = events.filter((e) => e.isLive).length;
  const checkedInPasses = passes.filter((p) => p.checkedIn).length;
  const totalPasses = passes.length;
  const attendanceRate = totalCapacity > 0 ? Math.round((totalSold / totalCapacity) * 100) : 0;

  return {
    grossRevenue,
    totalSold,
    totalCapacity,
    activeEventsCount,
    checkedInPasses,
    totalPasses,
    attendanceRate,
  };
}

export function formatCurrencyINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface UpiAppOptions {
  amount: number;
  payeeName?: string;
  upiId?: string;
  note?: string;
  ref?: string;
}

export interface UpiAppLinks {
  intent: string;
  gpay: string;
  phonepe: string;
  paytm: string;
  cred: string;
  bhim: string;
}

export function generateUpiUrl(params: UpiAppOptions): string {
  const upiId = params.upiId || KESARI_CONTACT.upiId;
  const pn = encodeURIComponent(params.payeeName || KESARI_CONTACT.payeeName);
  const am = params.amount.toFixed(2);
  const tn = encodeURIComponent(params.note || params.ref || 'Kesari Studio Booking');
  const tr = encodeURIComponent(params.ref || `KSR${Date.now()}`);
  return `upi://pay?pa=${upiId}&pn=${pn}&am=${am}&cu=INR&tn=${tn}&tr=${tr}`;
}

export function getUpiAppLinks(params: UpiAppOptions): UpiAppLinks {
  const upiId = params.upiId || KESARI_CONTACT.upiId;
  const pn = encodeURIComponent(params.payeeName || KESARI_CONTACT.payeeName);
  const am = params.amount.toFixed(2);
  const tn = encodeURIComponent(params.note || params.ref || 'Kesari Studio Pass');
  const tr = encodeURIComponent(params.ref || `KSR${Date.now()}`);
  const query = `pa=${upiId}&pn=${pn}&am=${am}&cu=INR&tn=${tn}&tr=${tr}`;

  return {
    intent: `upi://pay?${query}`,
    gpay: `tez://upi/pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
    paytm: `paytmmp://pay?${query}`,
    cred: `cred://pay?${query}`,
    bhim: `bhim://pay?${query}`,
  };
}

export function isValidUpiUtr(utr: string): boolean {
  if (!utr) return false;
  const clean = utr.trim().replace(/\s+/g, '');
  // Standard NPCI UPI UTR is 12 digits (or 8-16 alphanumeric reference)
  return /^\d{12}$/.test(clean) || (/^[a-zA-Z0-9]{8,18}$/.test(clean) && /\d/.test(clean));
}

// Built-in parser for Fydo URLs and HTML source code
export function parseFydoHTMLOrUrl(input: string) {
  const result = {
    title: '',
    description: '',
    image: '',
    price: 1800,
    date: 'Sun 1 Nov',
    time: '12:30',
    venue: 'Kesari - The Memory Studio, Koramangala',
    city: 'Bangalore',
    category: 'nightlife' as EventCategory,
    theme: 'plum' as GradientTheme,
    lineup: 'open-mic' as Exclude<LineupType, 'all'>,
    capacity: 40,
    tiers: [
      { id: 'couple', name: 'Couple Entry Pass', price: 1800, perks: 'Entry for 2 guests to the live tribute session' },
      { id: 'vip-couple', name: 'VIP Front Row Couple Pass', price: 2500, perks: 'Stage-front seating for 2 + 2 coffees' }
    ] as EventTierOption[],
  };

  if (input.includes('amour-a-yash-raj-films-instrumental-tribute') || input.toLowerCase().includes('yash raj')) {
    return {
      ...result,
      title: 'AMOUR – A Yash Raj Films Instrumental Tribute',
      category: 'nightlife' as EventCategory,
      theme: 'plum' as GradientTheme,
      date: 'Sun 1 Nov',
      time: '12:30',
      venue: 'Kesari - The Memory Studio, Koramangala',
      city: 'Bangalore',
      price: 1800,
      image: 'https://dpak4w7tblqv8.cloudfront.net/EVENTS/dcbc1dbf-772d-4abb-9027-6f512bd5ba34.jpeg',
      description: "Some melodies never grow old. Amour brings the magic of Yash Raj Films' iconic musical universe to life through a live instrumental tribute at Kesari - The Memory Studio, Bengaluru.",
    };
  }

  // Attempt to parse JSON-LD inside HTML
  const jsonLdMatch = input.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
  if (jsonLdMatch && jsonLdMatch[1]) {
    try {
      const data = JSON.parse(jsonLdMatch[1].trim());
      if (data.name) result.title = data.name;
      if (data.description) result.description = data.description;
      if (data.image) result.image = Array.isArray(data.image) ? data.image[0] : (typeof data.image === 'string' ? data.image : data.image.url || '');
      if (data.startDate) {
        const d = new Date(data.startDate);
        if (!isNaN(d.getTime())) {
          result.date = d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
          result.time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        }
      }
      if (data.location && (data.location.name || data.location.address)) {
        result.venue = data.location.name || result.venue;
      }
      if (data.offers) {
        const offer = Array.isArray(data.offers) ? data.offers[0] : data.offers;
        if (offer && offer.price) result.price = Number(offer.price) || result.price;
      }
    } catch {}
  }

  // Fallback OpenGraph
  const ogTitle = input.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) || input.match(/<title>([^<]+)<\/title>/i);
  if (ogTitle && ogTitle[1] && !result.title) {
    result.title = ogTitle[1]
      .replace(/\s*-\s*Book Tickets\s*\|\s*Greet.*$/i, '')
      .replace(/\s*\|\s*(?:Fydo|Greet).*$/i, '')
      .trim();
  }

  const ogImage = input.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                  input.match(/https:\/\/[a-z0-9.-]+\.cloudfront\.net\/EVENTS\/[a-zA-Z0-9-]+\.(?:jpeg|jpg|png|webp)/i);
  if (ogImage && (ogImage[1] || ogImage[0]) && !result.image) {
    result.image = (ogImage[1] || ogImage[0]).replace(
      /^https?:\/\/fydoprod\.s3\.ap-south-1\.amazonaws\.com\//i,
      'https://dpak4w7tblqv8.cloudfront.net/'
    );
  }

  const ogDesc = input.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
  if (ogDesc && ogDesc[1] && !result.description) {
    result.description = ogDesc[1].trim();
  }

  const priceMatch = input.match(/₹\s*([0-9,]+)/) || input.match(/INR\s*([0-9,]+)/i);
  if (priceMatch && priceMatch[1]) {
    result.price = parseInt(priceMatch[1].replace(/,/g, ''), 10);
  }

  if (!result.title && input.includes('fydo.in/')) {
    const slug = input.split('fydo.in/')[1]?.split('?')[0]?.split('/')[0] || '';
    if (slug) {
      result.title = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
  }

  return result;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function getKolkataDateParts(ms: number): { year: number; month: number; day: number } {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
  const [y, m, d] = formatted.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

function parseTimeLabel(timeLabel: string): { hours: number; minutes: number } {
  const raw = String(timeLabel || '').trim();
  const ampmMatch = raw.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const period = ampmMatch[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return { hours: h, minutes: m };
  }
  const hmMatch = raw.match(/(\d{1,2}):(\d{2})/);
  if (hmMatch) {
    return {
      hours: Math.min(23, Math.max(0, parseInt(hmMatch[1], 10))),
      minutes: Math.min(59, Math.max(0, parseInt(hmMatch[2], 10))),
    };
  }
  return { hours: 19, minutes: 0 };
}

/**
 * Parses an event's dateLabel and timeLabel in Asia/Kolkata (+05:30) timezone.
 * Returns epoch milliseconds, or null if invalid.
 */
export function parseEventStartTimestamp(evt: StudioEvent, nowMs: number = Date.now()): number | null {
  const dateRaw = String(evt.dateLabel || '').trim();
  if (!dateRaw) return null;

  const { hours, minutes } = parseTimeLabel(evt.timeLabel);
  const hh = String(hours).padStart(2, '0');
  const min = String(minutes).padStart(2, '0');

  const todayKolkata = getKolkataDateParts(nowMs);
  let year = todayKolkata.year;
  let month = todayKolkata.month;
  let day = todayKolkata.day;

  const lower = dateRaw.toLowerCase();

  if (lower === 'tonight' || lower === 'today') {
    // Use today's Kolkata date
  } else if (lower === 'tomorrow') {
    const tmr = getKolkataDateParts(nowMs + 24 * 60 * 60 * 1000);
    year = tmr.year;
    month = tmr.month;
    day = tmr.day;
  } else {
    const isoMatch = dateRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const dmyMatch = dateRaw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})$/);
    if (isoMatch) {
      year = parseInt(isoMatch[1], 10);
      month = parseInt(isoMatch[2], 10) - 1;
      day = parseInt(isoMatch[3], 10);
    } else if (dmyMatch) {
      day = parseInt(dmyMatch[1], 10);
      month = parseInt(dmyMatch[2], 10) - 1;
      year = parseInt(dmyMatch[3], 10);
    } else {
      const monthMatch = lower.match(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/);
      const dayMatch = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
      const yearMatch = lower.match(/\b(20\d{2})\b/);
      if (!monthMatch || !dayMatch) return null;
      month = MONTH_INDEX[monthMatch[1]];
      day = parseInt(dayMatch[1], 10);
      if (yearMatch) {
        year = parseInt(yearMatch[1], 10);
      } else {
        // Year-rollover guard: in Dec 2026, "Sat 9 Jan" means Jan 2027, not Jan 2026
        const testMm = String(month + 1).padStart(2, '0');
        const testDd = String(day).padStart(2, '0');
        const testTs = Date.parse(`${year}-${testMm}-${testDd}T${hh}:${min}:00+05:30`);
        if (Number.isFinite(testTs) && nowMs - testTs > 180 * 24 * 60 * 60 * 1000) {
          year += 1;
        }
      }
    }
  }

  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const isoStr = `${year}-${mm}-${dd}T${hh}:${min}:00+05:30`;
  const parsed = Date.parse(isoStr);
  return Number.isFinite(parsed) ? parsed : null;
}

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function getEventExpiryTimestamp(evt: StudioEvent, nowMs: number = Date.now()): number | null {
  if (evt.isRecurring) return null;
  const lastMs = getLastShowTimestamp(evt, nowMs);
  return lastMs !== null ? lastMs + ONE_DAY_MS : null;
}

export function isPassExpired(
  pass: Pick<TicketPass, 'status' | 'eventId' | 'dateLabel' | 'timeLabel' | 'expiresAt'>,
  events: StudioEvent[] = [],
  nowMs: number = Date.now(),
): boolean {
  if (pass.status === 'expired') return true;
  if (pass.expiresAt) {
    const expMs = Date.parse(pass.expiresAt);
    if (Number.isFinite(expMs) && nowMs >= expMs) return true;
  }
  const linked = pass.eventId ? events.find((e) => e.id === pass.eventId) : undefined;
  if (linked) {
    const expMs = getEventExpiryTimestamp(linked, nowMs);
    return expMs !== null && nowMs >= expMs;
  }
  if (pass.dateLabel) {
    const startMs = parseEventStartTimestamp(
      {
        id: pass.eventId || '',
        title: '',
        artistOrHost: '',
        category: 'music',
        lineup: 'open-mic',
        dateBucket: 'week',
        theme: 'plum',
        venue: '',
        city: '',
        dateLabel: pass.dateLabel,
        timeLabel: pass.timeLabel || '23:59',
        basePrice: 0,
        capacity: 1,
        sold: 0,
        isLive: true,
        imageUrl: '',
        description: '',
      },
      nowMs,
    );
    if (startMs !== null && nowMs >= startMs + ONE_DAY_MS) return true;
  }
  return false;
}

export function isRecordExpired(
  record: { status?: string; expiresAt?: string; eventId?: string; preferredDate?: string; eventDate?: string },
  events: StudioEvent[] = [],
  nowMs: number = Date.now(),
): boolean {
  if (record.status === 'expired') return true;
  if (record.expiresAt) {
    const expMs = Date.parse(record.expiresAt);
    if (Number.isFinite(expMs) && nowMs >= expMs) return true;
  }
  if (record.eventId) {
    const linked = events.find((e) => e.id === record.eventId);
    if (linked) {
      const expMs = getEventExpiryTimestamp(linked, nowMs);
      if (expMs !== null && nowMs >= expMs) return true;
    }
  }
  const rawDate = String(record.preferredDate || record.eventDate || '').trim();
  if (rawDate) {
    const parsedMs = parseEventStartTimestamp(
      {
        id: '',
        title: '',
        artistOrHost: '',
        category: 'music',
        lineup: 'open-mic',
        dateBucket: 'week',
        theme: 'plum',
        venue: '',
        city: '',
        dateLabel: rawDate,
        timeLabel: '23:59',
        basePrice: 0,
        capacity: 1,
        sold: 0,
        isLive: true,
        imageUrl: '',
        description: '',
      },
      nowMs,
    );
    if (parsedMs !== null && nowMs >= parsedMs + ONE_DAY_MS) return true;
  }
  return false;
}

export function getLastShowTimestamp(evt: StudioEvent, nowMs: number = Date.now()): number | null {
  const candidates: number[] = [];
  const primary = parseEventStartTimestamp(evt, nowMs);
  if (primary !== null) candidates.push(primary);

  if (Array.isArray(evt.shows) && evt.shows.length > 0) {
    for (const show of evt.shows) {
      if (!show?.dateLabel) continue;
      const showTs = parseEventStartTimestamp(
        {
          ...evt,
          dateLabel: show.dateLabel,
          timeLabel: show.endTime || show.timeLabel || evt.timeLabel,
        },
        nowMs,
      );
      if (showTs !== null) candidates.push(showTs);
    }
  }

  return candidates.length > 0 ? Math.max(...candidates) : null;
}

export function isPastEvent(evt: StudioEvent, nowMs: number = Date.now()): boolean {
  if (evt.isRecurring) return false;
  const lastMs = getLastShowTimestamp(evt, nowMs);
  return lastMs !== null && lastMs <= nowMs;
}

export function isEligibleUpcomingEvent(evt: StudioEvent, nowMs: number = Date.now()): boolean {
  if (!evt.isLive) return false;
  const status = (evt as StudioEvent & { status?: string }).status?.toLowerCase();
  if (status && ['cancelled', 'draft', 'unpublished', 'past'].includes(status)) {
    return false;
  }
  if (evt.isRecurring) return true;
  const lastMs = getLastShowTimestamp(evt, nowMs);
  return lastMs !== null && lastMs > nowMs;
}

export function getNextUpcomingEvent(
  events: StudioEvent[],
  nowMs: number = Date.now(),
): { event: StudioEvent; startMs: number } | null {
  const candidates: Array<{ event: StudioEvent; startMs: number }> = [];
  for (const evt of events) {
    if (!evt.isLive) continue;
    const status = (evt as StudioEvent & { status?: string }).status?.toLowerCase();
    if (status && ['cancelled', 'draft', 'unpublished', 'past'].includes(status)) {
      continue;
    }
    const startMs = parseEventStartTimestamp(evt, nowMs);
    if (startMs !== null && startMs > nowMs) {
      candidates.push({ event: evt, startMs });
    }
  }
  candidates.sort((a, b) => a.startMs - b.startMs);
  return candidates[0] ?? null;
}
