import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  AudioWaveform,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageCircle,
  MessageSquare,
  Music,
  Star,
  Users,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { PaymentInterface } from './PaymentInterface';
import { useVisibleViewport } from '../utils/useVisibleViewport';
import { VENUE_PHOTOS } from './GallerySection';
import {
  KESARI_CONTACT,
  SERVICE_CATALOG,
  ServiceKind,
  ServiceOption,
  StudioBooking,
  formatCurrencyINR,
} from '../utils/studioLogic';

interface ServiceBookingModalProps {
  kind: ServiceKind;
  initialQuery?: string;
  onClose: () => void;
  onConfirmBooking: (params: {
    option: ServiceOption;
    duration: number;
    scheduleNote: string;
    status?: 'confirmed' | 'pending_review' | 'awaiting_payment';
  }) => { ok: true; created: StudioBooking } | { ok: false; error: string };
}

const HEADER_COPY: Record<
  ServiceKind,
  { eyebrow: string; title: string; subtitle: string; listLabel: string; detailsLabel: string }
> = {
  membership: {
    eyebrow: 'THE KESARI CLUB',
    title: 'Make yourself at home.',
    subtitle: 'Your space to work, create and connect.',
    listLabel: 'CHOOSE YOUR MEMBERSHIP',
    detailsLabel: 'MEMBERSHIP BENEFITS',
  },
  gear: {
    eyebrow: 'AUDIO GEAR RENTAL',
    title: 'Pro audio, ready to roll.',
    subtitle: 'Official speakers, mixers, mics and stands for your event.',
    listLabel: 'CHOOSE YOUR EQUIPMENT',
    detailsLabel: 'EQUIPMENT SPECIFICATIONS',
  },
  space: {
    eyebrow: 'STUDIO SPACE RENTAL',
    title: 'Book your studio space.',
    subtitle: 'Grove Hall, Joy Hall, Café Area & Full Studio · Koramangala.',
    listLabel: 'CHOOSE YOUR SPACE',
    detailsLabel: 'SPACE HIGHLIGHTS',
  },
};

const GEAR_FILTERS = ['All', 'Speakers', 'Mixers', 'Mics', 'Stands', 'Cables', 'Service'];

interface SpaceVisualMeta {
  shortLabel: string;
  tagline: string;
  images: string[];
  metaLeft: string;
  metaRight: string;
  highlights: Array<{
    title: string;
    detail: string;
    icon: 'users' | 'music' | 'wave' | 'star';
  }>;
}

const SPACE_VISUALS: Record<string, SpaceVisualMeta> = {
  'space-grove': {
    shortLabel: 'Grove Hall',
    tagline: 'Spacious studio with premium setup for performances & rehearsals.',
    images: ['/assets/venue/IMG20260409211806.jpg'],
    metaLeft: '120 people',
    metaRight: 'Dance capacity',
    highlights: [
      { title: 'Seating capacity', detail: 'Up to 120 people', icon: 'users' },
      { title: 'Dance capacity', detail: 'Up to 30 people', icon: 'music' },
      { title: 'Live stage with sound system', detail: 'Professional stage, sound & lighting', icon: 'wave' },
      { title: 'Ideal for', detail: 'Rehearsals, music sessions, performances & creative workshops', icon: 'star' },
    ],
  },
  'space-joy': {
    shortLabel: 'Joy Hall',
    tagline: 'Intimate acoustic lounge with plush sofas & natural glass light.',
    images: ['/assets/venue/IMG20260116215909(1).jpg'],
    metaLeft: '35 people',
    metaRight: 'Group seating',
    highlights: [
      { title: 'Seating capacity', detail: 'Up to 35 people', icon: 'users' },
      { title: 'Acoustic Lounge', detail: 'Plush sofas & glass windows', icon: 'music' },
      { title: 'Comfortable setup', detail: 'Group seating & acoustic mics', icon: 'wave' },
      { title: 'Ideal for', detail: 'Group meetings, workshops, discussions & intimate events', icon: 'star' },
    ],
  },
  'space-buyout': {
    shortLabel: 'Full Kesari Studio',
    tagline: 'Entire buyout mixing Grove Hall, Joy Hall & Café Area.',
    images: [
      '/assets/venue/IMG20260409211806.jpg',
      '/assets/venue/IMG20260116215909(1).jpg',
      '/assets/venue/IMG20260117212705.jpg',
    ],
    metaLeft: '150 people',
    metaRight: 'Entire buyout',
    highlights: [
      { title: 'Total capacity', detail: 'Up to 150 people', icon: 'users' },
      { title: 'All 3 Spaces', detail: 'Grove Hall, Joy Hall & Café Area', icon: 'music' },
      { title: 'Exclusive studio access', detail: 'Live stage, sound system & lighting', icon: 'wave' },
      { title: 'Ideal for', detail: 'Book launches, corporate events & large private gatherings', icon: 'star' },
    ],
  },
  'space-cafe': {
    shortLabel: 'Café Area',
    tagline: 'Relaxed café-style ambience with artisanal brews & terrace seating.',
    images: ['/assets/venue/IMG20260117212705.jpg'],
    metaLeft: '20 people',
    metaRight: 'Café seating',
    highlights: [
      { title: 'Seating capacity', detail: 'Up to 20 people', icon: 'users' },
      { title: 'Ambience', detail: 'Relaxed café & terrace dining', icon: 'music' },
      { title: 'Refreshments', detail: 'Artisanal coffee, teas & bites', icon: 'wave' },
      { title: 'Ideal for', detail: 'Work sessions, casual meetups, board games & chill gatherings', icon: 'star' },
    ],
  },
};

const MEMBERSHIP_MATRIX_ROWS: Array<{
  label: string;
  values: Record<string, string>;
}> = [
  {
    label: 'Workdays',
    values: {
      'mem-everyday': '10 days · 75+ hours',
      'mem-ritual': '20 days · 150+ hours',
      'mem-circle': 'Unlimited',
    },
  },
  {
    label: 'Teas or coffees',
    values: {
      'mem-everyday': '15',
      'mem-ritual': '30',
      'mem-circle': '60',
    },
  },
  {
    label: 'Café credit',
    values: {
      'mem-everyday': '—',
      'mem-ritual': '₹700',
      'mem-circle': '₹2,000',
    },
  },
  {
    label: 'Event RSVP',
    values: {
      'mem-everyday': 'Community',
      'mem-ritual': 'Priority',
      'mem-circle': 'VIP & Priority',
    },
  },
  {
    label: 'Studio perks',
    values: {
      'mem-everyday': 'High-speed WiFi',
      'mem-ritual': '10% off gear & space',
      'mem-circle': 'Guest pass · 2h Jam Room',
    },
  },
];

export const ServiceBookingModal: React.FC<ServiceBookingModalProps> = ({
  kind,
  initialQuery = '',
  onClose,
  onConfirmBooking,
}) => {
  const allOptions = SERVICE_CATALOG[kind];
  const copy = HEADER_COPY[kind];
  const [gearFilter, setGearFilter] = useState('All');

  const visibleOptions = useMemo(() => {
    if (kind !== 'gear' || gearFilter === 'All') return allOptions;
    return allOptions.filter((o) => o.badge === gearFilter);
  }, [allOptions, gearFilter, kind]);

  const [selectedId, setSelectedId] = useState(
    kind === 'membership' && allOptions[1] ? allOptions[1].id : allOptions[0].id,
  );
  const [duration, setDuration] = useState<number>(1);
  const [noteOpen, setNoteOpen] = useState(false);
  const [scheduleNote, setScheduleNote] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [spaceQuery, setSpaceQuery] = useState(initialQuery);
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);

  useEffect(() => {
    if (initialQuery) setSpaceQuery(initialQuery);
  }, [initialQuery]);
  const [paymentRef, setPaymentRef] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<StudioBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [spacePhotoIndex, setSpacePhotoIndex] = useState(0);

  const selectSpaceId = (id: string) => {
    setSelectedId(id);
    setSpacePhotoIndex(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedOption =
    visibleOptions.find((o) => o.id === selectedId) ??
    allOptions.find((o) => o.id === selectedId) ??
    allOptions[0];

  const durationChoices = useMemo(() => {
    if (kind === 'membership') {
      return [
        { value: 1, label: '1 mo' },
        { value: 3, label: '3 mo' },
        { value: 6, label: '6 mo' },
      ];
    }
    if (kind === 'gear') {
      return [
        { value: 1, label: '1 day' },
        { value: 2, label: '2 days' },
        { value: 3, label: '3 days' },
      ];
    }
    return [{ value: 1, label: '1 hr' }];
  }, [kind]);

  const activeDuration = durationChoices.some((d) => d.value === duration)
    ? duration
    : durationChoices[0].value;

  const total = selectedOption.rate * activeDuration;

  const benefitItems = useMemo(() => {
    if (selectedOption.perks && selectedOption.perks.length > 0) {
      return selectedOption.perks;
    }
    const parts = selectedOption.subtitle
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);
    if (selectedOption.specs) {
      parts.push(selectedOption.specs);
    }
    return parts;
  }, [selectedOption]);

  const finalizeBooking = (
    ref?: string,
    status: 'confirmed' | 'pending_review' | 'awaiting_payment' = 'pending_review'
  ) => {
    const noteWithRef = [scheduleNote, ref ? `Ref: ${ref}` : ''].filter(Boolean).join(' · ');
    const res = onConfirmBooking({
      option: selectedOption,
      duration: activeDuration,
      scheduleNote: noteWithRef,
      status,
    });
    if (res.ok === false) {
      setError(res.error);
      return;
    }
    setError(null);
    if (ref) setPaymentRef(ref);
    setConfirmed(res.created);
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    } catch {}
  };

  const handleSpaceEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const phoneDigits = customerPhone.replace(/\D/g, '');
    const cleanEmail = customerEmail.trim();
    if (cleanName.length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (phoneDigits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    setSubmittingEnquiry(true);
    const detailLine = `${activeDuration} ${selectedOption.unitLabel} · Starting at ${formatCurrencyINR(total)}`;
    const queryText = [spaceQuery.trim(), scheduleNote.trim()].filter(Boolean).join(' | ');

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          type: 'space',
          title: `Space Enquiry: ${selectedOption.name}`,
          detail: detailLine,
          customerName: cleanName,
          customerPhone: phoneDigits.slice(-10),
          customerEmail: cleanEmail,
          message: queryText || `Interested in booking ${selectedOption.name}`,
          eventType: selectedOption.name,
          budget: `Starting at ${formatCurrencyINR(total)}`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save enquiry right now. Please try again.');
        return;
      }
      const bookingCode = data?.enquiry?.bookingCode || data?.bookingCode || `INQ-${Date.now().toString().slice(-5)}`;

      const waMsg = [
        `Hi Kesari Studio! I want to enquire about *${selectedOption.name}*`,
        `• Starting Price: ${formatCurrencyINR(total)} / ${selectedOption.unitLabel} (final price as per event)`,
        `• Name: ${cleanName}`,
        `• Phone: ${phoneDigits.slice(-10)}`,
        cleanEmail ? `• Email: ${cleanEmail}` : null,
        queryText ? `• Event / Query: ${queryText}` : null,
        `• Enquiry Ref: ${bookingCode}`,
      ]
        .filter(Boolean)
        .join('\n');

      setConfirmed({
        id: data?.enquiry?.id || bookingCode,
        kind: 'space',
        title: selectedOption.name,
        detail: `${detailLine} · Saved to Admin & ready for WhatsApp`,
        hoursOrMonths: activeDuration,
        totalPaid: total,
        bookingCode,
        createdAt: data?.enquiry?.createdAt || new Date().toISOString(),
        status: 'pending_review',
      });
      setPaymentRef(bookingCode);
      window.open(KESARI_CONTACT.whatsappUrl(waMsg), '_blank', 'noopener,noreferrer');
      try {
        confetti({ particleCount: 55, spread: 55, origin: { y: 0.7 } });
      } catch {}
    } catch {
      setError('Could not save enquiry right now. Please try again.');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'space') {
      void handleSpaceEnquirySubmit(e);
      return;
    }
    setShowPayment(true);
  };

  const handleWhatsAppInquiry = () => {
    const text = `Hi Kesari Studio, I have a question about ${selectedOption.name} (${activeDuration} ${selectedOption.unitLabel}) — ${formatCurrencyINR(total)}. ${scheduleNote ? `Note: ${scheduleNote}` : ''}`;
    window.open(KESARI_CONTACT.whatsappUrl(text), '_blank');
  };

  const isMembershipMatrix = kind === 'membership' && !showPayment && !confirmed;
  const isGearGallery = kind === 'gear' && !showPayment && !confirmed;
  const isSpaceShowcase = kind === 'space' && !showPayment && !confirmed;
  const { viewportStyle, maxSheetHeightStyle } = useVisibleViewport();

  const modalTree = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      data-lenis-prevent
      style={viewportStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto overscroll-contain"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        style={maxSheetHeightStyle}
        className={`w-full rounded-t-[28px] sm:rounded-[30px] bg-[#0B0B0F] border border-white/10 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-7 space-y-5 overflow-y-auto overscroll-contain shadow-2xl ${
          isGearGallery
            ? 'sm:max-w-[940px]'
            : isMembershipMatrix
            ? 'sm:max-w-[780px]'
            : isSpaceShowcase
            ? 'sm:max-w-[540px]'
            : 'sm:max-w-[460px]'
        }`}
      >
        {/* Top Back + Header + Close Bar */}
        {isGearGallery ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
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
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-[24px] sm:text-[30px] font-bold text-white tracking-tight leading-none">
                Rent audio gear
              </h3>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {GEAR_FILTERS.map((cat) => {
                  const active = gearFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGearFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors ${
                        active
                          ? 'bg-white text-[#07070A] border-white font-semibold'
                          : 'bg-white/[0.03] text-white/70 border-white/15 hover:text-white hover:border-white/30'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : isMembershipMatrix ? (
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors shrink-0 mt-0.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  {copy.eyebrow}
                </p>
                <h3 className="text-[20px] sm:text-[24px] font-bold text-white tracking-tight leading-tight mt-0.5">
                  {copy.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 pb-1">
              <button
                type="button"
                onClick={() => {
                  if (showPayment) {
                    setShowPayment(false);
                  } else {
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
                {copy.eyebrow}
              </p>
              <h3 className="text-[22px] sm:text-[26px] font-bold text-white tracking-tight leading-tight mt-1">
                {copy.title}
              </h3>
              <p className="text-xs text-white/55 mt-1">{copy.subtitle}</p>
            </div>
          </>
        )}

        {confirmed ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-white text-[#07070A] flex items-center justify-center shadow-lg">
              <Check className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-white">
                {confirmed.kind === 'space' ? 'Enquiry Saved' : 'Booking Confirmed'}
              </h4>
              <p className="mt-1 text-sm text-white/75">{confirmed.title}</p>
              <p className="text-xs text-white/50 mt-0.5">{confirmed.detail}</p>
            </div>
            <div className="inline-block px-5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10">
              <span className="text-[10.5px] uppercase tracking-wider text-white/45 block">
                {confirmed.kind === 'space' ? 'Enquiry Ref' : 'Booking Code'}
              </span>
              <span className="font-dot text-2xl text-white mt-0.5 block">
                {confirmed.bookingCode}
              </span>
              {paymentRef && (
                <span className="text-[10px] text-white/60 font-mono block mt-1">
                  Ref: {paymentRef}
                </span>
              )}
            </div>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors"
              >
                Done
              </button>
              <button
                type="button"
                onClick={handleWhatsAppInquiry}
                className="inline-flex items-center justify-center gap-1.5 text-xs text-white/55 hover:text-white py-2 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Confirm details on WhatsApp</span>
              </button>
            </div>
          </div>
        ) : showPayment ? (
          <PaymentInterface
            title={selectedOption.name}
            subtitle={`${activeDuration} ${selectedOption.unitLabel}`}
            amount={total}
            customerName={customerName}
            customerPhone={customerPhone}
            customerEmail={customerEmail}
            onChangeName={setCustomerName}
            onChangePhone={setCustomerPhone}
            onChangeEmail={setCustomerEmail}
            onBack={() => setShowPayment(false)}
            createBackendOrder={async () => {
              try {
                await fetch('/api/bookings', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  keepalive: true,
                  body: JSON.stringify({
                    serviceId: selectedOption.id,
                    kind,
                    title: selectedOption.name,
                    detail: `${activeDuration} ${selectedOption.unitLabel}`,
                    hoursOrMonths: activeDuration,
                    customerName: customerName.trim() || 'Guest',
                    customerPhone: customerPhone.replace(/\D/g, '').slice(-10),
                    customerEmail: customerEmail.trim(),
                    scheduleNote: scheduleNote.trim(),
                  }),
                });
              } catch {}
              return null;
            }}
            onPaymentSuccess={({ reference, status }) => finalizeBooking(reference, status)}
          />
        ) : isGearGallery ? (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Visual Gear Card Grid */}
            <div
              className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[430px] overflow-y-auto pr-1"
              role="radiogroup"
              aria-label={copy.listLabel}
            >
              {visibleOptions.map((opt) => {
                const selected = opt.id === selectedOption.id;
                const cleanSubtitle = opt.subtitle.includes('·')
                  ? opt.subtitle.split('·').slice(1).join('·').trim()
                  : opt.subtitle;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedId(opt.id)}
                    className={`rounded-[18px] p-2.5 text-left border transition-all flex flex-col justify-between bg-white/[0.02] ${
                      selected
                        ? 'border-white ring-1 ring-white/85 bg-white/[0.05]'
                        : 'border-white/12 hover:border-white/30'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-square w-full rounded-[12px] overflow-hidden bg-[#C4C6CA] mb-2.5">
                        {opt.imageUrl && (
                          <img
                            src={opt.imageUrl}
                            alt={opt.name}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {selected && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white text-[#07070A] flex items-center justify-center shadow-md">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        )}
                      </div>

                      <div className="text-[13.5px] font-bold text-white leading-snug">
                        {opt.name}
                      </div>
                      <p className="text-[11px] text-white/55 mt-0.5 line-clamp-2 leading-snug">
                        {cleanSubtitle}
                      </p>
                    </div>

                    <div className="mt-3 pt-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-[17px] font-bold text-white tabular-nums">
                          {formatCurrencyINR(opt.rate)}
                        </span>
                        <span className="text-[11px] text-white/50">/{opt.unitLabel}</span>
                      </div>
                      {typeof opt.availableCount === 'number' && (
                        <div className="text-[11px] text-white/50 mt-0.5 tabular-nums">
                          {opt.availableCount} available
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Your Rental Summary Card */}
            <div className="lg:col-span-4 rounded-[20px] border border-white/15 bg-white/[0.03] p-4 sm:p-5 space-y-4">
              <div>
                <h4 className="text-[18px] font-bold text-white tracking-tight">Your rental</h4>
                <div className="mt-2.5">
                  <div className="text-sm font-semibold text-white">{selectedOption.name}</div>
                  <div className="text-xs text-white/55 mt-0.5">
                    {selectedOption.badge || 'Audio Gear'} · {formatCurrencyINR(selectedOption.rate)}/{selectedOption.unitLabel}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-white/85 block">Duration</span>
                <div className="inline-flex w-full items-center justify-between p-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
                  {durationChoices.map((choice) => {
                    const active = activeDuration === choice.value;
                    return (
                      <button
                        key={choice.value}
                        type="button"
                        onClick={() => setDuration(choice.value)}
                        className={`flex-1 py-1.5 rounded-full text-xs transition-all ${
                          active
                            ? 'bg-white text-[#07070A] font-semibold shadow-sm'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[14px] bg-white/[0.02] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setNoteOpen((v) => !v)}
                  aria-expanded={noteOpen}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs text-white/70 hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FileText className="w-3.5 h-3.5 text-white/45 shrink-0" />
                    <span className="truncate">
                      {scheduleNote ? scheduleNote : 'Add a note (optional)'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-white/45 shrink-0 transition-transform ${
                      noteOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {noteOpen && (
                  <div className="px-3 pb-3 pt-1">
                    <input
                      type="text"
                      value={scheduleNote}
                      onChange={(e) => setScheduleNote(e.target.value)}
                      placeholder="Pickup time, event date, or setup note..."
                      className="w-full h-9 px-3 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:outline-none focus:border-white/30"
                    />
                  </div>
                )}
              </div>

              {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}

              <div className="border-t border-white/[0.08] pt-3.5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-white block">Total</span>
                    <span className="text-[11px] text-white/45 block">Taxes included</span>
                  </div>
                  <span className="text-[24px] font-bold leading-none text-white tabular-nums">
                    {formatCurrencyINR(total)}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors active:scale-[0.99]"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          </form>
        ) : isMembershipMatrix ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Comparison Matrix Table */}
            <div className="rounded-[20px] border border-white/12 bg-white/[0.015] overflow-x-auto">
              <div
                className="min-w-[540px] grid grid-cols-4"
                role="radiogroup"
                aria-label={copy.listLabel}
              >
                {/* Top Tier Header Cells */}
                <div className="p-4 border-b border-r border-white/10" />
                {visibleOptions.map((opt) => {
                  const selected = opt.id === selectedOption.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedId(opt.id)}
                      className={`p-4 text-left border-b border-r last:border-r-0 border-white/10 transition-colors ${
                        selected
                          ? 'bg-white/[0.06] ring-1 ring-inset ring-white/80'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center transition-all ${
                            selected
                              ? 'border-[5px] border-white bg-[#0B0B0F]'
                              : 'border border-white/30 bg-transparent'
                          }`}
                        />
                        <span className="text-[13.5px] font-semibold text-white truncate">
                          {opt.name}
                        </span>
                      </div>
                      <div className="mt-2 pl-6 flex items-baseline gap-1">
                        <span className="text-[18px] font-bold text-white tabular-nums">
                          {formatCurrencyINR(opt.rate)}
                        </span>
                        <span className="text-xs text-white/45">/{opt.unitLabel}</span>
                      </div>
                    </button>
                  );
                })}

                {/* Matrix Comparison Rows */}
                {MEMBERSHIP_MATRIX_ROWS.map((row, rowIdx) => {
                  const isLast = rowIdx === MEMBERSHIP_MATRIX_ROWS.length - 1;
                  return (
                    <React.Fragment key={row.label}>
                      <div
                        className={`px-4 py-3 text-xs font-semibold text-white/90 border-r border-white/10 flex items-center ${
                          isLast ? '' : 'border-b'
                        }`}
                      >
                        {row.label}
                      </div>
                      {visibleOptions.map((opt) => {
                        const selected = opt.id === selectedOption.id;
                        return (
                          <button
                            key={`${row.label}-${opt.id}`}
                            type="button"
                            onClick={() => setSelectedId(opt.id)}
                            className={`px-3 py-3 text-center text-xs border-r last:border-r-0 border-white/10 transition-colors flex items-center justify-center ${
                              isLast ? '' : 'border-b'
                            } ${
                              selected
                                ? 'bg-white/[0.06] text-white font-medium ring-1 ring-inset ring-white/25'
                                : 'text-white/65 hover:bg-white/[0.02]'
                            }`}
                          >
                            {row.values[opt.id] ?? '—'}
                          </button>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Duration + Optional Note Row */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-white/85">Duration</span>
                <div className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
                  {durationChoices.map((choice) => {
                    const active = activeDuration === choice.value;
                    return (
                      <button
                        key={choice.value}
                        type="button"
                        onClick={() => setDuration(choice.value)}
                        className={`px-3.5 py-1 rounded-full text-xs transition-all ${
                          active
                            ? 'bg-white text-[#07070A] font-semibold shadow-sm'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:w-[300px] rounded-[14px] bg-white/[0.02] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setNoteOpen((v) => !v)}
                  aria-expanded={noteOpen}
                  className="w-full px-3.5 py-2 flex items-center justify-between text-xs text-white/65 hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FileText className="w-3.5 h-3.5 text-white/45 shrink-0" />
                    <span className="truncate">
                      {scheduleNote ? scheduleNote : 'Add a note (optional)'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-white/45 shrink-0 transition-transform ${
                      noteOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {noteOpen && (
                  <div className="px-3 pb-3 pt-1">
                    <input
                      type="text"
                      value={scheduleNote}
                      onChange={(e) => setScheduleNote(e.target.value)}
                      placeholder="Preferred start date or request..."
                      className="w-full h-9 px-3 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:outline-none focus:border-white/30"
                    />
                  </div>
                )}
              </div>
            </div>

            {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}

            {/* Footer Total + Continue to Payment */}
            <div className="border-t border-white/[0.08] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center justify-between sm:justify-start gap-6">
                <div>
                  <span className="text-sm font-semibold text-white block">Total</span>
                  <span className="text-[11px] text-white/45 block">Taxes included</span>
                </div>
                <span className="text-[26px] sm:text-[28px] font-bold leading-none text-white tabular-nums">
                  {formatCurrencyINR(total)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto sm:min-w-[260px] h-12 px-8 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors active:scale-[0.99]"
              >
                Continue to Payment
              </button>
            </div>
          </form>
        ) : isSpaceShowcase ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Space Visual Preview Carousel */}
            {(() => {
              const activeIdx = Math.max(0, allOptions.findIndex((o) => o.id === selectedOption.id));
              const vis = SPACE_VISUALS[selectedOption.id] || SPACE_VISUALS['space-grove'];
              const hallArea =
                selectedOption.id === 'space-grove'
                  ? 'main-hall'
                  : selectedOption.id === 'space-joy'
                  ? 'joy-hall'
                  : selectedOption.id === 'space-cafe'
                  ? 'cafe'
                  : 'all';
              const hallPhotos = VENUE_PHOTOS.filter(
                (p) => !p.video && (hallArea === 'all' || p.area === hallArea),
              ).map((p) => p.image);
              const slidePool =
                vis.images.length > 1
                  ? ['__collage__', ...hallPhotos]
                  : Array.from(new Set([...vis.images, ...hallPhotos]));
              const safePhotoIdx = slidePool.length > 0 ? spacePhotoIndex % slidePool.length : 0;
              const currentSlide = slidePool[safePhotoIdx] || vis.images[0];

              const goPrevPhoto = () =>
                setSpacePhotoIndex((i) => (i - 1 + slidePool.length) % slidePool.length);
              const goNextPhoto = () =>
                setSpacePhotoIndex((i) => (i + 1) % slidePool.length);

              return (
                <div className="space-y-2.5">
                  <div className="relative rounded-[20px] overflow-hidden border border-white/15 bg-[#121319] aspect-[16/9]">
                    {currentSlide === '__collage__' ? (
                      <div className="grid grid-cols-3 w-full h-full gap-0.5 bg-black">
                        {vis.images.map((imgSrc, i) => (
                          <img
                            key={i}
                            src={imgSrc}
                            alt={`${vis.shortLabel} view ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        ))}
                      </div>
                    ) : (
                      <img
                        src={currentSlide}
                        alt={vis.shortLabel}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* Warm Dark Scrim for crisp readability */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(11,11,15,0.18) 0%, rgba(11,11,15,0.45) 45%, rgba(11,11,15,0.92) 100%)',
                      }}
                    />

                    {/* Prev / Next Arrows cycle through this hall's photos */}
                    <button
                      type="button"
                      onClick={goPrevPhoto}
                      aria-label="Previous hall photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextPhoto}
                      aria-label="Next hall photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Bottom Overlay Info + Rate Badge */}
                    <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-none">
                          {vis.shortLabel}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-white/75 leading-snug line-clamp-2 max-w-[300px]">
                          {vis.tagline}
                        </p>
                        <div className="flex items-center gap-3 pt-0.5 text-[11px] text-white/85 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-amber-300" />
                            {vis.metaLeft}
                          </span>
                          <span className="text-white/30">|</span>
                          <span className="inline-flex items-center gap-1">
                            <Music className="w-3.5 h-3.5 text-amber-300" />
                            {vis.metaRight}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 px-3 py-1.5 rounded-full bg-[#1C160C]/90 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-bold tabular-nums shadow-lg">
                        {formatCurrencyINR(selectedOption.rate)}{' '}
                        <span className="text-[10px] font-medium text-amber-200/75">/{selectedOption.unitLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Pagination Dots */}
                  <div className="flex items-center justify-center gap-1.5">
                    {allOptions.map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectSpaceId(opt.id)}
                        aria-label={`Select ${opt.name}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 4-Pill Space Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Choose your space">
              {allOptions.map((opt) => {
                const selected = opt.id === selectedOption.id;
                const vis = SPACE_VISUALS[opt.id];
                const label = vis ? vis.shortLabel : opt.name;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectSpaceId(opt.id)}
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
                    <span className="text-[11.5px] font-semibold leading-tight">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Space Highlights 2x2 Grid */}
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                {copy.detailsLabel}
              </p>
              <div className="rounded-[18px] bg-white/[0.02] border border-white/[0.08] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(SPACE_VISUALS[selectedOption.id] || SPACE_VISUALS['space-grove']).highlights.map(
                  (hl, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 text-amber-300 shrink-0">
                        {hl.icon === 'users' && <Users className="w-4 h-4" />}
                        {hl.icon === 'music' && <Music className="w-4 h-4" />}
                        {hl.icon === 'wave' && <AudioWaveform className="w-4 h-4" />}
                        {hl.icon === 'star' && <Star className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white leading-tight">{hl.title}</p>
                        <p className="text-[11px] text-white/55 leading-snug mt-0.5">{hl.detail}</p>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Space Enquiry Details (No Razorpay — prices start at & vary by event) */}
            <div className="rounded-[18px] bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                Your Details &amp; Event Query
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name *"
                  className="h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400/70"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit WhatsApp Number *"
                  className="h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs font-mono text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400/70"
                />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email (optional, for confirmation copy)"
                  className="sm:col-span-2 h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400/70"
                />
              </div>
              <textarea
                rows={2}
                value={spaceQuery}
                onChange={(e) => setSpaceQuery(e.target.value)}
                placeholder="Type of event, date, time, expected guests or any query..."
                className="w-full p-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400/70"
              />
            </div>

            {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}

            {/* Starting Price & Save + WhatsApp CTA */}
            <div className="border-t border-white/[0.08] pt-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-white/90 block">Starting at</span>
                  <span className="text-[10.5px] text-white/45 block">
                    Final price depends on event &amp; setup
                  </span>
                </div>
                <span className="font-dot text-[28px] sm:text-[32px] leading-none text-white tabular-nums">
                  {formatCurrencyINR(total)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submittingEnquiry}
                className="w-full h-12 rounded-full bg-[#25D366] hover:bg-[#1FB85A] disabled:opacity-50 text-[#07070A] font-bold text-sm transition-colors active:scale-[0.99] inline-flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>
                  {submittingEnquiry ? 'Saving to Admin...' : 'Save & Send Query on WhatsApp'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[10.5px] text-center text-white/45">
                Saves your enquiry to Kesari Admin &amp; opens WhatsApp for quick confirmation.
              </p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Gear Category Filter Chips */}
            {kind === 'gear' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {GEAR_FILTERS.map((cat) => {
                  const active = gearFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGearFilter(cat)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        active
                          ? 'bg-white text-[#07070A] border-white font-semibold'
                          : 'bg-white/[0.03] text-white/60 border-white/10 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Radio Option List */}
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                {copy.listLabel}
              </p>

              <div
                className="space-y-2 max-h-[245px] overflow-y-auto pr-0.5"
                role="radiogroup"
                aria-label={copy.listLabel}
              >
                {visibleOptions.map((opt) => {
                  const selected = opt.id === selectedOption.id;
                  const shortUnit = opt.unitLabel.includes('half-day')
                    ? 'half-day'
                    : opt.unitLabel;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedId(opt.id)}
                      className={`w-full rounded-[16px] px-3.5 py-3 text-left border transition-all flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-white/[0.07] border-white/30'
                          : 'bg-white/[0.02] border-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Custom Radio Circle */}
                        <span
                          className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center transition-all ${
                            selected
                              ? 'border-[5px] border-white bg-[#0B0B0F]'
                              : 'border border-white/25 bg-transparent'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-white truncate">
                            {opt.name}
                          </div>
                          <p className="text-[11px] text-white/50 truncate mt-0.5">
                            {opt.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 whitespace-nowrap">
                        <span className="text-[13.5px] font-semibold text-white tabular-nums">
                          {formatCurrencyINR(opt.rate)}
                        </span>
                        <span className="text-[11px] text-white/45 ml-1">/{shortUnit}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Benefits / Specifications Checklist */}
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                {copy.detailsLabel}
              </p>
              <div className="rounded-[16px] bg-white/[0.02] border border-white/[0.08] p-3.5 space-y-2">
                {benefitItems.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-white/80">
                    <Check className="w-3.5 h-3.5 text-white/75 shrink-0 mt-0.5" />
                    <span className="leading-snug">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Duration Segmented Pills */}
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <span className="text-xs font-medium text-white/85">Duration</span>
              <div className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
                {durationChoices.map((choice) => {
                  const active = activeDuration === choice.value;
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      onClick={() => setDuration(choice.value)}
                      className={`px-3.5 py-1 rounded-full text-xs transition-all ${
                        active
                          ? 'bg-white text-[#07070A] font-semibold shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Collapsible Note Accordion */}
            <div className="rounded-[16px] bg-white/[0.02] border border-white/[0.08] overflow-hidden">
              <button
                type="button"
                onClick={() => setNoteOpen((v) => !v)}
                aria-expanded={noteOpen}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs text-white/65 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-white/45" />
                  <span>{scheduleNote ? scheduleNote : 'Add a note (optional)'}</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-white/45 transition-transform ${
                    noteOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {noteOpen && (
                <div className="px-3.5 pb-3 pt-1">
                  <input
                    type="text"
                    value={scheduleNote}
                    onChange={(e) => setScheduleNote(e.target.value)}
                    placeholder="Preferred date, session timing, or special request..."
                    className="w-full h-9 px-3 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:outline-none focus:border-white/30"
                  />
                </div>
              )}
            </div>

            {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}

            {/* Total & Primary White Pill CTA */}
            <div className="border-t border-white/[0.08] pt-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-white/90 block">Total</span>
                  <span className="text-[10.5px] text-white/45 block">Taxes included</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-dot text-[28px] sm:text-[32px] leading-none text-white tabular-nums">
                    {formatCurrencyINR(total)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors active:scale-[0.99]"
              >
                Continue to Payment
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleWhatsAppInquiry}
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

  return typeof document !== 'undefined' ? createPortal(modalTree, document.body) : modalTree;
};
