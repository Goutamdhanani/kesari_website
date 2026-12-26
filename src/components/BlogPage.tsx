import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { BlogPost, BlogRichText } from '../utils/blogUtils';

interface BlogPageProps {
  posts: BlogPost[];
  loading: boolean;
  activeSlug?: string;
  onSelectPost: (slug: string) => void;
  onBackToList: () => void;
  onNavigatePath: (path: string) => void;
  onEnquireSpace: (concept: string) => void;
}

function formatBlogDate(iso?: string | null): string {
  if (!iso) return 'Kesari Guide';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return 'Kesari Guide';
  }
}

export const BlogPage: React.FC<BlogPageProps> = ({
  posts,
  loading,
  activeSlug,
  onSelectPost,
  onBackToList,
  onNavigatePath,
  onEnquireSpace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copied, setCopied] = useState(false);

  const activePost = useMemo(
    () => (activeSlug ? posts.find((p) => p.slug === activeSlug) : undefined),
    [posts, activeSlug]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.category) set.add(p.category);
    }
    return ['All', ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(
    () =>
      selectedCategory === 'All'
        ? posts
        : posts.filter((p) => (p.category || 'Venue Guide') === selectedCategory),
    [posts, selectedCategory]
  );

  if (loading && !activePost) {
    return (
      <div className="space-y-4 py-4">
        <div className="h-10 w-56 rounded-2xl bg-white/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-72 rounded-[24px] bg-white/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // Single article view
  if (activeSlug) {
    if (!activePost) {
      return (
        <section className="rounded-[26px] bg-[#0B0C12] border border-white/10 p-8 text-center space-y-4">
          <h1 className="text-xl sm:text-2xl font-bold text-white">Article Not Found</h1>
          <p className="text-sm text-white/60">
            This guide may have been moved or unpublished.
          </p>
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D8FF48] text-black text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Blog</span>
          </button>
        </section>
      );
    }

    const related = posts.filter((p) => p.slug !== activePost.slug).slice(0, 3);
    const shareUrl = `https://thekesari.com/blog/${activePost.slug}`;

    return (
      <article className="max-w-4xl mx-auto space-y-7 pb-6">
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Guides</span>
        </button>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-white/60">
            <span className="px-3 py-1 rounded-full bg-[#D8FF48]/12 border border-[#D8FF48]/30 text-[#D8FF48] uppercase tracking-wider">
              {activePost.category || 'Venue Guide'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatBlogDate(activePost.publishedAt || activePost.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {activePost.readingTimeMin || 3} min read
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
            {activePost.title}
          </h1>

          {activePost.excerpt && (
            <p className="text-sm sm:text-lg text-white/70 leading-relaxed">
              {activePost.excerpt}
            </p>
          )}

          {activePost.coverImage && (
            <div className="rounded-[24px] overflow-hidden border border-white/10 bg-[#0B0C12]">
              <img
                src={activePost.coverImage}
                alt={activePost.coverAlt || activePost.title}
                className="w-full h-[240px] sm:h-[380px] object-cover"
              />
            </div>
          )}
        </header>

        {/* Body */}
        <section className="rounded-[26px] bg-[#0B0C12] border border-white/10 p-5 sm:p-8">
          <BlogRichText content={activePost.content} onNavigatePath={onNavigatePath} />
        </section>

        {/* FAQs */}
        {Array.isArray(activePost.faqs) && activePost.faqs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-semibold text-white px-1">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2.5">
              {activePost.faqs.map((faq, idx) => (
                <details
                  key={idx}
                  className="group rounded-[20px] bg-[#0B0C12] border border-white/10 px-5 py-4"
                >
                  <summary className="list-none flex items-center justify-between gap-3 cursor-pointer text-sm sm:text-base font-medium text-white">
                    <span>{faq.question}</span>
                    <span className="text-white/45 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                  </summary>
                  <p className="mt-2.5 text-xs sm:text-sm text-white/70 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Tags + Share + CTA */}
        <section className="rounded-[24px] bg-white/[0.04] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-white">
              Plan your event or jam session at Kesari, Koramangala
            </p>
            <p className="text-xs text-white/60">
              Alcohol-free, vegetarian café, pro sound system · #33, 60 Feet Road, 5th Block, Bengaluru
            </p>
            {Array.isArray(activePost.tags) && activePost.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activePost.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[10px] text-white/60"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEnquireSpace(`Blog Enquiry: ${activePost.title}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D8FF48] hover:bg-[#c8f034] text-black text-xs font-semibold cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Enquire Now</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl).catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>
          </div>
        </section>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-base sm:text-lg font-semibold text-white px-1">
              More Guides from Kesari
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {related.map((p) => (
                <a
                  key={p.id}
                  href={`/blog/${p.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectPost(p.slug);
                  }}
                  className="group rounded-[20px] overflow-hidden bg-[#0B0C12] border border-white/10 hover:border-white/25 transition-colors flex flex-col"
                >
                  {p.coverImage && (
                    <img
                      src={p.coverImage}
                      alt={p.coverAlt || p.title}
                      loading="lazy"
                      className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="p-4 space-y-1.5 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#D8FF48]">
                      {p.category || 'Guide'}
                    </p>
                    <h3 className="text-sm font-semibold text-white line-clamp-2">
                      {p.title}
                    </h3>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  // Blog index view
  return (
    <section className="space-y-6 pb-6">
      <header className="rounded-[28px] bg-[#0B0C12] border border-white/10 p-6 sm:p-8 space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8FF48]/12 border border-[#D8FF48]/30 text-[11px] font-semibold uppercase tracking-wider text-[#D8FF48]">
          <BookOpen className="w-3.5 h-3.5" />
          Kesari Blog &amp; Guides
        </span>
        <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
          Venue, Jamming &amp; Event Guides for Bengaluru
        </h1>
        <p className="text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
          Honest tips on renting event spaces, booking acoustic jam rooms, hosting alcohol-free vegetarian celebrations, and running live open mics in Koramangala.
        </p>
      </header>

      {categories.length > 2 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#D8FF48] text-black'
                  : 'bg-white/[0.06] border border-white/10 text-white/70 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {filteredPosts.length === 0 ? (
        <div className="rounded-[24px] bg-[#0B0C12] border border-white/10 p-10 text-center text-sm text-white/55">
          No articles published yet. Check back soon!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => (
            <a
              key={post.id}
              href={`/blog/${post.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectPost(post.slug);
              }}
              className="group rounded-[24px] overflow-hidden bg-[#0B0C12] border border-white/10 hover:border-[#D8FF48]/40 transition-all flex flex-col"
            >
              {post.coverImage && (
                <div className="h-44 overflow-hidden bg-black">
                  <img
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-white/50">
                    <span className="text-[#D8FF48] font-medium truncate">
                      {post.category || 'Venue Guide'}
                    </span>
                    <span className="shrink-0">{post.readingTimeMin || 3} min read</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-white leading-snug group-hover:text-[#D8FF48] transition-colors">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p className="text-xs sm:text-sm text-white/65 line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D8FF48]">
                  Read guide <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
};
