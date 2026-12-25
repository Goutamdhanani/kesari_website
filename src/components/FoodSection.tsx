import React, { useState, useId, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Coffee,
  Plus,
  Minus,
  CheckCircle2,
  Lock,
  Trash2,
  AlertCircle,
  Receipt,
  Search,
  Calendar,
  Clock,
  Ticket,
  X,
} from 'lucide-react';
import { StudioEvent } from '../utils/studioLogic';
import { useVisibleViewport } from '../utils/useVisibleViewport';
import {
  createRazorpayOrder,
  loadRazorpayScript,
  verifyRazorpayPayment,
} from '../utils/razorpay';

import {
  DEFAULT_CAFE_MENU,
  MENU_CATEGORIES,
  MenuCategoryId,
  MenuItem,
} from '../data/cafeMenu';

export type { MenuCategoryId, MenuItem };
export const ALL_ITEMS = DEFAULT_CAFE_MENU;
function getCafeItemImage(item: MenuItem): string {
  const n = item.name.toLowerCase();
  if (n.includes('peri peri') || n.includes('peri-peri')) return '/assets/cafe/peri-fries.png';
  if (n.includes('fries') || n.includes('potato bites')) return '/assets/cafe/fries.png';
  if (n.includes('cheese maggi')) return '/assets/cafe/cheese-maggi.png';
  if (n.includes('maggi')) return '/assets/cafe/maggi.png';
  if (n.includes('white sauce')) return '/assets/cafe/white-pasta.png';
  if (n.includes('red sauce')) return '/assets/cafe/red-pasta.png';
  if (n.includes('pasta') || n.includes('mac n cheese') || n.includes('macaroni')) return '/assets/cafe/pasta.png';
  if (n.includes('nachos') || n.includes('chaat')) return '/assets/cafe/nachos.png';
  if (n.includes('pizza toast')) return '/assets/cafe/pizza-toast.png';
  if (n.includes('sandwich') || n.includes('toast') || n.includes('bread')) return '/assets/cafe/sandwich.png';
  if (n.includes('pav bhaji')) return '/assets/cafe/pav-bhaji.png';
  if (n.includes('bun')) return '/assets/cafe/bun.png';
  if (n.includes('popcorn')) return '/assets/cafe/popcorn.png';
  if (n.includes('pudina') || n.includes('lemon honey')) return '/assets/cafe/green-tea.png';
  if (n.includes('tea') || n.includes('chai') || n.includes('boost')) return '/assets/cafe/chai.png';
  if (n.includes('coffee') || n.includes('latte')) return '/assets/cafe/coffee.png';
  if (n.includes('glass soft drink') || n.includes('plastic soft drink')) return '/assets/cafe/coke-glass.png';
  if (n.includes('diet coke')) return '/assets/cafe/diet-coke.png';
  if (n.includes('thumbs up')) return '/assets/cafe/thumbs-up.png';
  if (n.includes('coca-cola') || n.includes('coke')) return '/assets/cafe/coca-cola.png';
  if (n.includes('fanta')) return '/assets/cafe/fanta.png';
  if (n.includes('monster') || n.includes('predator') || n.includes('schweppes')) return '/assets/cafe/monster.png';
  if (n.includes('dosa')) return '/assets/cafe/dosa.png';
  if (n.includes('rice')) return '/assets/cafe/rice.png';
  if (n.includes('paratha')) return '/assets/cafe/paratha.png';
  if (n.includes('chilla')) return '/assets/cafe/chilla.png';
  if (n.includes('soup')) return '/assets/cafe/soup.png';
  if (item.categoryId === 'hot-beverages') return '/assets/cafe/chai.png';
  if (item.categoryId === 'cold-beverages') return '/assets/cafe/coca-cola.png';
  return '/assets/cafe/pasta.png';
}

export const CAFE_MENU_ITEMS = DEFAULT_CAFE_MENU;

type MenuFilter = 'all' | MenuCategoryId;

interface FoodSectionProps {
  initialSeatingLocation?: string;
  compact?: boolean;
  onViewFullMenu?: () => void;
  menuItems?: MenuItem[];
  events?: StudioEvent[];
}

const COMPACT_SNACK_IDS = ['m1', 'm5', 'm11', 'a4', 'a7', 'si2'];
const COMPACT_BEVERAGE_IDS = ['hb1', 'hb5', 'hb9', 'hb6', 'cb11', 'cb7'];

export const FoodSection: React.FC<FoodSectionProps> = ({
  initialSeatingLocation = '',
  compact = false,
  onViewFullMenu,
  menuItems,
  events = [],
}) => {
  const rawItems = menuItems && menuItems.length > 0 ? menuItems : ALL_ITEMS;
  const activeItems = useMemo(
    () => rawItems.filter((item) => item.available !== false),
    [rawItems]
  );
  const [filter, setFilter] = useState<MenuFilter>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [seatingLocation, setSeatingLocation] = useState(initialSeatingLocation);
  const [slotMode, setSlotMode] = useState<'slot' | 'event'>('slot');
  const [dateChoice, setDateChoice] = useState<'today' | 'tomorrow' | 'other'>('today');
  const [otherDate, setOtherDate] = useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('ASAP');
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [customEventName, setCustomEventName] = useState('');
  const [specialNote, setSpecialNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [pendingOrderCache, setPendingOrderCache] = useState<{
    signature: string;
    order: { id: string; orderCode: string; totalAmount: number; customerName: string; customerPhone: string };
  } | null>(null);
  const [paidReceipt, setPaidReceipt] = useState<{
    orderCode: string;
    paymentId: string;
    totalAmount: number;
    slotLabel: string;
    seatingLocation: string;
    items: Array<{ id: string; name: string; qty: number; itemTotal: number }>;
  } | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const { viewportStyle, maxSheetHeightStyle } = useVisibleViewport();
  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const orderSectionId = useId();

  // Café operating hours: 10:00 AM – 11:30 PM daily (30-min slots)
  const availableTimeSlots = useMemo(() => {
    const slots: string[] = [];
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    for (let mins = 10 * 60; mins <= 23 * 60 + 30; mins += 30) {
      if (dateChoice === 'today' && mins <= nowMinutes + 15) continue;
      const h24 = Math.floor(mins / 60);
      const m = mins % 60;
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      slots.push(`${h12}:${String(m).padStart(2, '0')} ${period}`);
    }
    return slots;
  }, [dateChoice]);

  const formattedDateLabel = useMemo(() => {
    const base = new Date();
    if (dateChoice === 'tomorrow') base.setDate(base.getDate() + 1);
    if (dateChoice === 'other' && otherDate) {
      const parsed = new Date(`${otherDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      }
      return otherDate;
    }
    return base.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }, [dateChoice, otherDate]);

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      const current = prev[id] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const clearCart = () => {
    setCart({});
    setFormError(null);
    setPaidReceipt(null);
  };

  // Cart summary calculations
  const cartEntries = Object.entries(cart)
    .map(([id, qty]) => {
      const item = activeItems.find((it) => it.id === id);
      return item ? { ...item, qty, itemTotal: item.price * qty } : null;
    })
    .filter((e): e is NonNullable<typeof e> => e !== null);

  const totalItemsCount = cartEntries.reduce((sum, it) => sum + it.qty, 0);
  const totalAmount = cartEntries.reduce((sum, it) => sum + it.itemTotal, 0);

  useEffect(() => {
    if (!checkoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCheckoutOpen(false);
        if (totalItemsCount === 0) setPaidReceipt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checkoutOpen, totalItemsCount]);

  const resolveSlotLabel = () => {
    const pickedEvent = events.find((ev) => ev.id === selectedEventId);
    const resolvedEvent =
      selectedEventId === '__custom__'
        ? customEventName.trim()
        : pickedEvent
          ? `${pickedEvent.title} (${pickedEvent.dateLabel} · ${pickedEvent.timeLabel})`
          : customEventName.trim();

    if (slotMode === 'event') {
      return resolvedEvent ? `Event: ${resolvedEvent}` : 'At an Event';
    }
    const dayText =
      dateChoice === 'today'
        ? `Today (${formattedDateLabel})`
        : dateChoice === 'tomorrow'
          ? `Tomorrow (${formattedDateLabel})`
          : formattedDateLabel;
    return `${dayText} · ${selectedTimeSlot}`;
  };

  const createOrReuseCafeOrder = async (
    slotLabel: string,
    snapshotItems: Array<{ id: string; name: string; price: number; qty: number; itemTotal: number }>,
    phoneDigits: string,
  ) => {
    const signature = JSON.stringify({
      name: customerName.trim(),
      phone: phoneDigits.slice(-10),
      seating: seatingLocation.trim(),
      slotLabel,
      note: specialNote.trim(),
      items: snapshotItems,
    });
    if (pendingOrderCache && pendingOrderCache.signature === signature) {
      return pendingOrderCache.order;
    }

    const saveRes = await fetch('/api/cafe-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: customerName.trim(),
        customerPhone: phoneDigits.slice(-10),
        seatingLocation: seatingLocation.trim(),
        slotLabel,
        specialNote: specialNote.trim(),
        items: snapshotItems,
      }),
    });
    const saveData = await saveRes.json();
    if (!saveRes.ok || !saveData?.ok || !saveData?.order?.id) {
      throw new Error(saveData?.error || 'Could not save order. Please try again.');
    }
    setPendingOrderCache({ signature, order: saveData.order });
    return saveData.order;
  };

  const handleLocalTestOrder = async () => {
    if (cartEntries.length === 0) {
      setFormError('Please add at least one item to order.');
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setFormError(null);
    setIsPaying(true);
    const slotLabel = resolveSlotLabel();
    const snapshotItems = cartEntries.map((it) => ({
      id: it.id,
      name: it.name,
      price: it.price,
      qty: it.qty,
      itemTotal: it.itemTotal,
    }));

    try {
      const savedOrder = await createOrReuseCafeOrder(slotLabel, snapshotItems, phoneDigits);
      const confirmRes = await fetch(`/api/cafe-orders/${encodeURIComponent(savedOrder.id)}/test-confirm`, {
        method: 'POST',
      });
      const confirmData = await confirmRes.json();
      setIsPaying(false);
      if (!confirmRes.ok || !confirmData?.ok) {
        setFormError(confirmData?.error || 'Local test confirmation failed.');
        return;
      }
      setPendingOrderCache(null);
      setPaidReceipt({
        orderCode: savedOrder.orderCode,
        paymentId: confirmData.paymentId || 'LOCAL-TEST',
        totalAmount: savedOrder.totalAmount,
        slotLabel,
        seatingLocation: seatingLocation.trim(),
        items: snapshotItems,
      });
      setCart({});
    } catch (err: any) {
      setIsPaying(false);
      setFormError(err?.message || 'Unable to complete local test order.');
    }
  };

  const handleRazorpayOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartEntries.length === 0) {
      setFormError('Please add at least one item to order.');
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setFormError(null);
    setIsPaying(true);
    const slotLabel = resolveSlotLabel();
    const snapshotItems = cartEntries.map((it) => ({
      id: it.id,
      name: it.name,
      price: it.price,
      qty: it.qty,
      itemTotal: it.itemTotal,
    }));

    try {
      // 1. Save (or reuse) food order before opening Razorpay
      const savedOrder = await createOrReuseCafeOrder(slotLabel, snapshotItems, phoneDigits);

      // 2. Create Razorpay order linked to this cafe order
      const rzpOrderResp = await createRazorpayOrder({
        amount: Math.round(savedOrder.totalAmount * 100),
        receipt: savedOrder.orderCode || savedOrder.id,
        notes: {
          orderType: 'cafe',
          orderCode: savedOrder.orderCode,
          customerName: savedOrder.customerName,
          customerPhone: savedOrder.customerPhone,
        },
        orderId: savedOrder.id,
      });

      if (!rzpOrderResp.ok) {
        setFormError(rzpOrderResp.error || 'Could not initialize Razorpay checkout.');
        setIsPaying(false);
        return;
      }

      const checkoutKey = rzpOrderResp.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
      if (rzpOrderResp.mode !== 'live' || !checkoutKey) {
        setFormError('Razorpay gateway keys are not configured on the server.');
        setIsPaying(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setFormError('Unable to load Razorpay Checkout SDK. Please refresh and try again.');
        setIsPaying(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: checkoutKey,
        amount: rzpOrderResp.razorpayOrder.amount,
        currency: rzpOrderResp.razorpayOrder.currency,
        name: 'Kesari Cafe · The Memory Studio',
        description: `Cafe Order ${savedOrder.orderCode} (${snapshotItems.length} items)`,
        order_id: rzpOrderResp.razorpayOrder.id,
        prefill: {
          name: savedOrder.customerName,
          contact: savedOrder.customerPhone,
        },
        theme: { color: '#D8FF48' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await verifyRazorpayPayment({
            ...response,
            orderId: savedOrder.id,
          });
          setIsPaying(false);
          if (verifyRes.ok && verifyRes.verified) {
            setPendingOrderCache(null);
            setPaidReceipt({
              orderCode: savedOrder.orderCode,
              paymentId: response.razorpay_payment_id,
              totalAmount: savedOrder.totalAmount,
              slotLabel,
              seatingLocation: seatingLocation.trim(),
              items: snapshotItems,
            });
            setCart({});
          } else {
            setFormError(verifyRes.error || 'Payment signature verification failed.');
          }
        },
        modal: {
          ondismiss: () => setIsPaying(false),
        },
      });

      rzp.on('payment.failed', (resp) => {
        setIsPaying(false);
        setFormError(resp?.error?.description || 'Payment failed. Please retry.');
      });
      rzp.open();
    } catch {
      setIsPaying(false);
      setFormError('Unable to process Razorpay payment. Please try again.');
    }
  };

  const renderCard = (item: MenuItem, index: number, gridMode = false) => {
    const qty = cart[item.id] || 0;
    const imgSrc = getCafeItemImage(item);

    if (gridMode) {
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(index * 0.012, 0.16), duration: 0.2 }}
          className={`w-full rounded-[16px] bg-[#0B0C10]/90 border px-3 py-2.5 flex items-center gap-3 transition-colors ${
            qty > 0
              ? 'border-[#D8FF48]/55 bg-[#10130B]'
              : 'border-white/10 hover:border-white/25'
          }`}
        >
          <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-xl bg-white/[0.04] border border-white/8 overflow-hidden shrink-0 flex items-center justify-center p-1">
            <img
              src={imgSrc}
              alt={item.name}
              loading="lazy"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-[13px] sm:text-sm font-semibold text-white leading-snug line-clamp-2">
              {item.name}
            </h3>
            <div className="mt-1 text-sm sm:text-[15px] font-bold text-white tabular-nums">
              ₹{item.price}
            </div>
          </div>

          <div className="shrink-0">
            {qty === 0 ? (
              <button
                type="button"
                onClick={() => updateQuantity(item.id, 1)}
                aria-label={`Add ${item.name} to order`}
                className="h-8 px-3.5 rounded-full inline-flex items-center gap-1 text-xs font-semibold bg-white/[0.06] hover:bg-white hover:text-[#07070A] text-white/90 border border-white/15 active:scale-95 transition-all"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            ) : (
              <div className="h-8 px-2 rounded-full flex items-center gap-1.5 bg-[#D8FF48]/15 border border-[#D8FF48]/50 text-white">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, -1)}
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white/20 text-[#D8FF48] active:scale-90 transition-transform"
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
                <span className="text-xs font-bold tabular-nums min-w-[14px] text-center text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, 1)}
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white/20 text-[#D8FF48] active:scale-90 transition-transform"
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        key={item.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index * 0.015, 0.2), duration: 0.22, ease: [0.19, 1, 0.22, 1] }}
        className={`shrink-0 w-[235px] sm:w-[255px] snap-start rounded-[20px] bg-[#0B0C10]/90 border p-3 flex items-center gap-3 transition-all ${
          qty > 0 ? 'border-[#D8FF48]/55 bg-[#10130B]' : 'border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-xl bg-white/[0.04] border border-white/8 overflow-hidden shrink-0 flex items-center justify-center p-1">
          <img src={imgSrc} alt={item.name} loading="lazy" className="w-full h-full object-contain" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-semibold text-white leading-snug line-clamp-2">
            {item.name}
          </h3>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white tabular-nums">₹{item.price}</span>
            {qty === 0 ? (
              <button
                type="button"
                onClick={() => updateQuantity(item.id, 1)}
                aria-label={`Add ${item.name} to order`}
                className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold bg-white/[0.07] hover:bg-white hover:text-[#07070A] text-white border border-white/15 transition-all"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            ) : (
              <div className="h-7 px-1.5 rounded-full flex items-center gap-1.5 bg-[#D8FF48]/15 border border-[#D8FF48]/50">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, -1)}
                  className="w-4 h-4 rounded-full flex items-center justify-center text-[#D8FF48]"
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span className="text-[11px] font-bold text-white tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, 1)}
                  className="w-4 h-4 rounded-full flex items-center justify-center text-[#D8FF48]"
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <section id="kesari-cafe-section" aria-label="Cafe & Bites" className="space-y-4">
      {/* Section Header */}
      {compact ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Coffee size={16} className="text-amber-400" />
              <h2 className="text-base sm:text-lg font-semibold text-white">Kesari Café</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-500/15 text-green-400 border border-green-500/30">
                Order Online · Instant Pickup
              </span>
            </div>
            <p className="text-xs text-white/50 pl-6">
              Koramangala · Order Online · Instant Pickup
            </p>
          </div>

          {onViewFullMenu && (
            <button
              type="button"
              onClick={onViewFullMenu}
              className="self-start sm:self-auto ml-6 sm:ml-0 px-3.5 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              Full Menu ({activeItems.length}) &rarr;
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4 pb-2 border-b border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Kesari Café
              </h2>
              <p className="text-xs text-white/50 mt-0.5">
                Koramangala · Order Online · Instant Pickup
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search the menu"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.05] border border-white/12 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-white/35"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`shrink-0 h-8 px-3.5 rounded-full text-xs font-medium transition-all ${
                filter === 'all'
                  ? 'bg-white text-[#07070A] font-semibold'
                  : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              All
            </button>
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`shrink-0 h-8 px-3.5 rounded-full text-xs font-medium transition-all ${
                  filter === cat.id
                    ? 'bg-white text-[#07070A] font-semibold'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {cat.shortLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact Home View (1 Snacks row + 1 Beverages row) OR Full 8-Category Menu Grid */}
      {compact ? (
        <>
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-white/80">Snacks &amp; Signatures</span>
              <span className="text-[11px] text-white/40">{COMPACT_SNACK_IDS.length} Picks</span>
            </div>
            <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
              {activeItems.filter((i) => COMPACT_SNACK_IDS.includes(i.id)).map((item, index) =>
                renderCard(item, index)
              )}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-white/80">Beverages &amp; Coffee</span>
              <span className="text-[11px] text-white/40">{COMPACT_BEVERAGE_IDS.length} Picks</span>
            </div>
            <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
              {activeItems.filter((i) => COMPACT_BEVERAGE_IDS.includes(i.id)).map((item, index) =>
                renderCard(item, index)
              )}
            </div>
          </div>
        </>
      ) : (() => {
        const q = menuSearch.trim().toLowerCase();
        const sections = MENU_CATEGORIES.filter((cat) => filter === 'all' || filter === cat.id)
          .map((cat) => {
            const items = activeItems.filter((i) => {
              if (i.categoryId !== cat.id) return false;
              if (!q) return true;
              return (
                i.name.toLowerCase().includes(q) ||
                i.category.toLowerCase().includes(q) ||
                (i.badge && i.badge.toLowerCase().includes(q))
              );
            });
            return { cat, items };
          })
          .filter((s) => s.items.length > 0);

        if (sections.length === 0) {
          return (
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-8 text-center space-y-3">
              <p className="text-sm font-medium text-white/80">
                No menu items match {menuSearch.trim() ? `"${menuSearch.trim()}"` : 'this filter'}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMenuSearch('');
                  setFilter('all');
                }}
                className="px-4 py-2 rounded-full bg-white text-[#07070A] text-xs font-semibold hover:bg-white/90 transition-colors"
              >
                Clear search
              </button>
            </div>
          );
        }

        return sections.map(({ cat, items }) => (
          <div key={cat.id} className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-1 border-b border-white/8 pb-2">
              <span className="text-sm font-bold text-white">{cat.label}</span>
              <span className="text-[11px] text-white/45 font-mono">{items.length} Items</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((item, index) => renderCard(item, index, true))}
            </div>
          </div>
        ));
      })()}

      {/* Clean Checkout & Pickup Popup Modal + Minimal Cart Bar (portaled to body so fixed is viewport-relative) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {checkoutOpen && (totalItemsCount > 0 || paidReceipt !== null) && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Your Cafe Order"
                  data-lenis-prevent
                  style={viewportStyle}
                  className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto overscroll-contain"
                  onClick={() => {
                    setCheckoutOpen(false);
                    if (totalItemsCount === 0) setPaidReceipt(null);
                  }}
                >
            <motion.div
              id={orderSectionId}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              style={maxSheetHeightStyle}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-[520px] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] bg-[#0B0C10] border border-white/15 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 shadow-2xl space-y-4"
            >
              {/* Header with items count, Clear, and Close */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[#D8FF48]" />
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Your Cafe Order ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      setCheckoutOpen(false);
                    }}
                    className="text-xs text-white/50 hover:text-rose-400 flex items-center gap-1 transition-colors"
                  >
                    <Trash2 size={13} />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    aria-label="Close checkout"
                    className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 text-white/75 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

            {/* Selected Items Breakdown */}
            <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar pr-1">
              {cartEntries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white/4 border border-white/6 text-xs text-white"
                >
                  <div className="flex-1 pr-2">
                    <span className="font-semibold text-white">{item.name}</span>
                    <span className="text-white/40 ml-2">₹{item.price} each</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-[#D8FF48] tabular-nums">
                      ₹{item.itemTotal}
                    </span>

                    <div className="flex items-center gap-1.5 bg-white/8 rounded-lg px-1.5 py-0.5 border border-white/10">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="text-white/60 hover:text-white p-0.5"
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus size={11} />
                      </button>
                      <span className="text-xs font-bold min-w-[14px] text-center text-white">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="text-white/60 hover:text-white p-0.5"
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Total calculation row */}
            <div className="p-3 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-between text-sm sm:text-base font-bold text-white">
              <span>Total Payable</span>
              <span className="text-lg font-extrabold text-[#D8FF48] tabular-nums">
                ₹{totalAmount}
              </span>
            </div>

            {/* Tap-to-Select Slot / Event Scheduler or Paid Receipt */}
            {paidReceipt ? (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-4 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                    Order Confirmed &amp; Paid
                  </p>
                  <h4 className="text-xl font-bold text-white mt-1">
                    Order #{paidReceipt.orderCode}
                  </h4>
                  <p className="text-xs text-white/60 mt-1">
                    {paidReceipt.slotLabel}
                    {paidReceipt.seatingLocation ? ` · ${paidReceipt.seatingLocation}` : ''}
                  </p>
                </div>

                <div className="text-left rounded-xl bg-black/35 border border-white/10 p-3 space-y-1.5 text-xs">
                  {paidReceipt.items.map((it) => (
                    <div key={it.id} className="flex justify-between text-white/85">
                      <span>
                        {it.qty}× {it.name}
                      </span>
                      <span className="font-semibold">₹{it.itemTotal}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-[#D8FF48]">
                    <span>Total Paid (Razorpay)</span>
                    <span>₹{paidReceipt.totalAmount}</span>
                  </div>
                  <div className="text-[10px] text-white/45 font-mono pt-1">
                    Payment ID: {paidReceipt.paymentId}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPaidReceipt(null);
                    setCheckoutOpen(false);
                  }}
                  className="w-full h-11 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] font-bold text-xs transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
            <form onSubmit={handleRazorpayOrderSubmit} className="space-y-4 pt-1">
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-white/80 flex items-center gap-1.5">
                  <Calendar size={13} className="text-[#D8FF48]" />
                  <span>Schedule Slot</span>
                </span>

                {/* 2-Tab Mode Switcher: Select Slot vs At an Event */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSlotMode('slot')}
                    className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                      slotMode === 'slot'
                        ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                        : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <Clock size={13} />
                    <span>Select Slot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlotMode('event')}
                    className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                      slotMode === 'event'
                        ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                        : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <Ticket size={13} />
                    <span>At an Event</span>
                  </button>
                </div>

                {slotMode === 'slot' ? (
                  <div className="space-y-2.5">
                    {/* Quick Date Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDateChoice('today');
                          setSelectedTimeSlot('ASAP');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          dateChoice === 'today'
                            ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                            : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        Today, {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDateChoice('tomorrow');
                          if (selectedTimeSlot === 'ASAP') setSelectedTimeSlot('7:00 PM');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          dateChoice === 'tomorrow'
                            ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                            : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDateChoice('other');
                          if (selectedTimeSlot === 'ASAP') setSelectedTimeSlot('7:00 PM');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          dateChoice === 'other'
                            ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                            : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        Other date
                      </button>
                    </div>

                    {/* Compact Calendar only when "Other date" is chosen */}
                    {dateChoice === 'other' && (
                      <input
                        type="date"
                        value={otherDate}
                        onChange={(e) => setOtherDate(e.target.value)}
                        className="w-full h-10 bg-white/[0.04] border border-white/15 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      />
                    )}

                    {/* Time Slot Pills from Café Operating Hours (10:00 AM – 11:30 PM) */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      {dateChoice === 'today' && (
                        <button
                          type="button"
                          onClick={() => setSelectedTimeSlot('ASAP')}
                          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                            selectedTimeSlot === 'ASAP'
                              ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                              : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                          }`}
                        >
                          ASAP
                        </button>
                      )}
                      {availableTimeSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedTimeSlot(slot)}
                          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            selectedTimeSlot === slot
                              ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                              : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {events.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {events.map((ev) => {
                            const active = selectedEventId === ev.id;
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => setSelectedEventId(ev.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                                  active
                                    ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                    : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                                }`}
                              >
                                {ev.title} · {ev.dateLabel}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setSelectedEventId('__custom__')}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                              selectedEventId === '__custom__'
                                ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                            }`}
                          >
                            Other Event
                          </button>
                        </div>
                        {selectedEventId === '__custom__' && (
                          <input
                            type="text"
                            placeholder="Enter event name"
                            value={customEventName}
                            onChange={(e) => setCustomEventName(e.target.value)}
                            className="w-full h-10 bg-white/[0.04] border border-white/15 rounded-xl px-3.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D8FF48]"
                          />
                        )}
                      </>
                    ) : (
                      <input
                        type="text"
                        placeholder="Enter event name (optional)"
                        value={customEventName}
                        onChange={(e) => setCustomEventName(e.target.value)}
                        className="w-full h-10 bg-white/[0.04] border border-white/15 rounded-xl px-3.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D8FF48]"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Required Guest Details + Special Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 bg-white/[0.04] border border-white/15 rounded-xl px-3 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number * (10 digits)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-10 bg-white/[0.04] border border-white/15 rounded-xl px-3 text-xs text-white font-mono placeholder:text-white/40 focus:outline-none focus:border-[#D8FF48]"
                />
                <input
                  type="text"
                  placeholder="Special note (e.g. less spicy, hot)"
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  className="w-full h-10 bg-white/[0.04] border border-white/12 rounded-xl px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D8FF48]"
                />
                <input
                  type="text"
                  placeholder="Table / Seating (optional)"
                  value={seatingLocation}
                  onChange={(e) => setSeatingLocation(e.target.value)}
                  className="w-full h-10 bg-white/[0.04] border border-white/12 rounded-xl px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isPaying}
                className="w-full h-12 px-4 rounded-full bg-[#3395FF] hover:bg-[#2584EB] disabled:opacity-50 active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_20px_rgba(51,149,255,0.3)]"
              >
                <Lock className="w-4 h-4" />
                <span>{isPaying ? 'Opening Razorpay...' : `Pay ₹${totalAmount} with Razorpay`}</span>
              </button>

              {isLocalhost && (
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={handleLocalTestOrder}
                  className="w-full h-10 px-4 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] disabled:opacity-50 text-[#07070A] font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Complete Test Order (Localhost Only · No Charge)</span>
                </button>
              )}

              <p className="text-[11px] text-center text-white/45">
                Secured by Razorpay · Cards, UPI, Netbanking &amp; Wallets · Order saved directly to Kesari Cafe.
              </p>
            </form>
            )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clean Minimal Cart Bar (opens Popup Modal) */}
      <AnimatePresence>
        {totalItemsCount > 0 && !checkoutOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl rounded-2xl bg-[#0B0C10]/95 backdrop-blur-xl border border-white/15 px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.8)] flex items-center justify-between gap-3"
          >
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="text-left min-w-0 flex-1"
            >
              <div className="text-xs font-bold text-white truncate">
                {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'} ·{' '}
                <span className="text-[#D8FF48]">₹{totalAmount}</span>
              </div>
              <div className="text-[11px] text-white/55 truncate">
                {cartEntries.map((i) => `${i.qty}x ${i.name}`).join(', ')}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="shrink-0 h-10 px-4 rounded-xl bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Checkout &amp; Pay</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
          </>,
          document.body
        )}
    </section>
  );
};
