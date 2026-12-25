import React, { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Lock,
  Smartphone,
  Wallet,
} from 'lucide-react';
import {
  formatCurrencyINR,
} from '../utils/studioLogic';
import {
  createRazorpayOrder,
  loadRazorpayScript,
  verifyRazorpayPayment,
} from '../utils/razorpay';
import { trackMetaEvent, trackTicketActivity } from '../utils/ticketAnalytics';

interface PaymentInterfaceProps {
  title: string;
  subtitle: string;
  amount: number;
  eventId?: string;
  quantity?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  onChangeName: (val: string) => void;
  onChangePhone: (val: string) => void;
  onChangeEmail?: (val: string) => void;
  onPaymentSuccess: (result: {
    method: 'razorpay';
    reference: string;
    status: 'confirmed' | 'pending_review' | 'awaiting_payment';
  }) => void;
  onBack?: () => void;
  createBackendOrder?: () => Promise<string | null>;
}

export const PaymentInterface: React.FC<PaymentInterfaceProps> = ({
  title,
  subtitle,
  amount,
  eventId,
  quantity = 1,
  customerName,
  customerPhone,
  customerEmail = '',
  onChangeName,
  onChangePhone,
  onChangeEmail,
  onPaymentSuccess,
  onBack,
  createBackendOrder,
}) => {
  const [razorpayReady, setRazorpayReady] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data) => setRazorpayReady(Boolean(data?.razorpayEnabled)))
      .catch(() => setRazorpayReady(false));
  }, []);

  const handleRazorpayPay = async () => {
    setError(null);
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError('Please enter a valid 10-digit mobile / WhatsApp number for your pass.');
      return;
    }

    setIsProcessing(true);
    try {
      const backendOrderId = createBackendOrder ? await createBackendOrder() : null;
      const orderResp = await createRazorpayOrder({
        amount: backendOrderId ? amount : Math.round(amount * 100),
        receipt: `kesari_${Date.now()}`,
        notes: {
          title,
          customerName: customerName.trim() || 'Studio Patron',
          customerPhone: customerPhone.trim(),
        },
        orderId: backendOrderId || undefined,
      });

      if (!orderResp.ok) {
        setError(orderResp.error || 'Could not create payment order. Please try again.');
        setIsProcessing(false);
        return;
      }

      const checkoutKey = orderResp.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
      if (orderResp.mode === 'live' && checkoutKey) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Unable to load Razorpay Checkout SDK. Please refresh and try again.');
          setIsProcessing(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: checkoutKey,
          amount: orderResp.razorpayOrder.amount,
          currency: orderResp.razorpayOrder.currency,
          name: 'Kesari – The Memory Studio',
          description: `${title} · ${subtitle}`,
          order_id: orderResp.razorpayOrder.id,
          prefill: {
            name: customerName.trim() || undefined,
            contact: customerPhone.trim() || undefined,
            email: customerEmail.trim() || undefined,
          },
          theme: { color: '#6F78E8' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await verifyRazorpayPayment({
              ...response,
              orderId: backendOrderId || undefined,
            });
            setIsProcessing(false);
            if (verifyRes.ok && verifyRes.verified) {
              if (eventId) {
                trackTicketActivity({
                  type: 'payment_confirmed',
                  eventId,
                  eventTitle: title,
                  orderId: backendOrderId || undefined,
                  quantity,
                  amountInr: amount,
                });
                void trackMetaEvent(
                  'Purchase',
                  {
                    value: amount,
                    currency: 'INR',
                    content_ids: [eventId],
                    content_type: 'product',
                    num_items: quantity,
                  },
                  backendOrderId ? `kesari-purchase-${backendOrderId}` : undefined
                );
              }
              onPaymentSuccess({
                method: 'razorpay',
                reference: response.razorpay_payment_id,
                status: 'confirmed',
              });
            } else if ((verifyRes as { pending?: boolean }).pending) {
              setError(
                'Payment received and awaiting capture confirmation from Razorpay. Your pass will confirm automatically once settled.'
              );
            } else {
              if (eventId) {
                trackTicketActivity({
                  type: 'razorpay_failed',
                  eventId,
                  eventTitle: title,
                  orderId: backendOrderId || undefined,
                  reason: verifyRes.error || 'verification_failed',
                });
              }
              setError(verifyRes.error || 'Payment verification failed.');
            }
          },
          modal: {
            ondismiss: () => {
              setIsProcessing(false);
              if (eventId) {
                trackTicketActivity({
                  type: 'razorpay_dismiss',
                  eventId,
                  eventTitle: title,
                  orderId: backendOrderId || undefined,
                });
              }
            },
          },
        });
        rzp.on('payment.failed', (resp) => {
          setIsProcessing(false);
          const errObj = resp?.error as { code?: string; description?: string } | undefined;
          if (eventId) {
            trackTicketActivity({
              type: 'razorpay_failed',
              eventId,
              eventTitle: title,
              orderId: backendOrderId || undefined,
              reason: errObj?.code || 'payment_failed',
            });
          }
          setError(errObj?.description || 'Payment failed. Please retry.');
        });
        if (eventId) {
          trackTicketActivity({
            type: 'razorpay_open',
            eventId,
            eventTitle: title,
            orderId: backendOrderId || undefined,
            quantity,
            amountInr: amount,
          });
        }
        rzp.open();
        return;
      }

      setError('Online payment gateway is currently unavailable. Please try again shortly.');
      setIsProcessing(false);
    } catch {
      setError('Could not initialize payment. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#D8FF48]" />
            <h3 className="text-sm font-semibold text-white">Payment Checkout</h3>
          </div>
          <p className="text-[11px] text-white/60 mt-0.5 truncate max-w-[260px]">
            {title} · {formatCurrencyINR(amount)}
          </p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs font-medium text-white/85 hover:text-white transition-colors shrink-0"
          >
            ← Back
          </button>
        )}
      </div>

      {/* Customer Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          placeholder="Full Name"
          value={customerName}
          onChange={(e) => onChangeName(e.target.value)}
          className="h-10 px-3 rounded-xl bg-black/35 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]/60"
        />
        <input
          type="tel"
          placeholder="Mobile / WhatsApp (10 digits)*"
          value={customerPhone}
          onChange={(e) => onChangePhone(e.target.value)}
          className="h-10 px-3 rounded-xl bg-black/35 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]/60"
        />
        {onChangeEmail && (
          <input
            type="email"
            placeholder="Email for Receipt (Optional)"
            value={customerEmail}
            onChange={(e) => onChangeEmail(e.target.value)}
            className="sm:col-span-2 h-10 px-3 rounded-xl bg-black/35 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]/60"
          />
        )}
      </div>

      {/* RAZORPAY GATEWAY */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-black/40 border border-white/15 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3395FF]/20 border border-[#3395FF]/40 flex items-center justify-center text-[#60A5FA] font-bold text-xs">
              R
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Razorpay Secure Checkout</p>
              <p className="text-[10px] text-white/55">Cards · UPI · Netbanking · Wallets</p>
            </div>
          </div>
          {razorpayReady !== null && (
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                razorpayReady
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              {razorpayReady ? 'Live' : 'Unavailable'}
            </span>
          )}
        </div>

        {/* Supported payment methods */}
        <div className="grid grid-cols-4 gap-1.5" aria-label="Supported payment methods">
          {[
            { id: 'card', label: 'Cards', Icon: CreditCard },
            { id: 'upi', label: 'UPI', Icon: Smartphone },
            { id: 'netbanking', label: 'Bank', Icon: Building2 },
            { id: 'wallet', label: 'Wallets', Icon: Wallet },
          ].map(({ id, label, Icon }) => (
            <div
              key={id}
              className="py-1.5 px-1 rounded-xl border bg-black/30 border-white/10 text-white/70 text-[10px] font-medium flex flex-col items-center gap-1"
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={isProcessing}
          onClick={handleRazorpayPay}
          className="w-full h-11 rounded-xl bg-[#3395FF] hover:bg-[#2584EB] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-[0_0_20px_rgba(51,149,255,0.3)]"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>
            {isProcessing
              ? 'Initializing Razorpay...'
              : `Pay ${formatCurrencyINR(amount)} with Razorpay →`}
          </span>
        </button>

        <p className="text-[10px] text-white/45 text-center">
          256-bit encrypted · Visa, Mastercard, RuPay, UPI, Netbanking supported
        </p>
      </div>

      {error && <p className="text-xs text-rose-300 font-medium">{error}</p>}
    </div>
  );
};
