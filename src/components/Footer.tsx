import React, { useEffect, useRef } from 'react';
import { initParticles } from '../engines/particleField';
import { Button } from './Button';

interface FooterProps {
  onNavigateHash: (hash: string) => void;
  onOpenDetail: (href: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateHash, onOpenDetail }) => {
  const year = new Date().getFullYear();
  const markContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = markContainerRef.current;
    if (!canvas || !container) return;

    let api: ReturnType<typeof initParticles> = null;
    let disposed = false;

    const mountMark = () => {
      if (disposed) return;
      api = initParticles({
        canvas,
        container,
        assemble: 'view',
        threshold: 0.45,
        source: (ctx, w, h) => {
          // Render clean geometric "NEXORA" wordmark in Overused Grotesk for pixel grid sampling
          let fontSize = h * 1.05;
          ctx.font = `600 ${fontSize}px "Overused Grotesk", -apple-system, BlinkMacSystemFont, sans-serif`;
          if ('letterSpacing' in ctx) {
            ctx.letterSpacing = `${(-0.055 * fontSize).toFixed(1)}px`;
          }
          const metrics = ctx.measureText('NEXORA');
          if (metrics.width > w * 0.94) {
            fontSize *= (w * 0.94) / metrics.width;
            ctx.font = `600 ${fontSize}px "Overused Grotesk", -apple-system, BlinkMacSystemFont, sans-serif`;
            if ('letterSpacing' in ctx) {
              ctx.letterSpacing = `${(-0.055 * fontSize).toFixed(1)}px`;
            }
          }
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('NEXORA', w / 2, h / 2 + fontSize * 0.05);
        },
      });
    };

    if ('IntersectionObserver' in window) {
      const near = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          near.disconnect();
          mountMark();
        },
        { rootMargin: '100% 0px' }
      );
      near.observe(canvas);
      return () => {
        disposed = true;
        near.disconnect();
        api?.destroy();
      };
    }

    mountMark();
    return () => {
      disposed = true;
      api?.destroy();
    };
  }, []);

  return (
    <footer className="site-footer" data-surface="paper">
      <div className="shell">
        <div className="footer__close">
          <p className="t-display lines" data-reveal="">
            <span>
              <span>This is where the page ends.</span>
            </span>
            <span>
              <span className="soft">Your project starts here.</span>
            </span>
          </p>
          <div className="btn-pair">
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
              href="#pricing"
              label="See pricing"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#pricing');
              }}
            />
          </div>
        </div>

        <div className="footer__grid">
          <div className="footer__brand">
            <a
              className="brand"
              href="#top"
              style={{ width: 'fit-content' }}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#top');
              }}
            >
              <img
                src="/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png"
                alt=""
                width={38}
                height={38}
                loading="lazy"
              />
              <span className="brand__word" style={{ display: 'inline' }}>
                NEXORA STUDIOS
              </span>
            </a>
            <p>Design, build and secure. An independent creative web studio.</p>
            <span className="status">Available for new projects</span>
          </div>

          <nav className="footer__col" aria-label="Explore">
            <h2 className="footer__heading">Explore</h2>
            <a
              href="#process"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#process');
              }}
            >
              <span className="menu__index">01</span>How it works
            </a>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#work');
              }}
            >
              <span className="menu__index">02</span>Work
            </a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#pricing');
              }}
            >
              <span className="menu__index">03</span>Pricing
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#faq');
              }}
            >
              <span className="menu__index">04</span>FAQ
            </a>
            <a
              href="about"
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail('about');
              }}
            >
              <span className="menu__index">05</span>About
            </a>
          </nav>

          <nav className="footer__col" aria-label="Services">
            <h2 className="footer__heading">Services</h2>
            <a
              href="detail-pages/services/ux-design"
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail('detail-pages/services/ux-design');
              }}
            >
              UX Design
            </a>
            <a
              href="detail-pages/services/web-development"
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail('detail-pages/services/web-development');
              }}
            >
              Web Development
            </a>
            <a
              href="detail-pages/career"
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail('detail-pages/career');
              }}
            >
              Career
            </a>
          </nav>
        </div>

        <div className="footer__bottom">
          <span>
            © <span data-year="">{year}</span> Tanishq Sharma — All rights reserved.
          </span>
        </div>
      </div>

      <div className="footer__mark" ref={markContainerRef} aria-hidden="true">
        <canvas
          ref={canvasRef}
          className="footer__particles"
          data-testid="footer-particles"
        />
      </div>
    </footer>
  );
};
