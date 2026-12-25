import { useEffect, useState, type CSSProperties } from 'react';

/**
 * Tracks window.visualViewport height/offset so fixed modals stay inside
 * the currently visible screen area above Samsung Internet toolbars and keyboards.
 */
export function useVisibleViewport(): {
  viewportStyle: CSSProperties;
  maxSheetHeightStyle: CSSProperties;
} {
  const [vv, setVv] = useState<{ height: number; offsetTop: number } | null>(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return null;
    return {
      height: Math.round(window.visualViewport.height),
      offsetTop: Math.round(window.visualViewport.offsetTop),
    };
  });

  useEffect(() => {
    const vp = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vp) return;
    const sync = () => {
      setVv({
        height: Math.round(vp.height),
        offsetTop: Math.round(vp.offsetTop),
      });
    };
    sync();
    vp.addEventListener('resize', sync);
    vp.addEventListener('scroll', sync);
    return () => {
      vp.removeEventListener('resize', sync);
      vp.removeEventListener('scroll', sync);
    };
  }, []);

  if (!vv) {
    return {
      viewportStyle: { height: '100dvh' },
      maxSheetHeightStyle: { maxHeight: '94dvh' },
    };
  }

  return {
    viewportStyle: {
      top: `${vv.offsetTop}px`,
      height: `${vv.height}px`,
      bottom: 'auto',
    },
    maxSheetHeightStyle: {
      maxHeight: `${Math.max(320, vv.height - 12)}px`,
    },
  };
}
