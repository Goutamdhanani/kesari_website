/**
 * SEO & Structured Data Engine for Kesari - The Memory Studio
 * Handles dynamic titles, meta descriptions, OpenGraph, Canonical URLs, and JSON-LD schemas.
 */

export interface SeoConfig {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article' | 'place';
  faqSchema?: { question: string; answer: string }[];
  breadcrumbs?: { name: string; path: string }[];
}

export const SEO_METADATA: Record<string, { title: string; description: string; keywords: string[] }> = {
  // Main
  explore: {
    title: 'Kesari – The Memory Studio | Veg, Alcohol-Free Event Venue & Jam Room in Koramangala Bengaluru',
    description:
      'Rent an intimate acoustic live music venue, jam room, event hall & vegetarian café in Koramangala 5th Block, Bengaluru (#33, 60 Feet Road). Alcohol-free, 20–150 guests, sound gear included. Call: 77605 39955.',
    keywords: [
      'Kesari studio',
      'venue to rent in Bangalore',
      'event venue Koramangala',
      'best jamming venue Bangalore',
      'jam room Koramangala',
      'alcohol-free venue Bangalore',
      'non-alcoholic event space Bengaluru',
      'veg party venue Koramangala',
      'open mic Bangalore',
      'studio booking Bengaluru',
    ],
  },
  'venue-rental': {
    title: 'Event Venue & Hall to Rent in Bangalore | Kesari Studio Koramangala',
    description:
      'Rent Grove Hall (120 pax, from ₹1,000/hr), Joy Hall (35 pax, from ₹1,500/hr), or Full Studio buyout (150 pax, from ₹5,000/hr) in Koramangala 5th Block, Bengaluru. Alcohol-free, vegetarian café & pro sound included.',
    keywords: [
      'venue to rent in Bangalore',
      'event hall rental Koramangala',
      'private party venue Bengaluru',
      'sound stage rental Bangalore',
      'workshop venue Koramangala',
    ],
  },
  'jam-room': {
    title: 'Best Jamming Venue & Jam Room in Bangalore | Kesari Koramangala',
    description:
      'Acoustic-treated jam room & live music stage in Koramangala 5th Block, Bengaluru. Allen & Heath mixer, Shure mics, guitars & keyboard in a sober, alcohol-free space with veg café. From ₹1,000/hr.',
    keywords: [
      'best jamming venue Bangalore',
      'jam room Koramangala',
      'acoustic jam session Bengaluru',
      'band rehearsal room Koramangala',
      'music jamming studio Bangalore',
    ],
  },
  'veg-venue': {
    title: 'Veg & Alcohol-Free Event Venue in Bangalore | Kesari Koramangala',
    description:
      'Non-alcoholic, family-friendly event venue with an in-house vegetarian café in Koramangala 5th Block, Bengaluru. Ideal for birthdays, jamming nights, college events, meetups & corporate offsites (20–150 guests).',
    keywords: [
      'non-alcoholic venue Bangalore',
      'alcohol-free event space Bengaluru',
      'sober venue Bangalore',
      'veg party venue Koramangala',
      'pure veg event hall Bangalore',
    ],
  },
  'open-mic': {
    title: 'Open Mic & Live Showcase Venue in Bangalore | Kesari Koramangala',
    description:
      'Attend or host music, stand-up comedy, poetry & storytelling open mics at Kesari Studio, Koramangala 5th Block, Bengaluru. Attentive listening room, pro sound & online ticketing.',
    keywords: [
      'open mic Bangalore',
      'open mic Koramangala',
      'poetry open mic Bengaluru',
      'comedy open mic Koramangala',
      'acoustic showcase Bangalore',
    ],
  },
  blog: {
    title: 'Blog & Event Guides | Kesari – The Memory Studio Bengaluru',
    description:
      'Guides on renting event venues in Bangalore, acoustic jamming rooms, alcohol-free celebrations, vegetarian cafés, open mics, and indie music culture in Koramangala.',
    keywords: [
      'event venue blog bangalore',
      'jamming room guide bangalore',
      'alcohol-free venue koramangala',
      'kesari studio blog',
    ],
  },
  schedule: {
    title: 'Live Event Schedule & Tickets | Kesari – The Memory Studio Bengaluru',
    description:
      'Upcoming live shows, acoustic sessions, stand-up comedy, and creative workshops at Kesari Studio, Koramangala 5th Block, Bengaluru. Reserve your pass online.',
    keywords: ['Kesari events', 'live music Koramangala', 'Bangalore gigs this weekend', 'comedy open mic Koramangala'],
  },
  search: {
    title: 'Search Live Shows & Sound Stages | Kesari – The Memory Studio',
    description: 'Search curated music gigs, poetry slams, workshops, and acoustic showcases in Koramangala, Bengaluru.',
    keywords: ['search events Bangalore', 'Koramangala music shows', 'find gigs'],
  },
  artists: {
    title: 'Book Live Artists & Join Roster | Kesari – The Memory Studio Bengaluru',
    description:
      'Discover and book verified singers, live bands, DJs, stand-up comedians, instrumentalists, and poets through Kesari Studio in Bengaluru. Apply to join as an artist.',
    keywords: ['book artist Bangalore', 'hire live band Koramangala', 'singers for house party Bangalore', 'artist registration Kesari'],
  },
  extras: {
    title: 'Event Extras, Activities & Audio Gear Rentals | Kesari Studio',
    description:
      'Rent speakers, mixers, wireless microphones, and book curated event activities and games for parties, offsites, and shows in Bengaluru.',
    keywords: ['audio gear rental Bangalore', 'sound system rent Koramangala', 'event activities Bangalore'],
  },
  gifts: {
    title: 'Customised Gifts & Corporate Hampers | Kesari – The Memory Studio',
    description:
      'Curated celebration boxes and custom corporate gift hampers from Kesari Studio Bengaluru. Enquire online for bulk and personalised orders.',
    keywords: ['custom gift hampers Bangalore', 'corporate gifting Koramangala', 'personalised hampers Bengaluru'],
  },
  menu: {
    title: 'Vegetarian Café Menu & Order | Kesari – The Memory Studio Koramangala',
    description:
      'Explore Kesari’s vegetarian café menu in Koramangala 5th Block: coffees, teas, mocktails, pasta, fries, Maggi & snacks served daily 10 AM – 11:30 PM in an alcohol-free space.',
    keywords: ['Kesari cafe menu', 'veg cafe Koramangala 5th Block', 'alcohol-free cafe Bangalore', 'coworking cafe Bengaluru'],
  },
  cafe: {
    title: 'Vegetarian Café Menu & Order | Kesari – The Memory Studio Koramangala',
    description:
      'Explore Kesari’s vegetarian café menu in Koramangala 5th Block: coffees, teas, mocktails, pasta, fries, Maggi & snacks served daily 10 AM – 11:30 PM in an alcohol-free space.',
    keywords: ['Kesari cafe menu', 'veg cafe Koramangala 5th Block', 'alcohol-free cafe Bangalore', 'coworking cafe Bengaluru'],
  },

  // Page 1: ABOUT KESARI
  'our-story': {
    title: 'Our Story — Kesari The Memory Studio | Koramangala, Bangalore',
    description:
      'The story behind Kesari – The Memory Studio. An intimate sanctuary in Koramangala, Bengaluru created for acoustic honesty, live music, and lasting memories.',
    keywords: ['Kesari story', 'about Kesari studio', 'Koramangala acoustic sanctuary', 'intimate live music Bangalore'],
  },
  'meet-the-founder': {
    title: 'Meet the Founder — Kesari The Memory Studio | Bengaluru',
    description:
      'Meet the creative curators and sound engineers behind Kesari – The Memory Studio in Koramangala, Bengaluru. Built for acoustic craft and artist dignity.',
    keywords: ['Kesari founder', 'who started Kesari studio', 'sound stage Bangalore curators'],
  },
  'our-journey': {
    title: 'Our Journey & Milestones — 500+ Live Shows | Kesari Studio Bangalore',
    description:
      'Explore milestones of Kesari Studio: 500+ independent artist shows, 4K multi-cam AV capture, and 10,000+ patrons in Koramangala 5th Block, Bengaluru.',
    keywords: ['Kesari milestones', 'live gigs history Koramangala', 'independent artist venue Bangalore'],
  },
  'our-community': {
    title: 'Creator Community & Artists — Kesari The Memory Studio',
    description:
      'Join over 1,200 indie musicians, poets, comedians, and storytellers who call Kesari home. Weekly open mics and creator salons in Koramangala, Bengaluru.',
    keywords: ['Kesari artist community', 'Bangalore creative collective', 'indie musicians Koramangala', 'poets Bangalore'],
  },
  'why-kesari': {
    title: 'Why Kesari? — Bengaluru’s Premier Intimate Stage & Acoustic Room',
    description:
      'Why Kesari: purpose-built acoustics, Allen & Heath mixer, boutique 60–100 capacity, green room, cafe, and 4K recording in Koramangala 5th Block.',
    keywords: ['why Kesari', 'best acoustic venue Koramangala', 'intimate gig room Bangalore', 'venue with lift Koramangala'],
  },

  // Page 2: CONNECT WITH US
  'contact-us': {
    title: 'Come say hello! — Contact Kesari The Memory Studio | Koramangala Bangalore',
    description:
      'Come say hello at Kesari – The Memory Studio. #33, 60 Feet Road, KHB Colony, 5th Block, Koramangala, Bengaluru – 560095. Call / WhatsApp: 77605 39955.',
    keywords: [
      'Kesari contact',
      'Kesari address Koramangala',
      '#33 60 Feet Road KHB Colony',
      'Kesari phone number',
      '77605 39955',
      'Kesari memory gmail',
    ],
  },
  collaborate: {
    title: 'Collaborate With Us — Co-Curate Shows & Festivals | Kesari Studio',
    description:
      'Collaborate with Kesari to produce listening parties, acoustic festival series, poetry showcases, and indie record launches in Koramangala, Bengaluru.',
    keywords: ['collaborate with Kesari', 'curate event Bangalore', 'album listening party Koramangala'],
  },
  partner: {
    title: 'Partner With Kesari — Brand & Gear Partnerships | Bangalore',
    description:
      'Partner with Bangalore’s favorite intimate sound stage for brand activations, instrument showcases, beverage sampling, and media sponsorships.',
    keywords: ['Kesari brand partnerships', 'sponsor music event Bangalore', 'audio gear showcase Koramangala'],
  },
  'join-artists': {
    title: 'Join Our Artist Community — Perform & Tour at Kesari Bengaluru',
    description:
      'Touring artists, singer-songwriters, comedians, and poets: apply to perform at Kesari. Transparent ticket splits, pro sound engineer, and green room.',
    keywords: ['perform at Kesari', 'gig slot Bangalore', 'touring artist Bengaluru venue', 'artist registration Kesari'],
  },
  corporate: {
    title: 'Corporate Enquiries & Private Buyouts — Kesari Studio Koramangala',
    description:
      'Host company offsites, team celebrations, town halls, and private milestone parties at Kesari Studio. Projector, wireless mics & full venue privacy.',
    keywords: ['corporate venue booking Koramangala', 'team offsite venue Bangalore', 'private party hall 5th Block Koramangala'],
  },

  // Page 3: HELP & INFORMATION
  faq: {
    title: 'Frequently Asked Questions (FAQ) — Kesari The Memory Studio',
    description:
      'Clear answers on venue capacity (60–120 pax), provided sound gear, parking on 60 Feet Road, elevator accessibility, outside catering, and booking slots.',
    keywords: ['Kesari FAQ', 'Kesari capacity', 'parking near Kesari Koramangala', 'sound equipment Kesari'],
  },
  'booking-payment': {
    title: 'Booking & Payment Information — Slots & GST | Kesari Studio',
    description:
      'Transparent booking terms: slot timings (morning, afternoon, prime evening, full day), 50% deposit policy, UPI/card payment, and official GST invoices.',
    keywords: ['Kesari booking information', 'studio slot pricing Koramangala', 'venue payment terms Bangalore'],
  },
  'cancellation-refund': {
    title: 'Cancellation & Refund Policy — Kesari The Memory Studio',
    description:
      'Fair, transparent cancellation policy: 100% refund 7+ days prior, 50% refund or full reschedule credit 3–6 days prior, and date-change guidelines.',
    keywords: ['Kesari cancellation policy', 'refund policy Kesari studio', 'reschedule venue booking Bangalore'],
  },
  terms: {
    title: 'Terms & Conditions — Studio Safety & Code of Conduct | Kesari',
    description:
      'Kesari Studio venue regulations, safe space policy, equipment care responsibilities, and civic sound decibel compliance past 10:30 PM.',
    keywords: ['Kesari terms and conditions', 'studio rules Koramangala', 'venue safety norms'],
  },
  privacy: {
    title: 'Privacy Policy — DPDP Act Compliance | Kesari The Memory Studio',
    description:
      'How Kesari protects patron contact details, payment tokens, and ticket barcodes under India’s Digital Personal Data Protection Act. Zero third-party ad sharing.',
    keywords: ['Kesari privacy policy', 'data safety Kesari', 'DPDP compliance Bangalore'],
  },
};

/**
 * Update head elements dynamically for SEO
 */
export interface SeoEventPayload {
  id: string;
  title: string;
  description?: string;
  dateLabel?: string;
  timeLabel?: string;
  venue?: string;
  basePrice?: number;
  imageUrl?: string;
}

export interface SeoBlogPayload {
  slug: string;
  title: string;
  seoTitle?: string;
  metaDescription?: string;
  excerpt?: string;
  focusKeyword?: string;
  tags?: string[];
  author?: string;
  coverImage?: string;
  publishedAt?: string | null;
  updatedAt?: string;
  faqs?: { question: string; answer: string }[];
}

export function updatePageSeo(target: {
  section: string;
  subPage?: string;
  event?: SeoEventPayload;
  blogPost?: SeoBlogPayload;
}) {
  if (typeof document === 'undefined') return;

  const baseUrl = 'https://thekesari.com';
  const defaultPreviewImage = `${baseUrl}/assets/og-kesari-venue.jpg?v=20261226`;
  const key = target.subPage || target.section || 'explore';
  const baseMeta = SEO_METADATA[key] || SEO_METADATA.explore;
  const evt = target.event;
  const post = target.blogPost;
  const meta = evt
    ? {
        title: `${evt.title} | Kesari – The Memory Studio`,
        description:
          (evt.description || '').trim().slice(0, 180) ||
          `${evt.dateLabel || ''} ${evt.timeLabel || ''} · ${evt.venue || 'Kesari Studio, Koramangala Bengaluru'}`.trim(),
        keywords: [evt.title, 'Kesari events', 'Koramangala live show', 'Bengaluru'],
      }
    : post
      ? {
          title: post.seoTitle || `${post.title} | Kesari – The Memory Studio`,
          description: post.metaDescription || post.excerpt || baseMeta.description,
          keywords: [post.focusKeyword || '', ...(post.tags || [])].filter(Boolean),
        }
      : baseMeta;

  const sectionPathMap: Record<string, string> = {
    menu: '/cafe',
    explore: '/',
    'venue-rental': '/venue-rental-bangalore',
    'jam-room': '/jam-room-bangalore',
    'veg-venue': '/alcohol-free-veg-venue-bangalore',
    'open-mic': '/open-mic-bangalore',
    blog: '/blog',
  };
  const currentPath = evt
    ? `/event/${encodeURIComponent(evt.id)}`
    : post
      ? `/blog/${encodeURIComponent(post.slug)}`
      : target.subPage
        ? `/${target.section}/${target.subPage}`
        : sectionPathMap[target.section] || `/${target.section}`;
  const canonicalUrl = `${baseUrl}${currentPath}`;
  const safeEvtImg =
    evt?.imageUrl &&
    !/landing-surreal|fluid_art/i.test(evt.imageUrl) &&
    !evt.imageUrl.startsWith('data:')
      ? evt.imageUrl.startsWith('/')
        ? `${baseUrl}${evt.imageUrl}`
        : evt.imageUrl
      : defaultPreviewImage;
  const safeBlogImg =
    post?.coverImage &&
    !/landing-surreal|fluid_art/i.test(post.coverImage) &&
    !post.coverImage.startsWith('data:')
      ? post.coverImage.startsWith('/')
        ? `${baseUrl}${post.coverImage}`
        : post.coverImage
      : defaultPreviewImage;
  const previewImage = evt ? safeEvtImg : post ? safeBlogImg : defaultPreviewImage;

  // 1. Update Title
  document.title = meta.title;

  // 2. Helper to set/create meta tag
  const setMeta = (name: string, content: string, attr: 'name' | 'property' = 'name') => {
    let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // 3. Set standard SEO meta
  setMeta('description', meta.description);
  setMeta('keywords', meta.keywords.join(', '));
  setMeta('robots', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
  setMeta('theme-color', '#050507');
  setMeta('geo.region', 'IN-KA');
  setMeta('geo.placename', 'Bengaluru');
  setMeta('geo.position', '12.9345;77.6290');
  setMeta('ICBM', '12.9345, 77.6290');

  // 4. OpenGraph tags
  setMeta('og:title', meta.title, 'property');
  setMeta('og:description', meta.description, 'property');
  setMeta('og:url', canonicalUrl, 'property');
  setMeta('og:type', target.subPage || post ? 'article' : 'website', 'property');
  setMeta('og:site_name', 'Kesari – The Memory Studio', 'property');
  setMeta('og:locale', 'en_IN', 'property');
  setMeta('og:image', previewImage, 'property');
  setMeta('og:image:secure_url', previewImage, 'property');
  setMeta('og:image:type', 'image/jpeg', 'property');
  setMeta('og:image:width', '1200', 'property');
  setMeta('og:image:height', '630', 'property');
  setMeta('og:image:alt', meta.title, 'property');

  // 5. Twitter Card
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', meta.title);
  setMeta('twitter:description', meta.description);
  setMeta('twitter:image', previewImage);

  // 6. Canonical link
  let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!linkCanonical) {
    linkCanonical = document.createElement('link');
    linkCanonical.setAttribute('rel', 'canonical');
    document.head.appendChild(linkCanonical);
  }
  linkCanonical.setAttribute('href', canonicalUrl);

  // 7. Dynamic JSON-LD Structured Data
  let jsonLdScript = document.getElementById('kesari-jsonld-schema') as HTMLScriptElement | null;
  if (!jsonLdScript) {
    jsonLdScript = document.createElement('script');
    jsonLdScript.id = 'kesari-jsonld-schema';
    jsonLdScript.type = 'application/ld+json';
    document.head.appendChild(jsonLdScript);
  }

  // Base LocalBusiness / MusicVenue / EventVenue / Cafe Schema
  const businessSchema = {
    '@type': [
      'LocalBusiness',
      'EntertainmentBusiness',
      'MusicVenue',
      'EventVenue',
      'PerformingArtsTheater',
      'CafeOrCoffeeShop',
    ],
    '@id': `${baseUrl}/#organization`,
    name: 'Kesari – The Memory Studio',
    alternateName: 'Kesari Studio Koramangala',
    description:
      'Alcohol-free, vegetarian-friendly acoustic live music venue, jam room, event space rental, artist booking desk, and café in Koramangala 5th Block, Bengaluru. Host jams, open mics, birthdays, workshops & private events (20–150 guests).',
    url: `${baseUrl}/`,
    hasMap: 'https://share.google/1gcic7zhVrOJJYs4O',
    telephone: '+917760539955',
    email: 'Kesari.memory@gmail.com',
    priceRange: '₹₹',
    servesCuisine: 'Vegetarian',
    acceptsReservations: true,
    areaServed: {
      '@type': 'City',
      name: 'Bengaluru',
    },
    maximumAttendeeCapacity: 150,
    image: defaultPreviewImage,
    logo: `${baseUrl}/assets/kesari-logo-colour-long.png`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '#33, 60 Feet Road, KHB Colony, 5th Block, Koramangala',
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: '560095',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 12.9345,
      longitude: 77.629,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '10:00',
        closes: '23:30',
      },
    ],
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Non-Alcoholic / Alcohol-Free Venue', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Vegetarian In-House Café', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Acoustic Jamming Stage & Sound System', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Open Mic & Live Performance Ready', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Private Venue Buyout Available', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Elevator / Lift Access', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Green Room & Changing Room', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Street Parking Nearby', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'High-Speed WiFi', value: true },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Venue Rental & Jamming Spaces',
      itemListElement: [
        {
          '@type': 'Offer',
          name: 'Grove Hall Rental (120 seating / 30 dance)',
          price: '1000',
          priceCurrency: 'INR',
          url: `${baseUrl}/venue-rental-bangalore`,
          description: 'Starting hourly rate for Grove Hall live stage, acoustic jam room & sound system.',
        },
        {
          '@type': 'Offer',
          name: 'Joy Hall Rental (35 seating)',
          price: '1500',
          priceCurrency: 'INR',
          url: `${baseUrl}/jam-room-bangalore`,
          description: 'Starting hourly rate for intimate lounge, acoustic jam circles & workshops.',
        },
        {
          '@type': 'Offer',
          name: 'Full Kesari Studio Private Buyout (up to 150 guests)',
          price: '5000',
          priceCurrency: 'INR',
          url: `${baseUrl}/alcohol-free-veg-venue-bangalore`,
          description: 'Starting hourly rate for exclusive alcohol-free full-studio buyout.',
        },
      ],
    },
    sameAs: [
      'https://www.instagram.com/kesari_thememorystudio/',
      'https://www.youtube.com/@kesarithememorystudio',
      'https://www.facebook.com/p/Kesari-61586699187811/',
      'https://share.google/1gcic7zhVrOJJYs4O',
    ],
  };

  // Breadcrumbs Schema
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: baseUrl,
      },
      ...(target.section && target.section !== 'explore'
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: target.section.toUpperCase(),
              item: `${baseUrl}/${target.section}`,
            },
          ]
        : []),
      ...(target.subPage
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: meta.title.split('—')[0].trim(),
              item: canonicalUrl,
            },
          ]
        : []),
    ],
  };

  // WebSite SearchAction Schema
  const websiteSchema = {
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    url: `${baseUrl}/`,
    name: 'Kesari – The Memory Studio',
    publisher: { '@id': `${baseUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  // Combine schemas under @graph
  const schemas: any[] = [businessSchema, websiteSchema, breadcrumbSchema];

  if (evt) {
    schemas.push({
      '@type': 'Event',
      name: evt.title,
      description: meta.description,
      url: canonicalUrl,
      image: [previewImage],
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: evt.venue || 'Kesari – The Memory Studio, Koramangala',
        address: {
          '@type': 'PostalAddress',
          streetAddress: '#33, 60 Feet Road, KHB Colony, 5th Block, Koramangala',
          addressLocality: 'Bengaluru',
          addressRegion: 'Karnataka',
          postalCode: '560095',
          addressCountry: 'IN',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: 'Kesari – The Memory Studio',
        url: `${baseUrl}/`,
      },
      ...(Number.isFinite(Number(evt.basePrice)) && Number(evt.basePrice) > 0
        ? {
            offers: {
              '@type': 'Offer',
              price: String(evt.basePrice),
              priceCurrency: 'INR',
              url: canonicalUrl,
              availability: 'https://schema.org/InStock',
            },
          }
        : {}),
    });
  }

  if (post) {
    schemas.push({
      '@type': 'BlogPosting',
      headline: post.title,
      description: meta.description,
      image: [previewImage],
      datePublished: post.publishedAt || post.updatedAt,
      dateModified: post.updatedAt || post.publishedAt,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      author: { '@type': 'Organization', name: post.author || 'Kesari – The Memory Studio' },
      publisher: {
        '@type': 'Organization',
        name: 'Kesari – The Memory Studio',
        url: `${baseUrl}/`,
      },
    });
    if (Array.isArray(post.faqs) && post.faqs.length > 0) {
      schemas.push({
        '@type': 'FAQPage',
        mainEntity: post.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
  }

  // Specific FAQ schema for home, FAQ & SEO intent landing pages
  if (
    !post &&
    (target.subPage === 'faq' ||
      (!evt &&
        ['explore', 'venue-rental', 'jam-room', 'veg-venue', 'open-mic'].includes(target.section)))
  ) {
    schemas.push({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How much does it cost to rent Kesari Studio in Bangalore?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Starting rates are ₹1,000/hr for Grove Hall (up to 120 seating / 30 dance), ₹1,500/hr for Joy Hall (up to 35 seating), and ₹5,000/hr for a Full Kesari Studio private buyout (up to 150 guests).',
          },
        },
        {
          '@type': 'Question',
          name: 'Is Kesari a non-alcoholic and vegetarian venue in Bangalore?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Kesari – The Memory Studio is an alcohol-free, non-alcoholic venue with an in-house vegetarian café serving coffee, teas, mocktails, pasta, fries, Maggi, and snacks daily from 10:00 AM to 11:30 PM.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can we book Kesari for jamming sessions or band rehearsals?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Grove Hall and Joy Hall are available for acoustic jamming, band practice, open mics, and music circles with an Allen & Heath digital mixer, Shure mics, stage monitors, guitars, and keyboard.',
          },
        },
        {
          '@type': 'Question',
          name: 'Where is Kesari Studio located in Bangalore?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: '#33, 60 Feet Road, KHB Colony, 5th Block, Koramangala, Bengaluru – 560095.',
          },
        },
        {
          '@type': 'Question',
          name: 'Are parking, elevator, and changing room facilities available?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Street parking is available along 60 Feet Road and KHB Colony, and the building features elevator/lift access, dedicated changing rooms, and separate clean washrooms.',
          },
        },
      ],
    });
  }

  jsonLdScript.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': schemas,
  });
}
