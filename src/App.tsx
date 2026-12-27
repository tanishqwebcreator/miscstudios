import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Approach } from './components/Approach';
import { ContactForm } from './components/ContactForm';
import { DetailView } from './components/DetailView';
import { FAQ } from './components/FAQ';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LoadingScreen } from './components/LoadingScreen';
import { NavigationMenu } from './components/NavigationMenu';
import { Pricing } from './components/Pricing';
import { ProcessDial } from './components/ProcessDial';
import { WorkOrbit } from './components/WorkOrbit';
import { mountCursorHalo } from './engines/particleField';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useSmoothScroll } from './hooks/useSmoothScroll';

export default function App() {
  const reduced = useReducedMotion();
  const { getLenis, stopScroll, startScroll, scrollToHash } = useSmoothScroll(reduced);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDetail, setActiveDetail] = useState<string | null>(null);
  const [selectedSizeRequest, setSelectedSizeRequest] = useState<{
    size: '' | 'small' | 'larger' | 'unknown';
    seq: number;
  }>({ size: '', seq: 0 });

  const introResolveRef = useRef<((rect: DOMRect | null) => void) | null>(null);
  const introPromise = useMemo(
    () =>
      new Promise<DOMRect | null>((resolve) => {
        introResolveRef.current = resolve;
      }),
    []
  );

  const handleIntroComplete = useCallback((rect: DOMRect | null) => {
    introResolveRef.current?.(rect);
  }, []);

  const handleOpenMenu = useCallback(() => {
    setMenuOpen(true);
    stopScroll();
  }, [stopScroll]);

  const handleCloseMenu = useCallback(() => {
    setMenuOpen(false);
    if (!activeDetail) startScroll();
  }, [activeDetail, startScroll]);

  const handleOpenDetail = useCallback(
    (href: string) => {
      setActiveDetail(href);
      stopScroll();
    },
    [stopScroll]
  );

  const handleCloseDetail = useCallback(() => {
    setActiveDetail(null);
    if (!menuOpen) startScroll();
  }, [menuOpen, startScroll]);

  const handleSelectProjectSize = useCallback((size: 'small' | 'larger' | 'unknown') => {
    setSelectedSizeRequest((prev) => ({ size, seq: prev.seq + 1 }));
  }, []);

  // Global cursor halo
  useEffect(() => {
    if (reduced) return;
    return mountCursorHalo();
  }, [reduced]);

  // Global [data-reveal] IntersectionObserver
  useEffect(() => {
    const revealables = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!revealables.length) return;

    if (!('IntersectionObserver' in window) || reduced) {
      revealables.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
    );
    revealables.forEach((el) => io.observe(el));

    return () => io.disconnect();
  }, [reduced]);

  // Global [data-parallax] scroll drift for fallback work grid images
  useEffect(() => {
    if (reduced) return;
    const parallax = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    if (!parallax.length) return;

    let rafId = 0;
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        el.style.setProperty('--py', `${(p * 5).toFixed(2)}%`);
      });
    };

    const onScroll = () => {
      if (!queued) {
        queued = true;
        rafId = requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  // Handle initial #hash arrival after layout stabilizes
  useEffect(() => {
    if (window.location.hash && window.location.hash.length > 1) {
      const hash = window.location.hash;
      const timer = window.setTimeout(() => {
        scrollToHash(hash);
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [scrollToHash]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <LoadingScreen
        onIntroComplete={handleIntroComplete}
        onPauseScroll={stopScroll}
        onResumeScroll={startScroll}
      />

      <Header
        menuOpen={menuOpen}
        onOpenMenu={handleOpenMenu}
        onNavigateHash={scrollToHash}
        onOpenDetail={handleOpenDetail}
      />

      <NavigationMenu
        open={menuOpen}
        onClose={handleCloseMenu}
        onNavigateHash={scrollToHash}
        onOpenDetail={handleOpenDetail}
      />

      <main id="main" tabIndex={-1}>
        <Hero introPromise={introPromise} onNavigateHash={scrollToHash} />
        <Approach onOpenDetail={handleOpenDetail} />
        <ProcessDial getLenis={getLenis} onOpenDetail={handleOpenDetail} />
        <WorkOrbit
          getLenis={getLenis}
          onNavigateHash={scrollToHash}
          onOpenDetail={handleOpenDetail}
        />
        <Pricing
          onSelectProjectSize={handleSelectProjectSize}
          onNavigateHash={scrollToHash}
        />
        <FAQ />
        <ContactForm selectedSizeRequest={selectedSizeRequest} />
      </main>

      <Footer onNavigateHash={scrollToHash} onOpenDetail={handleOpenDetail} />

      <DetailView
        activeHref={activeDetail}
        onClose={handleCloseDetail}
        onNavigateHash={scrollToHash}
      />

      <Analytics />
    </>
  );
}
