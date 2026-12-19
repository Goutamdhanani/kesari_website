import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  AudioWaveform,
  MessageCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { KESARI_CONTACT, formatCurrencyINR } from '../utils/studioLogic';

export type ActivityCategory =
  | 'All'
  | 'Entertainment'
  | 'Games & Rides'
  | 'Effects & Setup'
  | 'Food & Fun';

export interface EventActivityItem {
  id: string;
  num: number;
  title: string;
  category: Exclude<ActivityCategory, 'All'>;
  price: number | null;
  image: string;
}

export const EVENT_ACTIVITIES: EventActivityItem[] = [
  { id: 'act-01', num: 1, title: 'LED Screen (6 × 8 ft)', category: 'Effects & Setup', price: 6000, image: '/assets/activities/activity_01.jpg' },
  { id: 'act-02', num: 2, title: 'Bubble Machine', category: 'Effects & Setup', price: 2500, image: '/assets/activities/activity_02.jpg' },
  { id: 'act-03', num: 3, title: 'Cloud Effect (Low Fog)', category: 'Effects & Setup', price: 10000, image: '/assets/activities/activity_03.jpg' },
  { id: 'act-04', num: 4, title: 'Paper Blaster', category: 'Effects & Setup', price: null, image: '/assets/activities/activity_04.jpg' },
  { id: 'act-05', num: 5, title: 'Mirror Man', category: 'Entertainment', price: null, image: '/assets/activities/activity_05.jpg' },
  { id: 'act-06', num: 6, title: 'Hallow Man', category: 'Entertainment', price: null, image: '/assets/activities/activity_06.jpg' },
  { id: 'act-07', num: 7, title: 'Kids Bowling', category: 'Games & Rides', price: 5500, image: '/assets/activities/activity_07.jpg' },
  { id: 'act-08', num: 8, title: 'Chocolate Fountain', category: 'Food & Fun', price: 4000, image: '/assets/activities/activity_08.jpg' },
  { id: 'act-09', num: 9, title: 'DJ System', category: 'Effects & Setup', price: null, image: '/assets/activities/activity_09.jpg' },
  { id: 'act-10', num: 10, title: 'Face Painting', category: 'Entertainment', price: 2800, image: '/assets/activities/activity_10.jpg' },
  { id: 'act-11', num: 11, title: 'Game Host / Emcee', category: 'Entertainment', price: 6000, image: '/assets/activities/activity_11.jpg' },
  { id: 'act-12', num: 12, title: 'Hair Beading', category: 'Entertainment', price: 3000, image: '/assets/activities/activity_12.jpg' },
  { id: 'act-13', num: 13, title: 'Juggler', category: 'Entertainment', price: 6000, image: '/assets/activities/activity_13.jpg' },
  { id: 'act-14', num: 14, title: 'Kids Train Ride', category: 'Games & Rides', price: 10000, image: '/assets/activities/activity_14.jpg' },
  { id: 'act-15', num: 15, title: 'LED Dance Floor', category: 'Effects & Setup', price: null, image: '/assets/activities/activity_15.jpg' },
  { id: 'act-16', num: 16, title: 'LED Screen Wall', category: 'Effects & Setup', price: 15360, image: '/assets/activities/activity_16.jpg' },
  { id: 'act-17', num: 17, title: 'Magician', category: 'Entertainment', price: 5000, image: '/assets/activities/activity_17.jpg' },
  { id: 'act-18', num: 18, title: 'Grand Magic Show', category: 'Entertainment', price: 10000, image: '/assets/activities/activity_18.jpg' },
  { id: 'act-19', num: 19, title: 'Mehendi Artist', category: 'Entertainment', price: 5000, image: '/assets/activities/activity_19.jpg' },
  { id: 'act-20', num: 20, title: 'Mimicry Artist', category: 'Entertainment', price: 8000, image: '/assets/activities/activity_20.jpg' },
  { id: 'act-21', num: 21, title: 'Nail Art Station', category: 'Entertainment', price: 3000, image: '/assets/activities/activity_21.jpg' },
  { id: 'act-22', num: 22, title: 'Party Makeup', category: 'Entertainment', price: 3000, image: '/assets/activities/activity_22.jpg' },
  { id: 'act-23', num: 23, title: 'Piñata Bag', category: 'Food & Fun', price: 300, image: '/assets/activities/activity_23.jpg' },
  { id: 'act-24', num: 24, title: 'Live Popcorn Stall', category: 'Food & Fun', price: 3000, image: '/assets/activities/activity_24.jpg' },
  { id: 'act-25', num: 25, title: 'Stand-Up Comedy Set', category: 'Entertainment', price: 15000, image: '/assets/activities/activity_25.jpg' },
  { id: 'act-26', num: 26, title: 'Stilt Walkers', category: 'Entertainment', price: 4000, image: '/assets/activities/activity_26.jpg' },
  { id: 'act-27', num: 27, title: 'Talking Doll / Ventriloquist', category: 'Entertainment', price: 8000, image: '/assets/activities/activity_27.jpg' },
  { id: 'act-28', num: 28, title: 'Temporary Tattoo Artist', category: 'Entertainment', price: 2500, image: '/assets/activities/activity_28.jpg' },
  { id: 'act-29', num: 29, title: 'Trampoline', category: 'Games & Rides', price: 1000, image: '/assets/activities/activity_29.jpg' },
  { id: 'act-30', num: 30, title: 'Balloon Modelling', category: 'Entertainment', price: 3000, image: '/assets/activities/activity_30.jpg' },
  { id: 'act-31', num: 31, title: 'Caricature (On Paper)', category: 'Entertainment', price: 3500, image: '/assets/activities/activity_31.jpg' },
  { id: 'act-32', num: 32, title: 'Caricature (On Mug)', category: 'Entertainment', price: 3500, image: '/assets/activities/activity_32.jpg' },
  { id: 'act-33', num: 33, title: 'Bouncy Castle (Jumbo)', category: 'Games & Rides', price: 5000, image: '/assets/activities/activity_33.jpg' },
  { id: 'act-34', num: 34, title: 'Ball Pool (Mini)', category: 'Games & Rides', price: 3500, image: '/assets/activities/activity_34.jpg' },
  { id: 'act-35', num: 35, title: 'Ball Pool (Jumbo)', category: 'Games & Rides', price: 5000, image: '/assets/activities/activity_35.jpg' },
  { id: 'act-36', num: 36, title: 'Feed the Joker Game', category: 'Games & Rides', price: 4500, image: '/assets/activities/activity_36.jpg' },
  { id: 'act-37', num: 37, title: 'Hoopla Ring Game', category: 'Games & Rides', price: 3000, image: '/assets/activities/activity_37.jpg' },
  { id: 'act-38', num: 38, title: 'Dart Game Stall', category: 'Games & Rides', price: 2000, image: '/assets/activities/activity_38.jpg' },
  { id: 'act-39', num: 39, title: 'Live Ice Gola Stall', category: 'Food & Fun', price: 3500, image: '/assets/activities/activity_39.jpg' },
  { id: 'act-40', num: 40, title: 'Sweet Corn Counter', category: 'Food & Fun', price: 4000, image: '/assets/activities/activity_40.jpg' },
  { id: 'act-41', num: 41, title: 'Balloon Shooting Game', category: 'Games & Rides', price: 2500, image: '/assets/activities/activity_41.jpg' },
  { id: 'act-42', num: 42, title: 'Bouncy Castle (Mini)', category: 'Games & Rides', price: 3500, image: '/assets/activities/activity_42.jpg' },
  { id: 'act-43', num: 43, title: 'Mechanical Bull Ride', category: 'Games & Rides', price: 23000, image: '/assets/activities/activity_43.jpg' },
  { id: 'act-44', num: 44, title: 'Camel Ride', category: 'Games & Rides', price: null, image: '/assets/activities/activity_44.jpg' },
  { id: 'act-45', num: 45, title: 'Digital Caricature', category: 'Entertainment', price: 12000, image: '/assets/activities/activity_45.jpg' },
  { id: 'act-46', num: 46, title: 'Clay Molding Workshop', category: 'Entertainment', price: 4000, image: '/assets/activities/activity_46.jpg' },
  { id: 'act-47', num: 47, title: 'Dandiya / Folk Setup', category: 'Entertainment', price: 8000, image: '/assets/activities/activity_47.jpg' },
  { id: 'act-48', num: 48, title: 'Cotton Candy Machine', category: 'Food & Fun', price: 3000, image: '/assets/activities/activity_48.jpg' },
];

const CATEGORIES: ActivityCategory[] = [
  'All',
  'Entertainment',
  'Games & Rides',
  'Effects & Setup',
  'Food & Fun',
];

interface EventExtrasPageProps {
  onBack: () => void;
  onOpenAudioRental: () => void;
}

export const EventExtrasPage: React.FC<EventExtrasPageProps> = ({
  onBack,
  onOpenAudioRental,
}) => {
  const [category, setCategory] = useState<ActivityCategory>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EVENT_ACTIVITIES.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [category, search]);

  const openActivityWhatsApp = (item: EventActivityItem) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const imageUrl = `${origin}${item.image}`;
    const priceText = item.price ? formatCurrencyINR(item.price) : 'Custom Quote';
    const lines = [
      `Hi Kesari Studio! I'd like to book this Event Activity:`,
      `*Activity:* ${item.title}`,
      `*Category:* ${item.category}`,
      `*Price:* ${priceText}`,
      `*Image:* ${imageUrl}`,
    ];
    window.open(KESARI_CONTACT.whatsappUrl(lines.join('\n')), '_blank');
  };

  return (
    <div className="max-w-6xl mx-auto py-2 sm:py-4 space-y-6 sm:space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white/85 transition-colors shrink-0 mt-0.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C084FC]" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/50">
                AUDIO &amp; EVENT EXTRAS
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
              Audio Rentals &amp; Event Activities
            </h1>
            <p className="text-xs sm:text-sm text-white/55 mt-0.5">
              Book pro PA audio gear or add live entertainment, games, effects &amp; food stalls to any event.
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Audio Gear Rentals Card */}
      <div className="relative rounded-[28px] border border-white/12 bg-gradient-to-br from-[#141226] via-[#0B0C10] to-[#0E131F] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 overflow-hidden">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/30 text-[11px] font-semibold text-purple-200">
            <AudioWaveform className="w-3.5 h-3.5" />
            <span>Audio Gear Rentals</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Rent Speakers, Mixers, Mics &amp; Live Sound
          </h2>
          <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
            Yamaha active PA speakers, portable column towers, mixers, Shure SM58 &amp; wireless mics, stands, cables, and dedicated sound engineer.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAudioRental}
          className="h-11 px-6 rounded-full bg-white hover:bg-white/90 text-[#07070A] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <span>Open Audio Rentals</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Section 2: Event Activities (48 Items) */}
      <section aria-label="Event Activities" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Event Activities ({EVENT_ACTIVITIES.length})
            </h2>
            <p className="text-xs text-white/55">
              Tap any activity to enquire or book directly on WhatsApp (+91 77605 39955).
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search magician, DJ, bull ride..."
              className="w-full h-9 pl-8 pr-3 rounded-full bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            const count =
              cat === 'All'
                ? EVENT_ACTIVITIES.length
                : EVENT_ACTIVITIES.filter((a) => a.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 h-9 px-4 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-white text-[#07070A] border-white font-semibold'
                    : 'bg-white/[0.04] text-white/70 border-white/10 hover:text-white hover:border-white/25'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Activities Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-[24px] border border-white/10 bg-white/[0.02] p-8 text-center space-y-3">
            <p className="text-sm font-medium text-white/80">No activities match &ldquo;{search}&rdquo;.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
              }}
              className="h-9 px-4 rounded-full bg-white text-[#07070A] text-xs font-semibold hover:bg-white/90"
            >
              Clear filters
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group rounded-[22px] border border-white/10 hover:border-white/25 bg-[#0B0C10] overflow-hidden flex flex-col justify-between transition-all"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#14161D]">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/assets/events/kesari_stage_inside.jpg';
                    }}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 backdrop-blur-md text-white/90 border border-white/15">
                    {item.category}
                  </span>
                </div>
                <div className="p-3.5">
                  <h3 className="text-sm font-bold text-white leading-snug">{item.title}</h3>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-white">
                  {item.price ? formatCurrencyINR(item.price) : 'Custom Quote'}
                </span>
                <button
                  type="button"
                  onClick={() => openActivityWhatsApp(item)}
                  className="h-8 px-3.5 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center gap-1 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Book</span>
                </button>
              </div>
            </article>
          ))}
        </div>
        )}
      </section>
    </div>
  );
};
