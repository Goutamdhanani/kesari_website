const preloadedImages = new Set<string>();
const prefetchedChunks = new Set<string>();

/** Preload a single image URL once into the browser cache. */
export function preloadImage(src?: string): void {
  if (!src || typeof window === 'undefined') return;
  if (preloadedImages.has(src)) return;
  preloadedImages.add(src);
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
}

/** Preload a list of image URLs safely in the background. */
export function preloadImages(urls: Array<string | undefined>): void {
  for (const url of urls) {
    preloadImage(url);
  }
}

/** Preload a lazy-loaded JS module chunk once (e.g. on hover/touchstart or idle). */
export function prefetchChunk(key: string, loader: () => Promise<unknown>): void {
  if (prefetchedChunks.has(key)) return;
  prefetchedChunks.add(key);
  loader().catch(() => {
    prefetchedChunks.delete(key);
  });
}

/** Schedule low-priority background work after first paint / hero load. */
export function runWhenIdle(fn: () => void, timeoutMs = 1800): () => void {
  if (typeof window === 'undefined') return () => {};
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof ric === 'function') {
    const id = ric(fn, { timeout: timeoutMs });
    return () => {
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      cic?.(id);
    };
  }
  const timer = window.setTimeout(fn, 1200);
  return () => window.clearTimeout(timer);
}
