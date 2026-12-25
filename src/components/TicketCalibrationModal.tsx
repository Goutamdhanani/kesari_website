import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { PaymentInterface } from './PaymentInterface';
import { useVisibleViewport } from '../utils/useVisibleViewport';
import {
  getOrderTrackingPayload,
  trackMetaEvent,
  trackTicketActivity,
} from '../utils/ticketAnalytics';
import {
  StudioEvent,
  TicketPass,
  TicketTier,
  calculateEventTierQuote,
  formatCurrencyINR,
  getEffectiveEventTiers,
  getRemainingSeats,
} from '../utils/studioLogic';

interface TicketCalibrationModalProps {
  event: StudioEvent;
  initialTier?: string;
  onClose: () => void;
  onConfirmPurchase: (params: {
    eventId: string;
    tier: TicketTier | string;
    quantity: number;
    utr?: string;
    status?: 'confirmed' | 'pending_review';
  }) => { ok: true; mintedPass: TicketPass } | { ok: false; error: string };
  onViewPasses?: () => void;
}

const DEFAULT_TIERS: TicketTier[] = ['GA', 'VIP', 'Backstage'];

export const TicketCalibrationModal: React.FC<TicketCalibrationModalProps> = ({
  event,
  initialTier,
  onClose,
  onConfirmPurchase,
  onViewPasses,
}) => {
  const { viewportStyle, maxSheetHeightStyle } = useVisibleViewport();
  const remaining = getRemainingSeats(event);
  const maxSelectable = Math.max(1, Math.min(6, remaining));

  const effectiveTiers = useMemo(() => getEffectiveEventTiers(event), [event]);

  const availableTiers = useMemo(() => {
    if (effectiveTiers.length > 0) {
      return effectiveTiers.map((t) => t.name);
    }
    return DEFAULT_TIERS;
  }, [effectiveTiers]);

  const [tier, setTier] = useState<string>(() =>
    initialTier && availableTiers.includes(initialTier) ? initialTier : availableTiers[0]
  );
  const [selectedShowId, setSelectedShowId] = useState<string>(
    event.shows && event.shows.length > 0 ? event.shows[0].id : '',
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(
    () => `chk-${event.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  );
  const selectedShow = useMemo(
    () =>
      event.shows && event.shows.length > 0
        ? event.shows.find((s) => s.id === selectedShowId) || event.shows[0]
        : null,
    [event.shows, selectedShowId],
  );
  const selectedShowLabel = selectedShow
    ? `${selectedShow.dateLabel} · ${selectedShow.timeLabel}${selectedShow.endTime ? `–${selectedShow.endTime}` : ''}`
    : `${event.dateLabel}${event.timeLabel ? ` · ${event.timeLabel}` : ''}`;
  const [quantity, setQuantity] = useState<number>(1);
  const [checkoutStep, setCheckoutStep] = useState<
    'calibrate' | 'pay_upi' | 'done'
  >('calibrate');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mintedPass, setMintedPass] = useState<TicketPass | null>(null);

  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [serverOrderTotal, setServerOrderTotal] = useState<number | null>(null);

  // Compute pricing quote (uses shared all-in / bundle-seat logic matching server)
  const quote = useMemo(() => {
    return calculateEventTierQuote(event, tier, quantity);
  }, [event, tier, quantity]);

  const tierFactor = tier === 'GA' ? 0.55 : tier === 'VIP' ? 0.8 : 1.0;
  const intensity = Math.min(1, (quantity / 6) * 0.65 + tierFactor * 0.35);

  // Build crisp 19x11 diamond/hourglass dot-matrix field matching District obsidian canvas
  const dotField = useMemo(() => {
    const dots: Array<{ x: number; y: number; r: number; opacity: number }> = [];
    const cols = 19;
    const rows = 11;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const nx = (col - (cols - 1) / 2) / ((cols - 1) / 2);
        const ny = (row - (rows - 1) / 2) / ((rows - 1) / 2);
        const dist = Math.sqrt(nx * nx * 0.9 + ny * ny * 1.15);
        const envelope = Math.max(0, 1 - dist / (0.68 + intensity * 0.42));
        if (envelope > 0.03) {
          dots.push({
            x: 16 + col * 15.5,
            y: 12 + row * 12.5,
            r: 0.75 + envelope * 1.15,
            opacity: 0.14 + envelope * 0.86,
          });
        }
      }
    }
    return dots;
  }, [intensity]);

  const progressPct =
    maxSelectable > 1 ? ((quantity - 1) / (maxSelectable - 1)) * 100 : 100;

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#D8FF48', '#6F78E8', '#F97316', '#FFFFFF'],
      });
    } catch {}
  };

  const releaseUnpaidOrder = (orderIdToRelease: string | null) => {
    if (!orderIdToRelease) return;
    void fetch(`/api/orders/${encodeURIComponent(orderIdToRelease)}/abandon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => {});
  };

  const handleCloseModal = () => {
    if (currentOrderId && checkoutStep !== 'done') {
      releaseUnpaidOrder(currentOrderId);
    }
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const resetOrderSession = () => {
    if (currentOrderId && checkoutStep !== 'done') {
      releaseUnpaidOrder(currentOrderId);
      setCurrentOrderId(null);
      setServerOrderTotal(null);
    }
    setIdempotencyKey(`chk-${event.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`);
  };

  const handleSelectShow = (nextShowId: string) => {
    if (nextShowId !== selectedShowId) {
      resetOrderSession();
      setSelectedShowId(nextShowId);
    }
  };

  const handleChangeQuantity = (nextQty: number) => {
    const clamped = Math.max(1, Math.min(maxSelectable, nextQty));
    if (clamped !== quantity) {
      resetOrderSession();
      setQuantity(clamped);
    }
  };

  const handleSelectTier = (nextTier: string) => {
    if (nextTier !== tier) {
      resetOrderSession();
    }
    setTier(nextTier);
    trackTicketActivity({
      type: 'tier_select',
      eventId: event.id,
      eventTitle: event.title,
      tier: nextTier,
      quantity,
    });
  };

  const handleProceedToPayment = () => {
    trackTicketActivity({
      type: 'checkout_start',
      eventId: event.id,
      eventTitle: event.title,
      tier,
      quantity,
      amountInr: quote.total,
    });
    if (event.metaTrackingEnabled !== false) {
      void trackMetaEvent('InitiateCheckout', {
        content_ids: [event.id],
        content_name: event.title,
        content_type: 'product',
        num_items: quantity,
        value: quote.total,
        currency: 'INR',
      });
    }
    setCheckoutStep('pay_upi');
  };

  const modalTree = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ticket checkout for ${event.title}`}
      data-lenis-prevent
      style={viewportStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
      className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto overscroll-contain"
    >
      <div
        style={maxSheetHeightStyle}
        className="w-full sm:h-auto sm:max-w-[460px] lg:max-w-[920px] bg-[#050507] rounded-t-[28px] sm:rounded-[38px] border border-white/10 overflow-y-auto overscroll-contain lg:overflow-hidden flex flex-col lg:grid lg:grid-cols-2 shadow-2xl"
      >
        {/* Top / Left Pitch-Black Dot-Matrix Canvas */}
        <div
          className={`relative flex flex-col justify-between obsidian-dot-canvas shrink-0 ${
            checkoutStep === 'calibrate' ? 'p-4 pb-3 sm:p-7 sm:pb-4' : 'p-4 pb-3 sm:p-7'
          }`}
        >
          <div className="flex items-center justify-between gap-3 mb-2 sm:mb-3">
            <button
              type="button"
              onClick={() => {
                if (checkoutStep === 'pay_upi') {
                  setCheckoutStep('calibrate');
                } else {
                  handleCloseModal();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs font-medium text-white/85 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Dismiss ticket dialog"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-white/55">
                {event.dateLabel} · {event.timeLabel} · {event.venue}
              </p>
              <h2 className="mt-1 text-lg sm:text-xl font-semibold text-white tracking-tight text-balance">
                {event.title}
              </h2>
              {event.room && (
                <p className="mt-0.5 text-xs text-[#D8FF48] font-medium">{event.room}</p>
              )}
            </div>
            {checkoutStep !== 'calibrate' && (
              <div className="lg:hidden text-right shrink-0">
                <div className="font-dot text-2xl leading-none text-white">
                  {formatCurrencyINR(serverOrderTotal ?? quote.total)}
                </div>
                <p className="text-[10px] text-white/60 mt-1">
                  {quantity}× {tier}
                </p>
              </div>
            )}
          </div>

          {/* Radial Dot-Matrix Acoustic Field (compact/hidden during payment step on mobile to preserve screen room) */}
          <div
            className={`${
              checkoutStep === 'calibrate' ? 'my-3 sm:my-6 flex' : 'my-6 hidden lg:flex'
            } flex-col items-center`}
          >
            <svg
              viewBox="0 0 314 152"
              className="hidden sm:block w-full max-w-[300px] h-auto"
              aria-hidden="true"
            >
              {dotField.map((dot, idx) => (
                <circle
                  key={idx}
                  cx={dot.x}
                  cy={dot.y}
                  r={dot.r}
                  fill="#FFFFFF"
                  opacity={dot.opacity}
                />
              ))}
            </svg>

            <div className="mt-2 text-center">
              <div
                data-testid="ticket-total-display"
                className="font-dot text-[44px] sm:text-[52px] leading-none text-white inline-flex items-start justify-center"
              >
                <span className="font-display text-[20px] sm:text-[22px] font-medium text-white/75 mr-1 mt-1">
                  ₹
                </span>
                <span>{Math.round(quote.total).toLocaleString('en-IN')}</span>
              </div>
              <p className="mt-2 text-xs text-white/65 tabular-nums">
                {quantity}× {tier} Pass · {formatCurrencyINR(quote.unitPrice)} each
              </p>
            </div>
          </div>

          {/* Subtle Editorial Thumbnail Strip */}
          <div className="hidden sm:flex items-center gap-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] p-2.5">
            <img
              src={event.imageUrl || '/assets/events/kesari_stage_inside.jpg'}
              alt={event.title}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/events/kesari_stage_inside.jpg';
              }}
              className="w-14 h-12 rounded-xl object-cover shrink-0"
            />
            <p className="text-xs text-white/70 line-clamp-2">{event.description}</p>
          </div>
        </div>

        {/* Bottom / Right Luminous Periwinkle-Indigo Control Dock */}
        <div className="surface-indigo rounded-t-[28px] lg:rounded-none lg:rounded-r-[38px] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-7 flex flex-col justify-between gap-4 sm:gap-5">
          {/* STEP 4: PASS MINTED (DONE) */}
          {checkoutStep === 'done' && mintedPass ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
              <div className="w-14 h-14 rounded-full bg-[#D8FF48] text-[#07070A] flex items-center justify-center shadow-[0_0_25px_rgba(216,255,72,0.5)]">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-white">
                Pass Verified &amp; Minted
              </h3>
              <p className="mt-1 text-sm text-white/75">
                {mintedPass.quantity}× {mintedPass.tier} for {mintedPass.eventTitle}
              </p>

              <div className="mt-4 px-5 py-3 rounded-2xl bg-black/40 border border-white/15 w-full max-w-[320px] text-center">
                <p className="text-[11px] text-white/55 uppercase tracking-wider">Kesari Gate Pass Code</p>
                <p className="font-dot text-2xl text-white mt-0.5">{mintedPass.passCode}</p>

                {mintedPass.utr && (
                  <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                    <span className="text-white/60">Bank UTR Ref:</span>
                    <span className="font-mono text-[#D8FF48] font-bold">{mintedPass.utr}</span>
                  </div>
                )}

                <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#D8FF48]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified &amp; Stamped on Studio Ledger</span>
                </div>
              </div>

              <div className="mt-6 w-full flex items-center gap-3">
                <button
                  type="button"
                  onClick={onViewPasses || onClose}
                  className="flex-1 h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors"
                >
                  {onViewPasses ? 'Open Pass Wallet' : 'Done'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close confirmation"
                  className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : checkoutStep === 'pay_upi' ? (
            /* STEP 2: UNIFIED PAYMENT INTERFACE (RAZORPAY + DIRECT UPI + RESERVE) */
            <div className="space-y-3">
              <PaymentInterface
                title={event.title}
                subtitle={`${quantity}× ${tier}${quote.seatsCount > quantity ? ` (${quote.seatsCount} seats)` : ''}${selectedShow ? ` · ${selectedShowLabel}` : ''}`}
                amount={serverOrderTotal ?? quote.total}
                eventId={event.id}
                quantity={quote.seatsCount}
                customerName={customerName}
                customerPhone={customerPhone}
                customerEmail={customerEmail}
                onChangeName={setCustomerName}
                onChangePhone={setCustomerPhone}
                onChangeEmail={setCustomerEmail}
                onBack={() => setCheckoutStep('calibrate')}
                createBackendOrder={async () => {
                  if (currentOrderId) return currentOrderId;
                  try {
                    const res = await fetch('/api/orders', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        eventId: event.id,
                        eventTitle: selectedShow ? `${event.title} (${selectedShowLabel})` : event.title,
                        tier,
                        quantity,
                        totalAmount: quote.total,
                        customerName: customerName.trim() || 'Studio Patron',
                        customerPhone: customerPhone.trim(),
                        customerEmail: customerEmail.trim(),
                        idempotencyKey,
                        tracking: getOrderTrackingPayload(),
                      }),
                    });
                    const data = await res.json();
                    if (data?.order?.id) {
                      setCurrentOrderId(data.order.id);
                      if (Number.isFinite(Number(data.order.totalAmount))) {
                        setServerOrderTotal(Number(data.order.totalAmount));
                      }
                      return data.order.id;
                    }
                  } catch {}
                  return null;
                }}
                onPaymentSuccess={({ reference, status }) => {
                  const res = onConfirmPurchase({
                    eventId: event.id,
                    tier,
                    quantity,
                    utr: reference,
                    status: status === 'confirmed' ? 'confirmed' : 'pending_review',
                  });
                  if (res.ok === false) {
                    setError(res.error);
                    return;
                  }
                  setMintedPass(res.mintedPass);
                  setCheckoutStep('done');
                  triggerConfetti();
                }}
              />
              {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}
            </div>
          ) : (
            /* STEP 1: CALIBRATE PASSES */
            <>
              {/* Top Readout Bar inside Indigo Dock */}
              <div className="flex items-start justify-between gap-2 text-center">
                <div className="text-left">
                  <div className="text-base font-semibold text-white tabular-nums">
                    {quantity}
                  </div>
                  <div className="text-[11px] text-white/55">
                    {quantity === 1 ? 'Pass' : 'Passes'}
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <Sparkles className="w-4 h-4 text-white/80 mb-1" />
                  <span className="text-xs font-medium text-white/90">
                    Calibrate Tickets
                  </span>
                </div>

                <div className="text-right">
                  <div className="text-base font-semibold text-white tabular-nums">
                    {formatCurrencyINR(quote.studioFee)}
                  </div>
                  <div className="text-[11px] text-white/55">Fee</div>
                </div>
              </div>

              {/* Optional Multiple Date & Time Slot Selector */}
              {event.shows && event.shows.length > 1 && (() => {
                const uniqueDates = Array.from(
                  new Set(event.shows.map((s) => s.dateLabel).filter(Boolean)),
                );
                const activeDate = selectedShow?.dateLabel || uniqueDates[0];
                const slotsForDate = event.shows.filter((s) => s.dateLabel === activeDate);
                const formatSlotTime = (t: string) => {
                  const m = String(t || '').trim().match(/^(\d{1,2}):(\d{2})$/);
                  if (!m) return t;
                  const h24 = parseInt(m[1], 10);
                  const min = m[2];
                  const period = h24 >= 12 ? 'PM' : 'AM';
                  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                  return `${h12}:${min} ${period}`;
                };

                return (
                  <div className="space-y-2.5">
                    {uniqueDates.length > 1 && (
                      <div className="space-y-1.5">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/55 px-1">
                          Select Date
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {uniqueDates.map((dLabel) => {
                            const active = activeDate === dLabel;
                            return (
                              <button
                                key={dLabel}
                                type="button"
                                onClick={() => {
                                  const firstSlot = event.shows?.find((s) => s.dateLabel === dLabel);
                                  if (firstSlot) handleSelectShow(firstSlot.id);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                                  active
                                    ? 'bg-white text-[#090A18] border-white shadow-sm'
                                    : 'bg-black/30 text-white/75 border-white/12 hover:border-white/30'
                                }`}
                              >
                                {dLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/55 px-1">
                        Select Time ({slotsForDate.length} {slotsForDate.length === 1 ? 'slot' : 'slots'})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {slotsForDate.map((s) => {
                          const active = selectedShow?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectShow(s.id)}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                                active
                                  ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                  : 'bg-black/30 text-white/75 border-white/12 hover:border-white/30'
                              }`}
                            >
                              {uniqueDates.length <= 1 ? `${s.dateLabel} · ` : ''}
                              {formatSlotTime(s.timeLabel)}
                              {s.endTime ? ` – ${formatSlotTime(s.endTime)}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Tier Selector Segmented Buttons */}
              <div
                className={`grid gap-1.5 p-1.5 rounded-2xl bg-black/30 border border-white/10 ${
                  availableTiers.length === 2
                    ? 'grid-cols-2'
                    : availableTiers.length >= 4
                      ? 'grid-cols-2 sm:grid-cols-4'
                      : 'grid-cols-3'
                }`}
                role="radiogroup"
                aria-label="Ticket tier"
              >
                {availableTiers.map((item) => {
                  const active = tier === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectTier(item)}
                      className={`min-h-[40px] px-1 rounded-xl text-xs font-semibold transition-all truncate ${
                        active
                          ? 'bg-white text-[#090A18] shadow-sm'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              {/* Quantity Stepper with Glow Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>Pass Quantity</span>
                  <span className="font-semibold text-white tabular-nums">
                    {quantity} of {maxSelectable} max
                  </span>
                </div>

                <div className="relative h-2 rounded-full bg-black/35 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D8FF48] to-[#9CD3FF] transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleChangeQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label="Decrease pass quantity"
                    className="h-10 flex-1 rounded-xl bg-black/25 hover:bg-black/40 disabled:opacity-35 text-white font-semibold text-lg flex items-center justify-center border border-white/10 transition-colors"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-dot text-2xl text-white tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleChangeQuantity(quantity + 1)}
                    disabled={quantity >= maxSelectable}
                    aria-label="Increase pass quantity"
                    className="h-10 flex-1 rounded-xl bg-black/25 hover:bg-black/40 disabled:opacity-35 text-white font-semibold text-lg flex items-center justify-center border border-white/10 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}

              {/* Checkout Action Dock: Pay via UPI */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  className="w-full h-12 rounded-full bg-[#D8FF48] text-[#07070A] font-bold text-xs hover:bg-[#C8EE38] transition-colors flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(216,255,72,0.3)] active:scale-[0.99]"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Proceed to Payment (Razorpay) · {formatCurrencyINR(quote.total)}</span>
                </button>

                <div className="flex items-center justify-between px-1 text-[11px] text-white/50">
                  <span>Razorpay Gateway &middot; Instant Pass Confirmation</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTier(availableTiers[0]);
                      setQuantity(1);
                    }}
                    aria-label="Reset ticket selection"
                    className="hover:text-white transition-colors flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalTree, document.body) : modalTree;
};
