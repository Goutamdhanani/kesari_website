import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  BlogFaq,
  BlogPost,
  BlogRichText,
  KESARI_INTERNAL_LINKS,
  KESARI_QUICK_COVER_IMAGES,
  evaluateBlogSeo,
  slugifyClient,
} from '../utils/blogUtils';

const STARTER_TEMPLATES: Array<{
  label: string;
  category: string;
  focusKeyword: string;
  title: string;
  content: string;
  faq: BlogFaq;
}> = [
  {
    label: 'Venue Rental Guide',
    category: 'Venue Guide',
    focusKeyword: 'venue to rent in bangalore',
    title: 'Guide to Booking an Event Venue in Koramangala, Bangalore',
    content: `Write a short 2-line opening explaining who this venue guide helps and why Koramangala 5th Block is convenient.

## Why Hosts Pick Kesari Studio

- Alcohol-free, calm atmosphere safe for all ages
- In-house vegetarian café with coffee, snacks, and mocktails
- Built-in stage, Allen & Heath mixer, and Shure microphones

## Spaces & Starting Rates

- **Grove Hall**: Up to 120 seating / 30 dance — starting at ₹1,000/hr
- **Joy Hall**: Up to 35 seating — starting at ₹1,500/hr
- **Full Studio Buyout**: Up to 150 guests — starting at ₹5,000/hr

Explore [Venue Rental Bangalore](/venue-rental-bangalore) or check the [Vegetarian Café Menu](/cafe).`,
    faq: {
      question: 'How early should we book Kesari Studio?',
      answer: 'For weekend evenings, enquire 1–2 weeks in advance via WhatsApp on +91 77605 39955.',
    },
  },
  {
    label: 'Jamming / Music Post',
    category: 'Jamming & Music',
    focusKeyword: 'jamming venue bangalore',
    title: 'Why Acoustic Jamming Nights Thrive in a Non-Alcoholic Room',
    content: `Open with a real moment from a jam night or explain what makes a great acoustic jam circle in Bengaluru.

## What Musicians Need for a Smooth Jam

- Clean sound monitoring and reliable Shure vocal microphones
- An attentive audience that listens to every chorus
- Easy load-in with elevator access and nearby street parking

See our [Jam Room Bangalore](/jam-room-bangalore) page or browse [Book Artists](/artists) to plan your next session.`,
    faq: {
      question: 'Can bands bring their own instruments?',
      answer: 'Yes. You can bring your own instruments and also use Kesari’s mixer, mics, monitors, guitars, and keyboard.',
    },
  },
  {
    label: 'Veg / Sober Celebration',
    category: 'Alcohol-Free & Veg',
    focusKeyword: 'alcohol-free venue bangalore',
    title: 'Planning a Veg & Alcohol-Free Birthday Party in Bangalore',
    content: `Share why families, students, and corporate teams look for welcoming non-alcoholic celebration spaces in Bengaluru.

## What Makes a Dry Party Unforgettable

1. Live acoustic music, open mic, or karaoke on a real stage
2. Fresh vegetarian snacks, coffee, mocktails, pasta, and fries
3. Comfortable seating for 20 to 150 guests without loud bar noise

Visit our [Veg & Alcohol-Free Venue](/alcohol-free-veg-venue-bangalore) page to enquire.`,
    faq: {
      question: 'Is this space good for kids and family events?',
      answer: 'Yes. Kesari is a non-alcoholic, vegetarian-friendly venue suited for all age groups.',
    },
  },
];

const KEYWORD_SUGGESTIONS = [
  'venue to rent in bangalore',
  'jam room koramangala',
  'jamming venue bangalore',
  'alcohol-free venue bangalore',
  'veg party venue koramangala',
  'open mic bangalore',
];

interface DraftState {
  id: string | null;
  title: string;
  slug: string;
  slugTouched: boolean;
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  focusKeyword: string;
  tagsText: string;
  category: string;
  author: string;
  coverImage: string;
  coverAlt: string;
  content: string;
  faqs: BlogFaq[];
  status: 'draft' | 'published';
}

const EMPTY_DRAFT: DraftState = {
  id: null,
  title: '',
  slug: '',
  slugTouched: false,
  seoTitle: '',
  metaDescription: '',
  excerpt: '',
  focusKeyword: '',
  tagsText: '',
  category: 'Venue Guide',
  author: 'Kesari Editorial Team',
  coverImage: '/assets/venue/kesari_venue_16.jpg',
  coverAlt: 'Grove Hall live stage at Kesari Studio Koramangala Bengaluru',
  content: '',
  faqs: [],
  status: 'draft',
};

function postToDraft(post: BlogPost): DraftState {
  return {
    id: post.id,
    title: post.title || '',
    slug: post.slug || '',
    slugTouched: true,
    seoTitle: post.seoTitle || '',
    metaDescription: post.metaDescription || '',
    excerpt: post.excerpt || '',
    focusKeyword: post.focusKeyword || '',
    tagsText: Array.isArray(post.tags) ? post.tags.join(', ') : '',
    category: post.category || 'Venue Guide',
    author: post.author || 'Kesari Editorial Team',
    coverImage: post.coverImage || '/assets/venue/kesari_venue_16.jpg',
    coverAlt: post.coverAlt || '',
    content: post.content || '',
    faqs: Array.isArray(post.faqs) ? post.faqs.map((f) => ({ ...f })) : [],
    status: post.status === 'published' ? 'published' : 'draft',
  };
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Browser canvas unavailable.'));
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const BlogAdminTab: React.FC = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'list' | 'edit'>('list');
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const getAuthHeaders = useCallback(() => {
    const token = window.sessionStorage.getItem('kesari_admin_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const flash = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ text, type });
    window.setTimeout(() => setNotice(null), 4000);
  }, []);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog', { headers: getAuthHeaders() });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.posts)) {
        setPosts(data.posts);
      }
    } catch {
      flash('Could not load blog posts.', 'err');
    } finally {
      setLoading(false);
    }
  }, [flash, getAuthHeaders]);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  const seoEval = useMemo(() => evaluateBlogSeo(draft), [draft]);

  const startNew = (tpl?: (typeof STARTER_TEMPLATES)[number]) => {
    if (tpl) {
      setDraft({
        ...EMPTY_DRAFT,
        title: tpl.title,
        slug: slugifyClient(tpl.title),
        slugTouched: false,
        category: tpl.category,
        focusKeyword: tpl.focusKeyword,
        content: tpl.content,
        faqs: [tpl.faq],
        excerpt: '',
        metaDescription: '',
      });
    } else {
      setDraft({ ...EMPTY_DRAFT });
    }
    setShowPreview(false);
    setMode('edit');
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraft((d) => ({ ...d, content: `${d.content}${d.content ? '\n\n' : ''}${snippet}` }));
      return;
    }
    const start = el.selectionStart ?? draft.content.length;
    const end = el.selectionEnd ?? draft.content.length;
    const before = draft.content.slice(0, start);
    const after = draft.content.slice(end);
    const next = `${before}${snippet}${after}`;
    setDraft((d) => ({ ...d, content: next }));
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (marker: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) return insertAtCursor(`${marker}${fallbackText}${marker}`);
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = draft.content.slice(start, end) || fallbackText;
    insertAtCursor(`${marker}${selected}${marker}`);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await fetch('/api/admin/blog/upload', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.url) {
        throw new Error(data?.error || 'Upload failed.');
      }
      setDraft((d) => ({
        ...d,
        coverImage: data.url,
        coverAlt: d.coverAlt || d.title || 'Kesari Studio Koramangala Bengaluru',
      }));
      flash('Cover photo uploaded!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Upload failed.', 'err');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (nextStatus: 'draft' | 'published') => {
    if (!draft.title.trim()) {
      flash('Please enter an article title first.', 'err');
      return;
    }
    if (!draft.content.trim()) {
      flash('Please write some article content before saving.', 'err');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: draft.title.trim(),
        slug: draft.slug.trim() || slugifyClient(draft.title),
        seoTitle: draft.seoTitle.trim() || `${draft.title.trim()} | Kesari – The Memory Studio`,
        metaDescription: draft.metaDescription.trim() || draft.excerpt.trim(),
        excerpt: draft.excerpt.trim(),
        focusKeyword: draft.focusKeyword.trim(),
        tags: draft.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        category: draft.category,
        author: draft.author.trim() || 'Kesari Editorial Team',
        coverImage: draft.coverImage.trim(),
        coverAlt: draft.coverAlt.trim() || `${draft.title.trim()} at Kesari Studio Koramangala`,
        content: draft.content,
        faqs: draft.faqs.filter((f) => f.question.trim() && f.answer.trim()),
        status: nextStatus,
      };
      const url = draft.id ? `/api/admin/blog/${encodeURIComponent(draft.id)}` : '/api/admin/blog';
      const method = draft.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.post) {
        throw new Error(data?.error || 'Could not save article.');
      }
      setDraft(postToDraft(data.post));
      await fetchPosts();
      flash(
        nextStatus === 'published'
          ? 'Published live! Google, sitemap & AI files updated.'
          : 'Saved as draft.'
      );
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Save failed.', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPost) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const res = await fetch(`/api/admin/blog/${encodeURIComponent(post.id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchPosts();
        flash(nextStatus === 'published' ? 'Article published live!' : 'Moved to drafts.');
      }
    } catch {
      flash('Could not change publish status.', 'err');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/blog/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data?.ok) {
        setDeleteId(null);
        await fetchPosts();
        flash('Article deleted.');
      }
    } catch {
      flash('Delete failed.', 'err');
    }
  };

  const scoreTone =
    seoEval.score >= 80
      ? 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15'
      : seoEval.score >= 55
        ? 'text-amber-300 border-amber-400/40 bg-amber-500/15'
        : 'text-rose-300 border-rose-400/40 bg-rose-500/15';

  // ── LIST VIEW ─────────────────────────────────────────────────────────────
  if (mode === 'list') {
    return (
      <section className="space-y-5">
        {notice && (
          <div
            className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
              notice.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="rounded-[24px] bg-white/[0.04] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#D8FF48]" />
              SEO Blog Writer
            </h3>
            <p className="text-xs sm:text-sm text-white/60">
              Write simple articles for Google, ChatGPT &amp; Gemini. No coding needed — published posts auto-join your sitemap &amp; AI guide.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <a
              href="/blog"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Blog
            </a>
            <button
              type="button"
              onClick={() => startNew()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D8FF48] hover:bg-[#c8f034] text-black text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Write New Article
            </button>
          </div>
        </div>

        {/* Starter Templates for Non-Tech Writers */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-white/45 font-semibold px-1">
            Start Fast with a Ready Template
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => startNew(tpl)}
                className="text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-white">{tpl.label}</span>
                <Sparkles className="w-3.5 h-3.5 text-[#D8FF48] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Articles List */}
        {loading ? (
          <div className="p-8 text-center text-sm text-white/50">Loading articles…</div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-white/55">
            No blog posts yet. Click <strong>Write New Article</strong> or pick a template above.
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => {
              const ev = evaluateBlogSeo({
                title: post.title,
                slug: post.slug,
                seoTitle: post.seoTitle || '',
                metaDescription: post.metaDescription || '',
                focusKeyword: post.focusKeyword || '',
                coverImage: post.coverImage || '',
                coverAlt: post.coverAlt || '',
                content: post.content || '',
                faqs: post.faqs || [],
              });
              return (
                <article
                  key={post.id}
                  className="rounded-2xl bg-[#0B0C12] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  {post.coverImage && (
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt || post.title}
                      className="w-full sm:w-28 h-24 sm:h-20 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                      <span
                        className={`px-2 py-0.5 rounded-full border ${
                          post.status === 'published'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                            : 'bg-white/10 text-white/65 border-white/15'
                        }`}
                      >
                        {post.status === 'published' ? 'Live' : 'Draft'}
                      </span>
                      <span className="text-[#D8FF48]">{post.category || 'Venue Guide'}</span>
                      <span className="text-white/45">SEO {ev.score}/100</span>
                      <span className="text-white/40">{ev.wordCount} words</span>
                    </div>
                    <h4 className="text-sm sm:text-base font-semibold text-white truncate">
                      {post.title}
                    </h4>
                    <p className="text-xs text-white/50 truncate">/blog/{post.slug}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(postToDraft(post));
                        setShowPreview(false);
                        setMode('edit');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    {post.status === 'published' && (
                      <a
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 text-xs font-medium text-white/80"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(post)}
                      className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 text-xs font-medium text-white/80 cursor-pointer"
                    >
                      {post.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    {deleteId === post.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        className="px-3 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteId(post.id)}
                        aria-label="Delete article"
                        className="p-2 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-white/60 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // ── EDITOR VIEW ───────────────────────────────────────────────────────────
  const previewSlug = draft.slug || slugifyClient(draft.title) || 'your-article-link';
  const previewTitle = (draft.seoTitle || draft.title || 'Your Article Title').slice(0, 68);
  const previewDesc = (
    draft.metaDescription ||
    draft.excerpt ||
    'Write a short summary so readers click your guide on Google Search.'
  ).slice(0, 165);

  return (
    <section className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setMode('list');
            void fetchPosts();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/10 text-xs font-semibold text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Articles
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${scoreTone}`}>
            SEO Score: {seoEval.score}/100
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('published')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D8FF48] hover:bg-[#c8f034] text-black text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {draft.status === 'published' ? 'Update Live Post' : 'Publish Live'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
            notice.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Simple Writing Workflow */}
        <div className="lg:col-span-8 space-y-4">
          {/* Step 1: Basics */}
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-4">
            <h4 className="text-sm font-bold text-white">1. Article Title &amp; Topic</h4>
            <div className="space-y-1.5">
              <label className="text-xs text-white/70 font-medium">Article Title *</label>
              <input
                type="text"
                value={draft.title}
                placeholder="e.g. Best Alcohol-Free Venue for Birthday Parties in Bangalore"
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((d) => ({
                    ...d,
                    title: val,
                    slug: d.slugTouched ? d.slug : slugifyClient(val),
                  }));
                }}
                className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-sm sm:text-base text-white placeholder:text-white/30 focus:outline-none focus:border-[#D8FF48]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-white/70 font-medium">Category</label>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                  className="w-full rounded-xl bg-[#13141C] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D8FF48]"
                >
                  {BLOG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-white/70 font-medium">Web Link (auto-created)</label>
                <input
                  type="text"
                  value={draft.slug}
                  placeholder="best-venue-bangalore"
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      slugTouched: true,
                      slug: slugifyClient(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#D8FF48]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-white/70 font-medium">
                Main Google Search Phrase (what people type to find this article)
              </label>
              <input
                type="text"
                value={draft.focusKeyword}
                placeholder="e.g. jamming venue bangalore"
                onChange={(e) => setDraft((d) => ({ ...d, focusKeyword: e.target.value }))}
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#D8FF48]"
              />
              <div className="flex flex-wrap gap-1.5">
                {KEYWORD_SUGGESTIONS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, focusKeyword: kw }))}
                    className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/70 hover:text-white cursor-pointer"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 2: Content Editor */}
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-white">2. Write Your Article</h4>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {showPreview ? 'Back to Writing' : 'Preview Article'}
              </button>
            </div>

            {!showPreview && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => insertAtCursor('\n\n## New Section Heading\n\n')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                  >
                    + Subheading
                  </button>
                  <button
                    type="button"
                    onClick={() => insertAtCursor('\n- Bullet point here')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    + Bullet
                  </button>
                  <button
                    type="button"
                    onClick={() => insertAtCursor('\n1. Step or tip here')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    + Number
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelection('**', 'important text')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                  >
                    Bold
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelection('*', 'italic text')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs italic text-white cursor-pointer"
                  >
                    Italic
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  value={draft.content}
                  onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                  rows={14}
                  placeholder="Write naturally here — just like sending a helpful WhatsApp or Google Doc guide. Use the buttons above to add headings, bullets, or links."
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 leading-relaxed focus:outline-none focus:border-[#D8FF48] resize-y"
                />

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-white/55 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#D8FF48]" />
                    One-click internal links (helps Google rank your Kesari pages):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {KESARI_INTERNAL_LINKS.map((lnk) => (
                      <button
                        key={lnk.path}
                        type="button"
                        onClick={() => insertAtCursor(`[${lnk.label}](${lnk.path})`)}
                        className="px-2.5 py-1 rounded-full bg-[#D8FF48]/10 hover:bg-[#D8FF48]/20 border border-[#D8FF48]/25 text-[10.5px] font-medium text-[#D8FF48] cursor-pointer"
                      >
                        + {lnk.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {showPreview && (
              <div className="rounded-xl bg-[#050507] border border-white/10 p-5 space-y-4">
                <h2 className="text-xl font-bold text-white">{draft.title || 'Article Title'}</h2>
                <BlogRichText content={draft.content || 'Start writing to see preview.'} />
              </div>
            )}

            <p className="text-[11px] text-white/45">
              {seoEval.wordCount} words · ~{seoEval.readingTime} min read
            </p>
          </div>

          {/* Step 3: Cover Photo */}
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-[#D8FF48]" />
                3. Cover Photo
              </h4>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading…' : 'Upload from Phone / PC'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {KESARI_QUICK_COVER_IMAGES.map((img) => {
                const active = draft.coverImage === img.url;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, coverImage: img.url, coverAlt: img.alt }))
                    }
                    className={`rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      active ? 'border-[#D8FF48]' : 'border-white/10 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-14 object-cover" />
                    <span className="block px-1 py-1 text-[9.5px] text-white/80 truncate bg-black/70">
                      {img.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-white/70">Image Link (auto-filled when chosen)</label>
                <input
                  type="text"
                  value={draft.coverImage}
                  onChange={(e) => setDraft((d) => ({ ...d, coverImage: e.target.value }))}
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/70">Describe Photo (for Google Images)</label>
                <input
                  type="text"
                  value={draft.coverAlt}
                  placeholder="e.g. Acoustic stage inside Kesari Koramangala"
                  onChange={(e) => setDraft((d) => ({ ...d, coverAlt: e.target.value }))}
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Step 4: Optional Google Summary & Tags */}
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-3">
            <h4 className="text-sm font-bold text-white">4. Google Summary &amp; Tags</h4>
            <div className="space-y-1">
              <label className="text-xs text-white/70">Short Title on Google (optional)</label>
              <input
                type="text"
                value={draft.seoTitle}
                placeholder={`${draft.title || 'Your Article Title'} | Kesari Studio`}
                onChange={(e) => setDraft((d) => ({ ...d, seoTitle: e.target.value }))}
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-white/70">
                Short Summary Shown on Google &amp; WhatsApp (80–160 chars ideal)
              </label>
              <textarea
                rows={2}
                value={draft.metaDescription}
                placeholder="Write 1–2 sentences explaining what readers will learn."
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    metaDescription: e.target.value,
                    excerpt: d.excerpt ? d.excerpt : e.target.value,
                  }))
                }
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-white/70">Tags (comma separated)</label>
                <input
                  type="text"
                  value={draft.tagsText}
                  placeholder="koramangala, jam room, veg venue"
                  onChange={(e) => setDraft((d) => ({ ...d, tagsText: e.target.value }))}
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/70">Author Name</label>
                <input
                  type="text"
                  value={draft.author}
                  onChange={(e) => setDraft((d) => ({ ...d, author: e.target.value }))}
                  className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Step 5: FAQ Cards (Rich Results + AI Answers) */}
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-white">5. Questions &amp; Answers (Bonus for Google &amp; AI)</h4>
                <p className="text-[11px] text-white/50">
                  ChatGPT, Gemini &amp; Google love clear Q&amp;A blocks.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({ ...d, faqs: [...d.faqs, { question: '', answer: '' }] }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Q&amp;A
              </button>
            </div>
            {draft.faqs.map((faq, idx) => (
              <div key={idx} className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={faq.question}
                    placeholder="Question (e.g. Is parking available?)"
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setDraft((d) => ({ ...d, faqs: next }));
                    }}
                    className="flex-1 rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, faqs: d.faqs.filter((_, i) => i !== idx) }))
                    }
                    className="p-2 text-white/45 hover:text-rose-300 cursor-pointer"
                    aria-label="Remove FAQ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  placeholder="Short, clear answer."
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setDraft((d) => ({ ...d, faqs: next }));
                  }}
                  className="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Live Google Preview + Plain-English SEO Coach */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#D8FF48]" />
              Live Google Preview
            </p>
            <div className="rounded-xl bg-white p-3.5 space-y-1">
              <p className="text-[11px] text-emerald-700 truncate">
                https://thekesari.com › blog › {previewSlug}
              </p>
              <p className="text-sm font-semibold text-[#1a0dab] leading-snug">
                {previewTitle}
              </p>
              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {previewDesc}
              </p>
            </div>
            {draft.status === 'published' && draft.slug && (
              <a
                href={`/blog/${draft.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View Live Article
              </a>
            )}
          </div>

          <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                SEO Checklist
              </p>
              <span className="text-sm font-bold text-[#D8FF48]">{seoEval.score}/100</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${seoEval.score}%`,
                  background:
                    seoEval.score >= 80
                      ? '#34D399'
                      : seoEval.score >= 55
                        ? '#FBBF24'
                        : '#FB7185',
                }}
              />
            </div>
            <ul className="space-y-2.5 pt-1">
              {seoEval.checks.map((chk) => (
                <li key={chk.id} className="flex items-start gap-2 text-xs">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      chk.ok ? 'text-emerald-400' : 'text-white/25'
                    }`}
                  />
                  <div className="space-y-0.5">
                    <p className={chk.ok ? 'text-white font-medium' : 'text-white/70'}>
                      {chk.label}
                    </p>
                    {!chk.ok && <p className="text-[11px] text-white/45 leading-snug">{chk.tip}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
};
