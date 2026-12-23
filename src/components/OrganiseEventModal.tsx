import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Disc3,
  MessageCircle,
  Mic2,
  Music,
  Music2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { KESARI_CONTACT, StudioBooking } from '../utils/studioLogic';
import { VENUE_PHOTOS } from './GallerySection';

interface OrganiseEventModalProps {
  onClose: () => void;
  initialConcept?: string;
  onSubmitInquiry: (params: {
    format: string;
    capacityRange: string;
    venueRoom: string;
    dateAndConcept: string;
    preferredDate: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
  }) => Promise<{ ok: true; booking: StudioBooking } | { ok: false; error: string }> | StudioBooking;
  onOpenAdminPortal?: () => void;
}

const EVENT_FORMATS = [
  { id: 'Live Gig', label: 'Music Event / Gig', Icon: Music2 },
  { id: 'Acoustic Set', label: 'Acoustic & Open Mic', Icon: Mic2 },
  { id: 'Workshop', label: 'Workshop & Meetup', Icon: Wrench },
  { id: 'Private Jam', label: 'Private Jam / Party', Icon: Disc3 },
];

const CAPACITY_OPTIONS = [
  { label: 'Up to 20', max: 20 },
  { label: 'Up to 35', max: 35 },
  { label: 'Up to 120', max: 120 },
  { label: 'Up to 150', max: 150 },
];

const STUDIO_ROOMS = [
  {
    id: 'Grove Hall (120 Seating / 30 Dance)',
    label: 'Grove Hall',
    maxCapacity: 120,
    rateLabel: '₹1,000',
    metaLeft: '120 people',
    metaRight: 'Dance capacity',
    tagline: 'Big hall with Kesari background, live stage & sound system.',
    images: ['/assets/venue/IMG20260409211806.jpg'],
  },
  {
    id: 'Joy Hall (35 Seating)',
    label: 'Joy Hall',
    maxCapacity: 35,
    rateLabel: '₹1,500',
    metaLeft: '35 people',
    metaRight: 'Group seating',
    tagline: 'Acoustic lounge with plush sofas & natural glass light.',
    images: ['/assets/venue/IMG20260116215909(1).jpg'],
  },
  {
    id: 'Café Area (Up to 20 Seating)',
    label: 'Café Area',
    maxCapacity: 20,
    rateLabel: '₹2,000',
    metaLeft: '20 people',
    metaRight: 'Café ambience',
    tagline: 'Relaxed café & terrace ambience with artisanal brews.',
    images: ['/assets/venue/IMG20260117212705.jpg'],
  },
  {
    id: 'Full Kesari Studio – Private Buyout (Up to 150 Pax)',
    label: 'Full Kesari Studio',
    maxCapacity: 150,
    rateLabel: '₹5,000',
    metaLeft: '150 people',
    metaRight: 'Entire buyout',
    tagline: 'Entire buyout mixing Grove Hall, Joy Hall & Café Area.',
    images: [
      '/assets/venue/IMG20260409211806.jpg',
      '/assets/venue/IMG20260116215909(1).jpg',
      '/assets/venue/IMG20260117212705.jpg',
    ],
  },
];

export const OrganiseEventModal: React.FC<OrganiseEventModalProps> = ({
  onClose,
  initialConcept = '',
  onSubmitInquiry,
}) => {
  const [format, setFormat] = useState('Live Gig');
  const [capacityRange, setCapacityRange] = useState('Up to 120');
  const [venueRoom, setVenueRoom] = useState(STUDIO_ROOMS[0].id);
  const [preferredDate, setPreferredDate] = useState('');
  const [dateAndConcept, setDateAndConcept] = useState(initialConcept);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<StudioBooking | null>(null);
  const [spacePhotoIndex, setSpacePhotoIndex] = useState(0);

  const selectedRoomObj = STUDIO_ROOMS.find((r) => r.id === venueRoom) || STUDIO_ROOMS[0];
  const allowedCapacityRanges = CAPACITY_OPTIONS.filter(
    (opt) => opt.max <= selectedRoomObj.maxCapacity
  ).map((opt) => opt.label);

  const handleSelectRoom = (roomId: string) => {
    setVenueRoom(roomId);
    setSpacePhotoIndex(0);
    const nextRoom = STUDIO_ROOMS.find((r) => r.id === roomId) || STUDIO_ROOMS[0];
    const currentOpt = CAPACITY_OPTIONS.find((opt) => opt.label === capacityRange);
    if (!currentOpt || currentOpt.max > nextRoom.maxCapacity) {
      const valid = CAPACITY_OPTIONS.filter((opt) => opt.max <= nextRoom.maxCapacity);
      if (valid.length > 0) {
        setCapacityRange(valid[valid.length - 1].label);
      }
    }
  };

  const buildWhatsAppMessage = (refCode?: string) => {
    const lines = [
      `Hi Kesari Studio! I'd like to organise an event:`,
      refCode ? `*Inquiry Ref:* ${refCode}` : '',
      customerName.trim() ? `*Name:* ${customerName.trim()}` : '',
      customerPhone.trim() ? `*Phone:* ${customerPhone.trim()}` : '',
      customerEmail.trim() ? `*Email:* ${customerEmail.trim()}` : '',
      `*Event Format:* ${format}`,
      `*Studio Space:* ${venueRoom}`,
      `*Guests:* ${capacityRange}`,
      preferredDate.trim() ? `*Preferred Date:* ${preferredDate.trim()}` : '',
      dateAndConcept.trim() ? `*Concept / Notes:* ${dateAndConcept.trim()}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanName = customerName.trim();
    const digits = customerPhone.replace(/\D/g, '');
    const cleanEmail = customerEmail.trim();
    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter your 10-digit mobile / WhatsApp number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (dateAndConcept.trim().length < 3) {
      setError('Enter your event concept or notes (at least 3 characters).');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await onSubmitInquiry({
        format,
        capacityRange,
        venueRoom,
        preferredDate: preferredDate.trim(),
        dateAndConcept: dateAndConcept.trim(),
        customerName: cleanName,
        customerPhone: digits.slice(-10),
        customerEmail: cleanEmail,
      });
      if (result && 'ok' in result) {
        if (!result.ok) {
          setError(result.error || 'Could not save event enquiry. Please try again.');
          return;
        }
        setSubmitted(result.booking);
        window.open(KESARI_CONTACT.whatsappUrl(buildWhatsAppMessage(result.booking.bookingCode)), '_blank');
      } else {
        setSubmitted(result);
        window.open(KESARI_CONTACT.whatsappUrl(buildWhatsAppMessage(result.bookingCode)), '_blank');
      }
    } catch {
      setError('Network error submitting enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppChat = (refCode?: string) => {
    window.open(KESARI_CONTACT.whatsappUrl(buildWhatsAppMessage(refCode)), '_blank');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Organise Your Event"
      data-lenis-prevent
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full sm:max-w-[540px] rounded-t-[30px] sm:rounded-[30px] bg-[#0B0B0F] border border-white/10 p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close organise event modal"
            className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
            HOST AT KESARI STUDIO
          </p>
          <h3 className="text-[22px] sm:text-[26px] font-bold text-white tracking-tight leading-tight mt-1">
            Organise your event.
          </h3>
          <p className="text-xs text-white/55 mt-1">
            Book Grove Hall, Joy Hall, Café Area, or Full Kesari Studio with live stage &amp; sound system.
          </p>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-white text-[#07070A] flex items-center justify-center shadow-lg">
              <Check className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-white">Event Request Logged</h4>
              <p className="mt-1 text-sm text-white/75">
                {submitted.title} · {venueRoom}
              </p>
              <p className="mt-1 text-xs text-white/50">{submitted.detail}</p>
            </div>
            <div className="px-5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 inline-block">
              <p className="text-[10.5px] uppercase tracking-wider text-white/45">Inquiry Ref</p>
              <p className="font-dot text-2xl text-white mt-0.5">{submitted.bookingCode}</p>
            </div>
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={() => handleWhatsAppChat(submitted.bookingCode)}
                className="w-full h-12 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-[#07070A] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Continue on WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Event Format */}
            <div className="space-y-2">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                CHOOSE EVENT FORMAT
              </span>
              <div className="grid grid-cols-2 gap-2">
                {EVENT_FORMATS.map(({ id, label, Icon }) => {
                  const active = format === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFormat(id)}
                      className={`min-h-[44px] rounded-[14px] px-3 py-2 border flex items-center gap-2 text-left transition-all ${
                        active
                          ? 'bg-white/[0.08] border-white/35 text-white font-semibold'
                          : 'bg-white/[0.02] border-white/[0.08] text-white/65 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-xs truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Studio Space Preview Carousel + 4-Pill Selector */}
            {(() => {
              const activeIdx = Math.max(0, STUDIO_ROOMS.findIndex((r) => r.id === venueRoom));
              const activeRoom = STUDIO_ROOMS[activeIdx];
              const hallArea =
                activeRoom.label === 'Grove Hall'
                  ? 'main-hall'
                  : activeRoom.label === 'Joy Hall'
                  ? 'joy-hall'
                  : activeRoom.label === 'Café Area'
                  ? 'cafe'
                  : 'all';
              const hallPhotos = VENUE_PHOTOS.filter(
                (p) => !p.video && (hallArea === 'all' || p.area === hallArea),
              ).map((p) => p.image);
              const slidePool =
                activeRoom.images.length > 1
                  ? ['__collage__', ...hallPhotos]
                  : Array.from(new Set([...activeRoom.images, ...hallPhotos]));
              const safePhotoIdx = slidePool.length > 0 ? spacePhotoIndex % slidePool.length : 0;
              const currentSlide = slidePool[safePhotoIdx] || activeRoom.images[0];

              const goPrev = () =>
                setSpacePhotoIndex((i) => (i - 1 + slidePool.length) % slidePool.length);
              const goNext = () =>
                setSpacePhotoIndex((i) => (i + 1) % slidePool.length);

              return (
                <div className="space-y-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                    CHOOSE STUDIO SPACE
                  </span>

                  <div className="relative rounded-[20px] overflow-hidden border border-white/15 bg-[#121319] aspect-[16/9]">
                    {currentSlide === '__collage__' ? (
                      <div className="grid grid-cols-3 w-full h-full gap-0.5 bg-black">
                        {activeRoom.images.map((imgSrc, i) => (
                          <img
                            key={i}
                            src={imgSrc}
                            alt={`${activeRoom.label} view ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        ))}
                      </div>
                    ) : (
                      <img
                        src={currentSlide}
                        alt={activeRoom.label}
                        className="w-full h-full object-cover"
                      />
                    )}

                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(11,11,15,0.18) 0%, rgba(11,11,15,0.45) 45%, rgba(11,11,15,0.92) 100%)',
                      }}
                    />

                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous space"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next space"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-none">
                          {activeRoom.label}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-white/75 leading-snug line-clamp-2 max-w-[300px]">
                          {activeRoom.tagline}
                        </p>
                        <div className="flex items-center gap-3 pt-0.5 text-[11px] text-white/85 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-amber-300" />
                            {activeRoom.metaLeft}
                          </span>
                          <span className="text-white/30">|</span>
                          <span className="inline-flex items-center gap-1">
                            <Music className="w-3.5 h-3.5 text-amber-300" />
                            {activeRoom.metaRight}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 px-3 py-1.5 rounded-full bg-[#1C160C]/90 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-bold tabular-nums shadow-lg">
                        {activeRoom.rateLabel} <span className="text-[10px] font-medium text-amber-200/75">/hr</span>
                      </div>
                    </div>
                  </div>

                  {/* 4-Pill Selector */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Studio Space">
                    {STUDIO_ROOMS.map((room) => {
                      const selected = venueRoom === room.id;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => handleSelectRoom(room.id)}
                          className={`px-3 py-2.5 rounded-[14px] border text-left flex items-center gap-2 transition-all ${
                            selected
                              ? 'bg-amber-400/[0.08] border-amber-400/70 text-white shadow-[0_0_16px_rgba(251,191,36,0.12)]'
                              : 'bg-white/[0.03] border-white/10 text-white/70 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center ${
                              selected
                                ? 'border-[4px] border-amber-300 bg-[#0B0B0F]'
                                : 'border border-white/30 bg-transparent'
                            }`}
                          />
                          <span className="text-[11.5px] font-semibold leading-tight">{room.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Your Contact Details */}
            <div className="rounded-[18px] bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D8FF48]">
                YOUR CONTACT DETAILS *
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  id="org-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Full Name *"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-black/35 border border-white/12 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]"
                />
                <input
                  id="org-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit Mobile / WhatsApp *"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-black/35 border border-white/12 text-xs font-mono text-white placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  id="org-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email (for confirmation copy)"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-black/35 border border-white/12 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]"
                />
                <input
                  id="org-date"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  aria-label="Preferred Date"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-black/35 border border-white/12 text-xs text-white [color-scheme:dark] focus:outline-none focus:border-[#D8FF48]"
                />
              </div>
            </div>

            {/* Event Concept / Notes */}
            <div>
              <label
                htmlFor="org-concept"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45 mb-1.5"
              >
                SESSION CONCEPT &amp; REQUIREMENTS *
              </label>
              <input
                id="org-concept"
                type="text"
                required
                value={dateAndConcept}
                onChange={(e) => setDateAndConcept(e.target.value)}
                placeholder="e.g. Candlelit acoustic session or Stand-up show"
                className="w-full h-11 px-3.5 rounded-[14px] bg-white/[0.03] border border-white/10 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white/35"
              />
            </div>

            {/* Included Benefits */}
            <div className="rounded-[16px] bg-white/[0.02] border border-white/[0.08] p-3.5 space-y-1.5">
              {[
                'Spatial PA calibration & stage lighting cues',
                'Dedicated on-site sound engineer & green room',
                'Ticketing & guest check-in portal setup',
              ].map((perk, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-white/80">
                  <Check className="w-3.5 h-3.5 text-white/75 shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </div>
              ))}
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-300 font-medium">
                {error}
              </p>
            )}

            <div className="border-t border-white/[0.08] pt-4 space-y-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Submitting Request...' : 'Submit Event Request'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => handleWhatsAppChat()}
                  className="inline-flex items-center justify-center gap-1.5 text-[11px] text-white/45 hover:text-white/80 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Have a question? Chat with us</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};
