import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Coffee,
  Database,
  DownloadCloud,
  FileText,
  Key,
  Layers,
  Lock,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Unlock,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  CreateEventInput,
  EventCategory,
  EventShow,
  EventTierOption,
  GradientTheme,
  KESARI_CONTACT,
  StudioBooking,
  StudioEvent,
  StudioMetrics,
  TicketPass,
  formatCurrencyINR,
  isPassExpired,
  isPastEvent,
  isRecordExpired,
  parseEventStartTimestamp,
  parseFydoHTMLOrUrl,
} from '../utils/studioLogic';
import { StudioArtist } from './ArtistsPage';
import { QrStudioTab } from './QrStudioTab';
import { CafeAdminTab } from './CafeAdminTab';
import { CafeOrderRecord, FoodOrdersAdminTab } from './FoodOrdersAdminTab';
import { TicketAnalyticsAdminTab } from './TicketAnalyticsAdminTab';

type AdminTab = 'events' | 'cafe' | 'food_orders' | 'artists' | 'orders' | 'ticket_analytics' | 'enquiries' | 'qr' | 'settings';

interface StudioManagerViewProps {
  events: StudioEvent[];
  metrics: StudioMetrics;
  passes?: TicketPass[];
  bookings?: StudioBooking[];
  enquiries?: Array<{
    id: string;
    type?: string;
    title?: string;
    detail?: string;
    name?: string;
    phone?: string;
    email?: string;
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    eventType?: string;
    preferredDate?: string;
    guestCount?: string;
    budget?: string;
    quantityTier?: string;
    brandingStyle?: string;
    companyOrOccasion?: string;
    message?: string;
    notes?: string;
    bookingCode?: string;
    status?: string;
    expiresAt?: string;
    createdAt?: string;
  }>;
  initialSettings?: Record<string, any>;
  artists?: Array<StudioArtist & { status?: string; phone?: string; email?: string }>;
  cafeOrders?: CafeOrderRecord[];
  onCafeOrdersChange?: (orders: CafeOrderRecord[]) => void;
  openCreateOnMount?: boolean;
  onConsumeOpenCreate?: () => void;
  onToggleLive: (eventId: string) => void;
  onDoorSale: (eventId: string) => void;
  onCreateEvent: (
    input: CreateEventInput
  ) => { ok: true; created: StudioEvent } | { ok: false; error: string };
  onUpdateEvent?: (event: StudioEvent) => void;
  onDeleteEvent?: (eventId: string) => void;
  onReviewOrder?: (passId: string, status: 'confirmed' | 'rejected') => void;
  onDeleteOrder?: (passId: string) => void | Promise<void>;
  onClearOrders?: (scope: 'expired' | 'all', resetEventSold?: boolean) => void | Promise<void>;
  onDeleteEnquiry?: (enquiryId: string) => void | Promise<void>;
  onClearEnquiries?: (scope: 'expired' | 'all') => void | Promise<void>;
  onDeleteBooking?: (bookingId: string) => void | Promise<void>;
  onClearBookings?: (scope: 'expired' | 'all') => void | Promise<void>;
  onReviewArtist?: (artistId: string, status: 'approved' | 'rejected') => void;
  onDeleteArtist?: (artistId: string) => void;
}

const GRADIENT_OPTIONS: Array<{ id: GradientTheme; label: string; previewClass: string }> = [
  { id: 'plum', label: 'Magenta Plum', previewClass: 'surface-plum' },
  { id: 'indigo', label: 'Indigo Electric', previewClass: 'surface-indigo' },
  { id: 'cerulean', label: 'Cerulean Ocean', previewClass: 'surface-cerulean' },
  { id: 'ember', label: 'Crimson Ember', previewClass: 'surface-ember' },
];

export const StudioManagerView: React.FC<StudioManagerViewProps> = ({
  events,
  metrics,
  passes = [],
  bookings = [],
  enquiries = [],
  initialSettings,
  artists = [],
  cafeOrders = [],
  onCafeOrdersChange,
  openCreateOnMount,
  onConsumeOpenCreate,
  onToggleLive,
  onDoorSale,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onReviewOrder,
  onDeleteOrder,
  onClearOrders,
  onDeleteEnquiry,
  onClearEnquiries,
  onDeleteBooking,
  onClearBookings,
  onReviewArtist,
  onDeleteArtist,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [eventsFilter, setEventsFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [ordersFilter, setOrdersFilter] = useState<'active' | 'expired' | 'all'>('active');
  const [enquiryFilter, setEnquiryFilter] = useState<'all' | 'corporate' | 'space' | 'gifts' | 'bookings' | 'expired'>('all');

  const [showCreateModal, setShowCreateModal] = useState(Boolean(openCreateOnMount));
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [buyersModalEvent, setBuyersModalEvent] = useState<StudioEvent | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [artistOrHost, setArtistOrHost] = useState('');
  const [venue, setVenue] = useState('Kesari - The Memory Studio, Koramangala');
  const [city, setCity] = useState('Bangalore');
  const [dateLabel, setDateLabel] = useState('Sat 6 Dec');
  const [timeLabel, setTimeLabel] = useState('21:00');
  const [basePrice, setBasePrice] = useState('1499');
  const [capacity, setCapacity] = useState('40');
  const [category, setCategory] = useState<EventCategory>('nightlife');
  const [theme, setTheme] = useState<GradientTheme>('plum');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [badge, setBadge] = useState('✨ Live Gig');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState('Weekly');
  const [shows, setShows] = useState<EventShow[]>([]);
  const [tiers, setTiers] = useState<EventTierOption[]>([]);
  const [allInPricing, setAllInPricing] = useState(false);
  const [metaTrackingEnabled, setMetaTrackingEnabled] = useState(true);
  const [metaCampaign, setMetaCampaign] = useState('');

  // Fydo Importer State
  const [fydoInput, setFydoInput] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Studio Settings State
  const [upiId, setUpiId] = useState(KESARI_CONTACT.upiId);
  const [payeeName, setPayeeName] = useState(KESARI_CONTACT.payeeName);
  const [phone, setPhone] = useState(KESARI_CONTACT.phone);
  const [email, setEmail] = useState(KESARI_CONTACT.email);
  const [address, setAddress] = useState(KESARI_CONTACT.fullAddress);
  const [checkinWebhookUrl, setCheckinWebhookUrl] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [editingArtistId, setEditingArtistId] = useState<string | null>(null);
  const [artistDraft, setArtistDraft] = useState<{
    name: string;
    genre: string;
    city: string;
    basedCity: string;
    costPerEvent: number;
    videoUrl: string;
    channel: string;
    instagram: string;
    previousEvents: string;
    achievements: string;
  } | null>(null);
  const [artistSaveBusy, setArtistSaveBusy] = useState(false);
  const [artistSaveMsg, setArtistSaveMsg] = useState<string | null>(null);
  const [artistOverrides, setArtistOverrides] = useState<Record<string, any>>({});
  const [copiedMetaUrl, setCopiedMetaUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!initialSettings) return;
    if (initialSettings.upiId) setUpiId(initialSettings.upiId);
    if (initialSettings.payeeName) setPayeeName(initialSettings.payeeName);
    if (initialSettings.phone) setPhone(initialSettings.phone);
    if (initialSettings.email) setEmail(initialSettings.email);
    if (initialSettings.address) setAddress(initialSettings.address);
    if (typeof initialSettings.checkinWebhookUrl === 'string') {
      setCheckinWebhookUrl(initialSettings.checkinWebhookUrl);
    }
  }, [initialSettings]);

  // Backend / MongoDB Atlas Health state
  const [dbHealth, setDbHealth] = useState<{
    engine: string;
    connected: boolean;
    uriConfigured: boolean;
    database: string;
  }>({
    engine: 'MongoDB Atlas / Local Persistence Engine',
    connected: false,
    uriConfigured: false,
    database: 'kesari_studio',
  });

  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.health) {
          setDbHealth(data.health);
        }
      })
      .catch(() => {
        // Running client-first
      });
  }, []);

  useEffect(() => {
    if (openCreateOnMount) {
      setShowCreateModal(true);
      onConsumeOpenCreate?.();
    }
  }, [openCreateOnMount, onConsumeOpenCreate]);

  // Handle 1-Click Fydo URL / HTML auto-parser
  const handleFydoImport = async () => {
    if (!fydoInput.trim()) {
      setImportNotice('Please paste a Fydo URL or HTML code');
      return;
    }
    setIsImporting(true);
    setImportNotice('Parsing Fydo event details...');

    try {
      // 1. Try server-side parser
      let parsed = null;
      const trimmed = fydoInput.trim();
      const isUrl = /^https?:\/\//i.test(trimmed);
      try {
        const token = window.sessionStorage.getItem('kesari_admin_token');
        const res = await fetch('/api/admin/fydo-import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ input: trimmed }),
        });
        if (res.status === 401 || res.status === 403) {
          window.sessionStorage.removeItem('kesari_admin_token');
          setImportNotice('Admin session expired — please refresh and log in again to import Fydo URLs.');
          return;
        }
        if (res.ok) {
          const body = await res.json();
          if (body.parsed) parsed = body.parsed;
        } else if (isUrl) {
          const errBody = await res.json().catch(() => ({}));
          setImportNotice(errBody?.error || 'Could not fetch Fydo URL from server.');
          return;
        }
      } catch {
        if (isUrl) {
          setImportNotice('Network error fetching Fydo URL from server.');
          return;
        }
      }

      // 2. Fallback to client-side parser (for raw HTML pasted directly)
      if (!parsed || !parsed.title) {
        parsed = parseFydoHTMLOrUrl(trimmed);
      }

      if (parsed.title) {
        setTitle(parsed.title);
        if (parsed.description) setDescription(parsed.description);
        if (parsed.image) {
          setImageUrl(
            parsed.image.replace(
              /^https?:\/\/fydoprod\.s3\.ap-south-1\.amazonaws\.com\//i,
              'https://dpak4w7tblqv8.cloudfront.net/'
            )
          );
        }
        if (parsed.price) setBasePrice(String(parsed.price));
        if (parsed.date) setDateLabel(parsed.date);
        if (parsed.time) setTimeLabel(parsed.time);
        if (parsed.venue) setVenue(parsed.venue);
        if (parsed.city) setCity(parsed.city || 'Bangalore');
        if (parsed.category) setCategory(parsed.category);
        if (parsed.theme) setTheme(parsed.theme);
        if (parsed.capacity) setCapacity(String(parsed.capacity));
        if (Array.isArray(parsed.tiers) && parsed.tiers.length > 0) {
          setTiers(parsed.tiers);
        }
        if (Array.isArray(parsed.shows) && parsed.shows.length > 1) {
          setShows(parsed.shows);
        }
        if (parsed.isRecurring) {
          setIsRecurring(true);
          setRecurrenceRule(parsed.recurrenceRule || 'Weekly');
        }
        const extras = [
          Array.isArray(parsed.tiers) && parsed.tiers.length > 0 ? `${parsed.tiers.length} tiers` : '',
          Array.isArray(parsed.shows) && parsed.shows.length > 1 ? `${parsed.shows.length} shows` : '',
          parsed.isRecurring ? `recurring: ${parsed.recurrenceRule || 'Weekly'}` : '',
        ].filter(Boolean);
        setImportNotice(
          `Auto-populated from Greet: "${parsed.title}"${extras.length ? ` (${extras.join(', ')})` : ''}!`
        );
      } else {
        setImportNotice('Could not find event fields. Check the link or HTML.');
      }
    } catch (err) {
      setImportNotice('Error parsing Fydo input. You can enter details manually.');
    } finally {
      setIsImporting(false);
      setTimeout(() => setImportNotice(null), 4000);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSaved(false);
    const token = window.sessionStorage.getItem('kesari_admin_token');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ upiId, payeeName, phone, email, address, checkinWebhookUrl }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSettingsError(data?.error || 'Could not save settings. Please check admin session.');
        return;
      }
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch {
      setSettingsError('Unable to reach server. Settings were not saved.');
    }
  };

  const openEditEvent = (evt: StudioEvent) => {
    setEditingEventId(evt.id);
    setTitle(evt.title || '');
    setArtistOrHost(evt.artistOrHost || '');
    setVenue(evt.venue || 'Kesari - The Memory Studio, Koramangala');
    setCity(evt.city || 'Bangalore');
    setDateLabel(evt.dateLabel || '');
    setTimeLabel(evt.timeLabel || '');
    setBasePrice(String(evt.basePrice ?? 0));
    setCapacity(String(evt.capacity ?? 40));
    setCategory(evt.category || 'nightlife');
    setTheme(evt.theme || 'plum');
    setDescription(evt.description || '');
    setImageUrl(evt.imageUrl || '');
    setBadge(evt.badge || '');
    setIsRecurring(Boolean(evt.isRecurring));
    setRecurrenceRule(evt.recurrenceRule || 'Weekly');
    setShows(Array.isArray(evt.shows) ? evt.shows : []);
    setTiers(Array.isArray(evt.tiers) ? evt.tiers : []);
    setAllInPricing(Boolean(evt.allInPricing));
    setMetaTrackingEnabled(evt.metaTrackingEnabled !== false);
    setMetaCampaign(evt.metaCampaign || '');
    setFormError(null);
    setShowCreateModal(true);
  };

  const resetEventExtraFields = () => {
    setIsRecurring(false);
    setRecurrenceRule('Weekly');
    setShows([]);
    setTiers([]);
    setAllInPricing(false);
    setMetaTrackingEnabled(true);
    setMetaCampaign('');
  };

  const closeEventModal = () => {
    setShowCreateModal(false);
    setEditingEventId(null);
    setFormError(null);
    resetEventExtraFields();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedShows = shows
      .map((s) => ({
        ...s,
        dateLabel: s.dateLabel.trim(),
        timeLabel: s.timeLabel.trim(),
        endTime: s.endTime?.trim() || undefined,
      }))
      .filter((s) => s.dateLabel && s.timeLabel);

    const cleanedTiers = tiers
      .map((t) => ({
        ...t,
        name: t.name.trim(),
        price: Number(t.price) || 0,
        perks: t.perks?.trim() || '',
      }))
      .filter((t) => t.name && t.price > 0);

    if (editingEventId && onUpdateEvent) {
      const existing = events.find((ev) => ev.id === editingEventId);
      if (existing) {
        if (!title.trim()) {
          setFormError('Event title is required.');
          return;
        }
        onUpdateEvent({
          ...existing,
          title: title.trim(),
          artistOrHost: artistOrHost.trim(),
          venue: venue.trim(),
          city: city.trim(),
          dateLabel: dateLabel.trim(),
          timeLabel: timeLabel.trim(),
          basePrice: Number(basePrice) || 0,
          capacity: Math.max(1, Number(capacity) || existing.capacity),
          category,
          theme,
          description: description.trim(),
          imageUrl: imageUrl.trim() || existing.imageUrl || '',
          badge: badge.trim() || undefined,
          isRecurring,
          recurrenceRule: isRecurring ? recurrenceRule.trim() || 'Weekly' : undefined,
          shows: cleanedShows.length > 0 ? cleanedShows : undefined,
          tiers: cleanedTiers.length > 0 ? cleanedTiers : undefined,
          allInPricing,
          metaTrackingEnabled,
          metaCampaign: metaCampaign.trim() || undefined,
        });
        setTitle('');
        setArtistOrHost('');
        setDescription('');
        setImageUrl('');
        closeEventModal();
        return;
      }
    }

    const res = onCreateEvent({
      title,
      artistOrHost,
      venue,
      city,
      dateLabel,
      timeLabel,
      basePrice: Number(basePrice),
      capacity: Number(capacity),
      category,
      theme,
      description,
      imageUrl: imageUrl.trim() || undefined,
      badge: badge.trim() || undefined,
      isRecurring,
      recurrenceRule: isRecurring ? recurrenceRule.trim() || 'Weekly' : undefined,
      shows: cleanedShows.length > 0 ? cleanedShows : undefined,
      tiers: cleanedTiers.length > 0 ? cleanedTiers : undefined,
      allInPricing,
      metaTrackingEnabled,
      metaCampaign: metaCampaign.trim() || undefined,
    });
    if (res.ok === false) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    setTitle('');
    setArtistOrHost('');
    setDescription('');
    setImageUrl('');
    resetEventExtraFields();
    setEditingEventId(null);
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Studio KPI Strip */}
      <section
        aria-label="Kesari Studio revenue and operations metrics"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <div className="surface-plum rounded-[28px] p-5">
          <p className="text-xs font-medium text-white/80">Gross Revenue</p>
          <div className="font-dot text-3xl text-white mt-2 inline-flex items-start">
            <span className="font-display text-base font-medium text-white/75 mr-1 mt-0.5">
              ₹
            </span>
            <span>{Math.round(metrics.grossRevenue).toLocaleString('en-IN')}</span>
          </div>
          <p className="mt-1 text-xs text-white/65 tabular-nums">
            Across {events.length} live drops at Koramangala
          </p>
        </div>

        <div className="surface-indigo rounded-[28px] p-5">
          <span className="text-xs font-medium text-white/80">Tickets Sold</span>
          <div className="font-dot text-3xl text-white mt-2">{metrics.totalSold}</div>
          <p className="mt-1 text-xs text-white/65 tabular-nums">
            {metrics.attendanceRate}% of {metrics.totalCapacity} capacity
          </p>
        </div>

        <div className="surface-ember rounded-[28px] p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-white/80">Active Drops</span>
            <div className="font-dot text-3xl text-white mt-2">
              {String(metrics.activeEventsCount).padStart(2, '0')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-3 h-10 px-4 rounded-full bg-white text-[#07070A] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Launch New Event</span>
          </button>
        </div>
      </section>

      {/* Main Restructured Admin Shell: Grouped Sidebar (Desktop) + Scrollable Pills (Mobile) */}
      {(() => {
        const activeFoodCount = cafeOrders.filter(
          (o) => o.paymentStatus === 'paid' && ['active', 'preparing', 'ready'].includes(o.status),
        ).length;
        const totalInquiriesCount = bookings.length + enquiries.length;
        const corporateCallbacks = enquiries.filter(
          (eq) => eq.type === 'corporate_callback' || /corporate/i.test(String(eq.title || '')),
        );
        const latestCallback = corporateCallbacks[0];
        const latestCallbackPhone = latestCallback?.customerPhone || latestCallback?.phone || '';

        const navGroups: Array<{
          label: string;
          items: Array<{
            id: AdminTab;
            label: string;
            count?: number;
            highlight?: boolean;
            Icon: React.ComponentType<{ className?: string }>;
          }>;
        }> = [
            {
              label: 'Operations',
              items: [
                { id: 'events', label: 'Events', count: events.length, Icon: Layers },
                {
                  id: 'food_orders',
                  label: 'Food Orders',
                  count: activeFoodCount,
                  highlight: activeFoodCount > 0,
                  Icon: UtensilsCrossed,
                },
                {
                  id: 'enquiries',
                  label: 'Inquiries',
                  count: totalInquiriesCount,
                  highlight: enquiries.length > 0,
                  Icon: Phone,
                },
                { id: 'orders', label: 'Ticket Orders', count: passes.length, Icon: FileText },
                { id: 'ticket_analytics', label: 'Ticket Analytics', Icon: BarChart3 },
              ],
            },
            {
              label: 'Catalog & Studio',
              items: [
                { id: 'cafe', label: 'Café Menu', Icon: Coffee },
                {
                  id: 'artists',
                  label: 'Artists',
                  count: artists.length,
                  highlight: artists.some((a) => a.status === 'pending'),
                  Icon: UserPlus,
                },
                { id: 'qr', label: 'QR Links', Icon: QrCode },
                { id: 'settings', label: 'Settings', Icon: Settings },
              ],
            },
          ];

        const allNavItems = navGroups.flatMap((g) => g.items);

        return (
          <div className="space-y-5">
            {/* Corporate Callback / New Enquiries Spotlight Banner */}
            {corporateCallbacks.length > 0 && activeTab !== 'enquiries' && (
              <div className="rounded-2xl bg-[#D8FF48]/12 border border-[#D8FF48]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#D8FF48] text-[#07070A] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#D8FF48] uppercase tracking-wider">
                      {corporateCallbacks.length} Corporate Callback
                      {corporateCallbacks.length === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-white/90 truncate">
                      {latestCallback?.customerName || latestCallback?.name || 'Callback'}{' '}
                      {latestCallbackPhone && (
                        <>
                          ·{' '}
                          <a
                            href={`tel:${latestCallbackPhone}`}
                            className="font-mono font-bold text-white underline decoration-[#D8FF48]"
                          >
                            {latestCallbackPhone}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {latestCallbackPhone && (
                    <a
                      href={`tel:${latestCallbackPhone}`}
                      className="h-8 px-3.5 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call Now</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('enquiries')}
                    className="h-8 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                  >
                    View All ({enquiries.length})
                  </button>
                </div>
              </div>
            )}

            {/* Mobile Easy-Tap Tab Grid (no hidden horizontal scrolling) */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:hidden gap-2">
              {allNavItems.map(({ id, label, count, highlight, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`min-h-[54px] px-2 py-2 rounded-2xl text-[11px] font-semibold transition-colors flex flex-col items-center justify-center gap-1 border relative ${isActive
                      ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                      : highlight
                        ? 'bg-[#D8FF48]/12 text-[#D8FF48] border-[#D8FF48]/35'
                        : 'bg-white/[0.04] text-white/80 border-white/10 hover:text-white'
                      }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="leading-tight text-center truncate max-w-full">{label}</span>
                    {typeof count === 'number' && (
                      <span
                        className={`absolute top-1.5 right-1.5 text-[9.5px] font-bold px-1.5 py-0.2 rounded-full tabular-nums ${isActive ? 'bg-black/20 text-black' : highlight ? 'bg-[#D8FF48] text-[#07070A]' : 'bg-white/15 text-white'
                          }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Desktop 2-Column Sidebar + Content Workspace */}
            <div className="lg:grid lg:grid-cols-[224px_1fr] lg:gap-6 items-start">
              <aside
                aria-label="Admin navigation"
                className="hidden lg:block sticky top-24 surface-charcoal rounded-[24px] p-3.5 border border-white/10 space-y-5"
              >
                {navGroups.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">
                      {group.label}
                    </p>
                    {group.items.map(({ id, label, count, highlight, Icon }) => {
                      const isActive = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveTab(id)}
                          className={`w-full h-10 px-3 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${isActive
                            ? 'bg-[#D8FF48] text-[#07070A]'
                            : highlight
                              ? 'text-[#D8FF48] bg-[#D8FF48]/10 hover:bg-[#D8FF48]/18'
                              : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                            }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{label}</span>
                          </span>
                          {typeof count === 'number' && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${isActive
                                ? 'bg-black/15 text-black'
                                : highlight
                                  ? 'bg-[#D8FF48]/20 text-[#D8FF48]'
                                  : 'bg-white/10 text-white/70'
                                }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </aside>

              <div className="min-w-0 space-y-5">

      {/* TAB 1: Events Inventory */}
      {activeTab === 'events' && (() => {
        const nowMs = Date.now();
        const upcomingEvents = events
          .filter((e) => !isPastEvent(e, nowMs))
          .sort((a, b) => (parseEventStartTimestamp(a, nowMs) ?? Number.MAX_SAFE_INTEGER) - (parseEventStartTimestamp(b, nowMs) ?? Number.MAX_SAFE_INTEGER));
        const pastEvents = events
          .filter((e) => isPastEvent(e, nowMs))
          .sort((a, b) => (parseEventStartTimestamp(b, nowMs) ?? 0) - (parseEventStartTimestamp(a, nowMs) ?? 0));
        const visibleEvents =
          eventsFilter === 'past'
            ? pastEvents
            : eventsFilter === 'all'
              ? [...upcomingEvents, ...pastEvents]
              : upcomingEvents;

        return (
        <section aria-label="Manage your events" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
            <div>
              <h3 className="text-base font-semibold text-white">Event Inventory</h3>
              <p className="text-[11px] text-white/50">
                {upcomingEvents.length} upcoming · {pastEvents.length} past
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => setEventsFilter('upcoming')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    eventsFilter === 'upcoming'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Upcoming ({upcomingEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEventsFilter('past')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    eventsFilter === 'past'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Past Events ({pastEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEventsFilter('all')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    eventsFilter === 'all'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  All ({events.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="min-h-[38px] px-4 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Drop</span>
              </button>
            </div>
          </div>

          {visibleEvents.length === 0 ? (
            <div className="surface-charcoal rounded-[26px] p-8 text-center text-xs text-white/55 border border-white/10">
              {eventsFilter === 'past'
                ? 'No past events yet.'
                : eventsFilter === 'upcoming'
                  ? 'No upcoming events right now.'
                  : 'No events found.'}
            </div>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {visibleEvents.map((evt) => {
              const pct = evt.capacity > 0 ? Math.round((evt.sold / evt.capacity) * 100) : 0;
              const past = isPastEvent(evt);
              return (
                <article
                  key={evt.id}
                  className="surface-charcoal rounded-[26px] p-4 sm:p-5 flex flex-col gap-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[11px] text-white/55">
                          {evt.dateLabel} · {evt.timeLabel} · {evt.venue}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                            past
                              ? 'bg-white/5 text-white/45 border-white/10'
                              : evt.isLive
                                ? 'bg-[#D8FF48]/15 text-[#D8FF48] border-[#D8FF48]/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {past ? 'Past Event' : evt.isLive ? 'Live Upcoming' : 'Paused'}
                        </span>
                        {evt.isRecurring && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-sky-500/15 text-sky-300 border-sky-500/30">
                            Recurring · {evt.recurrenceRule || 'Weekly'}
                          </span>
                        )}
                        {evt.shows && evt.shows.length > 1 && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-violet-500/15 text-violet-300 border-violet-500/30">
                            {evt.shows.length} Shows
                          </span>
                        )}
                        {evt.tiers && evt.tiers.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-white/8 text-white/75 border-white/15">
                            {evt.tiers.length} Tiers
                          </span>
                        )}
                      </div>
                      <h4 className="text-[15px] font-semibold text-white truncate mt-0.5">
                        {evt.title}
                      </h4>
                      {evt.room && (
                        <p className="text-[11px] text-[#D8FF48] mt-0.5">{evt.room}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-medium text-white/70">
                        {evt.isLive ? 'Live' : 'Paused'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="min-h-[40px] px-4 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Drop</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {events.map((evt) => {
                        const pct = evt.capacity > 0 ? Math.round((evt.sold / evt.capacity) * 100) : 0;
                        const past = isPastEvent(evt);
                        return (
                          <article
                            key={evt.id}
                            className="surface-charcoal rounded-[26px] p-4 sm:p-5 flex flex-col gap-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-[11px] text-white/55">
                                    {evt.dateLabel} · {evt.timeLabel} · {evt.venue}
                                  </p>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${past
                                      ? 'bg-white/5 text-white/45 border-white/10'
                                      : evt.isLive
                                        ? 'bg-[#D8FF48]/15 text-[#D8FF48] border-[#D8FF48]/30'
                                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                      }`}
                                  >
                                    {past ? 'Past Event' : evt.isLive ? 'Live Upcoming' : 'Paused'}
                                  </span>
                                  {evt.isRecurring && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-sky-500/15 text-sky-300 border-sky-500/30">
                                      Recurring · {evt.recurrenceRule || 'Weekly'}
                                    </span>
                                  )}
                                  {evt.shows && evt.shows.length > 1 && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-violet-500/15 text-violet-300 border-violet-500/30">
                                      {evt.shows.length} Shows
                                    </span>
                                  )}
                                  {evt.tiers && evt.tiers.length > 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-white/8 text-white/75 border-white/15">
                                      {evt.tiers.length} Tiers
                                    </span>
                                  )}
                                </div>
                                <h4 className="text-[15px] font-semibold text-white truncate mt-0.5">
                                  {evt.title}
                                </h4>
                                {evt.room && (
                                  <p className="text-[11px] text-[#D8FF48] mt-0.5">{evt.room}</p>
                                )}
                              </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-white/10">
                    <span className="text-xs text-white/65 tabular-nums">
                      Base price: <strong className="text-white">{formatCurrencyINR(evt.basePrice)}</strong>
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {onUpdateEvent && (
                        <button
                          type="button"
                          onClick={() => openEditEvent(evt)}
                          aria-label={`Edit event ${evt.title}`}
                          className="h-10 px-4 rounded-xl bg-white/10 hover:bg-[#D8FF48] text-white hover:text-[#07070A] text-xs font-semibold flex items-center gap-1.5 transition-colors flex-1 sm:flex-none justify-center"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDoorSale(evt.id)}
                        disabled={evt.sold >= evt.capacity}
                        className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-40 transition-colors flex-1 sm:flex-none justify-center"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>+1 Sale</span>
                      </button>
                      {onDeleteEvent && (
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(evt.id)}
                          aria-label={`Delete event ${evt.title}`}
                          className="w-10 h-10 rounded-xl bg-rose-500/12 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </section>
        );
      })()}

                            {activeTab === 'food_orders' && (
                              <FoodOrdersAdminTab
                                initialOrders={cafeOrders}
                                onOrdersChange={onCafeOrdersChange}
                              />
                            )}

                            {activeTab === 'qr' && <QrStudioTab />}

                            {activeTab === 'ticket_analytics' && <TicketAnalyticsAdminTab events={events} />}

                            {/* TAB 2: UPI Orders & Verification */}
                            {activeTab === 'orders' && (
                              <section aria-label="Customer Orders" className="space-y-3">
                                <div className="flex items-center justify-between px-1">
                                  <div>
                                    <h3 className="text-base font-semibold text-white">UPI Orders &amp; Gate Passes</h3>
                                    <p className="text-xs text-white/60">
                                      Review guest transaction references (UTRs) and confirm entry tickets.
                                    </p>
                                  </div>
                                </div>

                                {passes.length === 0 ? (
                                  <div className="surface-charcoal rounded-[26px] p-8 text-center text-white/60 text-xs">
                                    No orders logged yet. Guest ticket purchases will show up here.
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    {passes.map((p) => (
                                      <div
                                        key={p.id}
                                        className="surface-charcoal rounded-[22px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/10"
                                      >
                                        <div className="space-y-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className="font-dot text-lg text-white">{p.passCode}</span>
                                            <span
                                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${p.status === 'pending_review'
                                                ? 'bg-[#D8FF48]/15 text-[#D8FF48]'
                                                : p.status === 'confirmed' || p.checkedIn
                                                  ? 'bg-emerald-500/20 text-emerald-300'
                                                  : 'bg-white/10 text-white/70'
                                                }`}
                                            >
                                              {p.status === 'pending_review'
                                                ? 'Awaiting UTR Review'
                                                : p.checkedIn
                                                  ? 'Checked In'
                                                  : 'Confirmed'}
                                            </span>
                                          </div>
                                          <p className="text-xs font-semibold text-white">{p.eventTitle}</p>
                                          <p className="text-[11px] text-white/60">
                                            {p.quantity}× {p.tier} · {formatCurrencyINR(p.totalPaid)} · {p.dateLabel}
                                          </p>
                                          {p.utr && (
                                            <p className="text-[11px] text-[#D8FF48] font-mono">
                                              UTR: <span className="select-all">{p.utr}</span>
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          {p.status === 'pending_review' && onReviewOrder && (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => onReviewOrder(p.id, 'confirmed')}
                                                className="h-9 px-3.5 rounded-full bg-[#D8FF48] text-black text-xs font-bold hover:bg-[#C8EE38] transition-colors"
                                              >
                                                Confirm &amp; Mint
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => onReviewOrder(p.id, 'rejected')}
                                                className="h-9 px-3 rounded-full bg-white/10 text-rose-300 text-xs font-semibold hover:bg-rose-500/20 transition-colors"
                                              >
                                                Reject
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </section>
                            )}

                            {/* TAB 3: Enquiries & Service Bookings */}
                            {activeTab === 'enquiries' && (() => {
                              const filteredEnquiries = enquiries.filter((eq) => {
                                if (enquiryFilter === 'bookings') return false;
                                if (enquiryFilter === 'corporate') {
                                  return eq.type === 'corporate_callback' || /corporate/i.test(String(eq.title || ''));
                                }
                                if (enquiryFilter === 'space') {
                                  return eq.type === 'space' || /space|venue|hall/i.test(String(eq.title || ''));
                                }
                                if (enquiryFilter === 'gifts') {
                                  return eq.type === 'gift' || eq.type === 'hamper' || /gift|hamper/i.test(String(eq.title || ''));
                                }
                                return true;
                              });
                              const filteredBookings =
                                enquiryFilter === 'all' || enquiryFilter === 'bookings' ? bookings : [];

                              return (
                                <section aria-label="Bookings and Enquiries" className="space-y-4">
                                  <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                                    <div>
                                      <h3 className="text-base font-semibold text-white">
                                        Bookings &amp; Inquiries ({bookings.length + enquiries.length})
                                      </h3>
                                      <p className="text-xs text-white/50">
                                        All corporate callbacks, space rental queries, gift enquiries, and service bookings.
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                                      {[
                                        { id: 'all', label: `All (${bookings.length + enquiries.length})` },
                                        { id: 'corporate', label: 'Corporate' },
                                        { id: 'space', label: 'Space Rental' },
                                        { id: 'gifts', label: 'Gifts' },
                                        { id: 'bookings', label: `Service (${bookings.length})` },
                                      ].map((f) => (
                                        <button
                                          key={f.id}
                                          type="button"
                                          onClick={() => setEnquiryFilter(f.id as typeof enquiryFilter)}
                                          className={`h-8 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors ${enquiryFilter === f.id
                                            ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                            : 'bg-white/5 text-white/65 border-white/10 hover:text-white'
                                            }`}
                                        >
                                          {f.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  {filteredEnquiries.length === 0 && filteredBookings.length === 0 ? (
                                    <div className="surface-charcoal rounded-[26px] p-8 text-center text-white/55 text-xs border border-white/10">
                                      No enquiries or bookings match this filter yet.
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {filteredEnquiries.map((eq) => {
                                        const displayName = eq.customerName || eq.name || eq.title || 'Studio Enquiry';
                                        const displayPhone = (eq.customerPhone || eq.phone || '').trim();
                                        const displayEmail = (eq.customerEmail || eq.email || '').trim();
                                        const cleanDigits = displayPhone.replace(/\D/g, '').slice(-10);
                                        const displayDetail = [eq.detail, eq.message, eq.notes].filter(Boolean).join(' · ');
                                        const isCallback =
                                          eq.type === 'corporate_callback' || /corporate/i.test(String(eq.title || ''));
                                        const typeLabel =
                                          eq.type === 'corporate_callback'
                                            ? 'Corporate Callback'
                                            : eq.type === 'space'
                                              ? 'Space Rental Enquiry'
                                              : eq.type || 'Event Enquiry';
                                        const metaTags = [
                                          eq.eventType,
                                          eq.preferredDate,
                                          eq.guestCount ? `${eq.guestCount} guests` : '',
                                          eq.budget,
                                          eq.companyOrOccasion,
                                          eq.quantityTier,
                                          eq.brandingStyle,
                                        ].filter(Boolean);

                                        return (
                                          <div
                                            key={eq.id}
                                            className={`surface-charcoal rounded-[22px] p-4 flex flex-col justify-between gap-3 border ${isCallback ? 'border-[#D8FF48]/45 bg-[#11140A]' : 'border-white/12'
                                              }`}
                                          >
                                            <div className="space-y-2">
                                              <div className="flex items-start justify-between gap-2">
                                                <span className="text-[10px] uppercase font-bold text-[#D8FF48] tracking-wider">
                                                  {typeLabel}
                                                </span>
                                                {eq.createdAt && (
                                                  <span className="text-[10px] text-white/40 whitespace-nowrap">
                                                    {new Date(eq.createdAt).toLocaleString('en-IN', {
                                                      day: 'numeric',
                                                      month: 'short',
                                                      hour: '2-digit',
                                                      minute: '2-digit',
                                                    })}
                                                  </span>
                                                )}
                                              </div>

                                              <div>
                                                <h4 className="text-sm font-bold text-white leading-snug">
                                                  {eq.title || displayName}
                                                </h4>
                                                {displayName && displayName !== eq.title && (
                                                  <p className="text-xs text-white/75 mt-0.5">{displayName}</p>
                                                )}
                                              </div>

                                              {/* Highlighted Contact Number & Email */}
                                              {(displayPhone || displayEmail) && (
                                                <div className="rounded-xl bg-black/40 border border-white/10 px-3 py-2 space-y-1">
                                                  {displayPhone && (
                                                    <a
                                                      href={`tel:${displayPhone}`}
                                                      className="flex items-center gap-2 text-sm font-mono font-bold text-white hover:text-[#D8FF48]"
                                                    >
                                                      <Phone className="w-3.5 h-3.5 text-[#D8FF48] shrink-0" />
                                                      <span>{displayPhone}</span>
                                                    </a>
                                                  )}
                                                  {displayEmail && (
                                                    <p className="text-[11px] text-white/60 truncate">{displayEmail}</p>
                                                  )}
                                                </div>
                                              )}

                                              {displayDetail && (
                                                <p className="text-xs text-white/75 leading-relaxed">{displayDetail}</p>
                                              )}

                                              {metaTags.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5">
                                                  {metaTags.map((tag, i) => (
                                                    <span
                                                      key={i}
                                                      className="px-2 py-0.5 rounded-full text-[10px] bg-white/8 text-white/75 border border-white/10"
                                                    >
                                                      {tag}
                                                    </span>
                                                  ))}
                                                </div>
                                              )}
                                            </div>

                                            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                                              <span className="text-[10px] font-mono text-white/40">
                                                {eq.bookingCode ? `#${eq.bookingCode}` : eq.id}
                                              </span>
                                              <div className="flex items-center gap-1.5">
                                                {cleanDigits.length === 10 && (
                                                  <>
                                                    <a
                                                      href={`tel:+91${cleanDigits}`}
                                                      className="h-8 px-3 rounded-full bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-[11px] font-bold inline-flex items-center gap-1"
                                                    >
                                                      <Phone className="w-3 h-3" />
                                                      <span>Call</span>
                                                    </a>
                                                    <a
                                                      href={KESARI_CONTACT.whatsappUrl(
                                                        `Hi${displayName && displayName !== 'Corporate Callback' ? ` ${displayName}` : ''}, reaching out from Kesari Studio regarding your enquiry (${typeLabel}).`,
                                                      )}
                                                      target="_blank"
                                                      rel="noreferrer"
                                                      className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                                                    >
                                                      <MessageSquare className="w-3 h-3" />
                                                      <span>WhatsApp</span>
                                                    </a>
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}

                                      {filteredBookings.map((b) => (
                                        <div
                                          key={b.id}
                                          className="surface-charcoal rounded-[22px] p-4 flex flex-col justify-between gap-3 border border-white/10"
                                        >
                                          <div className="space-y-1">
                                            <span className="text-[10px] uppercase font-bold text-[#D8FF48] tracking-wider block">
                                              {b.kind} Booking
                                            </span>
                                            <h4 className="text-sm font-semibold text-white">{b.title}</h4>
                                            <p className="text-xs text-white/65">{b.detail}</p>
                                          </div>
                                          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-mono text-white/45">
                                              #{b.bookingCode} · {formatCurrencyINR(b.totalPaid)}
                                            </span>
                                            <span
                                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${b.status === 'confirmed'
                                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                                : b.status === 'rejected'
                                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                                }`}
                                            >
                                              {b.status === 'confirmed'
                                                ? 'Confirmed'
                                                : b.status === 'rejected'
                                                  ? 'Rejected'
                                                  : b.status === 'awaiting_payment'
                                                    ? 'Awaiting Payment'
                                                    : 'Pending Review'}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </section>
                              );
                            })()}

                            {/* TAB 4: Studio Settings & MongoDB Atlas Status */}
                            {activeTab === 'settings' && (
                              <section aria-label="Studio Settings" className="space-y-4">
                                {/* MongoDB Atlas Status Card */}
                                <div className="surface-indigo rounded-[28px] p-5 space-y-3 border border-white/15">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                      <Database className="w-5 h-5 text-[#D8FF48]" />
                                      <h4 className="text-sm font-bold text-white">Database &amp; Storage Engine</h4>
                                    </div>
                                    <span
                                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${dbHealth.connected
                                        ? 'bg-emerald-500/25 text-emerald-300'
                                        : 'bg-[#D8FF48]/20 text-[#D8FF48]'
                                        }`}
                                    >
                                      {dbHealth.connected ? 'Atlas Connected' : 'Local Persistence Engine'}
                                    </span>
                                  </div>

                                  <p className="text-xs text-white/75 leading-relaxed">
                                    Your studio is currently running on the{' '}
                                    <strong className="text-white">{dbHealth.engine}</strong> ({dbHealth.database}).
                                    Data persists across all sessions.
                                  </p>

                                  <div className="rounded-2xl bg-black/40 border border-white/10 p-3 text-xs text-white/70 space-y-1">
                                    <span className="font-semibold text-white block">
                                      Connect your MongoDB Atlas Free Tier Cluster:
                                    </span>
                                    <p className="text-[11px] text-white/60">
                                      1. Open your project <code className="text-[#D8FF48]">.env</code> file (or hosting environment variables)
                                    </p>
                                    <p className="text-[11px] text-white/60">
                                      2. Set{' '}
                                      <code className="text-[#D8FF48]">
                                        MONGODB_URI="mongodb+srv://username:password@cluster0.mongodb.net/?retryWrites=true&amp;w=majority"
                                      </code>
                                    </p>
                                    <p className="text-[11px] text-white/60">
                                      3. The server automatically connects and syncs records seamlessly!
                                    </p>
                                  </div>
                                </div>

                                {/* Studio Contact & UPI Settings Form */}
                                <form
                                  onSubmit={handleSaveSettings}
                                  className="surface-charcoal rounded-[28px] p-5 sm:p-6 space-y-4"
                                >
                                  <h4 className="text-base font-semibold text-white">Studio Contact &amp; UPI Setup</h4>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                      <label className="text-xs text-white/70 block mb-1">Official UPI ID:</label>
                                      <input
                                        type="text"
                                        value={upiId}
                                        onChange={(e) => setUpiId(e.target.value)}
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-xs text-white/70 block mb-1">UPI Payee Name:</label>
                                      <input
                                        type="text"
                                        value={payeeName}
                                        onChange={(e) => setPayeeName(e.target.value)}
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-xs text-white/70 block mb-1">Official Phone:</label>
                                      <input
                                        type="text"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-xs text-white/70 block mb-1">Official Email:</label>
                                      <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>

                                    <div className="sm:col-span-2">
                                      <label className="text-xs text-white/70 block mb-1">Studio Address:</label>
                                      <input
                                        type="text"
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>

                                    <div className="sm:col-span-2">
                                      <label className="text-xs text-white/70 block mb-1">
                                        Check-In Google Apps Script Webhook URL (same sheet as qr-checkin):
                                      </label>
                                      <input
                                        type="url"
                                        value={checkinWebhookUrl}
                                        onChange={(e) => setCheckinWebhookUrl(e.target.value)}
                                        placeholder="https://script.google.com/macros/s/AKfycb.../exec (or set GOOGLE_SHEET_WEBHOOK_URL in Hostinger)"
                                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#D8FF48]"
                                      />
                                    </div>
                                  </div>

                                  {settingsError && (
                                    <p className="text-xs text-rose-300 font-semibold">{settingsError}</p>
                                  )}
                                  {settingsSaved && (
                                    <p className="text-xs text-[#D8FF48] font-semibold">Settings saved successfully!</p>
                                  )}

                                  <button
                                    type="submit"
                                    className="h-11 px-6 rounded-full bg-white text-black text-xs font-bold hover:bg-white/90 transition-colors"
                                  >
                                    Save Studio Settings
                                  </button>
                                </form>
                              </section>
                            )}
                          </div>
            </div>
                  </div>
                );
      })()}

                {/* Ticket Buyers Modal (opened by clicking sold tickets count) */}
                {buyersModalEvent && (() => {
                  const eventBuyers = passes.filter((p) => p.eventId === buyersModalEvent.id);
                  const totalTickets = eventBuyers.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
                  const totalCollected = eventBuyers.reduce((sum, p) => sum + (Number(p.totalPaid) || 0), 0);
                  return (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label={`Ticket buyers for ${buyersModalEvent.title}`}
                      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
                    >
                      <div className="surface-charcoal w-full sm:max-w-[600px] rounded-t-[30px] sm:rounded-[30px] p-5 sm:p-6 space-y-4 max-h-[88vh] overflow-y-auto border border-white/10 shadow-2xl">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#D8FF48]">
                              Ticket Buyers
                            </span>
                            <h3 className="text-lg font-semibold text-white truncate mt-0.5">
                              {buyersModalEvent.title}
                            </h3>
                            <p className="text-xs text-white/55 mt-0.5 tabular-nums">
                              {eventBuyers.length} {eventBuyers.length === 1 ? 'person' : 'people'} · {totalTickets} tickets · {formatCurrencyINR(totalCollected)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setBuyersModalEvent(null)}
                            aria-label="Close ticket buyers dialog"
                            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {eventBuyers.length === 0 ? (
                          <div className="rounded-2xl bg-black/35 border border-white/10 p-8 text-center text-xs text-white/50">
                            No ticket orders recorded yet for this event.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {eventBuyers.map((buyer) => (
                              <div
                                key={buyer.id}
                                className="rounded-2xl bg-black/40 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-semibold text-white">
                                      {buyer.customerName || 'Studio Patron'}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8FF48]/15 text-[#D8FF48] border border-[#D8FF48]/30">
                                      {buyer.quantity} {buyer.quantity === 1 ? 'ticket' : 'tickets'}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${buyer.status === 'confirmed'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : buyer.status === 'rejected'
                                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                        }`}
                                    >
                                      {buyer.status === 'confirmed'
                                        ? 'Confirmed'
                                        : buyer.status === 'rejected'
                                          ? 'Rejected'
                                          : 'Pending'}
                                    </span>
                                  </div>
                                  <div className="text-xs text-white/60 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                    {buyer.customerPhone ? (
                                      <a
                                        href={`tel:${buyer.customerPhone}`}
                                        className="font-mono hover:text-white underline decoration-white/20"
                                      >
                                        {buyer.customerPhone}
                                      </a>
                                    ) : (
                                      <span className="text-white/40">No phone</span>
                                    )}
                                    <span>· {buyer.tier}</span>
                                    <span className="font-mono text-white/45">#{buyer.passCode}</span>
                                  </div>
                                  {buyer.customerEmail && (
                                    <div className="text-[11px] text-white/45">{buyer.customerEmail}</div>
                                  )}
                                </div>

                                <div className="text-right shrink-0">
                                  <div className="text-sm font-bold text-white tabular-nums">
                                    {formatCurrencyINR(buyer.totalPaid)}
                                  </div>
                                  <div className="text-[10px] text-white/45">
                                    {buyer.purchasedAt
                                      ? new Date(buyer.purchasedAt).toLocaleString('en-IN', {
                                        day: 'numeric',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                      : ''}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Create New Event Modal with Fydo 1-Click Auto-Importer */}
                {showCreateModal && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Create new event"
                    className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
                  >
                    <div className="surface-charcoal w-full sm:max-w-[560px] rounded-t-[34px] sm:rounded-[34px] p-6 sm:p-7 space-y-4 max-h-[92vh] overflow-y-auto border border-white/10 shadow-2xl">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-[#D8FF48] uppercase tracking-wider">
                            Kesari Studio
                          </span>
                          <h3 className="text-lg font-semibold text-white">
                            {editingEventId ? 'Edit Event Drop' : 'Launch New Event Drop'}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={closeEventModal}
                          aria-label="Close event dialog"
                          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Fydo 1-Click Auto-Importer Header */}
                      <div className="rounded-2xl bg-black/40 border border-white/15 p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            <DownloadCloud className="w-4 h-4 text-[#D8FF48]" />
                            <span>1-Click Import from Fydo (URL or HTML)</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="https://greet.fydo.in/... or paste HTML"
                            value={fydoInput}
                            onChange={(e) => setFydoInput(e.target.value)}
                            className="flex-1 h-9 px-3 rounded-xl bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                          />
                          <button
                            type="button"
                            onClick={handleFydoImport}
                            disabled={isImporting}
                            className="h-9 px-3.5 rounded-xl bg-[#D8FF48] text-black font-bold text-xs hover:bg-[#C8EE38] transition-colors shrink-0 disabled:opacity-50"
                          >
                            {isImporting ? 'Parsing...' : 'Auto-Fill'}
                          </button>
                        </div>
                        {importNotice && (
                          <p className="text-[11px] text-[#D8FF48] font-medium">{importNotice}</p>
                        )}
                      </div>

                      {/* Manual Form */}
                      <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="sm:col-span-2">
                            <label className="text-xs text-white/70 block mb-1">Event Title *</label>
                            <input
                              type="text"
                              required
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              placeholder="e.g. AMOUR – Yash Raj Films Live Tribute"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Artist or Host</label>
                            <input
                              type="text"
                              value={artistOrHost}
                              onChange={(e) => setArtistOrHost(e.target.value)}
                              placeholder="e.g. Amour String Ensemble"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Badge Tag (Optional)</label>
                            <input
                              type="text"
                              value={badge}
                              onChange={(e) => setBadge(e.target.value)}
                              placeholder="e.g. Live Music"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Venue / Hall *</label>
                            <input
                              type="text"
                              required
                              value={venue}
                              onChange={(e) => setVenue(e.target.value)}
                              placeholder="e.g. Grove Hall, Kesari Studio"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">City *</label>
                            <input
                              type="text"
                              required
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="e.g. Bangalore"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Date (shown on card) *</label>
                            <input
                              type="text"
                              required
                              value={dateLabel}
                              onChange={(e) => setDateLabel(e.target.value)}
                              placeholder="e.g. Sun 20 Dec"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Start Time *</label>
                            <input
                              type="text"
                              required
                              value={timeLabel}
                              onChange={(e) => setTimeLabel(e.target.value)}
                              placeholder="e.g. 17:00 or 5:00 PM"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Base Ticket Price (₹) *</label>
                            <input
                              type="number"
                              required
                              min={0}
                              value={basePrice}
                              onChange={(e) => setBasePrice(e.target.value)}
                              placeholder="e.g. 349"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-white/80 block mb-1">Total Seats / Capacity *</label>
                            <input
                              type="number"
                              required
                              min={10}
                              value={capacity}
                              onChange={(e) => setCapacity(e.target.value)}
                              placeholder="e.g. 100"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-white/80 block mb-1">
                              Poster Image URL
                            </label>
                            <input
                              type="text"
                              value={imageUrl}
                              onChange={(e) => setImageUrl(e.target.value)}
                              placeholder="https://... or /assets/events/ev_rock.jpg"
                              className="w-full h-11 px-3.5 rounded-xl bg-black/30 border border-white/15 text-white text-sm focus:outline-none focus:border-[#D8FF48]"
                            />
                          </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-white/10">
                      <span className="text-xs text-white/75 font-mono">
                        Min Fee: <strong className="text-white">{formatCurrencyINR(artist.costPerEvent || 0)}</strong>
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArtistId(artist.id);
                            setArtistDraft({
                              name: artist.name || '',
                              genre: artist.genre || '',
                              city: artist.city || '',
                              basedCity: (artist as any).basedCity || '',
                              costPerEvent: Number(artist.costPerEvent) || 0,
                              videoUrl: artist.videoUrl || '',
                              channel: artist.channel || '',
                              instagram: (artist as any).instagram || '',
                              previousEvents: artist.previousEvents || '',
                              achievements: artist.achievements || '',
                            });
                          }}
                          className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex-1 sm:flex-none"
                        >
                          Edit
                        </button>
                        {onReviewArtist && !isApproved && (
                          <button
                            type="button"
                            onClick={() => onReviewArtist(artist.id, 'approved')}
                            className="h-10 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 text-xs font-semibold flex-1 sm:flex-none"
                          >
                            Approve
                          </button>
                        )}
                        {onReviewArtist && isApproved && (
                          <button
                            type="button"
                            onClick={() => onReviewArtist(artist.id, 'rejected')}
                            className="h-10 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 text-xs font-semibold flex-1 sm:flex-none"
                          >
                            Hide
                          </button>
                        )}
                        {onDeleteArtist && (
                          <button
                            type="button"
                            onClick={() => onDeleteArtist(artist.id)}
                            aria-label={`Delete ${artist.name}`}
                            className="w-10 h-10 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'cafe' && <CafeAdminTab />}

      {activeTab === 'food_orders' && (
        <FoodOrdersAdminTab
          initialOrders={cafeOrders}
          onOrdersChange={onCafeOrdersChange}
        />
      )}

      {activeTab === 'qr' && <QrStudioTab />}

      {activeTab === 'ticket_analytics' && <TicketAnalyticsAdminTab events={events} />}

      {/* TAB 2: UPI Orders & Verification */}
      {activeTab === 'orders' && (() => {
        const nowMs = Date.now();
        const expiredPasses = passes.filter((p) => isPassExpired(p, events, nowMs));
        const activePasses = passes.filter((p) => !isPassExpired(p, events, nowMs));
        const visiblePasses =
          ordersFilter === 'expired'
            ? expiredPasses
            : ordersFilter === 'all'
              ? passes
              : activePasses;

        return (
        <section aria-label="Customer Orders" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
            <div>
              <h3 className="text-base font-semibold text-white">UPI Orders &amp; Gate Passes</h3>
              <p className="text-xs text-white/60">
                Tickets &amp; minted passes auto-expire 1 day after the event ends.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => setOrdersFilter('active')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    ordersFilter === 'active'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Active ({activePasses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersFilter('expired')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    ordersFilter === 'expired'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Expired ({expiredPasses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersFilter('all')}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    ordersFilter === 'all'
                      ? 'bg-[#D8FF48] text-[#07070A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  All ({passes.length})
                </button>
              </div>
              {onClearOrders && expiredPasses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete all ${expiredPasses.length} expired ticket order(s)?`)) {
                      void onClearOrders('expired', false);
                    }
                  }}
                  className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white/85 whitespace-nowrap"
                >
                  Clear Expired
                </button>
              )}
              {onClearOrders && passes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Clear ALL ${passes.length} ticket order(s) and reset sold ticket counts to 0?`)) {
                      void onClearOrders('all', true);
                    }
                  }}
                  className="h-9 px-3.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-300 whitespace-nowrap"
                >
                  Clear All Tickets
                </button>
              )}
            </div>
          </div>

          {visiblePasses.length === 0 ? (
            <div className="surface-charcoal rounded-[26px] p-8 text-center text-white/60 text-xs">
              {ordersFilter === 'expired'
                ? 'No expired tickets.'
                : ordersFilter === 'active'
                  ? 'No active tickets right now.'
                  : 'No orders logged yet. Guest ticket purchases will show up here.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {visiblePasses.map((p) => {
                const expired = isPassExpired(p, events, nowMs);
                return (
                <div
                  key={p.id}
                  className={`surface-charcoal rounded-[22px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                    expired ? 'border-white/5 opacity-70' : 'border-white/10'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-dot text-lg text-white">{p.passCode}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          expired
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                            : p.status === 'pending_review'
                              ? 'bg-[#D8FF48]/15 text-[#D8FF48]'
                              : p.status === 'rejected' || p.status === 'abandoned'
                                ? 'bg-rose-500/15 text-rose-300'
                                : p.status === 'awaiting_payment'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : p.checkedIn || p.status === 'confirmed'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {expired
                          ? 'Expired'
                          : p.status === 'pending_review'
                            ? 'Awaiting UTR Review'
                            : p.status === 'rejected'
                              ? 'Rejected'
                              : p.status === 'abandoned'
                                ? 'Abandoned'
                                : p.status === 'awaiting_payment'
                                  ? 'Awaiting Payment'
                                  : p.checkedIn
                                    ? 'Checked In'
                                    : 'Confirmed'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-white">{p.eventTitle}</p>
                    <p className="text-[11px] text-white/60">
                      {[
                        `${p.quantity}× ${p.tier}`,
                        formatCurrencyINR(p.totalPaid),
                        p.dateLabel,
                        p.customerName,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {p.utr && (
                      <p className="text-[11px] text-[#D8FF48] font-mono">
                        UTR: <span className="select-all">{p.utr}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!expired && p.status === 'pending_review' && onReviewOrder && (
                      <>
                        <button
                          type="button"
                          onClick={() => onReviewOrder(p.id, 'confirmed')}
                          className="h-9 px-3.5 rounded-full bg-[#D8FF48] text-black text-xs font-bold hover:bg-[#C8EE38] transition-colors"
                        >
                          Confirm &amp; Mint
                        </button>
                        <button
                          type="button"
                          onClick={() => onReviewOrder(p.id, 'rejected')}
                          className="h-9 px-3 rounded-full bg-white/10 text-rose-300 text-xs font-semibold hover:bg-rose-500/20 transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {onDeleteOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete ticket order ${p.passCode}?`)) {
                            void onDeleteOrder(p.id);
                          }
                        }}
                        aria-label={`Delete order ${p.passCode}`}
                        className="w-9 h-9 rounded-full bg-white/5 hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </section>
        );
      })()}

      {/* TAB 3: Enquiries & Service Bookings */}
      {activeTab === 'enquiries' && (() => {
        const nowMs = Date.now();
        const expiredEnquiries = enquiries.filter((eq) => isRecordExpired(eq, events, nowMs));
        const activeEnquiries = enquiries.filter((eq) => !isRecordExpired(eq, events, nowMs));
        const expiredBookings = bookings.filter((b) => isRecordExpired(b as any, events, nowMs));
        const activeBookings = bookings.filter((b) => !isRecordExpired(b as any, events, nowMs));
        const totalExpiredCount = expiredEnquiries.length + expiredBookings.length;
        const totalActiveCount = activeEnquiries.length + activeBookings.length;

        const filteredEnquiries =
          enquiryFilter === 'expired'
            ? expiredEnquiries
            : activeEnquiries.filter((eq) => {
                if (enquiryFilter === 'bookings') return false;
                if (enquiryFilter === 'corporate') {
                  return eq.type === 'corporate_callback' || /corporate/i.test(String(eq.title || ''));
                }
                if (enquiryFilter === 'space') {
                  return eq.type === 'space' || /space|venue|hall/i.test(String(eq.title || ''));
                }
                if (enquiryFilter === 'gifts') {
                  return eq.type === 'gift' || eq.type === 'hamper' || /gift|hamper/i.test(String(eq.title || ''));
                }
                return true;
              });
        const filteredBookings =
          enquiryFilter === 'expired'
            ? expiredBookings
            : enquiryFilter === 'all' || enquiryFilter === 'bookings'
              ? activeBookings
              : [];

        return (
          <section aria-label="Bookings and Enquiries" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Bookings &amp; Inquiries ({totalActiveCount} active)
                </h3>
                <p className="text-xs text-white/50">
                  Corporate callbacks, space queries, gifts &amp; bookings auto-expire 1 day after their event date.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onClearEnquiries && totalExpiredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete all ${totalExpiredCount} expired enquiry/booking record(s)?`)) {
                        void onClearEnquiries('expired');
                        if (onClearBookings) void onClearBookings('expired');
                      }
                    }}
                    className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white/85 whitespace-nowrap"
                  >
                    Clear Expired ({totalExpiredCount})
                  </button>
                )}
                {onClearEnquiries && enquiries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Remove ALL ${enquiries.length} enquiry record(s)?`)) {
                        void onClearEnquiries('all');
                      }
                    }}
                    className="h-8 px-3 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] font-semibold text-rose-300 whitespace-nowrap"
                  >
                    Clear All Enquiries
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1">
              {[
                { id: 'all', label: `Active (${totalActiveCount})` },
                { id: 'corporate', label: 'Corporate' },
                { id: 'space', label: 'Space Rental' },
                { id: 'gifts', label: 'Gifts' },
                { id: 'bookings', label: `Service (${activeBookings.length})` },
                { id: 'expired', label: `Expired (${totalExpiredCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setEnquiryFilter(f.id as typeof enquiryFilter)}
                  className={`h-8 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors ${
                    enquiryFilter === f.id
                      ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                      : 'bg-white/5 text-white/65 border-white/10 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredEnquiries.length === 0 && filteredBookings.length === 0 ? (
              <div className="surface-charcoal rounded-[26px] p-8 text-center text-white/55 text-xs border border-white/10">
                {enquiryFilter === 'expired'
                  ? 'No expired enquiries or bookings.'
                  : 'No enquiries or bookings match this filter yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredEnquiries.map((eq) => {
                  const isExpired = isRecordExpired(eq, events, nowMs);
                  const displayName = eq.customerName || eq.name || eq.title || 'Studio Enquiry';
                  const displayPhone = (eq.customerPhone || eq.phone || '').trim();
                  const displayEmail = (eq.customerEmail || eq.email || '').trim();
                  const cleanDigits = displayPhone.replace(/\D/g, '').slice(-10);
                  const displayDetail = [eq.detail, eq.message, eq.notes].filter(Boolean).join(' · ');
                  const isCallback =
                    eq.type === 'corporate_callback' || /corporate/i.test(String(eq.title || ''));
                  const typeLabel =
                    eq.type === 'corporate_callback'
                      ? 'Corporate Callback'
                      : eq.type === 'space'
                        ? 'Space Rental Enquiry'
                        : eq.type || 'Event Enquiry';
                  const metaTags = [
                    eq.eventType,
                    eq.preferredDate,
                    eq.guestCount ? `${eq.guestCount} guests` : '',
                    eq.budget,
                    eq.companyOrOccasion,
                    eq.quantityTier,
                    eq.brandingStyle,
                  ].filter(Boolean);

                  return (
                    <div
                      key={eq.id}
                      className={`surface-charcoal rounded-[22px] p-4 flex flex-col justify-between gap-3 border ${
                        isExpired
                          ? 'border-white/5 opacity-70'
                          : isCallback
                            ? 'border-[#D8FF48]/45 bg-[#11140A]'
                            : 'border-white/12'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] uppercase font-bold text-[#D8FF48] tracking-wider">
                              {typeLabel}
                            </span>
                            {isExpired && (
                              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/25">
                                Expired
                              </span>
                            )}
                          </div>
                          {eq.createdAt && (
                            <span className="text-[10px] text-white/40 whitespace-nowrap">
                              {new Date(eq.createdAt).toLocaleString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>

                        {/* Recurring Event Toggle */}
                        <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-white">Recurring Event</p>
                              <p className="text-[10.5px] text-white/45">
                                Stays live/upcoming automatically without moving to Past Events.
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isRecurring}
                              onClick={() => setIsRecurring((v) => !v)}
                              className={`relative w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${isRecurring ? 'bg-[#D8FF48]' : 'bg-white/15'
                                }`}
                            >
                              <span
                                className={`block w-5 h-5 rounded-full transition-transform ${isRecurring ? 'translate-x-5 bg-[#07070A]' : 'translate-x-0 bg-white'
                                  }`}
                              />
                            </button>
                          </div>
                          {isRecurring && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {['Every Friday', 'Every Saturday', 'Every Sunday', 'Every Weekend', 'Weekly', 'Monthly'].map(
                                (rule) => (
                                  <button
                                    key={rule}
                                    type="button"
                                    onClick={() => setRecurrenceRule(rule)}
                                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border transition-colors ${recurrenceRule === rule
                                      ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                      : 'bg-white/5 text-white/70 border-white/10 hover:text-white'
                                      }`}
                                  >
                                    {rule}
                                  </button>
                                ),
                              )}
                            </div>
                          )}
                        </div>

                        {/* Optional Multiple Shows Builder */}
                        <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-white">
                                Multiple Shows (Optional)
                              </p>
                              <p className="text-[10.5px] text-white/45">
                                Event only becomes Past after its latest show ends.
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const targetDate = dateLabel.trim() || 'Sat 9 Jan';
                                  const presetSlots = [
                                    { timeLabel: '10:00', endTime: '12:00' },
                                    { timeLabel: '12:00', endTime: '14:00' },
                                    { timeLabel: '14:00', endTime: '16:00' },
                                    { timeLabel: '16:00', endTime: '18:00' },
                                  ];
                                  setShows((prev) => [
                                    ...prev,
                                    ...presetSlots.map((sl, i) => ({
                                      id: `show-${Date.now()}-${i}`,
                                      dateLabel: targetDate,
                                      timeLabel: sl.timeLabel,
                                      endTime: sl.endTime,
                                    })),
                                  ]);
                                }}
                                className="h-10 px-3.5 rounded-xl bg-[#D8FF48]/15 hover:bg-[#D8FF48]/25 border border-[#D8FF48]/35 text-xs font-semibold text-[#D8FF48]"
                              >
                                +4 Slots
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setShows((prev) => [
                                    ...prev,
                                    {
                                      id: `show-${Date.now()}`,
                                      dateLabel: dateLabel.trim() || '',
                                      timeLabel: '19:00',
                                      endTime: '',
                                    },
                                  ])
                                }
                                className="h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Slot</span>
                              </button>
                            </div>
                          </div>
                          {shows.map((s, idx) => (
                            <div
                              key={s.id}
                              className="rounded-xl bg-black/45 border border-white/10 p-3 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-white/80">
                                  Show #{idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setShows((prev) => prev.filter((_, i) => i !== idx))}
                                  className="h-8 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label className="block text-[11px] font-medium text-white/65 mb-1">
                                    Show Date
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. Sun 21 Dec"
                                    value={s.dateLabel}
                                    onChange={(e) =>
                                      setShows((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, dateLabel: e.target.value } : row)),
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D8FF48]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-white/65 mb-1">
                                    Start Time
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. 19:00"
                                    value={s.timeLabel}
                                    onChange={(e) =>
                                      setShows((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, timeLabel: e.target.value } : row)),
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#D8FF48]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-white/65 mb-1">
                                    End Time (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. 22:00"
                                    value={s.endTime || ''}
                                    onChange={(e) =>
                                      setShows((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, endTime: e.target.value } : row)),
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#D8FF48]"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Optional Multiple Ticket Tiers Builder */}
                        <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <p className="text-sm font-semibold text-white">
                                Ticket Tiers (Optional)
                              </p>
                              <p className="text-xs text-white/55">
                                Add bundles like Solo (1 seat), Duo (2 seats), Squad (4 seats).
                              </p>
                            </div>
                            <div className="flex items-center gap-3 flex-wrap">
                              <label className="inline-flex items-center gap-2 text-xs font-medium text-white/80 cursor-pointer h-10 px-3 rounded-xl bg-white/5 border border-white/10">
                                <input
                                  type="checkbox"
                                  checked={allInPricing}
                                  onChange={(e) => setAllInPricing(e.target.checked)}
                                  className="accent-[#D8FF48] w-4 h-4"
                                />
                                <span>All-in (no extra fee)</span>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setTiers((prev) => [
                                    ...prev,
                                    { id: `tier-${Date.now()}`, name: '', price: Number(basePrice) || 499, seatsPerUnit: 1, allIn: allInPricing, perks: '' },
                                  ])
                                }
                                className="h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Tier</span>
                              </button>
                            </div>
                          </div>
                          {tiers.map((t, idx) => (
                            <div
                              key={t.id}
                              className="rounded-xl bg-black/45 border border-white/10 p-3 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-white/80">
                                  Tier #{idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                                  className="h-8 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="block text-[11px] font-medium text-white/65 mb-1">
                                    Tier Name
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. Duo Pass (For Two)"
                                    value={t.name}
                                    onChange={(e) =>
                                      setTiers((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D8FF48]"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="block text-[11px] font-medium text-white/65 mb-1">
                                      Price (₹ INR)
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      placeholder="599"
                                      value={t.price}
                                      onChange={(e) =>
                                        setTiers((prev) =>
                                          prev.map((row, i) =>
                                            i === idx ? { ...row, price: Number(e.target.value) || 0 } : row,
                                          ),
                                        )
                                      }
                                      className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#D8FF48]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-medium text-white/65 mb-1">
                                      Seats Included
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      max="20"
                                      placeholder="1"
                                      value={t.seatsPerUnit ?? 1}
                                      onChange={(e) =>
                                        setTiers((prev) =>
                                          prev.map((row, i) =>
                                            i === idx ? { ...row, seatsPerUnit: Math.max(1, Number(e.target.value) || 1) } : row,
                                          ),
                                        )
                                      }
                                      className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#D8FF48]"
                                    />
                                  </div>
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-medium text-white/65 mb-1">
                                    Short Description / Perks (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. 2 entries · Best value · All-in"
                                    value={t.perks || ''}
                                    onChange={(e) =>
                                      setTiers((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, perks: e.target.value } : row)),
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D8FF48]"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                          {onDeleteEnquiry && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Remove enquiry "${eq.title || displayName}"?`)) {
                                  void onDeleteEnquiry(eq.id);
                                }
                              }}
                              aria-label={`Remove enquiry ${eq.title || displayName}`}
                              className="w-8 h-8 rounded-full bg-white/5 hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                {filteredBookings.map((b) => {
                  const isExpired = isRecordExpired(b as any, events, nowMs);
                  return (
                  <div
                    key={b.id}
                    className={`surface-charcoal rounded-[22px] p-4 flex flex-col justify-between gap-3 border ${
                      isExpired ? 'border-white/5 opacity-70' : 'border-white/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase font-bold text-[#D8FF48] tracking-wider block">
                          {b.kind} Booking
                        </span>
                        {isExpired && (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/25">
                            Expired
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-white">{b.title}</h4>
                      <p className="text-xs text-white/65">{b.detail}</p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-white/45">
                        #{b.bookingCode} · {formatCurrencyINR(b.totalPaid)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            isExpired
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              : b.status === 'confirmed'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : b.status === 'rejected'
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {isExpired
                            ? 'Expired'
                            : b.status === 'confirmed'
                              ? 'Confirmed'
                              : b.status === 'rejected'
                                ? 'Rejected'
                                : b.status === 'awaiting_payment'
                                  ? 'Awaiting Payment'
                                  : 'Pending Review'}
                        </span>
                        {onDeleteBooking && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remove booking #${b.bookingCode}?`)) {
                                void onDeleteBooking(b.id);
                              }
                            }}
                            aria-label={`Remove booking ${b.bookingCode}`}
                            className="w-8 h-8 rounded-full bg-white/5 hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {/* TAB 4: Studio Settings & MongoDB Atlas Status */}
      {activeTab === 'settings' && (
        <section aria-label="Studio Settings" className="space-y-4">
          {/* MongoDB Atlas Status Card */}
          <div className="surface-indigo rounded-[28px] p-5 space-y-3 border border-white/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-[#D8FF48]" />
                <h4 className="text-sm font-bold text-white">Database &amp; Storage Engine</h4>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  dbHealth.connected
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-[#D8FF48]/20 text-[#D8FF48]'
                }`}
              >
                {dbHealth.connected ? 'Atlas Connected' : 'Local Persistence Engine'}
              </span>
            </div>

            <p className="text-xs text-white/75 leading-relaxed">
              Your studio is currently running on the{' '}
              <strong className="text-white">{dbHealth.engine}</strong> ({dbHealth.database}).
              Data persists across all sessions.
            </p>

            <div className="rounded-2xl bg-black/40 border border-white/10 p-3 text-xs text-white/70 space-y-1">
              <span className="font-semibold text-white block">
                Connect your MongoDB Atlas Free Tier Cluster:
              </span>
              <p className="text-[11px] text-white/60">
                1. Open your project <code className="text-[#D8FF48]">.env</code> file (or hosting environment variables)
              </p>
              <p className="text-[11px] text-white/60">
                2. Set{' '}
                <code className="text-[#D8FF48]">
                  MONGODB_URI="mongodb+srv://username:password@cluster0.mongodb.net/?retryWrites=true&amp;w=majority"
                </code>
              </p>
              <p className="text-[11px] text-white/60">
                3. The server automatically connects and syncs records seamlessly!
              </p>
            </div>
          </div>

          {/* Studio Contact & UPI Settings Form */}
          <form
            onSubmit={handleSaveSettings}
            className="surface-charcoal rounded-[28px] p-5 sm:p-6 space-y-4"
          >
            <h4 className="text-base font-semibold text-white">Studio Contact &amp; UPI Setup</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-white/70 block mb-1">Official UPI ID:</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              <div>
                <label className="text-xs text-white/70 block mb-1">UPI Payee Name:</label>
                <input
                  type="text"
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              <div>
                <label className="text-xs text-white/70 block mb-1">Official Phone:</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              <div>
                <label className="text-xs text-white/70 block mb-1">Official Email:</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-white/70 block mb-1">Studio Address:</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs focus:outline-none focus:border-[#D8FF48]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-white/70 block mb-1">
                  Check-In Google Apps Script Webhook URL (same sheet as qr-checkin):
                </label>
                <input
                  type="url"
                  value={checkinWebhookUrl}
                  onChange={(e) => setCheckinWebhookUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec (or set GOOGLE_SHEET_WEBHOOK_URL in Hostinger)"
                  className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#D8FF48]"
                />
              </div>
            </div>

            {settingsError && (
              <p className="text-xs text-rose-300 font-semibold">{settingsError}</p>
            )}
            {settingsSaved && (
              <p className="text-xs text-[#D8FF48] font-semibold">Settings saved successfully!</p>
            )}

            <button
              type="submit"
              className="h-11 px-6 rounded-full bg-white text-black text-xs font-bold hover:bg-white/90 transition-colors"
            >
              Save Studio Settings
            </button>
          </form>
        </section>
      )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Ticket Buyers Modal (opened by clicking sold tickets count) */}
      {buyersModalEvent && (() => {
        const eventBuyers = passes.filter((p) => p.eventId === buyersModalEvent.id);
        const totalTickets = eventBuyers.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
        const totalCollected = eventBuyers.reduce((sum, p) => sum + (Number(p.totalPaid) || 0), 0);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ticket buyers for ${buyersModalEvent.title}`}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
          >
            <div className="surface-charcoal w-full sm:max-w-[600px] rounded-t-[30px] sm:rounded-[30px] p-5 sm:p-6 space-y-4 max-h-[88vh] overflow-y-auto border border-white/10 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#D8FF48]">
                    Ticket Buyers
                  </span>
                  <h3 className="text-lg font-semibold text-white truncate mt-0.5">
                    {buyersModalEvent.title}
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5 tabular-nums">
                    {eventBuyers.length} {eventBuyers.length === 1 ? 'person' : 'people'} · {totalTickets} tickets · {formatCurrencyINR(totalCollected)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBuyersModalEvent(null)}
                  aria-label="Close ticket buyers dialog"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {eventBuyers.length === 0 ? (
                <div className="rounded-2xl bg-black/35 border border-white/10 p-8 text-center text-xs text-white/50">
                  No ticket orders recorded yet for this event.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {eventBuyers.map((buyer) => (
                    <div
                      key={buyer.id}
                      className="rounded-2xl bg-black/40 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">
                            {buyer.customerName || 'Studio Patron'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8FF48]/15 text-[#D8FF48] border border-[#D8FF48]/30">
                            {buyer.quantity} {buyer.quantity === 1 ? 'ticket' : 'tickets'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              buyer.status === 'confirmed'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : buyer.status === 'rejected'
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {buyer.status === 'confirmed'
                              ? 'Confirmed'
                              : buyer.status === 'rejected'
                                ? 'Rejected'
                                : 'Pending'}
                          </span>
                        </div>
                        <div className="text-xs text-white/60 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          {buyer.customerPhone ? (
                            <a
                              href={`tel:${buyer.customerPhone}`}
                              className="font-mono hover:text-white underline decoration-white/20"
                            >
                              {buyer.customerPhone}
                            </a>
                          ) : (
                            <span className="text-white/40">No phone</span>
                          )}
                        </div>

                        {/* Gradient Theme selector */}
                        <div>
                          <label className="text-xs text-white/70 block mb-1.5">Atmosphere Theme</label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {GRADIENT_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setTheme(opt.id)}
                                className={`h-9 rounded-xl border text-xs font-medium flex items-center justify-center transition-all ${theme === opt.id
                                  ? 'border-white bg-white/20 text-white'
                                  : 'border-white/10 bg-black/25 text-white/60 hover:text-white'
                                  }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {formError && <p className="text-xs text-rose-300 font-medium">{formError}</p>}

                        <button
                          type="submit"
                          className="w-full h-12 rounded-2xl bg-[#D8FF48] text-[#07070A] font-bold text-sm hover:bg-[#C8EE38] transition-colors"
                        >
                          {editingEventId ? 'Save Event Changes' : 'Publish Live Drop'}
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
              );
};
