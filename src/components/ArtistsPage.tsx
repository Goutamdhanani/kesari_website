import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useVisibleViewport } from '../utils/useVisibleViewport';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Mic2,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { KESARI_CONTACT, formatCurrencyINR } from '../utils/studioLogic';

export interface StudioArtist {
  id: string;
  name: string;
  genre: string;
  city: string;
  basedCity?: string;
  photoUrl?: string;
  videoUrl?: string;
  instagram?: string;
  channel?: string;
  previousEvents?: string;
  achievements?: string;
  costPerEvent: number;
  openMic: boolean;
  singerWithGuitarist?: boolean;
  languages?: string[];
  performanceFormats?: string[];
  housePartyRate?: number;
  regularEventRate?: number;
  stagePerformanceRate?: number;
  extraDetails?: string;
  status?: 'pending' | 'approved' | 'rejected' | string;
  createdAt?: string;
}

const PERFORMANCE_FORMATS = [
  'Open Mic',
  'House Parties',
  'Pubs & Restaurants',
  'Stage Performances',
] as const;

const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Kannada',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Punjabi',
  'Marathi',
  'Bengali',
] as const;

interface ArtistsPageProps {
  artists: StudioArtist[];
  loading?: boolean;
  initialMode?: 'directory' | 'register';
  onArtistAdded: (artist: StudioArtist) => void;
  onBack: () => void;
}

const FILTER_CATEGORIES = [
  { id: 'All', label: 'All Artists' },
  { id: 'Vocalists', label: 'Vocalists', match: ['Singer / Vocalist', 'Singer', 'Vocalist'] },
  { id: 'Bands', label: 'Bands', match: ['Live Band', 'Band'] },
  { id: 'DJs', label: 'DJs', match: ['DJ / Electronic', 'DJ / Electronic Producer', 'DJ'] },
  { id: 'Stand-up', label: 'Stand-up', match: ['Stand-up Comedian', 'Stand-up', 'Comedy'] },
  {
    id: 'Instrumental',
    label: 'Instrumental',
    match: ['Instrumentalist', 'Instrumentalist (Guitar / Violin / Flute / Percussion)'],
  },
  { id: 'Poet', label: 'Poets & Writers', match: ['Poet / Spoken Word', 'Poet'] },
];

const GENRE_OPTIONS = [
  'Singer / Vocalist',
  'Live Band',
  'Stand-up Comedian',
  'DJ / Electronic Producer',
  'Instrumentalist (Guitar / Violin / Flute / Percussion)',
  'Poet / Spoken Word',
  'Rapper / Hip-Hop Artist',
  'Folk & Classical Fusion',
];

export function getArtistDisplayName(_artistOrName?: StudioArtist | string): string {
  return 'Kesari Artist';
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isGoogleDriveUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'drive.google.com' || host === 'drive.usercontent.google.com';
  } catch {
    return false;
  }
}

function getEmbedVideoUrl(url?: string): string | null {
  if (!isSafeHttpUrl(url)) return null;
  try {
    if (url!.includes('drive.google.com')) {
      const fileMatch = url!.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch?.[1]) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
      const idParam = new URL(url!.trim()).searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
        return `https://drive.google.com/file/d/${idParam}/preview`;
      }
    } else if (url!.includes('youtube.com/watch')) {
      const m = url!.match(/[?&]v=([^&]+)/);
      if (m?.[1]) return `https://www.youtube.com/embed/${m[1]}?autoplay=1`;
    } else if (url!.includes('youtu.be/')) {
      const m = url!.match(/youtu\.be\/([^?]+)/);
      if (m?.[1]) return `https://www.youtube.com/embed/${m[1]}?autoplay=1`;
    }
  } catch { }
  return null;
}

function validateIndianPhone(raw: string): string | null {
  if (!raw) return null;
  const cleaned = String(raw).replace(/\D/g, '');
  let digits = cleaned;
  if (cleaned.startsWith('91') && cleaned.length === 12) digits = cleaned.slice(2);
  else if (cleaned.startsWith('0') && cleaned.length === 11) digits = cleaned.slice(1);
  if (digits.length >= 10 && digits.length <= 15) return digits.slice(-10);
  return null;
}

const LOCAL_DEMO_ARTIST: StudioArtist = {
  id: 'demo-artist-local',
  name: 'Aarav Mehta',
  genre: 'Singer / Vocalist',
  city: 'Bangalore',
  photoUrl: '/assets/concert_crowd.jpg',
  instagram: '@aaravmehtamusic',
  previousEvents:
    'Performed at Kesari Studio Unplugged, Indiranagar Social, and 25+ intimate acoustic & corporate showcases across Bangalore.',
  achievements: 'Indie Acoustic & Bollywood Unplugged · 90-min live setlist',
  costPerEvent: 12000,
  openMic: true,
  languages: ['English', 'Hindi', 'Kannada'],
  performanceFormats: ['Open Mic', 'House Parties', 'Pubs & Restaurants', 'Stage Performances'],
  housePartyRate: 10000,
  regularEventRate: 12000,
  stagePerformanceRate: 25000,
};

export const ArtistsPage: React.FC<ArtistsPageProps> = ({
  artists,
  loading = false,
  initialMode = 'directory',
  onArtistAdded,
  onBack,
}) => {
  const [mode, setMode] = useState<'directory' | 'register'>(initialMode);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<string>('All');

  // Directory filters & modals
  const [singerWithGuitaristFilter, setSingerWithGuitaristFilter] = useState(false);
  const [activeVideoArtist, setActiveVideoArtist] = useState<StudioArtist | null>(null);
  const [enquiryArtist, setEnquiryArtist] = useState<StudioArtist | null>(null);
  const { viewportStyle, maxSheetHeightStyle } = useVisibleViewport();
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquiryRefCode, setEnquiryRefCode] = useState('');
  const [enquiryData, setEnquiryData] = useState({
    name: '',
    phone: '',
    email: '',
    date: '',
    eventType: 'Concert / Live Gig',
    venue: '',
    notes: '',
  });
  const [enquiryErrors, setEnquiryErrors] = useState<Record<string, string>>({});

  // Register form state
  const [formData, setFormData] = useState({
    name: '',
    genre: 'Singer / Vocalist',
    phone: '',
    email: '',
    city: 'Bangalore',
    basedCity: '',
    languages: ['English', 'Hindi'] as string[],
    otherLanguage: '',
    performanceFormats: ['Open Mic', 'House Parties', 'Pubs & Restaurants', 'Stage Performances'] as string[],
    photoUrl: '',
    videoUrl: '',
    instagram: '',
    channel: '',
    previousEvents: '',
    achievements: '',
    costPerEvent: '',
    singerWithGuitarist: false,
    extraDetails: '',
    consent: false,
    b_website: '',
  });
  const [previewUrl, setPreviewUrl] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedArtist, setSubmittedArtist] = useState<StudioArtist | null>(null);
  const [generalError, setGeneralError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const displayRoster = useMemo(
    () => (artists.length > 0 ? artists : [LOCAL_DEMO_ARTIST]),
    [artists],
  );

  const filteredArtists = useMemo(() => {
    return displayRoster.filter((artist) => {
      if (activeFilter !== 'All') {
        const cat = FILTER_CATEGORIES.find((c) => c.id === activeFilter);
        if (cat?.match) {
          const matched = cat.match.some((m) =>
            artist.genre?.toLowerCase().includes(m.toLowerCase()),
          );
          if (!matched) return false;
        }
      }
      if (selectedFormat !== 'All') {
        const formats = Array.isArray(artist.performanceFormats) && artist.performanceFormats.length > 0
          ? artist.performanceFormats
          : artist.openMic
            ? ['Open Mic']
            : [];
        if (!formats.includes(selectedFormat)) return false;
      }
      if (singerWithGuitaristFilter && !artist.singerWithGuitarist) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          artist.name?.toLowerCase().includes(q) ||
          artist.genre?.toLowerCase().includes(q) ||
          artist.city?.toLowerCase().includes(q) ||
          (artist.basedCity || '').toLowerCase().includes(q) ||
          (artist.singerWithGuitarist ? 'singer with guitarist acoustic guitar'.includes(q) || q.includes('guitar') : false) ||
          (artist.languages || []).some((l) => l.toLowerCase().includes(q)) ||
          (artist.performanceFormats || []).some((f) => f.toLowerCase().includes(q)) ||
          (artist.previousEvents || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [displayRoster, activeFilter, selectedFormat, singerWithGuitaristFilter, searchQuery]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setFormErrors((prev) => ({
        ...prev,
        photo: 'Photo exceeds 8MB limit. Please choose a smaller image.',
      }));
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        photo: 'Please upload a valid JPEG, PNG, WebP, or GIF image (no SVG).',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPreviewUrl(rawDataUrl);
          setFormData((prev) => ({ ...prev, photoUrl: rawDataUrl }));
          setFormErrors((prev) => {
            const copy = { ...prev };
            delete copy.photo;
            return copy;
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setPreviewUrl(compressed);
        setFormData((prev) => ({ ...prev, photoUrl: compressed }));
        setFormErrors((prev) => {
          const copy = { ...prev };
          delete copy.photo;
          return copy;
        });
      };
      img.onerror = () => {
        setFormErrors((prev) => ({
          ...prev,
          photo: 'Could not read that image file. Try another photo.',
        }));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

      const handleRegisterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.b_website.trim()) return;

        const errs: Record<string, string> = {};
        if (!formData.photoUrl.trim()) {
          errs.photo = 'Artist photo is compulsory. Please upload a clear photo.';
        }
        if (formData.name.trim().length < 2) errs.name = 'Stage or full name is required (min 2 chars).';
        if (!validateIndianPhone(formData.phone)) {
          errs.phone = 'Enter a valid 10-digit Indian mobile number.';
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
          errs.email = 'Enter a valid email address.';
        }
        const resolvedCity = formData.city.trim();
        if (!resolvedCity) {
          errs.city = 'Enter your current city.';
        }
        const extraLangs = formData.otherLanguage
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const allLanguages = Array.from(new Set([...formData.languages, ...extraLangs]));
        if (allLanguages.length === 0) {
          errs.languages = 'Select or enter at least one performance language.';
        }
        if (formData.performanceFormats.length === 0) {
          errs.performanceFormats = 'Select at least one performance format.';
        }
        if (formData.previousEvents.trim().length < 10) {
          errs.previousEvents = 'Describe past shows or venues (at least 10 characters).';
        }
        const cost = Number(formData.costPerEvent);
        if (!formData.costPerEvent || Number.isNaN(cost) || cost < 0) {
          errs.costPerEvent = 'Enter minimum performance fee in ₹ INR.';
        }
        if (!formData.consent) {
          errs.consent = 'Please agree to Kesari displaying your artist profile.';
        }
        if (!formData.videoUrl.trim()) {
          errs.videoUrl = 'Sample performance Google Drive link is mandatory.';
        } else if (!isGoogleDriveUrl(formData.videoUrl)) {
          errs.videoUrl = 'Only Google Drive links (https://drive.google.com/...) are allowed. Other format not allowed.';
        }
        if (formData.channel.trim()) {
          try {
            const u = new URL(formData.channel.trim());
            if (!['http:', 'https:'].includes(u.protocol)) errs.channel = 'URL must start with https://';
          } catch {
            errs.channel = 'Enter a valid Spotify / YouTube / Website URL.';
          }
        }

        if (Object.keys(errs).length > 0) {
          setFormErrors(errs);
          return;
        }

        setSubmitting(true);
        setGeneralError('');

        const payload = {
          name: formData.name.trim(),
          genre: formData.genre,
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          city: resolvedCity,
          basedCity: formData.basedCity.trim(),
          languages: allLanguages,
          performanceFormats: formData.performanceFormats,
          photoUrl: formData.photoUrl,
          videoUrl: formData.videoUrl.trim(),
          previousEvents: formData.previousEvents.trim(),
          achievements: formData.achievements.trim(),
          costPerEvent: cost,
          openMic: formData.performanceFormats.includes('Open Mic'),
          singerWithGuitarist: formData.singerWithGuitarist,
          extraDetails: formData.extraDetails.trim(),
        };

        try {
          const res = await fetch('/api/artists/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok || data.ok === false) {
            setGeneralError(data.error || 'Failed to register artist.');
            setSubmitting(false);
            return;
          }
          const created: StudioArtist = data.artist;
          if (!created.status || created.status === 'approved') {
            onArtistAdded(created);
          }
          setSubmittedArtist(created);
          try {
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
          } catch { }
        } catch {
          setGeneralError('Could not save your registration right now. Please check your connection and try again.');
        } finally {
          setSubmitting(false);
        }
      };

      const handleEnquirySubmit = async (e: React.FormEvent) => {
          e.preventDefault();
          const normalizedPhone = validateIndianPhone(enquiryData.phone);
          const errs: Record<string, string> = {};
          if (!enquiryData.name.trim()) errs.name = 'Enter your name.';
          if (!normalizedPhone) errs.phone = 'Enter valid 10-digit phone.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiryData.email.trim())) {
            errs.email = 'Enter valid email.';
          }
          if (!enquiryData.date) errs.date = 'Select target date.';
          if (Object.keys(errs).length > 0) {
            setEnquiryErrors(errs);
            return;
          }
          setEnquiryErrors({});
          if (enquiryArtist) {
            setEnquirySubmitting(true);
            try {
              const res = await fetch('/api/enquiries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                keepalive: true,
                body: JSON.stringify({
                  type: 'artist_booking',
                  artistId: enquiryArtist.id,
                  title: `Book Artist: ${getArtistDisplayName(enquiryArtist)} (${enquiryArtist.genre})`,
                  detail: `${enquiryData.eventType} · ${enquiryData.date} · ${enquiryData.venue || 'Bangalore'}`,
                  customerName: enquiryData.name.trim(),
                  customerPhone: normalizedPhone || enquiryData.phone.trim(),
                  customerEmail: enquiryData.email.trim(),
                  eventType: enquiryData.eventType,
                  preferredDate: enquiryData.date,
                }),
              });
              const data = await res.json().catch(() => null);
              if (!res.ok) {
                setEnquiryErrors({ form: data?.error || 'Could not save booking enquiry. Please try WhatsApp below.' });
                return;
              }
              const savedRef = String(data?.enquiry?.bookingCode || data?.enquiry?.id || '');
              setEnquiryRefCode(savedRef);
              setEnquirySubmitted(true);
              return;
            } catch {
              setEnquiryErrors({ form: 'Network error. Please try WhatsApp below.' });
              return;
            } finally {
              setEnquirySubmitting(false);
            }
          }
          setEnquirySubmitted(true);
        };

        const openWhatsAppBooking = () => {
          if (!enquiryArtist) return;
          const displayName = getArtistDisplayName(enquiryArtist);
          const artistSpecs = [
            enquiryArtist.id ? `Artist ID: ${enquiryArtist.id}` : '',
            enquiryArtist.city ? `Base: ${enquiryArtist.basedCity || enquiryArtist.city}` : '',
            enquiryArtist.costPerEvent > 0 ? `Min Fee: ${formatCurrencyINR(enquiryArtist.costPerEvent)}` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          const lines = [
            `Hi Kesari Studio! I would like to enquire about booking *${displayName}* (${enquiryArtist.genre}) for an upcoming event.`,
            artistSpecs ? `• ${artistSpecs}` : '',
            enquiryRefCode ? `• Enquiry Ref: #${enquiryRefCode}` : '',
            `• Date: ${enquiryData.date || 'TBD'}`,
            `• Event Type: ${enquiryData.eventType}`,
            `• Venue / City: ${enquiryData.venue || 'Bangalore'}`,
            `• Name: ${enquiryData.name}`,
            `• Phone: ${enquiryData.phone}`,
          ].filter(Boolean);
          window.open(KESARI_CONTACT.whatsappUrl(lines.join('\n')), '_blank');
        };

        return (
          <div className="space-y-5">
            {/* Header Bar with Back Button + Add Artist CTA */}
            <div className="rounded-[28px] bg-[#0B0B0F] border border-white/10 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (mode === 'register') {
                      setMode('directory');
                      setSubmittedArtist(null);
                    } else {
                      onBack();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white/85 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{mode === 'register' ? 'Back to Artists' : 'Back'}</span>
                </button>

                {mode === 'directory' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedArtist(null);
                      setMode('register');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#07070A] font-semibold text-xs hover:bg-white/90 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add / Register Artist</span>
                  </button>
                )}
              </div>

              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  {mode === 'register' ? 'ARTIST APPLICATION' : 'BOOK AN ARTIST · KESARI TALENT ROSTER'}
                </p>
                <h2 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight mt-1">
                  {mode === 'register' ? 'Join the Kesari Roster.' : 'Book Artists & Performers'}
                </h2>
                <p className="text-xs sm:text-sm text-white/55 mt-1">
                  {mode === 'register'
                    ? 'Submit your profile, reel, and performance fee. Approved artists appear in our directory & search.'
                    : 'Browse vocalists, live bands, DJs, stand-up comics, and poets for studio showcases, private gigs, and curated events.'}
                </p>
              </div>

              {/* Search & Filters in Directory Mode */}
              {mode === 'directory' && (
                <div className="space-y-3 pt-1">
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 text-white/45 absolute left-4 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search artists by name, genre, city, or past gigs..."
                      className="w-full h-11 pl-11 pr-10 rounded-full bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/35"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear artist search"
                        className="absolute right-2.5 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {FILTER_CATEGORIES.map((cat) => {
                      const active = activeFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActiveFilter(cat.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${active
                            ? 'bg-white text-[#07070A] font-semibold'
                            : 'bg-white/[0.05] text-white/65 hover:text-white border border-white/10'
                            }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}

                    {PERFORMANCE_FORMATS.map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setSelectedFormat((prev) => (prev === fmt ? 'All' : fmt))}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors ${selectedFormat === fmt
                          ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48] font-semibold'
                          : 'bg-white/[0.03] text-white/65 border-white/10 hover:text-white'
                          }`}
                      >
                        {fmt}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setSingerWithGuitaristFilter((prev) => !prev)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors ${singerWithGuitaristFilter
                        ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48] font-semibold'
                        : 'bg-white/[0.03] text-white/65 border-white/10 hover:text-white'
                        }`}
                    >
                      Singer + Guitarist
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* DIRECTORY VIEW */}
            {mode === 'directory' && (
              <>
                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-56 rounded-[24px] bg-white/[0.03] border border-white/10 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredArtists.length === 0 ? (
                  <div className="rounded-[26px] bg-[#0B0B0F] border border-white/10 p-8 text-center space-y-3">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/60">
                      <Mic2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {artists.length === 0 ? 'No Artists Added Yet' : 'No Matching Artists'}
                      </h3>
                      <p className="text-xs text-white/55 mt-1 max-w-sm mx-auto">
                        {artists.length === 0
                          ? 'Add your first artist to the Kesari Talent Roster with their reel, genres, and booking rate.'
                          : 'Try clearing filters or searching another genre or city.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMode('register')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-[#07070A] font-semibold text-xs hover:bg-white/90 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Artist</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredArtists.map((artist) => {
                      const displayName = getArtistDisplayName(artist);
                      const embedUrl = getEmbedVideoUrl(artist.videoUrl);
                      const isLocalDemo = artist.id === LOCAL_DEMO_ARTIST.id;
                      return (
                        <article
                          key={artist.id}
                          className="rounded-[24px] bg-[#0B0B0F] border border-white/10 hover:border-white/25 p-4 flex flex-col justify-between gap-3.5 transition-all"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start gap-3">
                              {artist.photoUrl ? (
                                <img
                                  src={artist.photoUrl}
                                  alt={displayName}
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    const next = e.currentTarget.nextElementSibling as HTMLElement | null;
                                    if (next) next.style.display = 'flex';
                                  }}
                                  className="w-14 h-14 rounded-2xl object-cover object-top border border-white/15 shrink-0"
                                />
                              ) : null}
                              <div
                                className={`w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/10 items-center justify-center text-base font-bold text-white shrink-0 ${artist.photoUrl ? 'hidden' : 'flex'
                                  }`}
                              >
                                {displayName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="text-base font-semibold text-white truncate">
                                    {displayName}
                                  </h3>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {isLocalDemo && (
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider bg-white/[0.08] text-white/75 border border-white/15">
                                        Demo
                                      </span>
                                    )}
                                    {artist.singerWithGuitarist && (
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                        Singer + Guitarist
                                      </span>
                                    )}
                                    {artist.openMic && (
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider bg-[#D8FF48]/15 text-[#D8FF48] border border-[#D8FF48]/25">
                                        Open Mic
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-white/65 truncate">
                                  {artist.genre}
                                  {artist.id ? <span className="text-white/35 font-mono"> · {artist.id}</span> : null}
                                </p>
                                <p className="text-[11px] text-white/45 flex items-center flex-wrap gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3" />
                                  <span>
                                    {artist.city}
                                    {artist.basedCity &&
                                      artist.basedCity.trim().toLowerCase() !== artist.city.trim().toLowerCase()
                                      ? ` (Based: ${artist.basedCity})`
                                      : ''}
                                  </span>
                                  {artist.costPerEvent > 0 && (
                                    <>
                                      <span>·</span>
                                      <span className="text-white/85 font-medium">
                                        From {formatCurrencyINR(artist.costPerEvent)}
                                      </span>
                                    </>
                                  )}
                                </p>
                                {(artist.languages?.length || artist.performanceFormats?.length) ? (
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {(artist.performanceFormats || []).map((fmt) => (
                                      <span
                                        key={fmt}
                                        className="px-2 py-0.5 rounded-full text-[9.5px] bg-white/[0.06] text-white/75 border border-white/10"
                                      >
                                        {fmt}
                                      </span>
                                    ))}
                                    {(artist.languages || []).slice(0, 3).map((lang) => (
                                      <span
                                        key={lang}
                                        className="px-2 py-0.5 rounded-full text-[9.5px] bg-white/[0.03] text-white/55 border border-white/10"
                                      >
                                        {lang}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                                {(artist.housePartyRate || artist.regularEventRate || artist.stagePerformanceRate) ? (
                                  <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] text-white/60 mt-1.5">
                                    {Number(artist.housePartyRate) > 0 && (
                                      <span>House Party: <strong className="text-white/90">{formatCurrencyINR(Number(artist.housePartyRate))}</strong></span>
                                    )}
                                    {Number(artist.regularEventRate) > 0 && (
                                      <span>Event: <strong className="text-white/90">{formatCurrencyINR(Number(artist.regularEventRate))}</strong></span>
                                    )}
                                    {Number(artist.stagePerformanceRate) > 0 && (
                                      <span>Stage: <strong className="text-white/90">{formatCurrencyINR(Number(artist.stagePerformanceRate))}</strong></span>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            {artist.achievements && (
                              <p className="text-[11px] text-[#D8FF48]/85 bg-[#D8FF48]/[0.06] border border-[#D8FF48]/15 rounded-xl px-2.5 py-1.5 line-clamp-1">
                                {artist.achievements}
                              </p>
                            )}

                            {artist.previousEvents && (
                              <p className="text-xs text-white/65 line-clamp-2 leading-relaxed">
                                {artist.previousEvents}
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2">
                            {(embedUrl || isSafeHttpUrl(artist.videoUrl)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (embedUrl) {
                                    setActiveVideoArtist(artist);
                                  } else if (isSafeHttpUrl(artist.videoUrl)) {
                                    window.open(artist.videoUrl, '_blank', 'noopener,noreferrer');
                                  }
                                }}
                                className="h-9 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>Sample</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEnquiryArtist(artist);
                                setEnquirySubmitted(false);
                                setEnquiryRefCode('');
                                setEnquiryErrors({});
                              }}
                              className="flex-1 h-9 rounded-full bg-white text-[#07070A] font-semibold text-xs hover:bg-white/90 transition-colors"
                            >
                              Book Artist
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* REGISTER / ADD ARTIST VIEW */}
            {mode === 'register' && (
              <div className="rounded-[28px] bg-[#0B0B0F] border border-white/10 p-5 sm:p-6">
                {submittedArtist ? (
                  <div className="py-8 text-center space-y-4 max-w-md mx-auto">
                    <div className="mx-auto w-14 h-14 rounded-full bg-white text-[#07070A] flex items-center justify-center">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        {submittedArtist.status === 'pending'
                          ? 'Application Submitted!'
                          : 'Artist Added to Roster!'}
                      </h3>
                      <p className="text-xs text-white/60 mt-1">
                        {submittedArtist.status === 'pending'
                          ? `Your Kesari Artist profile (${submittedArtist.genre}) is saved and pending review by Kesari Studio. Once approved, it will appear in the Artist Directory and Search.`
                          : `Your Kesari Artist profile (${submittedArtist.genre}) is now live in the Kesari Artist Directory and Search.`}
                      </p>
                      {submittedArtist.id && (
                        <p className="text-[11px] text-white/45 font-mono mt-2">
                          Ref ID: {submittedArtist.id}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedArtist(null);
                        setMode('directory');
                      }}
                      className="w-full h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 transition-colors"
                    >
                      View Artist Directory
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    {/* Honeypot */}
                    <input
                      type="text"
                      name="b_website"
                      value={formData.b_website}
                      onChange={(e) => setFormData((p) => ({ ...p, b_website: e.target.value }))}
                      className="hidden"
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    {/* Photo Upload (Compulsory) */}
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                        {previewUrl ? (
                          <img src={previewUrl} alt="Preview" className="w-full h-full object-cover object-top" />
                        ) : (
                          <Upload className="w-5 h-5 text-white/40" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs font-medium text-white transition-colors"
                          >
                            {previewUrl ? 'Change Photo *' : 'Upload Artist Photo *'}
                          </button>
                          {previewUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewUrl('');
                                setFormData((p) => ({ ...p, photoUrl: '' }));
                              }}
                              className="text-xs text-white/50 hover:text-white"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-white/45">
                          Compulsory · Clear portrait (JPEG, PNG or WebP, max 8MB). Shown publicly as Kesari Artist.
                        </p>
                        {formErrors.photo && <p className="text-xs text-rose-300">{formErrors.photo}</p>}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Stage / Full Name *
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                          placeholder="e.g. Aarav / The Velvet Echoes"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                        {formErrors.name && <p className="text-[11px] text-rose-300 mt-1">{formErrors.name}</p>}
                      </div>

                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Primary Genre *
                        </label>
                        <select
                          value={formData.genre}
                          onChange={(e) => setFormData((p) => ({ ...p, genre: e.target.value }))}
                          className="w-full h-11 px-3.5 rounded-xl bg-[#0D0E13] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        >
                          {GENRE_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Mobile / WhatsApp (Private) *
                        </label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                          placeholder="10-digit mobile number"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                        {formErrors.phone && <p className="text-[11px] text-rose-300 mt-1">{formErrors.phone}</p>}
                      </div>

                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Email Address (Private) *
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                          placeholder="artist@example.com"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                        {formErrors.email && <p className="text-[11px] text-rose-300 mt-1">{formErrors.email}</p>}
                      </div>

                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Current City *
                        </label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
                          placeholder="e.g. Bangalore"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                        {formErrors.city && <p className="text-[11px] text-rose-300 mt-1">{formErrors.city}</p>}
                      </div>

                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Based City
                        </label>
                        <input
                          type="text"
                          value={formData.basedCity}
                          onChange={(e) => setFormData((p) => ({ ...p, basedCity: e.target.value }))}
                          placeholder="e.g. Mumbai (where you're based)"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Sample Performance Video (Google Drive Link Only) *
                        </label>
                        <input
                          type="url"
                          required
                          value={formData.videoUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((p) => ({ ...p, videoUrl: val }));
                            if (val.trim() && !isGoogleDriveUrl(val)) {
                              setFormErrors((prev) => ({
                                ...prev,
                                videoUrl: 'Only Google Drive links (https://drive.google.com/...) are allowed. Other format not allowed.',
                              }));
                            } else {
                              setFormErrors((prev) => {
                                const copy = { ...prev };
                                delete copy.videoUrl;
                                return copy;
                              });
                            }
                          }}
                          placeholder="https://drive.google.com/file/d/... (Google Drive link only)"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                        <p className="mt-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                          <strong>Important Notice:</strong> Upload your sample video to <strong>Google Drive only</strong> (set sharing to &quot;Anyone with the link&quot;) — other formats/platforms (YouTube, Instagram, etc.) are not allowed. Your video must <strong>NOT</strong> contain your band name, stage name, real name, phone number, or Instagram handle.
                        </p>
                        {formErrors.videoUrl && (
                          <p className="text-[11px] text-rose-300 mt-1">{formErrors.videoUrl}</p>
                        )}
                      </div>
                    </div>

                    {/* Are you a Singer with Guitarist? */}
                    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-white">Are you a Singer with Guitarist?</p>
                        <p className="text-[11px] text-white/50">Select Yes if you sing and play guitar live.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {[
                          { label: 'Yes', value: true },
                          { label: 'No', value: false },
                        ].map((opt) => {
                          const active = formData.singerWithGuitarist === opt.value;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => setFormData((p) => ({ ...p, singerWithGuitarist: opt.value }))}
                              className={`h-9 px-4 rounded-full text-xs font-semibold border transition-colors ${active
                                ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48]'
                                : 'bg-white/[0.04] text-white/70 border-white/15 hover:text-white'
                                }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Performance Formats (Multi-select) */}
                    <div className="space-y-2">
                      <label className="block text-[10.5px] uppercase tracking-wider text-white/50">
                        Available For *
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {PERFORMANCE_FORMATS.map((fmt) => {
                          const selected = formData.performanceFormats.includes(fmt);
                          return (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() =>
                                setFormData((p) => ({
                                  ...p,
                                  performanceFormats: selected
                                    ? p.performanceFormats.filter((x) => x !== fmt)
                                    : [...p.performanceFormats, fmt],
                                }))
                              }
                              className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left transition-colors ${selected
                                ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48] font-semibold'
                                : 'bg-white/[0.03] text-white/75 border-white/10 hover:border-white/30'
                                }`}
                            >
                              {fmt}
                            </button>
                          );
                        })}
                      </div>
                      {formErrors.performanceFormats && (
                        <p className="text-[11px] text-rose-300">{formErrors.performanceFormats}</p>
                      )}
                    </div>

                    {/* Single Minimum Price */}
                    <div>
                      <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                        Minimum Performance Fee (₹ INR) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formData.costPerEvent}
                        onChange={(e) => setFormData((p) => ({ ...p, costPerEvent: e.target.value }))}
                        placeholder="e.g. 8000"
                        className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                      />
                      {formErrors.costPerEvent && (
                        <p className="text-[11px] text-rose-300 mt-1">{formErrors.costPerEvent}</p>
                      )}
                    </div>

                    {/* Languages */}
                    <div className="space-y-2">
                      <label className="block text-[10.5px] uppercase tracking-wider text-white/50">
                        Languages You Perform In *
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {LANGUAGE_OPTIONS.map((lang) => {
                          const selected = formData.languages.includes(lang);
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() =>
                                setFormData((p) => ({
                                  ...p,
                                  languages: selected
                                    ? p.languages.filter((x) => x !== lang)
                                    : [...p.languages, lang],
                                }))
                              }
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selected
                                ? 'bg-white text-[#07070A] border-white font-semibold'
                                : 'bg-white/[0.03] text-white/70 border-white/10 hover:border-white/30'
                                }`}
                            >
                              {lang}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={formData.otherLanguage}
                        onChange={(e) => setFormData((p) => ({ ...p, otherLanguage: e.target.value }))}
                        placeholder="Other languages (comma separated, e.g. Gujarati, Urdu)"
                        className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                      />
                      {formErrors.languages && (
                        <p className="text-[11px] text-rose-300">{formErrors.languages}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                        Past Shows, Venues &amp; Bio *
                      </label>
                      <textarea
                        rows={3}
                        value={formData.previousEvents}
                        onChange={(e) => setFormData((p) => ({ ...p, previousEvents: e.target.value }))}
                        placeholder="Tell us about venues you have performed at, acoustic style, or audience highlights..."
                        className="w-full p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                      />
                      {formErrors.previousEvents && (
                        <p className="text-[11px] text-rose-300 mt-1">{formErrors.previousEvents}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Achievements &amp; Highlights
                        </label>
                        <input
                          type="text"
                          value={formData.achievements}
                          onChange={(e) => setFormData((p) => ({ ...p, achievements: e.target.value }))}
                          placeholder="Awards, featured festivals, releases..."
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] uppercase tracking-wider text-white/50 mb-1">
                          Tech Rider / Extra Notes
                        </label>
                        <input
                          type="text"
                          value={formData.extraDetails}
                          onChange={(e) => setFormData((p) => ({ ...p, extraDetails: e.target.value }))}
                          placeholder="e.g. 2 vocal mics + guitar DI"
                          className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-white/75 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={formData.consent}
                        onChange={(e) => setFormData((p) => ({ ...p, consent: e.target.checked }))}
                        className="mt-0.5 rounded border-white/20 accent-white"
                      />
                      <span>
                        I agree to Kesari displaying my stage profile publicly (keeping phone &amp; email private) and contacting me for bookings.
                      </span>
                    </label>
                    {formErrors.consent && <p className="text-[11px] text-rose-300">{formErrors.consent}</p>}

                    {generalError && <p className="text-xs text-rose-300">{generalError}</p>}

                    <div className="pt-2 flex items-center gap-2 text-[11px] text-white/50">
                      <ShieldCheck className="w-4 h-4 text-white/60 shrink-0" />
                      <span>Phone and email are kept strictly confidential for Kesari booking team only.</span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-12 rounded-full bg-white text-[#07070A] font-semibold text-sm hover:bg-white/90 disabled:opacity-50 transition-colors"
                    >
                      {submitting ? 'Adding Artist...' : 'Submit & Add Artist to Roster'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* VIDEO REEL MODAL */}
            {activeVideoArtist &&
              (typeof document !== 'undefined'
                ? createPortal(
                    <div
                      role="dialog"
                      aria-modal="true"
                      style={viewportStyle}
                      className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                    >
                      <div
                        style={maxSheetHeightStyle}
                        className="w-full max-w-2xl rounded-[28px] bg-[#0B0B0F] border border-white/10 p-5 space-y-4 overflow-y-auto"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setActiveVideoArtist(null)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] text-xs text-white"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                          </button>
                          <span className="text-sm font-semibold text-white">
                            {getArtistDisplayName(activeVideoArtist)} · Reel
                          </span>
                          {isSafeHttpUrl(activeVideoArtist.videoUrl) && (
                            <a
                              href={activeVideoArtist.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-white/65 hover:text-white inline-flex items-center gap-1"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="aspect-video rounded-2xl overflow-hidden bg-black">
                          <iframe
                            src={getEmbedVideoUrl(activeVideoArtist.videoUrl) || ''}
                            title={getArtistDisplayName(activeVideoArtist)}
                            className="w-full h-full"
                            allow="autoplay; encrypted-media"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    </div>,
                    document.body,
                  )
                : null)}

            {/* ARTIST BOOKING ENQUIRY MODAL */}
            {enquiryArtist &&
              (typeof document !== 'undefined'
                ? createPortal(
                    <div
                      role="dialog"
                      aria-modal="true"
                      data-lenis-prevent
                      style={viewportStyle}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) setEnquiryArtist(null);
                      }}
                      className="fixed inset-x-0 top-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto overscroll-contain"
                    >
                      <div
                        style={maxSheetHeightStyle}
                        className="w-full sm:max-w-[440px] rounded-t-[28px] sm:rounded-[30px] bg-[#0B0B0F] border border-white/10 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-4 overflow-y-auto overscroll-contain"
                      >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setEnquiryArtist(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] text-xs text-white"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnquiryArtist(null)}
                      aria-label="Close"
                      className="w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                      BOOK ARTIST {enquiryArtist.id ? `· ${enquiryArtist.id}` : ''}
                    </p>
                    <h3 className="text-xl font-bold text-white mt-0.5">
                      Enquire for {getArtistDisplayName(enquiryArtist)}
                    </h3>
                    <p className="text-xs text-white/55">
                      {enquiryArtist.genre}
                      {enquiryArtist.costPerEvent > 0 ? ` · From ${formatCurrencyINR(enquiryArtist.costPerEvent)}` : ''}
                    </p>
                  </div>

                  {enquirySubmitted ? (
                    <div className="py-4 text-center space-y-3">
                      {enquiryRefCode && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-mono text-emerald-300">
                          <span>Saved to Kesari Admin · Ref #{enquiryRefCode}</span>
                        </div>
                      )}
                      <p className="text-sm font-medium text-white">
                        Enquiry ready! Send directly to Kesari booking desk on WhatsApp:
                      </p>
                      <button
                        type="button"
                        onClick={openWhatsAppBooking}
                        className="w-full h-11 rounded-full bg-[#25D366] text-[#07070A] font-bold text-xs inline-flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Send Booking Enquiry on WhatsApp</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleEnquirySubmit} className="space-y-3">
                      <input
                        type="text"
                        placeholder="Your Name *"
                        value={enquiryData.name}
                        onChange={(e) => setEnquiryData((p) => ({ ...p, name: e.target.value }))}
                        className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white"
                      />
                      {enquiryErrors.name && <p className="text-[11px] text-rose-300">{enquiryErrors.name}</p>}

                      <input
                        type="tel"
                        placeholder="10-digit Phone *"
                        value={enquiryData.phone}
                        onChange={(e) => setEnquiryData((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white"
                      />
                      {enquiryErrors.phone && <p className="text-[11px] text-rose-300">{enquiryErrors.phone}</p>}

                      <input
                        type="email"
                        placeholder="Email *"
                        value={enquiryData.email}
                        onChange={(e) => setEnquiryData((p) => ({ ...p, email: e.target.value }))}
                        className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white"
                      />
                      {enquiryErrors.email && <p className="text-[11px] text-rose-300">{enquiryErrors.email}</p>}

                      <select
                        value={enquiryData.eventType}
                        onChange={(e) => setEnquiryData((p) => ({ ...p, eventType: e.target.value }))}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#111218] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                      >
                        <option value="Concert / Live Gig">Concert / Live Gig</option>
                        <option value="Private Party / House Gig">Private Party / House Gig</option>
                        <option value="Corporate Event">Corporate Event</option>
                        <option value="Studio Showcase">Studio Showcase</option>
                        <option value="Wedding / Sangeet">Wedding / Sangeet</option>
                      </select>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={enquiryData.date}
                          onChange={(e) => setEnquiryData((p) => ({ ...p, date: e.target.value }))}
                          className="h-10 px-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white [color-scheme:dark] focus:outline-none focus:border-white/35"
                        />
                        <input
                          type="text"
                          placeholder="City / Venue"
                          value={enquiryData.venue}
                          onChange={(e) => setEnquiryData((p) => ({ ...p, venue: e.target.value }))}
                          className="h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
                        />
                      </div>
                      {enquiryErrors.date && <p className="text-[11px] text-rose-300">{enquiryErrors.date}</p>}
                      {enquiryErrors.form && <p className="text-[11px] text-rose-300">{enquiryErrors.form}</p>}

                      <button
                        type="submit"
                        disabled={enquirySubmitting}
                        className="w-full h-11 rounded-full bg-white text-[#07070A] font-semibold text-xs hover:bg-white/90 disabled:opacity-60 transition-colors"
                      >
                        {enquirySubmitting ? 'Saving Enquiry...' : 'Continue to WhatsApp Confirmation'}
                      </button>
                    </form>
                  )}
                </div>
              </div>,
                    document.body,
                  )
                : null)}
          </div>
        );
      };
