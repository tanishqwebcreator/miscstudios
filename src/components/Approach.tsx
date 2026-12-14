import React, { useEffect, useRef } from 'react';
import { APPROACH_CARDS } from '../data/approach';
import { Button } from './Button';
import { TechnologyTicker } from './TechnologyTicker';
import { mountSeam } from '../engines/particleField';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ApproachProps {
  onOpenDetail: (href: string) => void;
}

const STATEMENT_PREFIX_WORDS =
  'Every pixel matters. I design custom interfaces, build what I design and check the security along the way.'.split(
    /\s+/
  );
const STATEMENT_ACCENT_WORDS = 'One person from first sketch to launch,'.split(/\s+/);
const STATEMENT_SUFFIX_WORDS = 'so nothing gets lost in a handover.'.split(/\s+/);

function renderCardArt(icon: 'architecture' | 'security' | 'ux' | 'price') {
  if (icon === 'architecture') {
    return (
      <svg
        className="card__art"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <rect x="18" y="4" width="12" height="10" rx="2" />
        <rect x="4" y="34" width="12" height="10" rx="2" />
        <rect x="32" y="34" width="12" height="10" rx="2" />
        <path d="M24 14v8M10 34v-6h28v6M24 22v6" />
      </svg>
    );
  }
  if (icon === 'security') {
    return (
      <svg
        className="card__art"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" />
        <path d="M17 24l5 5 9-10" />
      </svg>
    );
  }
  if (icon === 'ux') {
    return (
      <svg
        className="card__art"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <rect x="4" y="8" width="30" height="22" rx="3" />
        <rect x="30" y="18" width="14" height="24" rx="3" />
        <path d="M12 38h14M19 30v8" />
      </svg>
    );
  }
  return (
    <svg
      className="card__art"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="8" y="4" width="32" height="40" rx="3" />
      <path d="M15 14h18M15 21h18M15 28h10" />
      <circle cx="32" cy="35" r="4" />
    </svg>
  );
}

export const Approach: React.FC<ApproachProps> = ({ onOpenDetail }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!sectionRef.current) return;
    return mountSeam(sectionRef.current);
  }, []);

  // Statement word-by-word scroll illumination
  useEffect(() => {
    const el = statementRef.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLElement>('.w'));
    if (!words.length) return;

    if (reduced) {
      words.forEach((w) => w.classList.add('is-lit'));
      return;
    }

    let rafId = 0;
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      const start = vh * 0.85;
      const end = vh * 0.35;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.6)));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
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

  return (
    <section
      ref={sectionRef}
      className="section"
      id="approach"
      data-surface="void"
      data-seam=""
      aria-labelledby="approach-title"
    >
      <div className="grain" aria-hidden="true" />
      <div className="shell">
        <h2 className="sr-only" id="approach-title">
          Approach
        </h2>
        <p
          ref={statementRef}
          className="statement"
          data-sweep=""
          style={{ marginBottom: 'var(--space-2xl)' }}
        >
          {STATEMENT_PREFIX_WORDS.map((word, idx) => (
            <React.Fragment key={`p-${idx}`}>
              <span className="w">{word}</span>{' '}
            </React.Fragment>
          ))}
          <span className="accent">
            {STATEMENT_ACCENT_WORDS.map((word, idx) => (
              <React.Fragment key={`a-${idx}`}>
                <span className="w w--accent">{word}</span>{' '}
              </React.Fragment>
            ))}
          </span>
          {STATEMENT_SUFFIX_WORDS.map((word, idx) => (
            <React.Fragment key={`s-${idx}`}>
              <span className="w">{word}</span>
              {idx < STATEMENT_SUFFIX_WORDS.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </p>

        <div className="bento">
          <article className="card bento__lead" data-reveal="">
            <div className="avatars" role="img" aria-label="Tanishq Sharma, Nexora Studios">
              <span className="avatar">
                <img
                  src="/assets/aistudio/download_ae41be08.jpg"
                  alt=""
                  width={128}
                  height={128}
                  loading="lazy"
                />
              </span>
              <span className="avatar avatar--logo">
                <img
                  src="/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png"
                  alt=""
                  width={128}
                  height={128}
                  loading="lazy"
                />
              </span>
            </div>
            <div style={{ display: 'grid', gap: 'var(--space-sm)' }}>
              <h3 className="t-narrative balance">
                One person.
                <br />
                <span className="soft">From first sketch to launch.</span>
              </h3>
              <p>
                I’m Tanishq Sharma, a creative developer. You talk
                to the person who designs and builds your site, from the intro call to the handover.
              </p>
            </div>
            <div className="bento__foot">
              <Button
                compact
                variant="secondary"
                href="about"
                label="More about me"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenDetail('about');
                }}
              />
            </div>
          </article>

          {APPROACH_CARDS.map((card, idx) => (
            <article
              key={card.num}
              className="card"
              data-reveal=""
              style={{ '--d': idx + 1 } as React.CSSProperties}
            >
              <span className="card__num">{card.num}</span>
              <h3 className="t-heading">
                {card.title}
                <br />
                <span className="soft">{card.subtitle}</span>
              </h3>
              <p>{card.description}</p>
              {renderCardArt(card.icon)}
            </article>
          ))}

          <article className="card bento__full" data-reveal="">
            <div className="section__head" style={{ margin: 0 }}>
              <h3 className="t-heading">
                The tools.
                <br />
                <span className="soft">Picked for the job, not the trend.</span>
              </h3>
            </div>
            <TechnologyTicker />
          </article>
        </div>
      </div>
    </section>
  );
};
