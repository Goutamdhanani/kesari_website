import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useVisibleViewport } from '../utils/useVisibleViewport';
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
  {
    id: 'gift-kenneth-cole-combo',
    title: 'Kenneth Cole 3-Bag Leather Combo',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_11.jpg',
    tagline: 'Executive brown leatherette duffel, laptop briefcase, and crossbody bag in a signature gift box.',
    includes: ['Weekender Duffel', 'Laptop Briefcase', 'Crossbody Sling & Gift Box'],
    moqLabel: '5+ pcs · Leadership Gifting',
  },
  {
    id: 'gift-gilmore-oak-herron',
    title: 'Gilmore Oak Herron 4-Pc Bag Set',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_12.jpg',
    tagline: 'Textured PU travel & work 4-piece combo available in Tan, Black, and Navy Blue gift boxes.',
    includes: ['Duffel + Laptop Bag', 'Sling & Utility Pouch', 'Branded Rigid Box'],
    moqLabel: '10+ pcs · Logo Embossed',
  },
  {
    id: 'gift-pashtush-jamawar-duo',
    title: 'Pashtush Jamawar Stole & Shawl Duo',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_13.jpg',
    tagline: 'Woven Jamawar stole and shawl pairing in Navy Blue & Maroon inside a festive gift box.',
    includes: ['Jamawar Stole (Maroon)', 'Jamawar Shawl (Navy)', 'Ribboned Gift Box'],
    moqLabel: '5+ pcs · VIP & Festive',
  },
  {
    id: 'gift-giordano-messenger-bag',
    title: 'Navy & Tan Leather Laptop Sleeve',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_14.jpg',
    tagline: 'Structured slate-navy laptop messenger bag with tan leatherette handles and front zip pocket.',
    includes: ['Padded Laptop Sleeve', 'Tan Accent Handles', 'Custom Metal Tag'],
    moqLabel: '10+ pcs · Custom Branded',
  },
  {
    id: 'gift-personalised-travel-hamper',
    title: 'Personalised Black Travel Hamper',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_15.jpg',
    tagline: 'Quilted black travel organiser set with custom nameplates, charms, and Best Wishes box.',
    includes: ['Quilted Travel Pouch', 'Personalised Luggage Tag', 'Custom Passport Cover'],
    moqLabel: '1+ or Bulk · Name Customised',
  },
  {
    id: 'gift-cobalt-engraved-bottles',
    title: 'Engraved Cobalt Sipper Bottles',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_16.jpg',
    tagline: 'Glossy cobalt-blue stainless steel sipper bottles laser-engraved with individual names.',
    includes: ['Cobalt Steel Bottle', 'Leak-Proof Cap', 'Individual Name Engraving'],
    moqLabel: '1+ or Bulk · Name Engraved',
  },
  {
    id: 'gift-insulated-tumbler-fleet',
    title: 'Matte Black Insulated Tumbler Fleet',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_17.jpg',
    tagline: 'Double-wall matte black coffee tumblers custom-printed in bulk for teams and conferences.',
    includes: ['Insulated Steel Tumbler', 'Flip-Top Sip Lid', 'Custom Team Logo Print'],
    moqLabel: '25+ pcs · Bulk Event Order',
  },
  {
    id: 'gift-engraved-vacuum-flask',
    title: 'Engraved Black Vacuum Flask',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_18.jpg',
    tagline: 'Sleek matte-black vacuum flask with carry-loop lid and custom calligraphy name engraving.',
    includes: ['500ml Vacuum Flask', 'Carry-Handle Lid', 'Laser Name Engraving'],
    moqLabel: '1+ or Bulk · Laser Engraved',
  },
  {
    id: 'gift-branded-travel-mug',
    title: 'Branded Matte Black Travel Mug',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_19.jpg',
    tagline: 'Full-colour UV-printed matte black travel mug built for company swag and onboarding kits.',
    includes: ['Matte Black Mug', 'Full-Colour UV Logo', 'Spill-Guard Lid'],
    moqLabel: '20+ pcs · Full Colour Logo',
  },
  {
    id: 'gift-venture-tech-backpack',
    title: 'Venture Multi-Pocket Tech Backpack',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_20.jpg',
    tagline: 'High-function 15" laptop backpack with side utility pockets, luggage strap, and colour accents.',
    includes: ['15" Padded Laptop Bay', 'Quick-Access Organiser', 'Trolley Pass-Through Strap'],
    moqLabel: '15+ pcs · Logo Printed',
  },
  {
    id: 'gift-rose-gold-metal-pens',
    title: 'Rose Gold Twist-Action Metal Pens',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_21.jpg',
    tagline: 'Matte black & pearl white metal pens with rose-gold clip and precision laser engraving.',
    includes: ['Twist-Open Metal Body', 'Rose Gold Accents', 'Custom Laser Engraving'],
    moqLabel: '25+ pcs · Corporate Stationery',
  },
  {
    id: 'gift-gleam-night-lamp',
    title: 'Gleam Soft-Touch LED Night Lamp',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_22.jpg',
    tagline: 'Rechargeable Type-C touch lamp with 3 warm/cool light modes for bedside or desk gifting.',
    includes: ['3-Color Touch Control', '1200mAh Type-C Battery', 'Custom Base Branding'],
    moqLabel: '15+ pcs · Logo Printed',
  },
  {
    id: 'gift-custom-pin-badges',
    title: 'Custom Branded Pin-Back Badges',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_23.jpg',
    tagline: 'High-gloss printed event and campaign pin-back badges for conferences, launches, and teams.',
    includes: ['Full-Colour Gloss Print', 'Steel Pin Backing', 'Custom Event Artwork'],
    moqLabel: '50+ pcs · Fast Dispatch',
  },
  {
    id: 'gift-custom-phone-grip',
    title: 'Custom Printed Phone Grip',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_24.jpg',
    tagline: 'Collapsible phone grip & stand printed with your brand mark, tagline, or event emblem.',
    includes: ['3M Adhesive Base', 'Full-Colour Dome Print', 'Collapsible Stand'],
    moqLabel: '50+ pcs · Event Swag',
  },
  {
    id: 'gift-custom-desk-mousepad',
    title: 'Custom Branded Desk Mousepad',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_25.jpg',
    tagline: 'Smooth micro-weave mousepad with anti-slip rubber base and edge-to-edge brand printing.',
    includes: ['Sublimation Logo Print', 'Anti-Slip Rubber Base', 'Smooth Glide Surface'],
    moqLabel: '25+ pcs · Custom Artwork',
  },
  {
    id: 'gift-wooden-block-calendar',
    title: 'Solid Wood Perpetual Block Calendar',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_26.jpg',
    tagline: 'Warm natural-wood perpetual date, month, and day blocks in a handcrafted desk tray.',
    includes: ['Solid Wood Date Blocks', 'Month & Day Slats', 'Engraved Tray Front'],
    moqLabel: '10+ pcs · Laser Engraved',
  },
  {
    id: 'gift-custom-coffee-mug',
    title: 'Custom Logo Ceramic Coffee Mug',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_27.jpg',
    tagline: 'Classic 325ml white ceramic mug with crisp full-colour brand logo or personalised artwork.',
    includes: ['325ml Ceramic Mug', 'Dishwasher-Safe Print', 'Individual Gift Box'],
    moqLabel: '1+ or Bulk · Full Colour',
  },
  {
    id: 'gift-portronics-powerbank',
    title: 'Portronics Luxcell 10000mAh Power Bank',
    category: 'Corporate Kits',
    image: '/assets/gifts/gift_28.jpg',
    tagline: '12W fast-charging slim 10000mAh power bank in Yellow, Dark Blue, and Black with branding.',
    includes: ['10000mAh Slim Cell', 'Dual Output + Type-C', 'Custom Brand Print'],
    moqLabel: '10+ pcs · Tech Gifting',
  },
  {
    id: 'gift-mini-desk-succulents',
    title: 'Mini Potted Desk Succulents',
    category: 'Festive & Events',
    image: '/assets/gifts/gift_29.jpg',
    tagline: 'Live indoor green desk plants in pastel ceramic planters with optional custom tag branding.',
    includes: ['Live Indoor Plant', 'Pastel Ceramic Pot', 'Custom Brand Sleeve'],
    moqLabel: '20+ pcs · Eco Gifting',
  },
  {
    id: 'gift-corporate-carabiner-bottle',
    title: 'Corporate Carabiner Sipper Bottle',
    category: 'Desk & Drinkware',
    image: '/assets/gifts/gift_30.jpg',
    tagline: 'Matte black aluminium sports bottle with carabiner clip and 4-inch vertical logo print.',
    includes: ['Matte Black Bottle', 'Carabiner Clip Cap', '4-Inch Vertical Print'],
    moqLabel: '25+ pcs · Custom Logo',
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

export function openGiftWhatsApp(
  item: GiftHamperItem,
  extra?: {
    quantityTier?: string;
    brandingStyle?: string;
    companyOrOccasion?: string;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
  },
) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const imageUrl = item.image.startsWith('http') ? item.image : `${origin}${item.image}`;
  const lines = [
    `Hi Kesari Studio! I'd like to enquire about this Customised Gift:`,
    `*Product:* ${item.title}`,
    `*Category:* ${item.category}`,
    `*Details:* ${item.tagline}`,
    `*Includes:* ${item.includes.join(', ')}`,
    `*MOQ / Branding:* ${item.moqLabel}`,
    extra?.quantityTier ? `*Quantity:* ${extra.quantityTier}` : '',
    extra?.brandingStyle ? `*Branding:* ${extra.brandingStyle}` : '',
    extra?.companyOrOccasion ? `*Company/Occasion:* ${extra.companyOrOccasion}` : '',
    extra?.customerName ? `*Name:* ${extra.customerName}` : '',
    extra?.customerPhone ? `*Phone:* ${extra.customerPhone}` : '',
    extra?.notes ? `*Notes:* ${extra.notes}` : '',
    `*Product Image:* ${imageUrl}`,
  ].filter(Boolean);
  window.open(KESARI_CONTACT.whatsappUrl(lines.join('\n')), '_blank');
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
  const { viewportStyle, maxSheetHeightStyle } = useVisibleViewport();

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
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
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
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.ok === false) {
        setFormError(data?.error || 'Could not save enquiry right now. Please try again.');
        return;
      }
      setSubmittedCode(data?.enquiry?.bookingCode || code);
      openGiftWhatsApp(bookingItem, {
        quantityTier,
        brandingStyle,
        companyOrOccasion,
        customerName: cleanName,
        customerPhone: customerPhone.trim(),
        notes: notes.trim(),
      });
    } catch {
      setFormError('Could not submit right now. Please try WhatsApp below.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsApp = () => {
    openGiftWhatsApp(bookingItem || GIFT_HAMPERS[0], {
      quantityTier,
      brandingStyle,
      companyOrOccasion,
      customerName,
      customerPhone,
      notes,
    });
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
                style={viewportStyle}
                className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto overscroll-contain"
                onClick={() => setBookingItem(null)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.98 }}
                  style={maxSheetHeightStyle}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full sm:max-w-[500px] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] bg-[#0B0C10] border border-white/15 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 shadow-2xl space-y-4"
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
