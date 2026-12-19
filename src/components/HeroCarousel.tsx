import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, Heart, Layers, Ticket } from 'lucide-react';
import { StudioEvent, getRemainingSeats } from '../utils/studioLogic';

interface HeroCarouselProps {
  events: StudioEvent[];
  isLoading?: boolean;
  savedIds: string[];
  onToggleSave: (eventId: string) => void;
  onSelectEvent: (event: StudioEvent) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  events,
  isLoading = false,
  savedIds,
  onToggleSave,
  onSelectEvent,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = events.length > 0 ? activeIndex % events.length : 0;

  const goTo = (nextIdx: number, dir: 1 | -1) => {
    if (events.length === 0) return;
    setDirection(dir);
    setActiveIndex((nextIdx + events.length) % events.length);
  };

  const handlePrev = () => goTo(safeIndex - 1, -1);
  const handleNext = () => goTo(safeIndex + 1, 1);

  // Subtle auto-rotation every 7 seconds when not hovered + preload next slide image for instant transitions
  useEffect(() => {
    if (events.length > 1) {
      const nextEvt = events[(safeIndex + 1) % events.length];
      if (nextEvt?.imageUrl) {
        const preloader = new Image();
        preloader.src = nextEvt.imageUrl;
      }
    }
    if (isPaused || events.length <= 1) return;
    const interval = setInterval(() => {
      goTo(safeIndex + 1, 1);
    }, 7000);
    return () => clearInterval(interval);
  }, [safeIndex, isPaused, events.length, events]);

  if (events.length === 0) {
    if (isLoading) {
      return (
        <div
          aria-busy="true"
          className="surface-charcoal rounded-[32px] h-[340px] sm:h-[400px] p-8 flex items-end animate-pulse border border-white/10"
        >
          <div className="space-y-2.5 w-2/3">
            <div className="h-3 w-24 rounded-full bg-white/10" />
            <div className="h-6 w-3/4 rounded-lg bg-white/10" />
            <div className="h-3.5 w-1/2 rounded-lg bg-white/8" />
          </div>
        </div>
      );
    }
    return (
      <div className="surface-charcoal rounded-[32px] p-8 text-center">
        <p className="text-sm text-white/70">No live drops match this filter.</p>
      </div>
    );
  }

  const activeEvent = events[safeIndex];
  const isSaved = savedIds.includes(activeEvent.id);
  const remaining = getRemainingSeats(activeEvent);

  // Touch Swipe Handlers for smooth mobile gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  return (
    <section
      aria-label="Featured event drops"
      className="relative select-none w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 
        Apple TV+ Cinematic Event Preview Card Shell:
        Thin translucent border with subtle electric blue (left/top) to warm coral (right/top) perimeter rim glow
      */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full rounded-[28px] sm:rounded-[32px] border border-white/12 bg-[#07080B] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
      >
        <div className="relative w-full overflow-hidden bg-[#07080B]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={activeEvent.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 35 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -35 }}
              transition={{
                x: { type: 'spring', stiffness: 300, damping: 30 },
                opacity: { duration: 0.28 },
              }}
              onClick={() => onSelectEvent(activeEvent)}
              className="relative w-full p-5 sm:p-7 min-h-[340px] sm:min-h-[390px] flex flex-col justify-between cursor-pointer"
            >
              {/* Right-Weighted Event Photography Layer so left text stays on pure dark */}
              <img
                src={activeEvent.imageUrl}
                alt={activeEvent.title}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/assets/events/kesari_stage_inside.jpg';
                }}
                className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[78%] h-full object-cover object-right transition-transform duration-700 ease-out"
              />

              {/* Smooth Left-to-Right Fade from solid #07080B on left to clear artwork on right */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #07080B 0%, #07080B 26%, rgba(7, 8, 11, 0.78) 46%, rgba(7, 8, 11, 0.22) 70%, rgba(7, 8, 11, 0.05) 100%)',
                }}
              />

              {/* TOP ROW: Venue/Room Pill (Left) + Seats Pill & Heart (Right) */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#11172A]/85 backdrop-blur-md border border-[#3B82F6]/25 shadow-sm max-w-[145px] sm:max-w-none min-w-0">
                  <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F59E0B] shrink-0" />
                  <span className="text-[11px] sm:text-[13px] font-medium text-white/95 truncate">
                    {activeEvent.room || activeEvent.badge || 'Acoustic Hall'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                  <div className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#182012]/80 backdrop-blur-md border border-[#84CC16]/30 text-[11px] sm:text-[13px] font-medium text-[#BEF264]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#84CC16]" />
                    <span>{activeEvent.isLive ? 'Live' : 'Paused'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(activeEvent.id);
                    }}
                    aria-label={isSaved ? `Unsave ${activeEvent.title}` : `Save ${activeEvent.title}`}
                    aria-pressed={isSaved}
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${isSaved
                      ? 'bg-white text-black border-white shadow-sm'
                      : 'bg-[#141624]/80 hover:bg-[#1E2238] border-white/15 text-white/90 hover:text-white'
                      }`}
                  >
                    <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* MIDDLE-LEFT: Calendar Date/Time + Left-Constrained Headline + Artist Subtitle */}
              <div className="relative z-10 my-auto py-4 sm:py-6 max-w-[300px] sm:max-w-[380px]">
                <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white/75 uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5 text-white/70 shrink-0" />
                  <span>
                    {[activeEvent.dateLabel, activeEvent.timeLabel].filter(Boolean).join(' · ')}
                  </span>
                </p>

                <h2 className="mt-1.5 sm:mt-2 text-2xl sm:text-[30px] lg:text-[32px] font-bold tracking-tight text-white leading-[1.14]">
                  {activeEvent.title}
                </h2>

                <p className="mt-1.5 text-xs sm:text-sm font-normal text-white/60">
                  {activeEvent.artistOrHost}
                </p>
              </div>

              {/* BOTTOM ROW: Pricing (Left) + Nav Controls & White Ticket CTA (Right) */}
              <div className="relative z-10 pt-3.5 flex items-center justify-between gap-2">
                <div
                  className="pointer-events-none absolute top-0 left-0 w-3/4 h-px"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 60%, transparent 100%)',
                  }}
                />
                {/* Event Entry Label (price revealed on click) */}
                <div className="flex flex-col shrink-0">
                  <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-white/50 font-semibold leading-none">
                    PASSES
                  </span>
                  <span className="text-xs sm:text-sm text-white/85 font-medium mt-1">
                    {activeEvent.isLive ? 'Tap to view details' : 'Currently paused'}
                  </span>
                </div>

                {/* Navigation Arrows + White Ticket Button */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrev();
                      }}
                      aria-label="Previous featured event"
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#121422]/85 hover:bg-white/15 border border-white/15 flex items-center justify-center text-white/80 hover:text-white transition-all active:scale-95"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNext();
                      }}
                      aria-label="Next featured event"
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#121422]/85 hover:bg-white/15 border border-white/15 flex items-center justify-center text-white/80 hover:text-white transition-all active:scale-95"
                    >
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>

                  {/* Clean Solid White Ticket Action Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEvent(activeEvent);
                    }}
                    className="h-9 sm:h-12 px-3 sm:px-7 rounded-full bg-white hover:bg-white/90 text-black font-semibold text-xs sm:text-[14px] shadow-[0_2px_14px_rgba(255,255,255,0.18)] transition-all active:scale-95 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
                  >
                    <Ticket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black rotate-[-15deg] stroke-[2.2]" />
                    <span>
                      {!activeEvent.isLive
                        ? 'View Details'
                        : remaining === 0
                          ? 'Sold Out'
                          : 'Buy Ticket'}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Modern Center-Aligned Pagination Indicator */}
      <div
        className="mt-3.5 flex items-center justify-center gap-1.5"
        role="tablist"
        aria-label="Featured slides"
      >
        {events.map((evt, idx) => {
          const active = idx === safeIndex;
          return (
            <button
              key={evt.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Jump to ${evt.title}`}
              onClick={() => goTo(idx, idx >= safeIndex ? 1 : -1)}
              className="py-1 px-0.5 focus-visible:outline-none"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${active
                  ? 'w-7 bg-white shadow-sm'
                  : 'w-1.5 bg-white/25 hover:bg-white/45'
                  }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
