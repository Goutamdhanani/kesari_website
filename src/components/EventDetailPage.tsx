import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Heart,
  MapPin,
  Share2,
  Ticket,
  Users,
} from 'lucide-react';
import {
  StudioEvent,
  formatCurrencyINR,
  getRemainingSeats,
  isPastEvent,
} from '../utils/studioLogic';

interface EventDetailPageProps {
  event?: StudioEvent;
  isLoading?: boolean;
  isSaved: boolean;
  onToggleSave: (eventId: string) => void;
  onBook: (event: StudioEvent) => void;
  onBack: () => void;
}

export const EventDetailPage: React.FC<EventDetailPageProps> = ({
  event,
  isLoading = false,
  isSaved,
  onToggleSave,
  onBook,
  onBack,
}) => {
  const [copied, setCopied] = useState(false);

  if (!event && isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-4 sm:py-6 space-y-6 animate-pulse" aria-busy="true">
        <div className="h-9 w-28 rounded-full bg-white/10" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-5 aspect-[4/5] rounded-[28px] bg-white/[0.05] border border-white/10" />
          <div className="lg:col-span-7 space-y-5 py-2">
            <div className="h-5 w-32 rounded-full bg-white/10" />
            <div className="h-10 w-4/5 rounded-xl bg-white/10" />
            <div className="h-28 w-full rounded-2xl bg-white/[0.04] border border-white/10" />
            <div className="h-24 w-full rounded-2xl bg-white/[0.04]" />
            <div className="h-12 w-56 rounded-full bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-white">Event not found</p>
        <p className="text-sm text-white/55">
          This session may have ended or the link is no longer active.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-[#07070A] text-xs font-semibold hover:bg-white/90 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shows</span>
        </button>
      </div>
    );
  }

  const remaining = getRemainingSeats(event);
  const past = isPastEvent(event);
  const canBook = !past && event.isLive && remaining > 0;
  const posterUrl = event.imageUrl || '/assets/events/kesari_stage_inside.jpg';

  const handleShare = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/event/${encodeURIComponent(event.id)}`
        : '';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: `${event.title} · ${event.dateLabel} at ${event.venue}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  };

  return (
    <article className="max-w-5xl mx-auto py-2 sm:py-6 space-y-6 sm:space-y-8">
      {/* Minimal Top Navigation Row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white/85 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share event"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white/80 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#D8FF48]" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(event.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save event'}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
              isSaved
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/10 text-white/75'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Apple-Minimal 2-Column Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
        {/* Clean Poster Column */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/5] w-full rounded-[28px] overflow-hidden border border-white/10 bg-[#0B0C10] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <img
              src={posterUrl}
              alt={event.title}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/events/kesari_stage_inside.jpg';
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Details & Booking Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Status + Category */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                past
                  ? 'bg-white/[0.04] border-white/10 text-white/55'
                  : event.isLive
                  ? 'bg-[#D8FF48]/12 border-[#D8FF48]/35 text-[#D8FF48]'
                  : 'bg-white/[0.04] border-white/10 text-white/55'
              }`}
            >
              {!past && event.isLive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF48]" />
              )}
              <span>{past ? 'Past Event' : event.isLive ? 'Live Upcoming' : 'Paused'}</span>
            </span>

            {event.badge && (
              <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-white/[0.05] border border-white/10 text-white/75">
                {event.badge}
              </span>
            )}
          </div>

          {/* Title & Host */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
              {event.title}
            </h1>
            {event.artistOrHost && (
              <p className="text-sm sm:text-base text-white/60 font-medium">
                Featuring {event.artistOrHost}
              </p>
            )}
          </div>

          {/* Clean Info Card */}
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-[#D8FF48] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-white/45">Date &amp; Time</div>
                <div className="text-sm font-medium text-white mt-0.5 flex items-center gap-2 flex-wrap">
                  <span>{event.dateLabel}</span>
                  <span className="text-white/30">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-white/50" />
                    {event.timeLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="h-px bg-white/8" />

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#D8FF48] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-white/45">Venue</div>
                <div className="text-sm font-medium text-white mt-0.5">
                  {event.venue}
                  {event.city && !event.venue.toLowerCase().includes(event.city.toLowerCase())
                    ? `, ${event.city}`
                    : ''}
                </div>
              </div>
            </div>

            <div className="h-px bg-white/8" />

            <div className="flex items-start gap-3">
              <Users className="w-4 h-4 text-[#D8FF48] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-white/45">Capacity</div>
                <div className="text-sm font-medium text-white mt-0.5 tabular-nums">
                  {past
                    ? 'Session completed'
                    : remaining > 0
                    ? `${remaining} of ${event.capacity} passes available`
                    : 'Sold out'}
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/45">
                About This Experience
              </h2>
              <p className="text-sm sm:text-[15px] leading-relaxed text-white/75 whitespace-pre-line">
                {event.description}
              </p>
            </div>
          )}

          {/* Pass Tiers Preview */}
          {Array.isArray(event.tiers) && event.tiers.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/45">
                Available Passes
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {event.tiers.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={!canBook}
                    onClick={() => canBook && onBook(event)}
                    className="text-left p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-colors disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{tier.name}</span>
                      <span className="text-xs font-bold text-[#D8FF48] tabular-nums">
                        {formatCurrencyINR(tier.price)}
                      </span>
                    </div>
                    {tier.perks && (
                      <p className="text-[11px] text-white/50 mt-1 line-clamp-2">{tier.perks}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sticky / Prominent Book CTA */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
            <div>
              <div className="text-[11px] text-white/45 uppercase tracking-wider">Starting From</div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {formatCurrencyINR(event.basePrice)}
              </div>
            </div>

            <button
              type="button"
              disabled={!canBook}
              onClick={() => canBook && onBook(event)}
              className="h-12 px-7 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] disabled:bg-white/10 disabled:text-white/40 text-[#07070A] text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-[0_8px_28px_rgba(216,255,72,0.25)]"
            >
              <Ticket className="w-4 h-4" />
              <span>
                {past
                  ? 'Event Ended'
                  : !event.isLive
                  ? 'Booking Paused'
                  : remaining === 0
                  ? 'Sold Out'
                  : 'Book Pass'}
              </span>
              {canBook && <ArrowUpRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
