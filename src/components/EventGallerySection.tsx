import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, ChevronLeft, ChevronRight, X, Sparkles, Play, Pause } from 'lucide-react';

interface EventPhoto {
  id: string;
  category: 'all' | 'solo' | 'openmic' | 'music' | 'concert' | 'workshop';
  title: string;
  image: string;
}

const EVENT_PHOTOS: EventPhoto[] = [
  { id: 'ev-m02', category: 'concert',  title: 'Full House Live Concert Crowd',         image: '/assets/gallery/kesari_moment_02.jpg' },
  { id: 'ev-m03', category: 'openmic',  title: 'Audience Moments & Smiles',             image: '/assets/gallery/kesari_moment_03.jpg' },
  { id: 'ev-m04', category: 'concert',  title: 'Packed Evening Showtime',               image: '/assets/gallery/kesari_moment_04.jpg' },
  { id: 'ev-m05', category: 'music',    title: 'Acoustic Trio & Tabla Jam',             image: '/assets/gallery/kesari_moment_05.jpg' },
  { id: 'ev-m06', category: 'solo',     title: 'Spotlight Vocal Performance',           image: '/assets/gallery/kesari_moment_06.jpg' },
  { id: 'ev-m07', category: 'solo',     title: 'Acoustic Guitar Solo Session',          image: '/assets/gallery/kesari_moment_07.jpg' },
  { id: 'ev-m08', category: 'solo',     title: 'Solo Keys & Vocals Showcase',           image: '/assets/gallery/kesari_moment_08.jpg' },
  { id: 'ev-m09', category: 'solo',     title: 'Classical Tabla Solo Set',              image: '/assets/gallery/kesari_moment_09.jpg' },
  { id: 'ev-m10', category: 'solo',     title: 'Candlelight Mehfil Solo Vocal',         image: '/assets/gallery/kesari_moment_10.jpg' },
  { id: 'ev-m11', category: 'solo',     title: 'Unplugged Guitar Solo at Kesari',       image: '/assets/gallery/kesari_moment_11.jpg' },
  { id: 'ev-s04', category: 'music',    title: 'Devotional & Folk Acoustic Trio',       image: '/assets/gallery/kesari_s_04.jpg' },
  { id: 'ev-s09', category: 'music',    title: 'Group Acoustic & Jam Circle',           image: '/assets/gallery/kesari_s_09.jpg' },
  { id: 'ev-s12', category: 'solo',     title: 'Solo Violin Spotlight',                 image: '/assets/gallery/kesari_s_12.jpg' },
  { id: 'ev-s16', category: 'workshop', title: 'Studio Celebration & Gathering',        image: '/assets/gallery/kesari_s_16.jpg' },
  { id: 'ev-open1', category: 'openmic', title: 'Stand-Up & Open Mic Night',            image: '/assets/gallery/kesari_ev_openmic_new1.jpg' },
  { id: 'ev-open2', category: 'openmic', title: 'Live Stage & Audience Evening',        image: '/assets/gallery/kesari_ev_openmic_new2.jpg' },
  { id: 'ev-stage-live', category: 'concert', title: 'Live Band & Full House Audience', image: '/assets/venue/kesari_main_stage_live.png' },
  { id: 'ev-floor-mehfil', category: 'music', title: 'Floor-Seated Acoustic & Bhajan Mehfil', image: '/assets/venue/IMG20260718173645.jpg' },
  { id: 'ev-top-z01', category: 'music',   title: 'Devotional & Acoustic Mehfil',       image: '/assets/gallery/kesari_ev_top_z01.jpg' },
  { id: 'ev-top-z02', category: 'concert', title: 'Packed Full House Audience',         image: '/assets/gallery/kesari_ev_top_z02.jpg' },
  { id: 'ev-slow', category: 'music',   title: 'Slow Hour Acoustic Night',              image: '/assets/gallery/kesari_slow_hour.jpg' },
  { id: 'ev-lit',  category: 'openmic', title: 'Do.With.Lit Open Mic & Jam',            image: '/assets/gallery/kesari_dowithlit.jpg' },
  { id: 'ev-vibe', category: 'concert', title: 'Live Vocals & Crowd Energy',            image: '/assets/gallery/kesari_live_vibe.jpg' },
  { id: 'ev1', category: 'openmic',     title: 'Qala Open Mic & Poetry',                image: '/assets/gallery/kesari_ev_01.jpg' },
];

const EXTRA_EVENT_VIDEOS: Array<{
  id: string;
  category: CategoryFilter;
  src: string;
  poster: string;
  label: string;
}> = [
  { id: 'ev-vid-651-01', category: 'openmic', src: '/assets/gallery/kesari_ev_651_01.mp4', poster: '/assets/gallery/kesari_ev_651_01_poster.jpg', label: 'Interactive Open Mic Crowd' },
  { id: 'ev-vid-651-12', category: 'concert', src: '/assets/gallery/kesari_ev_651_12.mp4', poster: '/assets/gallery/kesari_ev_651_12_poster.jpg', label: 'Full House Live Show Crowd' },
  { id: 'ev-vid-651-15', category: 'music',   src: '/assets/gallery/kesari_ev_651_15.mp4', poster: '/assets/gallery/kesari_ev_651_15_poster.jpg', label: 'Floor Acoustic & Bhajan Mehfil' },
  { id: 'ev-vid-724-03', category: 'concert', src: '/assets/gallery/kesari_ev_724_03.mp4', poster: '/assets/gallery/kesari_ev_724_03_poster.jpg', label: 'Hip Hop Cypher Crowd Energy' },
  { id: 'ev-vid-724-04', category: 'concert', src: '/assets/gallery/kesari_ev_724_04.mp4', poster: '/assets/gallery/kesari_ev_724_04_poster.jpg', label: 'Wild Stone Cypher Showcase' },
  { id: 'ev-vid-724-05', category: 'openmic', src: '/assets/gallery/kesari_ev_724_05.mp4', poster: '/assets/gallery/kesari_ev_724_05_poster.jpg', label: 'Cypher Stage & Artist Spotlight' },
  { id: 'ev-s01', category: 'music',    src: '/assets/gallery/kesari_s_01.mp4', poster: '/assets/gallery/kesari_s_01_poster.jpg', label: 'Acoustic Duo Jam' },
  { id: 'ev-s02', category: 'music',    src: '/assets/gallery/kesari_s_02.mp4', poster: '/assets/gallery/kesari_s_02_poster.jpg', label: 'Acoustic Trio & Audience' },
  { id: 'ev-s03', category: 'concert',  src: '/assets/gallery/kesari_s_03.mp4', poster: '/assets/gallery/kesari_s_03_poster.jpg', label: 'Full House Crowd Energy' },
  { id: 'ev-s05', category: 'solo',     src: '/assets/gallery/kesari_s_05.mp4', poster: '/assets/gallery/kesari_s_05_poster.jpg', label: 'Solo Tabla Performance' },
  { id: 'ev-s06', category: 'solo',     src: '/assets/gallery/kesari_s_06.mp4', poster: '/assets/gallery/kesari_s_06_poster.jpg', label: 'Solo Keyboard Performance' },
  { id: 'ev-s07', category: 'solo',     src: '/assets/gallery/kesari_s_07.mp4', poster: '/assets/gallery/kesari_s_07_poster.jpg', label: 'Solo Cajon Rhythm Set' },
  { id: 'ev-s08', category: 'concert',  src: '/assets/gallery/kesari_s_08.mp4', poster: '/assets/gallery/kesari_s_08_poster.jpg', label: 'Packed Hall Under KESARI Sign' },
  { id: 'ev-s10', category: 'music',    src: '/assets/gallery/kesari_s_10.mp4', poster: '/assets/gallery/kesari_s_10_poster.jpg', label: 'Qawwali & Sufi Ensemble' },
  { id: 'ev-s11', category: 'music',    src: '/assets/gallery/kesari_s_11.mp4', poster: '/assets/gallery/kesari_s_11_poster.jpg', label: 'Mehfil & Acoustic Group Jam' },
  { id: 'ev-s13', category: 'solo',     src: '/assets/gallery/kesari_s_13.mp4', poster: '/assets/gallery/kesari_s_13_poster.jpg', label: 'Solo Keys Close-Up' },
  { id: 'ev-s14', category: 'music',    src: '/assets/gallery/kesari_s_14.mp4', poster: '/assets/gallery/kesari_s_14_poster.jpg', label: 'Violin & Keys Duet' },
  { id: 'ev-s15', category: 'solo',     src: '/assets/gallery/kesari_s_15.mp4', poster: '/assets/gallery/kesari_s_15_poster.jpg', label: 'Solo Violin Performance' },
  { id: 'ev-s17', category: 'workshop', src: '/assets/gallery/kesari_s_17.mp4', poster: '/assets/gallery/kesari_s_17_poster.jpg', label: 'Group Drum Circle' },
  { id: 'ev-s18', category: 'solo',     src: '/assets/gallery/kesari_s_18.mp4', poster: '/assets/gallery/kesari_s_18_poster.jpg', label: 'Solo Guitar & Vocals' },
  { id: 'ev-s19', category: 'solo',     src: '/assets/gallery/kesari_s_19.mp4', poster: '/assets/gallery/kesari_s_19_poster.jpg', label: 'Solo Vocalist Spotlight' },
  { id: 'ev-s20', category: 'openmic',  src: '/assets/gallery/kesari_s_20.mp4', poster: '/assets/gallery/kesari_s_20_poster.jpg', label: 'Artist & Crowd Backstage' },
  { id: 'ev-s21', category: 'music',    src: '/assets/gallery/kesari_s_21.mp4', poster: '/assets/gallery/kesari_s_21_poster.jpg', label: 'Slow Hour Band Showcase' },
  { id: 'ev-s22', category: 'openmic',  src: '/assets/gallery/kesari_s_22.mp4', poster: '/assets/gallery/kesari_s_22_poster.jpg', label: 'Spoken Word & Storytelling' },
  { id: 'ev-s23', category: 'solo',     src: '/assets/gallery/kesari_s_23.mp4', poster: '/assets/gallery/kesari_s_23_poster.jpg', label: 'Solo Spoken Word & Mic' },
  { id: 'ev-s24', category: 'workshop', src: '/assets/gallery/kesari_s_24.mp4', poster: '/assets/gallery/kesari_s_24_poster.jpg', label: 'Bengaluru CJP Meetup' },
  { id: 'ev-s25', category: 'openmic',  src: '/assets/gallery/kesari_s_25.mp4', poster: '/assets/gallery/kesari_s_25_poster.jpg', label: 'Poetry & Crowd Spotlight' },
  { id: 'ev-s26', category: 'openmic',  src: '/assets/gallery/kesari_s_26.mp4', poster: '/assets/gallery/kesari_s_26_poster.jpg', label: 'Acoustic Open Mic Night' },
  { id: 'ev-s27', category: 'workshop', src: '/assets/gallery/kesari_s_27.mp4', poster: '/assets/gallery/kesari_s_27_poster.jpg', label: 'Dance Showcase' },
  { id: 'ev-s28', category: 'solo',     src: '/assets/gallery/kesari_s_28.mp4', poster: '/assets/gallery/kesari_s_28_poster.jpg', label: 'Solo Harmonium & Vocal' },
  { id: 'ev-s29', category: 'concert',  src: '/assets/gallery/kesari_s_29.mp4', poster: '/assets/gallery/kesari_s_29_poster.jpg', label: 'Packed Evening Live Show' },
];

const STUDIO_LIVE_CLIP = {
  id: 'clip8159',
  src: '/assets/events/kesari_clip_8159.mp4',
  poster: '/assets/events/kesari_clip_8159_poster.jpg',
  label: 'Studio Live Clip (0:30)',
};

const TOP2_JAM_CLIP = {
  id: 'ev-top2-jam',
  src: '/assets/gallery/kesari_ev_top2.mp4',
  poster: '/assets/gallery/kesari_ev_top2_poster.jpg',
  label: 'Group Jam & Singing Circle',
};

const JAMBOREE_CLIP = {
  id: 'jamboree',
  src: '/assets/events/jamboree_30s.mp4',
  poster: '/assets/events/jamboree_poster.jpg',
  label: 'Jamboree Live (0:30)',
};

type CategoryFilter = 'all' | 'solo' | 'openmic' | 'music' | 'concert' | 'workshop';

const FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all',      label: 'All Memories' },
  { key: 'solo',     label: 'Solo Artists' },
  { key: 'openmic',  label: 'Open Mic & Poetry' },
  { key: 'music',    label: 'Live Music & Jams' },
  { key: 'concert',  label: 'Concerts & Gigs' },
  { key: 'workshop', label: 'Workshops & Meets' },
];

function EventLightbox({
  photos,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  photos: EventPhoto[];
  index: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const photo = photos[index];

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, onPrev, onNext]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-colors"
        aria-label="Close lightbox"
      >
        <X size={18} />
      </button>

      {/* Counter */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 text-xs text-white/55 font-medium tracking-widest uppercase">
        {index + 1} / {photos.length}
      </div>

      {/* Prev */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPrev();
        }}
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-colors"
        aria-label="Previous photo"
      >
        <ChevronLeft size={20} />
      </button>

      {/* Next */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-colors"
        aria-label="Next photo"
      >
        <ChevronRight size={20} />
      </button>

      {/* Active Photo Container */}
      <motion.div
        key={photo.id}
        className="relative max-w-4xl w-full mx-auto rounded-[24px] sm:rounded-[28px] overflow-hidden shadow-2xl border border-white/10 bg-[#060814]"
        initial={{ scale: 0.93, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25, ease: [0.19, 1, 0.22, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={photo.image}
          alt={photo.title}
          className="w-full max-h-[75vh] object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src =
              'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="500"%3E%3Crect fill="%230A0B10" width="800" height="500"/%3E%3Ctext fill="%23ffffff30" font-family="sans-serif" font-size="20" x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle"%3EPhoto preview%3C/text%3E%3C/svg%3E';
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-6 py-4">
          <p className="text-white text-sm sm:text-base font-semibold">{photo.title}</p>
          <p className="text-xs text-white/50 mt-0.5">Memories are made here • Kesari Studio</p>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

export const EventGallerySection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const toggleVideoPlay = (id: string) => {
    setPlayingId((curr) => (curr === id ? null : id));
  };

  const renderVideoCard = (vid: { id: string; src: string; poster: string; label: string }) => {
    const isPlaying = playingId === vid.id;
    return (
      <button
        key={vid.id}
        type="button"
        onClick={() => toggleVideoPlay(vid.id)}
        aria-label={isPlaying ? `Pause ${vid.label}` : `Play ${vid.label}`}
        className="shrink-0 relative w-[165px] sm:w-[200px] h-[125px] sm:h-[150px] rounded-[20px] sm:rounded-[22px] overflow-hidden border border-white/12 cursor-pointer group bg-black text-left"
      >
        {isPlaying ? (
          <video
            src={vid.src}
            poster={vid.poster}
            autoPlay
            playsInline
            loop
            onEnded={() => setPlayingId((cur) => (cur === vid.id ? null : cur))}
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={vid.poster}
            alt={vid.label}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
        <span className="pointer-events-none absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center text-white">
          {isPlaying ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
        </span>
        <span className="pointer-events-none absolute bottom-2.5 left-3 right-3 text-[11px] font-semibold text-white truncate">
          {vid.label}
        </span>
      </button>
    );
  };

  const filtered =
    activeCategory === 'all'
      ? EVENT_PHOTOS
      : EVENT_PHOTOS.filter((p) => p.category === activeCategory);

  const handleOpen = useCallback((idx: number) => setLightboxIndex(idx), []);
  const handleClose = useCallback(() => setLightboxIndex(null), []);
  const handlePrev = useCallback(
    () =>
      setLightboxIndex((i) =>
        i === null ? null : (i - 1 + filtered.length) % filtered.length
      ),
    [filtered.length]
  );
  const handleNext = useCallback(
    () =>
      setLightboxIndex((i) =>
        i === null ? null : (i + 1) % filtered.length
      ),
    [filtered.length]
  );

  return (
    <>
      <section aria-label="Event Gallery" className="space-y-3.5">
        {/* Header with user tagline: Memories are made here */}
        <div className="flex items-center justify-between px-1">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-pink-400/90 block">
              Memories are made here
            </span>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-white/50" />
              <h2 className="text-base sm:text-lg font-semibold text-white">Event Gallery</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="text-xs font-medium text-white/55 hover:text-white transition-colors"
          >
            View All ({EVENT_PHOTOS.length}) ›
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setActiveCategory(f.key)}
              className={[
                'shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                activeCategory === f.key
                  ? 'bg-white text-black'
                  : 'bg-white/8 border border-white/10 text-white/60 hover:text-white hover:bg-white/12',
              ].join(' ')}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Photo & Video Strip: Studio Live Clip 1st, Group Jam Clip 2nd, first half of photos, Jamboree Live in middle, remaining photos & videos */}
        <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {activeCategory !== 'solo' && [STUDIO_LIVE_CLIP, TOP2_JAM_CLIP].map(renderVideoCard)}

          {filtered.slice(0, Math.ceil(filtered.length / 2)).map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              className="shrink-0 relative w-[165px] sm:w-[200px] h-[125px] sm:h-[150px] rounded-[20px] sm:rounded-[22px] overflow-hidden border border-white/8 cursor-pointer group"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.3, ease: [0.19, 1, 0.22, 1] }}
              onClick={() => handleOpen(idx)}
            >
              <img
                src={photo.image}
                alt={photo.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%230A0B10" width="400" height="300"/%3E%3Ctext fill="%23ffffff20" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle"%3EEvent Photo%3C/text%3E%3C/svg%3E';
                }}
              />
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1.5 p-3">
                <Maximize2 size={18} className="text-white" />
                <span className="text-white text-[11px] font-medium text-center leading-tight">
                  {photo.title}
                </span>
              </div>
            </motion.button>
          ))}

          {activeCategory !== 'solo' && [JAMBOREE_CLIP].map(renderVideoCard)}

          {filtered.slice(Math.ceil(filtered.length / 2)).map((photo, offsetIdx) => {
            const idx = Math.ceil(filtered.length / 2) + offsetIdx;
            return (
              <motion.button
                key={photo.id}
                type="button"
                className="shrink-0 relative w-[165px] sm:w-[200px] h-[125px] sm:h-[150px] rounded-[20px] sm:rounded-[22px] overflow-hidden border border-white/8 cursor-pointer group"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.3, ease: [0.19, 1, 0.22, 1] }}
                onClick={() => handleOpen(idx)}
              >
                <img
                  src={photo.image}
                  alt={photo.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%230A0B10" width="400" height="300"/%3E%3Ctext fill="%23ffffff20" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle"%3EEvent Photo%3C/text%3E%3C/svg%3E';
                  }}
                />
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1.5 p-3">
                  <Maximize2 size={18} className="text-white" />
                  <span className="text-white text-[11px] font-medium text-center leading-tight">
                    {photo.title}
                  </span>
                </div>
              </motion.button>
            );
          })}

          {EXTRA_EVENT_VIDEOS.filter(
            (v) => activeCategory === 'all' || v.category === activeCategory,
          ).map(renderVideoCard)}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <EventLightbox
            photos={filtered}
            index={lightboxIndex}
            onClose={handleClose}
            onPrev={handlePrev}
            onNext={handleNext}
          />
        )}
      </AnimatePresence>
    </>
  );
};
