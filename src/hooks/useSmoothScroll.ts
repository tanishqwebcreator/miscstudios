import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';

export function useSmoothScroll(reduced: boolean) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reduced) {
      lenisRef.current = null;
      return;
    }
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      prevent: (node) =>
        Boolean(
          node instanceof Element &&
            node.closest('[data-lenis-prevent], .detail-dialog, .menu')
        ),
    });
    lenisRef.current = lenis;
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  const getLenis = useCallback(() => lenisRef.current, []);

  const stopScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const startScroll = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const scrollToHash = useCallback(
    (hash: string) => {
      if (!hash.startsWith('#')) return;
      const id = hash.slice(1);
      const target = id === 'top' || !id ? document.body : document.getElementById(id);
      if (!target) return;

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.start();
        lenis.scrollTo(target === document.body ? 0 : target, { offset: 0 });
      } else {
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
      try {
        history.pushState(null, '', `#${id || 'top'}`);
      } catch {
        // ignore history restrictions
      }
    },
    [reduced]
  );

  return { getLenis, stopScroll, startScroll, scrollToHash };
}
