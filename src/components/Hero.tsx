import React, { useEffect, useRef } from 'react';
import { Button } from './Button';
import { initParticles } from '../engines/particleField';
import { useAmsterdamTime } from '../hooks/useAmsterdamTime';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeroProps {
  introPromise: Promise<DOMRect | null>;
  onNavigateHash: (hash: string) => void;
}

const WORDMARK_CHARS = ['N', 'E', 'X', 'O', 'R', 'A', '\u00A0', 'S', 'T', 'U', 'D', 'I', 'O', 'S'];

export const Hero: React.FC<HeroProps> = ({ introPromise, onNavigateHash }) => {
  const time = useAmsterdamTime();
  const reduced = useReducedMotion();

  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordmarkRowRef = useRef<HTMLDivElement>(null);
  const turnOutRef = useRef<HTMLDivElement>(null);
  const turnInRef = useRef<HTMLDivElement>(null);

  // Dotted particle field flying out of the loader's icon
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = heroRef.current;
    if (!canvas || !host) return;

    const api = initParticles({
      canvas,
      container: host,
      src: '/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png',
      align: 'right',
      fill: (w, h) => (w < 1024 ? Math.min(h * 1.1, w * 1.38) : Math.min(h * 2, w * 1.05)),
      inset: (w) => (w < 1024 ? -w * 0.28 : -w * 0.3),
      assemble: introPromise,
    });

    return () => api?.destroy();
  }, [introPromise]);

  // Wordmark fitter + scroll-linked 3D-like vertical letter roll
  useEffect(() => {
    const row = wordmarkRowRef.current;
    const turnOut = turnOutRef.current;
    const turnIn = turnInRef.current;
    if (!row || !turnOut || !turnIn) return;

    const words = [turnOut, turnIn];
    let lastAvail = -1;
    let fitRafId = 0;

    const fitWordmark = (force = false) => {
      const avail = row.getBoundingClientRect().width;
      if (!avail) return;
      if (!force && Math.abs(avail - lastAvail) < 0.5) return;
      lastAvail = avail;

      words.forEach((w) => {
        w.style.fontSize = '';
      });
      const need = Array.from(turnOut.children).reduce(
        (sum, s) => sum + s.getBoundingClientRect().width,
        0
      );
      if (need <= avail) return;
      const size = parseFloat(getComputedStyle(turnOut).fontSize) * (avail / need) * 0.99;
      words.forEach((w) => {
        w.style.fontSize = `${size}px`;
      });
    };

    const onFontFit = () => {
      cancelAnimationFrame(fitRafId);
      fitRafId = requestAnimationFrame(() => fitWordmark(true));
    };

    const scheduleFit = () => {
      cancelAnimationFrame(fitRafId);
      fitRafId = requestAnimationFrame(() => fitWordmark(false));
    };

    fitWordmark(true);
    if (document.fonts) {
      document.fonts.ready.then(onFontFit);
      document.fonts.addEventListener('loadingdone', onFontFit);
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleFit);
      ro.observe(row);
    } else {
      window.addEventListener('resize', scheduleFit);
    }

    let rafId = 0;
    let queued = false;
    const outs = Array.from(turnOut.children) as HTMLElement[];
    const ins = Array.from(turnIn.children) as HTMLElement[];

    const updateTurn = () => {
      queued = false;
      if (reduced) return;
      const vh = window.innerHeight;
      const reach = vh * 1.0;
      const y = window.scrollY - vh * 0.1;
      outs.forEach((el, i) => {
        const start = reach * i * 0.04;
        const end = reach * (0.55 + i * 0.04);
        const t = Math.min(1, Math.max(0, (y - start) / (end - start)));
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        el.style.setProperty('--t', eased.toFixed(4));
        ins[i].style.setProperty('--t', eased.toFixed(4));
      });
    };

    const onScroll = () => {
      if (!queued && !reduced) {
        queued = true;
        rafId = requestAnimationFrame(updateTurn);
      }
    };

    if (!reduced) {
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      updateTurn();
    }

    return () => {
      cancelAnimationFrame(fitRafId);
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!ro) window.removeEventListener('resize', scheduleFit);
      if (document.fonts) document.fonts.removeEventListener('loadingdone', onFontFit);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  return (
    <section className="hero" id="top" data-surface="light" ref={heroRef}>
      <canvas
        ref={canvasRef}
        className="hero__particles"
        data-testid="hero-particles"
        data-align="right"
        aria-hidden="true"
      />
      <div className="grain" aria-hidden="true" />

      <div className="shell grid-page hero__grid">
        <p className="hero__meta" data-enter="" style={{ '--d': 0 } as React.CSSProperties}>
          <span className="status">Available for new projects</span>
          <span>
            <time data-local-time="">{time}</time> in Amsterdam
          </span>
        </p>

        <h1
          className="hero__title t-title"
          data-enter=""
          style={{ '--d': 1 } as React.CSSProperties}
        >
          Every pixel matters.{' '}
          <span className="sheen">
            A creative developer who designs, builds and secures your website.
          </span>
        </h1>

        <div className="hero__offer">
          <div className="btn-pair" data-enter="" style={{ '--d': 2 } as React.CSSProperties}>
            <Button
              variant="primary"
              href="#contact"
              label="Start a project"
              caption="Free intro call · No obligation"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#contact');
              }}
            />
            <Button
              variant="secondary"
              href="#work"
              label="See the work"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#work');
              }}
            />
          </div>
        </div>
      </div>

      <div className="shell wordmark">
        <hr />
        <div className="wordmark__inner" aria-hidden="true" ref={wordmarkRowRef}>
          <div className="wordmark__word" data-turn="out" ref={turnOutRef}>
            {WORDMARK_CHARS.map((ch, i) => (
              <span key={`out-${i}`} style={{ '--i': i } as React.CSSProperties}>
                {ch}
              </span>
            ))}
          </div>
          <div className="wordmark__word" data-turn="in" ref={turnInRef}>
            {WORDMARK_CHARS.map((ch, i) => (
              <span key={`in-${i}`} style={{ '--i': i } as React.CSSProperties}>
                {ch}
              </span>
            ))}
          </div>
        </div>
        <hr />
      </div>
    </section>
  );
};
