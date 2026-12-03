import React, { useEffect, useRef, useState } from 'react';

interface LazySectionProps {
  children: React.ReactNode;
  minHeight?: string;
  rootMargin?: string;
  className?: string;
}

/**
 * Mounts heavy below-the-fold sections only when scrolled near the viewport,
 * preventing unnecessary image/media network requests on initial load.
 */
export const LazySection: React.FC<LazySectionProps> = ({
  children,
  minHeight = '180px',
  rootMargin = '260px 0px',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isVisible) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, rootMargin]);

  return (
    <div ref={hostRef} className={className} style={!isVisible ? { minHeight } : undefined}>
      {isVisible ? (
        children
      ) : (
        <div
          aria-hidden="true"
          className="w-full rounded-[24px] bg-white/[0.02] border border-white/[0.06] animate-pulse"
          style={{ minHeight }}
        />
      )}
    </div>
  );
};
