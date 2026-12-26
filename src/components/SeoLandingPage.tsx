import React from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Mic2,
  Music,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { NavTab } from './LiquidPrismNav';

export type SeoLandingSlug = 'venue-rental' | 'jam-room' | 'veg-venue' | 'open-mic';

interface SeoHighlight {
  title: string;
  detail: string;
}

interface SeoFaq {
  question: string;
  answer: string;
}

interface SeoLandingConfig {
  badge: string;
  h1: string;
  lead: string;
  heroImage: string;
  heroAlt: string;
  primaryCtaLabel: string;
  primaryCtaConcept: string;
  secondaryCtaLabel: string;
  secondaryCtaTab: NavTab;
  stats: Array<{ label: string; value: string }>;
  highlightsTitle: string;
  highlights: SeoHighlight[];
  spacesHeading?: string;
  showSpaces?: boolean;
  faqs: SeoFaq[];
  gallery: Array<{ src: string; alt: string; caption: string }>;
}

export const SEO_LANDING_CONFIGS: Record<SeoLandingSlug, SeoLandingConfig> = {
  'venue-rental': {
    badge: 'Venue Rental · Koramangala 5th Block',
    h1: 'Event Venue & Hall to Rent in Bangalore',
    lead: 'Rent an acoustic-treated, non-alcoholic, vegetarian-friendly event venue in Koramangala with built-in live stage, sound system, café, green room, and elevator access for 20 to 150 guests.',
    heroImage: '/assets/venue/kesari_venue_16.jpg',
    heroAlt: 'Grove Hall live stage and event venue to rent at Kesari – The Memory Studio, Koramangala Bengaluru',
    primaryCtaLabel: 'Enquire for Venue Rental',
    primaryCtaConcept: 'Venue Rental in Koramangala Bangalore',
    secondaryCtaLabel: 'See Upcoming Events',
    secondaryCtaTab: 'schedule',
    stats: [
      { label: 'Max Capacity', value: 'Up to 150' },
      { label: 'Starting Rate', value: '₹1,000 / hr' },
      { label: 'Vibe & Menu', value: 'Veg · Alcohol-Free' },
      { label: 'Hours', value: '10 AM – 11:30 PM' },
    ],
    highlightsTitle: 'Why Organisers Rent Kesari in Bengaluru',
    highlights: [
      {
        title: 'Stage & Pro Sound Included',
        detail: 'Allen & Heath digital mixer, Shure vocal and wireless mics, stage monitors, DIs, acoustic guitars, and keyboard ready on arrival.',
      },
      {
        title: 'Non-Alcoholic, Safe & Family-Friendly',
        detail: 'A clean, alcohol-free space in Koramangala 5th Block suited for birthdays, family functions, workshops, college nights, and corporate offsites.',
      },
      {
        title: 'In-House Vegetarian Café',
        detail: 'Fresh coffee, teas, mocktails, pasta, fries, snacks, and Maggi served directly from Kesari Café.',
      },
      {
        title: 'Comfort & Accessibility',
        detail: 'Elevator/lift access, green room / changing room, separate clean washrooms, high-speed WiFi, and street parking along 60 Feet Road.',
      },
    ],
    showSpaces: true,
    spacesHeading: 'Spaces Available for Rent',
    gallery: [
      {
        src: '/assets/venue/kesari_venue_04.jpg',
        alt: 'Main Hall theatre seating layout for event rental at Kesari Koramangala Bangalore',
        caption: 'Grove Hall · Theatre Seating',
      },
      {
        src: '/assets/venue/kesari_venue_03.jpg',
        alt: 'Joy Hall intimate lounge for workshops and small gatherings in Koramangala Bengaluru',
        caption: 'Joy Hall · Intimate Lounge (35 pax)',
      },
      {
        src: '/assets/venue/kesari_venue_18.jpg',
        alt: 'Kesari vegetarian café area for meetups and dining in Koramangala 5th Block',
        caption: 'Kesari Café & Refreshment Corner',
      },
    ],
    faqs: [
      {
        question: 'How much does it cost to rent Kesari Studio in Bangalore?',
        answer: 'Starting rates are ₹1,000/hr for Grove Hall (up to 120 seating / 30 dance), ₹1,500/hr for Joy Hall (up to 35 seating), and ₹5,000/hr for a Full Kesari Studio private buyout (up to 150 guests). Final quotes depend on event type, duration, and setup.',
      },
      {
        question: 'What events can be hosted at Kesari Koramangala?',
        answer: 'Live concerts, acoustic jamming sessions, open mics, stand-up comedy, birthday celebrations, workshops, book launches, corporate offsites, town halls, and private milestone events.',
      },
      {
        question: 'Is Kesari a non-alcoholic and vegetarian venue?',
        answer: 'Yes. Kesari is a non-alcoholic, alcohol-free venue with an in-house vegetarian café. Reach out on WhatsApp for outside catering or private-buyout guidelines.',
      },
      {
        question: 'Is parking and lift access available?',
        answer: 'Yes. Street parking is available along 60 Feet Road and adjacent KHB Colony lanes, and the building has elevator/lift access plus separate washrooms.',
      },
    ],
  },

  'jam-room': {
    badge: 'Acoustic Stage & Jam Venue · Bengaluru',
    h1: 'Best Jamming Venue & Jam Room in Bangalore',
    lead: 'Plug in, jam, rehearse, or host an intimate acoustic circle in Koramangala 5th Block. Designed for musicians, indie bands, singers, and sober-friendly music communities with treated acoustics and pro sound gear.',
    heroImage: '/assets/venue/kesari_venue_17.jpg',
    heroAlt: 'Acoustic jamming stage and microphone setup at Kesari Studio Koramangala Bengaluru',
    primaryCtaLabel: 'Book Jam Space',
    primaryCtaConcept: 'Jamming Session / Band Rehearsal Booking',
    secondaryCtaLabel: 'Browse Artists & Performers',
    secondaryCtaTab: 'artists',
    stats: [
      { label: 'Rooms', value: 'Grove & Joy Hall' },
      { label: 'Starting At', value: '₹1,000 / hr' },
      { label: 'Audio Rig', value: 'Allen & Heath + Shure' },
      { label: 'Environment', value: 'Alcohol-Free · Veg Café' },
    ],
    highlightsTitle: 'Built for Real Music & Group Jamming',
    highlights: [
      {
        title: 'Live-Ready Backline & Mixer',
        detail: 'Allen & Heath digital mixer, Shure vocal/wireless microphones, powered PA speakers, stage monitors, DIs, acoustic guitars, and keyboard.',
      },
      {
        title: 'Small Jams to 120-Person Showcases',
        detail: 'Use Joy Hall (up to 35 guests) for cozy sofa jam circles, or Grove Hall (up to 120 seated) for full band rehearsals and public jam nights.',
      },
      {
        title: 'No Alcohol, Pure Music Energy',
        detail: 'A welcoming, sober-friendly jamming room where artists, college bands, and music lovers actually listen and play without bar noise.',
      },
      {
        title: 'Fuel Up Between Sets',
        detail: 'Order fresh coffee, chai, mocktails, fries, pasta, and snacks right inside the studio from 10 AM to 11:30 PM daily.',
      },
    ],
    showSpaces: true,
    spacesHeading: 'Choose Your Jamming Space',
    gallery: [
      {
        src: '/assets/venue/kesari_venue_06.jpg',
        alt: 'Drum kit and live sound mixer on stage at Kesari jam room Koramangala Bengaluru',
        caption: 'Stage Backline & Drum Setup',
      },
      {
        src: '/assets/venue/kesari_venue_12.jpg',
        alt: 'Joy Hall sofa jam circle setup at Kesari – The Memory Studio Bangalore',
        caption: 'Joy Hall · Acoustic Jam Circle',
      },
      {
        src: '/assets/venue/kesari_venue_mic_joy.jpg',
        alt: 'Branded live performance microphone inside Joy Hall Koramangala',
        caption: 'Vocal Mic & Intimate Room',
      },
    ],
    faqs: [
      {
        question: 'Can we book Kesari for private group jamming or band practice in Bangalore?',
        answer: 'Yes. Both Joy Hall (cozy lounge jams) and Grove Hall (stage and full band setup) can be booked hourly starting at ₹1,000/hr.',
      },
      {
        question: 'What instruments and audio gear are available for jamming?',
        answer: 'An Allen & Heath digital mixer, Shure wired and wireless mics, stage monitors, DIs, acoustic guitars, keyboard, plus optional sound engineer and PA rentals.',
      },
      {
        question: 'Does Kesari host public acoustic jam sessions and open mics?',
        answer: 'Yes. Check the live schedule page for upcoming public jam sessions, sing-alongs, and open mic evenings in Koramangala.',
      },
    ],
  },

  'veg-venue': {
    badge: 'Vegetarian & Non-Alcoholic Venue · Koramangala',
    h1: 'Veg & Alcohol-Free Event Venue in Bangalore',
    lead: 'Looking for a clean, welcoming, non-alcoholic venue with vegetarian food in Bengaluru? Kesari hosts family parties, community jams, birthdays, workshops, corporate offsites, and live gigs without alcohol or bar crowds.',
    heroImage: '/assets/venue/kesari_venue_09.jpg',
    heroAlt: 'Warm candlelight alcohol-free event seating at Kesari – The Memory Studio Koramangala Bengaluru',
    primaryCtaLabel: 'Plan Your Alcohol-Free Event',
    primaryCtaConcept: 'Veg & Alcohol-Free Private Event Enquiry',
    secondaryCtaLabel: 'View Veg Café Menu',
    secondaryCtaTab: 'menu',
    stats: [
      { label: 'Alcohol Policy', value: 'Alcohol-Free' },
      { label: 'Café Menu', value: 'Vegetarian' },
      { label: 'Guest Capacity', value: '20 to 150' },
      { label: 'Location', value: 'Koramangala 5th Block' },
    ],
    highlightsTitle: 'Why Groups Choose a Sober, Veg Venue in Bengaluru',
    highlights: [
      {
        title: '100% Non-Alcoholic Atmosphere',
        detail: 'Zero pub noise, safe for all age groups — from families, kids, and seniors to college clubs, acoustic fans, and corporate teams.',
      },
      {
        title: 'Vegetarian In-House Café & Mocktails',
        detail: 'Serve guests handcrafted coffee, teas, chilled coolers, pasta, fries, snacks, and comfort bites without worrying about menu mix-ups.',
      },
      {
        title: 'Live Music, Karaoke & Games Built In',
        detail: 'Turn a birthday, sangeet rehearsal, farewell, or meetup into a memorable show with our stage, mics, projector screen, and optional artists.',
      },
      {
        title: 'Central Koramangala Access',
        detail: 'Located on 60 Feet Road, KHB Colony, 5th Block — easy cab drop-off, elevator access, clean separate washrooms, and street parking.',
      },
    ],
    showSpaces: true,
    spacesHeading: 'Bookable Vegetarian & Dry Spaces',
    gallery: [
      {
        src: '/assets/venue/kesari_venue_08.jpg',
        alt: 'Birthday arch and lounge setup inside non-alcoholic venue Kesari Koramangala Bengaluru',
        caption: 'Birthdays & Family Celebrations',
      },
      {
        src: '/assets/venue/kesari_venue_18.jpg',
        alt: 'Vegetarian café dining counter at Kesari Koramangala 5th Block Bangalore',
        caption: 'In-House Vegetarian Café',
      },
      {
        src: '/assets/venue/kesari_venue_15.jpg',
        alt: 'Ribboned private event seating at Kesari – The Memory Studio Bengaluru',
        caption: 'Community & Corporate Gatherings',
      },
    ],
    faqs: [
      {
        question: 'Is alcohol allowed at Kesari – The Memory Studio?',
        answer: 'No. Kesari is a non-alcoholic, alcohol-free venue designed for music, community, family celebrations, and sober-friendly events. Please confirm all private-buyout house rules with our team before booking.',
      },
      {
        question: 'Does Kesari Café serve vegetarian food?',
        answer: 'Yes. Kesari Café serves vegetarian snacks, pasta, fries, Maggi, coffees, teas, and non-alcoholic beverages daily from 10 AM to 11:30 PM. Check with our team for any specific dietary or outside-catering requests.',
      },
      {
        question: 'Can we book a birthday party or college event here?',
        answer: 'Yes. Joy Hall fits up to 35 guests, Grove Hall fits up to 120 seated, and Full Studio buyouts accommodate up to 150 guests.',
      },
    ],
  },

  'open-mic': {
    badge: 'Live Shows & Open Mic · Koramangala',
    h1: 'Open Mic & Live Showcase Venue in Bangalore',
    lead: 'Perform poetry, stand-up comedy, storytelling, or original acoustic music on an intimate Koramangala stage with real sound engineering, green room access, and an attentive non-alcoholic audience.',
    heroImage: '/assets/events/kesari_stage_inside.jpg',
    heroAlt: 'Intimate open mic stage inside Kesari – The Memory Studio Koramangala Bengaluru',
    primaryCtaLabel: 'Host an Open Mic at Kesari',
    primaryCtaConcept: 'Host an Open Mic / Live Showcase',
    secondaryCtaLabel: 'Join Artist Roster',
    secondaryCtaTab: 'artists',
    stats: [
      { label: 'Formats', value: 'Music · Comedy · Poetry' },
      { label: 'Seating', value: '35 – 120 Guests' },
      { label: 'Sound', value: 'Shure Mics + Mixer' },
      { label: 'Audience', value: 'Listening Room' },
    ],
    highlightsTitle: 'Made for Performers & Listening Audiences',
    highlights: [
      {
        title: 'Dedicated Listening-Room Acoustics',
        detail: 'No loud bar chatter drowning out punchlines or lyrics — audiences come to experience the set.',
      },
      {
        title: 'Fast Artist & Host Onboarding',
        detail: 'Register on our Artist Directory to be discovered for showcases, house parties, pub gigs, and studio nights.',
      },
      {
        title: 'Built-In Ticketing & QR Entry',
        detail: 'Sell event passes online with Razorpay checkout and seamless digital ticket confirmation.',
      },
      {
        title: 'Green Room & Backstage Support',
        detail: 'Private changing room, separate washrooms, lift access for gear, and café refreshments on site.',
      },
    ],
    showSpaces: false,
    gallery: [
      {
        src: '/assets/venue/kesari_venue_10.jpg',
        alt: 'Joy Hall open mic performance seating at Kesari Koramangala Bengaluru',
        caption: 'Joy Hall · Open Mic Setup',
      },
      {
        src: '/assets/venue/kesari_venue_05.jpg',
        alt: 'Full house live show seating inside Kesari Grove Hall Bangalore',
        caption: 'Grove Hall · Full House Night',
      },
      {
        src: '/assets/venue/kesari_venue_16.jpg',
        alt: 'Main stage lighting and AV screen at Kesari – The Memory Studio Koramangala',
        caption: 'Main Stage & AV Screen',
      },
    ],
    faqs: [
      {
        question: 'How do I attend or perform at an open mic at Kesari Koramangala?',
        answer: 'Browse upcoming shows on the Schedule page to book audience or performer passes, or register in the Kesari Artist Directory to perform at upcoming curated nights.',
      },
      {
        question: 'Can organisers rent Kesari to run their own open mic or comedy room?',
        answer: 'Yes. Creators, comedy collectives, and clubs regularly rent Joy Hall (from ₹1,500/hr) or Grove Hall (from ₹1,000/hr) with sound system and mics included.',
      },
    ],
  },
};

const SPACE_CARDS = [
  {
    name: 'Grove Hall',
    capacity: '120 seating · 30 dance',
    rate: 'From ₹1,000 / hr',
    desc: 'Live stage, PA sound system, ideal for jamming, live gigs, comedy, workshops, and large celebrations.',
  },
  {
    name: 'Joy Hall',
    capacity: '35 seating',
    rate: 'From ₹1,500 / hr',
    desc: 'Cozy lounge seating, ideal for acoustic jam circles, intimate birthdays, discussions, and meetings.',
  },
  {
    name: 'Full Kesari Studio',
    capacity: 'Up to 150 guests',
    rate: 'From ₹5,000 / hr',
    desc: 'Private full-venue buyout including live stage, sound setup, café access, and exclusive floor privacy.',
  },
];

const RELATED_PAGES: Array<{ slug: SeoLandingSlug; href: string; label: string }> = [
  { slug: 'venue-rental', href: '/venue-rental-bangalore', label: 'Venue Rental Bangalore' },
  { slug: 'jam-room', href: '/jam-room-bangalore', label: 'Jam Room & Acoustic Stage' },
  { slug: 'veg-venue', href: '/alcohol-free-veg-venue-bangalore', label: 'Veg & Alcohol-Free Venue' },
  { slug: 'open-mic', href: '/open-mic-bangalore', label: 'Open Mic Bangalore' },
];

interface SeoLandingPageProps {
  slug: SeoLandingSlug;
  onEnquireSpace: (concept: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const SeoLandingPage: React.FC<SeoLandingPageProps> = ({
  slug,
  onEnquireSpace,
  onNavigateTab,
}) => {
  const cfg = SEO_LANDING_CONFIGS[slug];
  const whatsappHref = `https://wa.me/917760539955?text=${encodeURIComponent(
    `Hi Kesari Studio! I would like to enquire about: ${cfg.primaryCtaConcept}.`
  )}`;

  return (
    <article className="space-y-8 sm:space-y-10 pb-6">
      {/* Hero */}
      <section className="relative rounded-[28px] overflow-hidden border border-white/10 bg-[#0A0B10]">
        <div className="relative h-[260px] sm:h-[340px]">
          <img
            src={cfg.heroImage}
            alt={cfg.heroAlt}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/65 to-black/25" />
          <div className="absolute inset-0 p-5 sm:p-8 flex flex-col justify-end gap-3">
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-black/60 border border-[#D8FF48]/40 text-[11px] font-semibold uppercase tracking-wider text-[#D8FF48] backdrop-blur-md">
              <Sparkles className="w-3 h-3" />
              {cfg.badge}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight max-w-3xl leading-tight">
              {cfg.h1}
            </h1>
            <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
              {cfg.lead}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onEnquireSpace(cfg.primaryCtaConcept)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D8FF48] hover:bg-[#c8f034] text-black text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>{cfg.primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs sm:text-sm font-medium transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#4ADE80]" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigateTab(cfg.secondaryCtaTab)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/50 hover:bg-white/10 border border-white/15 text-white/85 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                <span>{cfg.secondaryCtaLabel}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Key Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/10 bg-white/[0.02]">
          {cfg.stats.map((s) => (
            <div key={s.label} className="p-4 sm:p-5 border-r border-b sm:border-b-0 border-white/[0.07] last:border-r-0">
              <p className="text-[11px] uppercase tracking-wider text-white/45">{s.label}</p>
              <p className="mt-1 text-sm sm:text-base font-semibold text-white">{s.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Highlights */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          {slug === 'jam-room' ? (
            <Music className="w-4 h-4 text-[#D8FF48]" />
          ) : slug === 'veg-venue' ? (
            <ShieldCheck className="w-4 h-4 text-[#D8FF48]" />
          ) : slug === 'open-mic' ? (
            <Mic2 className="w-4 h-4 text-[#D8FF48]" />
          ) : (
            <Users className="w-4 h-4 text-[#D8FF48]" />
          )}
          <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
            {cfg.highlightsTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {cfg.highlights.map((h) => (
            <div
              key={h.title}
              className="rounded-[22px] bg-[#0B0C12] border border-white/10 p-5 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-[#D8FF48] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-semibold text-white">{h.title}</h3>
                <p className="text-xs sm:text-sm text-white/65 leading-relaxed">{h.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bookable Spaces */}
      {cfg.showSpaces && (
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight px-1">
            {cfg.spacesHeading || 'Available Spaces'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SPACE_CARDS.map((space) => (
              <div
                key={space.name}
                className="rounded-[22px] bg-white/[0.04] border border-white/10 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{space.name}</h3>
                    <span className="text-xs font-semibold text-[#D8FF48] whitespace-nowrap">
                      {space.rate}
                    </span>
                  </div>
                  <p className="text-xs text-white/50">{space.capacity}</p>
                  <p className="text-xs sm:text-sm text-white/70 leading-relaxed">{space.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnquireSpace(`${space.name} (${cfg.primaryCtaConcept})`)}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#D8FF48] hover:text-black text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Check Availability
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Photo Strip */}
      <section className="space-y-3.5">
        <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight px-1">
          Inside Kesari Studio, Koramangala
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {cfg.gallery.map((g) => (
            <figure
              key={g.src}
              className="rounded-[20px] overflow-hidden border border-white/10 bg-[#0B0C12]"
            >
              <img
                src={g.src}
                alt={g.alt}
                loading="lazy"
                decoding="async"
                className="w-full h-48 object-cover"
              />
              <figcaption className="px-4 py-2.5 text-xs font-medium text-white/75">
                {g.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-3.5">
        <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight px-1">
          Frequently Asked Questions
        </h2>
        <div className="space-y-2.5">
          {cfg.faqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-[20px] bg-[#0B0C12] border border-white/10 px-5 py-4"
            >
              <summary className="list-none flex items-center justify-between gap-3 cursor-pointer text-sm sm:text-base font-medium text-white">
                <span>{faq.question}</span>
                <span className="text-white/45 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
              </summary>
              <p className="mt-2.5 text-xs sm:text-sm text-white/70 leading-relaxed">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Location & Direct Contact Bar */}
      <section className="rounded-[24px] bg-white/[0.04] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <MapPin className="w-4 h-4 text-[#D8FF48] shrink-0" />
            Kesari – The Memory Studio
          </p>
          <p className="text-xs sm:text-sm text-white/65">
            #33, 60 Feet Road, KHB Colony, 5th Block, Koramangala, Bengaluru – 560095 · Open daily 10:00 AM – 11:30 PM
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href="tel:+917760539955"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            +91 77605 39955
          </a>
          <button
            type="button"
            onClick={() => onNavigateTab('schedule')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            Events
          </button>
        </div>
      </section>

      {/* Related SEO Pages */}
      <nav aria-label="Explore more at Kesari" className="flex flex-wrap gap-2 pt-1">
        {RELATED_PAGES.filter((p) => p.slug !== slug).map((p) => (
          <a
            key={p.slug}
            href={p.href}
            onClick={(e) => {
              e.preventDefault();
              onNavigateTab(p.slug);
            }}
            className="px-3.5 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs text-white/75 hover:text-white transition-colors"
          >
            {p.label} →
          </a>
        ))}
      </nav>
    </article>
  );
};
