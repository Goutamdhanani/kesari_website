import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  MessageCircle,
  Package,
  Sparkles,
  X,
} from 'lucide-react';
import { KESARI_CONTACT } from '../utils/studioLogic';

export type GiftCategory =
  | 'All'
  | 'Corporate Kits'
  | 'Desk & Drinkware'
  | 'Apparel Bundles'
  | 'Festive & Events';

export interface GiftHamperItem {
  id: string;
  title: string;
  category: Exclude<GiftCategory, 'All'>;
  image: string;
  tagline: string;
  includes: string[];
  moqLabel: string;
  featured?: boolean;
}

export const GIFT_HAMPERS: GiftHamperItem[] = [
  {
    id: 'gift-founders-yellow',
    title: 'Welcome Onboarding Box',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_02.jpg',
    tagline: 'Custom collared polo, insulated vacuum flask, printed mug & lapel pin in matte black box.',
    includes: ['Custom Embroidered Polo', 'Insulated Vacuum Flask', 'Custom Ceramic Mug', 'Lapel Pin & Gift Box'],
    moqLabel: 'MOQ 10+ · Custom Logo',
    featured: true,
  },
  {
    id: 'gift-executive-red',
    title: 'Executive Corporate Suite',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_03.jpg',
    tagline: 'Matched brand-colour polo, hardcover diary, metal pen, mug & thermal bottle.',
    includes: ['Branded Polo T-Shirt', 'Hardcover Diary & Pen', 'Ceramic Coffee Mug', 'Thermal Flask'],
    moqLabel: 'MOQ 10+ · Full Branding',
    featured: true,
  },
  {
    id: 'gift-monogram-noir',
    title: 'Monogram Noir Hamper',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_07.jpg',
    tagline: 'Individual name-personalised matte-black bottle, notebook, mug, coaster & metal pen.',
    includes: ['Name-Engraved Bottle', 'Personalised Notebook', 'Custom Ceramic Mug', 'Coaster & Metal Pen'],
    moqLabel: '1+ or Bulk · Name Print',
    featured: true,
  },
  {
    id: 'gift-3in1-signature',
    title: 'Signature 3-in-1 Gift Box',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_09.jpg',
    tagline: 'Sleek matte-black steel flask, leatherette diary & executive pen in foam-cut box.',
    includes: ['Matte Black Flask', 'Leatherette Diary', 'Executive Metal Pen', 'Foam-Cut Gift Box'],
    moqLabel: 'MOQ 10+ · Laser Engraved',
  },
  {
    id: 'gift-merch-bundle',
    title: 'Custom Merch & Apparel Pack',
    category: 'Apparel Bundles',
    image: '/assets/gifts/gift_01.jpg',
    tagline: 'Complete team merch bundle with custom tee, cap, fleece throw, dual mugs & badges.',
    includes: ['Printed Crewneck Tee', 'Custom Cap & Throw', 'Dual Branded Mugs', 'Badges & Patches'],
    moqLabel: 'MOQ 15+ · All Sizes',
    featured: true,
  },
  {
    id: 'gift-festive-hamper',
    title: 'Festive Celebration Hamper',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_10.jpg',
    tagline: 'Curated celebration box with gourmet brittle, festive tumbler, 60W cable kit & diyas.',
    includes: ['Artisan Gourmet Treats', 'Festive Travel Tumbler', '60W Fast Charge Kit', 'Greeting Card & Diyas'],
    moqLabel: '1+ or Bulk · Custom Card',
    featured: true,
  },
  {
    id: 'gift-matte-desk',
    title: 'Personalised Matte Desk Kit',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_08.jpg',
    tagline: 'Laser-engraved travel tumbler, pocket diary, executive pen & phone stand.',
    includes: ['Engraved Travel Tumbler', 'Pocket Notebook & Pen', 'Custom Phone Stand'],
    moqLabel: '1+ or Bulk · Name Engraved',
  },
  {
    id: 'gift-wood-calendar',
    title: 'Wooden Clock & Calendar Stand',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_04.jpg',
    tagline: 'Engraved solid-wood desk calendar paired with an analog clock & pen caddy.',
    includes: ['Engraved Wood Base', '12-Month Photo Flip', 'Built-in Desk Clock & Pen Holder'],
    moqLabel: '1+ or Bulk · Logo Engraved',
  },
  {
    id: 'gift-perpetual-calendar',
    title: 'Perpetual Metal Desk Calendar',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_06.jpg',
    tagline: 'Minimalist matte-black sliding perpetual calendar with personalised front engraving.',
    includes: ['Matte Black Metal Stand', 'Magnetic Date Sliders', 'Custom Name Engraving'],
    moqLabel: '1+ or Bulk · Laser Engraved',
  },
  {
    id: 'gift-photo-calendar',
    title: 'Custom Photo Desk Calendar',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_05.jpg',
    tagline: 'Full-colour spiral tabletop calendar customised with team, family, or event memories.',
    includes: ['12 Custom Photo Pages', 'Heavy Matte Cardstock', 'Sturdy Tabletop Easel'],
    moqLabel: '1+ or Bulk · Full Colour',
  },
];

const CATEGORIES: GiftCategory[] = [
  'All',
  'Corporate Kits',
  'Desk & Drinkware',
  'Apparel Bundles',
  'Festive & Events',
];

const QUANTITY_OPTIONS = ['Single / Sample', '10–25 pcs', '25–50 pcs', '50–100 pcs', '100+ pcs'];
const PERSONALISATION_OPTIONS = [
  'Company Logo Print',
  'Individual Names',
  'Laser Engraving',
  'Custom Gift Box & Card',
];

interface GiftsHampersPageProps {
  onBack: () => void;
}

export const GiftsHampersPage: React.FC<GiftsHampersPageProps> = ({ onBack }) => {
  const [category, setCategory] = useState<GiftCategory>('All');
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  // Booking / Customisation modal state
  const [bookingItem, setBookingItem] = useState<GiftHamperItem | null>(null);
  const [quantityTier, setQuantityTier] = useState('25–50 pcs');
  const [brandingStyle, setBrandingStyle] = useState('Company Logo Print');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [companyOrOccasion, setCompanyOrOccasion] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const featuredItems = useMemo(
    () => GIFT_HAMPERS.filter((g) => g.featured),
    []
  );

  useEffect(() => {
    if (heroPaused || featuredItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % featuredItems.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [heroPaused, featuredItems.length]);

  const filteredItems = useMemo(
    () => (category === 'All' ? GIFT_HAMPERS : GIFT_HAMPERS.filter((g) => g.category === category)),
    [category]
  );

  const activeHero = featuredItems[heroIndex % featuredItems.length];

  const openBooking = (item: GiftHamperItem) => {
    setBookingItem(item);
    setSubmittedCode(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const digits = customerPhone.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!bookingItem) return;

    setFormError(null);
    setSubmitting(true);
    const code = `GFT-${Date.now().toString().slice(-5)}`;

    try {
      await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'custom_gift_hamper',
          title: `${bookingItem.title} (${quantityTier})`,
          detail: `${brandingStyle} · ${companyOrOccasion || 'Custom Order'} · ${cleanName} (${customerPhone.trim()})${notes ? ` · Note: ${notes.trim()}` : ''}`,
          bookingCode: code,
          customerName: cleanName,
          customerPhone: customerPhone.trim(),
          hamperId: bookingItem.id,
          quantityTier,
          brandingStyle,
        }),
      });
      setSubmittedCode(code);
    } catch {
      setFormError('Could not submit right now. Please try WhatsApp below.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsApp = () => {
    const itemTitle = bookingItem?.title || 'Customised Gift Hamper';
    const msg = `Hi Kesari Studio! I'd like to book/customise: *${itemTitle}*\nQuantity: ${quantityTier}\nBranding: ${brandingStyle}${companyOrOccasion ? `\nCompany/Occasion: ${companyOrOccasion}` : ''}${customerName ? `\nName: ${customerName}` : ''}${customerPhone ? `\nPhone: ${customerPhone}` : ''}${notes ? `\nNotes: ${notes}` : ''}`;
    window.open(KESARI_CONTACT.whatsappUrl(msg), '_blank');
  };

  return (
    <div className="max-w-6xl mx-auto py-2 sm:py-4 space-y-6 sm:space-y-8">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              <Gift className="w-4 h-4 text-[#D8FF48]" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/50">
                KESARI BESPOKE GIFTING
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
              Customised Gifts &amp; Hampers
            </h1>
            <p className="text-xs sm:text-sm text-white/55 mt-0.5">
              Corporate onboarding boxes, personalised desk kits, apparel bundles &amp; festive hampers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openBooking(GIFT_HAMPERS[0])}
          className="self-start sm:self-auto h-10 px-5 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Book Custom Order</span>
        </button>
      </div>

      {/* Auto-Rotating Hero Showcase */}
      <section
        aria-label="Featured gift hampers"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative rounded-[28px] border border-white/12 bg-[#0B0C10] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
      >
        <div className="lg:col-span-7 relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[340px] bg-white/[0.03] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.img
              key={activeHero.id}
              src={activeHero.image}
              alt={activeHero.title}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full object-cover"
            />
          </AnimatePresence>

          {/* Controls */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15">
              {featuredItems.map((it, idx) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setHeroIndex(idx)}
                  aria-label={`View ${it.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === heroIndex ? 'w-5 bg-[#D8FF48]' : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setHeroIndex((i) => (i - 1 + featuredItems.length) % featuredItems.length)
                }
                aria-label="Previous hamper"
                className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/80"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setHeroIndex((i) => (i + 1) % featuredItems.length)}
                aria-label="Next hamper"
                className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/80"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#D8FF48]/12 border border-[#D8FF48]/35 text-[#D8FF48]">
              <Package className="w-3 h-3" />
              <span>{activeHero.category}</span>
            </span>

            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {activeHero.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
              {activeHero.tagline}
            </p>

            <div className="pt-1 space-y-1.5">
              {activeHero.includes.map((inc) => (
                <div key={inc} className="flex items-center gap-2 text-xs text-white/80">
                  <Check className="w-3.5 h-3.5 text-[#D8FF48] shrink-0" />
                  <span>{inc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-white/55">{activeHero.moqLabel}</span>
            <button
              type="button"
              onClick={() => openBooking(activeHero)}
              className="h-10 px-5 rounded-full bg-white hover:bg-white/90 text-[#07070A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Book This Set</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          const count =
            cat === 'All'
              ? GIFT_HAMPERS.length
              : GIFT_HAMPERS.filter((g) => g.category === cat).length;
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

      {/* Hamper Catalog Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <article
            key={item.id}
            className="group rounded-[24px] border border-white/10 hover:border-white/25 bg-[#0B0C10] overflow-hidden flex flex-col justify-between transition-all"
          >
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/[0.04]">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/65 backdrop-blur-md text-white/90 border border-white/15">
                  {item.category}
                </span>
              </div>

              <div className="p-4 space-y-2.5">
                <h3 className="text-base font-bold text-white tracking-tight">{item.title}</h3>
                <p className="text-xs text-white/60 leading-relaxed line-clamp-2">
                  {item.tagline}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.includes.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md text-[10px] bg-white/[0.05] text-white/70 border border-white/8"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 pt-2 border-t border-white/8 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-white/50">{item.moqLabel}</span>
              <button
                type="button"
                onClick={() => openBooking(item)}
                className="h-8 px-4 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <span>Book</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Customise & Book Modal (Portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {bookingItem && (
              <div
                data-lenis-prevent
                className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
                onClick={() => setBookingItem(null)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.98 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full sm:max-w-[500px] max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#0B0C10] border border-white/15 p-5 sm:p-6 shadow-2xl space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Gift className="w-5 h-5 text-[#D8FF48] shrink-0" />
                      <h3 className="text-sm sm:text-base font-bold text-white truncate">
                        Book: {bookingItem.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingItem(null)}
                      aria-label="Close modal"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {submittedCode ? (
                    <div className="py-5 text-center space-y-4">
                      <div className="mx-auto w-12 h-12 rounded-full bg-[#D8FF48] text-[#07070A] flex items-center justify-center">
                        <Check className="w-6 h-6 stroke-[2.5]" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white">Gift Enquiry Saved</h4>
                        <p className="text-xs text-white/60 mt-1">
                          Reference <span className="font-mono text-[#D8FF48]">{submittedCode}</span> · Our team will reach out shortly with mockups &amp; pricing.
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleWhatsApp}
                          className="w-full h-11 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Send Mockup Details on WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookingItem(null)}
                          className="w-full h-10 rounded-full bg-white/8 hover:bg-white/15 text-xs font-medium text-white"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                        <img
                          src={bookingItem.image}
                          alt={bookingItem.title}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white">
                            {bookingItem.title}
                          </div>
                          <div className="text-[11px] text-white/55 mt-0.5 line-clamp-2">
                            {bookingItem.tagline}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-white/50 block">
                          Quantity
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {QUANTITY_OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQuantityTier(opt)}
                              className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
                                quantityTier === opt
                                  ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48] font-bold'
                                  : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-white/50 block">
                          Customisation Style
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {PERSONALISATION_OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setBrandingStyle(opt)}
                              className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
                                brandingStyle === opt
                                  ? 'bg-white text-[#07070A] border-white font-semibold'
                                  : 'bg-white/[0.04] text-white/75 border-white/10 hover:border-white/25'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your Name *"
                          className="h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                        />
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="Mobile Number *"
                          className="h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                        />
                      </div>

                      <input
                        type="text"
                        value={companyOrOccasion}
                        onChange={(e) => setCompanyOrOccasion(e.target.value)}
                        placeholder="Company / Occasion (e.g. Onboarding, Diwali, Team Offsite)"
                        className="w-full h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      />

                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Logo details, preferred colours, or delivery date..."
                        className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      />

                      {formError && <p className="text-xs text-rose-300 font-medium">{formError}</p>}

                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 h-11 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {submitting ? 'Saving...' : 'Submit Booking Request'}
                        </button>
                        <button
                          type="button"
                          onClick={handleWhatsApp}
                          className="h-11 px-4 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </form>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
