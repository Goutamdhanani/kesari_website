import React from 'react';

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  seoTitle?: string;
  metaDescription?: string;
  excerpt?: string;
  focusKeyword?: string;
  tags?: string[];
  category?: string;
  author?: string;
  coverImage?: string;
  coverAlt?: string;
  content: string;
  faqs?: BlogFaq[];
  status: 'draft' | 'published';
  readingTimeMin?: number;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const BLOG_CATEGORIES = [
  'Venue Guide',
  'Jamming & Music',
  'Alcohol-Free & Veg',
  'Open Mic & Live Shows',
  'Event Planning',
  'Studio News',
];

export const KESARI_QUICK_COVER_IMAGES = [
  { label: 'Main Stage & AV', url: '/assets/venue/kesari_venue_16.jpg', alt: 'Grove Hall live stage at Kesari Studio Koramangala Bengaluru' },
  { label: 'Jam Room Stage', url: '/assets/venue/kesari_venue_17.jpg', alt: 'Acoustic jamming setup at Kesari Studio Koramangala Bengaluru' },
  { label: 'Candlelight Hall', url: '/assets/venue/kesari_venue_09.jpg', alt: 'Candlelight alcohol-free event hall at Kesari Koramangala Bengaluru' },
  { label: 'Joy Hall Lounge', url: '/assets/venue/kesari_venue_03.jpg', alt: 'Joy Hall intimate lounge seating at Kesari Koramangala Bengaluru' },
  { label: 'Veg Café Corner', url: '/assets/venue/kesari_venue_18.jpg', alt: 'Kesari vegetarian café dining area in Koramangala Bengaluru' },
  { label: 'Birthday Setup', url: '/assets/venue/kesari_venue_08.jpg', alt: 'Private birthday setup inside Kesari Studio Koramangala Bengaluru' },
];

export const KESARI_INTERNAL_LINKS = [
  { label: 'Venue Rental Bangalore', path: '/venue-rental-bangalore' },
  { label: 'Jam Room Bangalore', path: '/jam-room-bangalore' },
  { label: 'Veg & Alcohol-Free Venue', path: '/alcohol-free-veg-venue-bangalore' },
  { label: 'Open Mic Bangalore', path: '/open-mic-bangalore' },
  { label: 'Live Events Schedule', path: '/schedule' },
  { label: 'Book Artists', path: '/artists' },
  { label: 'Vegetarian Café Menu', path: '/cafe' },
  { label: 'Corporate Events', path: '/connect/corporate' },
];

export function slugifyClient(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function countWords(text: string): number {
  return String(text || '')
    .replace(/[#*_`>\[\]()-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function estimateReadingTime(text: string): number {
  return Math.max(1, Math.round(countWords(text) / 200));
}

export interface SeoCheckItem {
  id: string;
  label: string;
  tip: string;
  ok: boolean;
  points: number;
}

export function evaluateBlogSeo(draft: {
  title: string;
  slug: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  coverImage: string;
  coverAlt: string;
  content: string;
  faqs: BlogFaq[];
}): { score: number; checks: SeoCheckItem[]; wordCount: number; readingTime: number } {
  const title = (draft.seoTitle || draft.title || '').trim();
  const slug = (draft.slug || slugifyClient(draft.title)).trim().toLowerCase();
  const desc = (draft.metaDescription || '').trim();
  const kw = (draft.focusKeyword || '').trim().toLowerCase();
  const content = (draft.content || '').trim();
  const lowerContent = content.toLowerCase();
  const wordCount = countWords(content);
  const readingTime = estimateReadingTime(content);

  const kwWords = kw.split(/\s+/).filter((w) => w.length > 2);
  const hasKwInTitle = kw ? kwWords.every((w) => title.toLowerCase().includes(w)) : false;
  const hasKwInBody = kw ? kwWords.every((w) => lowerContent.includes(w)) : false;
  const hasKwInSlug = kw ? kwWords.some((w) => slug.includes(w)) : false;
  const hasHeading = /^#{2,3}\s+/m.test(content);
  const hasInternalLink = /\]\(\/[a-z0-9/_-]+\)/i.test(content);
  const hasFaq = (draft.faqs || []).some((f) => f.question.trim() && f.answer.trim());

  const checks: SeoCheckItem[] = [
    {
      id: 'title',
      label: `Search title (${title.length}/65 chars)`,
      tip: 'Keep it clear and between 30–65 characters.',
      ok: title.length >= 30 && title.length <= 70,
      points: 15,
    },
    {
      id: 'desc',
      label: `Google summary (${desc.length}/160 chars)`,
      tip: 'Write 80–160 characters summarizing why readers should click.',
      ok: desc.length >= 80 && desc.length <= 165,
      points: 15,
    },
    {
      id: 'keyword',
      label: 'Focus phrase in title & article',
      tip: 'Pick a search phrase (e.g. "jam room bangalore") and use it in the title and body.',
      ok: Boolean(kw) && hasKwInTitle && hasKwInBody,
      points: 20,
    },
    {
      id: 'slug',
      label: 'Clean URL web address',
      tip: 'Short, readable link containing your main topic.',
      ok: slug.length >= 8 && (!kw || hasKwInSlug),
      points: 10,
    },
    {
      id: 'length',
      label: `Article length (${wordCount} words)`,
      tip: 'Aim for at least 250 words so Google and AI tools treat it as a complete guide.',
      ok: wordCount >= 250,
      points: 15,
    },
    {
      id: 'headings',
      label: 'Subheadings added',
      tip: 'Break up text with "+ Subheading" so readers can skim easily.',
      ok: hasHeading,
      points: 10,
    },
    {
      id: 'cover',
      label: 'Cover photo & image description',
      tip: 'Pick or upload a cover photo and fill in what the photo shows (alt text).',
      ok: Boolean(draft.coverImage.trim()) && draft.coverAlt.trim().length >= 8,
      points: 10,
    },
    {
      id: 'links',
      label: 'Link to a Kesari page',
      tip: 'Use a quick link button below the editor (e.g. Venue Rental or Café Menu).',
      ok: hasInternalLink,
      points: 5,
    },
  ];

  let score = checks.reduce((sum, c) => sum + (c.ok ? c.points : 0), 0);
  if (hasFaq && score < 100) {
    score = Math.min(100, score + 5);
  }
  return { score, checks, wordCount, readingTime };
}

function renderInline(
  text: string,
  onNavigatePath?: (path: string) => void,
  keyPrefix = 'in'
): React.ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const url = linkMatch[2].trim();
      const isInternal = url.startsWith('/') && !url.startsWith('//');
      const isHttp = /^https?:\/\//i.test(url);
      if (isInternal) {
        return (
          <a
            key={key}
            href={url}
            onClick={(e) => {
              if (onNavigatePath) {
                e.preventDefault();
                onNavigatePath(url);
              }
            }}
            className="text-[#D8FF48] underline decoration-[#D8FF48]/40 underline-offset-4 hover:decoration-[#D8FF48] transition-colors"
          >
            {label}
          </a>
        );
      }
      if (isHttp) {
        return (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#D8FF48] underline decoration-[#D8FF48]/40 underline-offset-4 hover:decoration-[#D8FF48] transition-colors"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={key}>{label}</React.Fragment>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-white/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export const BlogRichText: React.FC<{
  content: string;
  onNavigatePath?: (path: string) => void;
}> = ({ content, onNavigatePath }) => {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let ulItems: string[] = [];
  let olItems: string[] = [];

  const flushLists = (idx: number) => {
    if (ulItems.length > 0) {
      const items = ulItems;
      ulItems = [];
      blocks.push(
        <ul key={`ul-${idx}`} className="list-disc pl-6 space-y-2 text-sm sm:text-base text-white/80 leading-relaxed">
          {items.map((item, i) => (
            <li key={i}>{renderInline(item, onNavigatePath, `ul-${idx}-${i}`)}</li>
          ))}
        </ul>
      );
    }
    if (olItems.length > 0) {
      const items = olItems;
      olItems = [];
      blocks.push(
        <ol key={`ol-${idx}`} className="list-decimal pl-6 space-y-2 text-sm sm:text-base text-white/80 leading-relaxed">
          {items.map((item, i) => (
            <li key={i}>{renderInline(item, onNavigatePath, `ol-${idx}-${i}`)}</li>
          ))}
        </ol>
      );
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushLists(idx);
      return;
    }
    if (line.startsWith('### ')) {
      flushLists(idx);
      blocks.push(
        <h3 key={`h3-${idx}`} className="text-base sm:text-lg font-semibold text-white pt-3">
          {renderInline(line.slice(4), onNavigatePath, `h3-${idx}`)}
        </h3>
      );
    } else if (line.startsWith('## ') || line.startsWith('# ')) {
      flushLists(idx);
      const headingText = line.startsWith('## ') ? line.slice(3) : line.slice(2);
      blocks.push(
        <h2 key={`h2-${idx}`} className="text-xl sm:text-2xl font-bold text-white tracking-tight pt-4">
          {renderInline(headingText, onNavigatePath, `h2-${idx}`)}
        </h2>
      );
    } else if (/^[-*]\s+/.test(line)) {
      if (olItems.length > 0) flushLists(idx);
      ulItems.push(line.replace(/^[-*]\s+/, ''));
    } else if (/^\d+\.\s+/.test(line)) {
      if (ulItems.length > 0) flushLists(idx);
      olItems.push(line.replace(/^\d+\.\s+/, ''));
    } else {
      flushLists(idx);
      blocks.push(
        <p key={`p-${idx}`} className="text-sm sm:text-base text-white/80 leading-relaxed">
          {renderInline(line, onNavigatePath, `p-${idx}`)}
        </p>
      );
    }
  });
  flushLists(lines.length);

  return <div className="space-y-4">{blocks}</div>;
};
