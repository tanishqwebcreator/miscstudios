import React, { useEffect, useRef, useState } from 'react';
import { playGlassReveal } from '../engines/glassReveal';

interface LoadingScreenProps {
  onIntroComplete: (iconRect: DOMRect | null) => void;
  onPauseScroll: () => void;
  onResumeScroll: () => void;
}

export function getLoaderIconRect(stage: HTMLElement | null): DOMRect | null {
  if (!stage) return null;
  const r = stage.getBoundingClientRect();
  const half = parseFloat(getComputedStyle(stage).getPropertyValue('--glass-icon-half')) || 0;
  if (!half || !r.width) return null;
  const scale = r.width / window.innerWidth;
  const m = half * scale * 0.593;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  return new DOMRect(cx - m, cy - m, m * 2, m * 2);
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onIntroComplete,
  onPauseScroll,
  onResumeScroll,
}) => {
  const shouldPlay =
    typeof document !== 'undefined' && document.documentElement.hasAttribute('data-intro');

  const [loaderRemoved, setLoaderRemoved] = useState(!shouldPlay);
  const [shuttersRemoved, setShuttersRemoved] = useState(!shouldPlay);
  const [leaving, setLeaving] = useState(false);
  const [showFallback, setShowFallback] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const lockupRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;

    if (!shouldPlay) {
      if (!completedRef.current) {
        completedRef.current = true;
        onIntroComplete(null);
      }
      return;
    }

    try {
      sessionStorage.setItem('nexora-intro-seen', '1');
    } catch {
      // ignore storage errors
    }

    onPauseScroll();

    const stage = stageRef.current;
    const lockup = lockupRef.current;
    const words = wordsRef.current;
    if (!stage || !lockup || !words) {
      root.setAttribute('data-intro', 'go');
      completedRef.current = true;
      onIntroComplete(null);
      onResumeScroll();
      setLoaderRemoved(true);
      setShuttersRemoved(true);
      return;
    }

    const ease = 'cubic-bezier(.65, 0, .35, 1)';
    let reveal: { dispose: () => void } | null = null;
    let dismissed = false;
    let nameTimeout = 0;
    let dismissTimeout = 0;
    let fadeTimeout = 0;
    let shutterTimeout = 0;
    let safetyTimeout = 0;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      const iconRect = getLoaderIconRect(stageRef.current);
      root.setAttribute('data-intro', 'go');
      if (!completedRef.current) {
        completedRef.current = true;
        onIntroComplete(iconRect);
      }
      setLeaving(true);
      fadeTimeout = window.setTimeout(() => {
        if (reveal) reveal.dispose();
        setLoaderRemoved(true);
        onResumeScroll();
      }, 460);
      shutterTimeout = window.setTimeout(() => {
        setShuttersRemoved(true);
      }, 2400);
    };

    const showName = () => {
      if (dismissed) return;
      const tile =
        2 * parseFloat(getComputedStyle(stage).getPropertyValue('--glass-icon-half') || '90');
      const width = tile + lockup.offsetWidth;
      const scale = Math.min(1, (window.innerWidth * 0.86) / Math.max(1, width));
      if (stage.animate) {
        stage.animate(
          [
            { transform: 'none' },
            { transform: `translateX(${(-scale * (width - tile)) / 2}px) scale(${scale})` },
          ],
          { duration: 1100, easing: ease, fill: 'forwards' }
        );
      }
      if (words.animate) {
        words.animate(
          [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }],
          { duration: 1100, delay: 100, easing: ease, fill: 'forwards' }
        );
      }
      dismissTimeout = window.setTimeout(dismiss, 1200 + 1100);
    };

    reveal = playGlassReveal(stage, {
      logo: '/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png',
      background: '#141414',
      logoScale: 0.64,
      markShare: 0.593,
      logoOffset: [0, 0],
      onDone: () => {
        nameTimeout = window.setTimeout(showName, 300);
      },
    });

    if (!reveal) {
      setShowFallback(true);
      requestAnimationFrame(() => {
        const fb = fallbackRef.current;
        if (fb) {
          stage.style.setProperty(
            '--glass-icon-half',
            `${fb.getBoundingClientRect().width * 0.345}px`
          );
        }
      });
      nameTimeout = window.setTimeout(showName, 800);
    }

    safetyTimeout = window.setTimeout(dismiss, 16000);

    return () => {
      window.clearTimeout(nameTimeout);
      window.clearTimeout(dismissTimeout);
      window.clearTimeout(fadeTimeout);
      window.clearTimeout(shutterTimeout);
      window.clearTimeout(safetyTimeout);
      reveal?.dispose();
    };
  }, [shouldPlay, onIntroComplete, onPauseScroll, onResumeScroll]);

  return (
    <>
      {!loaderRemoved && (
        <div
          className={`loader${leaving ? ' is-leaving' : ''}`}
          id="loader"
          role="img"
          aria-label="Nexora Studios"
        >
          <div className="loader__stage" ref={stageRef}>
            <img
              ref={fallbackRef}
              className="loader__fallback"
              src="/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png"
              alt=""
              fetchPriority="high"
              hidden={!showFallback}
            />
            <div className="loader__lockup" ref={lockupRef} aria-hidden="true">
              <div className="loader__words" ref={wordsRef}>
                <span>NEXORA</span>
                <span>STUDIOS</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {!shuttersRemoved && (
        <div className="intro" aria-hidden="true">
          <span className="intro__shutter" data-s="top" />
          <span className="intro__shutter" data-s="bottom" />
          <span className="intro__shutter" data-s="left" />
          <span className="intro__shutter" data-s="right" />
        </div>
      )}
    </>
  );
};
