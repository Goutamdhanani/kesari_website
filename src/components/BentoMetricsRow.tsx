import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Coffee, Crown, Gift } from 'lucide-react';
import {
  SERVICE_CATALOG,
  StudioBooking,
} from '../utils/studioLogic';
import { GIFT_HAMPERS } from './GiftsHampersPage';

interface BentoMetricsRowProps {
  bookings: StudioBooking[];
  artistsCount?: number;
  onOpenMembership: () => void;
  onOpenArtistRegister: () => void;
  onOpenGifts?: () => void;
  onOpenCafe?: () => void;
}

export const BentoMetricsRow: React.FC<BentoMetricsRowProps> = ({
  bookings,
  onOpenMembership,
  onOpenArtistRegister,
  onOpenGifts,
  onOpenCafe,
}) => {
  const [giftSlideIdx, setGiftSlideIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGiftSlideIdx((idx) => (idx + 1) % GIFT_HAMPERS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  const currentGift = GIFT_HAMPERS[giftSlideIdx % GIFT_HAMPERS.length];
  // Derive starting membership plan & benefits dynamically from SERVICE_CATALOG
  const membershipCatalog = SERVICE_CATALOG.membership;
  const startingPlan = useMemo(() => {
    if (!membershipCatalog.length) return null;
    return membershipCatalog.reduce(
      (min, plan) => (plan.rate < min.rate ? plan : min),
      membershipCatalog[0],
    );
  }, [membershipCatalog]);

  const activeMembership = useMemo(
    () => bookings.find((b) => b.kind === 'membership') ?? null,
    [bookings],
  );

  const activeCatalogPlan = useMemo(() => {
    if (!activeMembership) return null;
    return (
      membershipCatalog.find((m) =>
        activeMembership.title.toLowerCase().includes(m.name.toLowerCase()),
      ) ?? null
    );
  }, [activeMembership, membershipCatalog]);

  const startingBenefitsLine = useMemo(() => {
    if (!startingPlan) return '';
    const first = startingPlan.perks?.[0]?.split('(')[0]?.trim();
    const second = startingPlan.perks?.[1]?.split('(')[0]?.trim();
    if (first && second) return `${first} · ${second}`;
    return startingPlan.subtitle;
  }, [startingPlan]);

  return (
    <section
      aria-label="Studio membership and artist registration"
      className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full min-w-0"
    >
      {/* Card 1: Studio Membership Card */}
      <button
        type="button"
        onClick={onOpenMembership}
        style={{
          background:
            'linear-gradient(155deg, rgba(139, 92, 246, 0.14) 0%, rgba(16, 16, 22, 0.96) 58%, rgba(11, 11, 16, 0.99) 100%)',
        }}
        className="group relative rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 flex flex-col justify-between text-left min-h-[168px] sm:min-h-[184px] border border-violet-300/15 hover:border-violet-300/35 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60 min-w-0 overflow-hidden"
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-violet-400/15 border border-violet-300/20 flex items-center justify-center shrink-0 text-violet-300">
            <Crown className="w-3.5 h-3.5" />
          </span>
          <span className="text-[11.5px] sm:text-[13px] font-medium text-white/90 truncate">
            {activeMembership ? 'Your Membership' : 'Studio Membership'}
          </span>
        </div>

        {activeMembership ? (
          <div className="my-2 min-w-0">
            <span className="text-[10px] font-medium uppercase tracking-wider text-violet-300/80 block">
              Active Plan
            </span>
            <p className="mt-1 text-sm sm:text-base font-semibold text-white truncate">
              {activeMembership.title}
            </p>
            <p className="mt-1 text-[10.5px] sm:text-[11px] text-white/60 truncate">
              {activeCatalogPlan?.perks?.[0] || activeMembership.detail}
            </p>
          </div>
        ) : (
          <div className="my-2 min-w-0">
            <span className="text-[10px] sm:text-[11px] text-white/55 block">
              Starting from
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-sm sm:text-base font-medium text-violet-200/80">₹</span>
              <span className="font-dot text-[26px] sm:text-[34px] leading-none text-white tabular-nums tracking-tight">
                {startingPlan ? startingPlan.rate.toLocaleString('en-IN') : '3,000'}
              </span>
            </div>
            <p className="mt-1.5 text-[10px] sm:text-[11px] text-white/55 truncate">
              {startingBenefitsLine}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
          <span className="text-[11px] sm:text-xs font-medium text-violet-200 group-hover:text-white transition-colors truncate">
            {activeMembership ? 'Manage Membership' : 'Explore Plans'}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-violet-300/80 group-hover:translate-x-0.5 group-hover:text-white transition-all shrink-0" />
        </div>
      </button>

      {/* Card 2: Customised Gifts & Hampers (clean photo top + solid dark bottom fade) */}
      <button
        type="button"
        onClick={onOpenGifts || onOpenArtistRegister}
        className="group relative rounded-[24px] sm:rounded-[26px] flex flex-col justify-between text-left min-h-[168px] sm:min-h-[184px] border border-white/12 hover:border-[#D8FF48]/45 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF48]/60 min-w-0 overflow-hidden bg-[#0B0C10]"
      >
        {/* Top Clear Photo Area */}
        <div className="relative w-full h-[88px] sm:h-[96px] overflow-hidden shrink-0">
          <AnimatePresence mode="wait">
            <motion.img
              key={currentGift.id}
              src={currentGift.image}
              alt={currentGift.title}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>
          {/* Smooth bottom fade into #0B0C10 */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
            style={{
              background:
                'linear-gradient(to bottom, rgba(11, 12, 16, 0) 0%, rgba(11, 12, 16, 1) 100%)',
            }}
          />
          {/* Floating Custom Gifts Pill */}
          <div className="relative z-10 p-2.5 sm:p-3 flex items-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10.5px] sm:text-xs font-medium text-white">
              <Gift className="w-3.5 h-3.5 text-[#D8FF48] shrink-0" />
              <span className="truncate">Custom Gifts</span>
            </span>
          </div>
        </div>

        {/* Bottom Solid Dark Content */}
        <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-1 flex flex-col justify-between flex-1 w-full min-w-0">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] text-[#D8FF48] font-semibold block truncate">
              {currentGift.category}
            </span>
            <h3 className="mt-0.5 text-[16px] sm:text-[18px] font-bold text-white leading-tight tracking-tight truncate">
              Gifts &amp; Hampers
            </h3>
            <p className="mt-0.5 text-[10px] sm:text-[11px] text-white/55 truncate">
              Corporate kits, mugs &amp; apparel
            </p>
          </div>

          <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-white/[0.1]">
            <span className="text-[11px] sm:text-xs font-semibold text-[#D8FF48] group-hover:text-white transition-colors truncate">
              Explore &amp; Book
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[#D8FF48] group-hover:translate-x-0.5 group-hover:text-white transition-all shrink-0" />
          </div>
        </div>
      </button>

      {onOpenCafe && (
        <button
          type="button"
          onClick={onOpenCafe}
          className="col-span-2 group rounded-[20px] px-4 py-3 bg-[#101218]/90 hover:bg-[#161922] border border-white/10 hover:border-[#D8FF48]/40 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/25 flex items-center justify-center shrink-0 text-amber-300">
              <Coffee className="w-4 h-4" />
            </span>
            <div className="text-left min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-white block truncate">
                Kesari Café &amp; Bites
              </span>
              <span className="text-[10.5px] text-white/50 block truncate">
                Order snacks, coffee &amp; drinks to your slot
              </span>
            </div>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[#D8FF48] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            <span>Open Café</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>
      )}
    </section>
  );
};
