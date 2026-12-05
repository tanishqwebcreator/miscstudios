import React, { useEffect, useRef } from 'react';
import type Lenis from 'lenis';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { mountSeam } from '../engines/particleField';
import { mountWorkOrbit } from '../engines/workOrbitEngine';
import { Button } from './Button';

interface WorkOrbitProps {
  getLenis: () => Lenis | null;
  onNavigateHash: (hash: string) => void;
  onOpenDetail: (href: string) => void;
}

export const WorkOrbit: React.FC<WorkOrbitProps> = ({
  getLenis,
  onNavigateHash,
  onOpenDetail,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const navigateHashRef = useRef(onNavigateHash);
  const openDetailRef = useRef(onOpenDetail);

  useEffect(() => {
    navigateHashRef.current = onNavigateHash;
    openDetailRef.current = onOpenDetail;
  }, [onNavigateHash, onOpenDetail]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const cleanupSeam = mountSeam(section);
    const handleProjectNavigate = (item: ProjectItem) => {
      if (item.href.startsWith('#')) {
        navigateHashRef.current(item.href);
      } else if (/^https?:\/\//i.test(item.href)) {
        const anchor = document.createElement('a');
        anchor.href = item.href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } else {
        openDetailRef.current(item.href);
      }
    };
    const cleanupOrbit = mountWorkOrbit(section, PROJECTS, getLenis, handleProjectNavigate);

    return () => {
      cleanupSeam();
      cleanupOrbit();
    };
  }, [getLenis]);

  return (
    <section
      ref={sectionRef}
      className="work-orbit"
      id="work"
      data-surface="light"
      data-orbit=""
      data-seam=""
      aria-labelledby="work-title"
    >
      <span id="showcase" aria-hidden="true" />
      <div className="work-orbit__stage" tabIndex={-1}>
        <div className="grain" aria-hidden="true" />
        <div className="shell work-orbit__top">
          <span className="eyebrow">Selected work</span>
          <span className="counter work-orbit__counter">
            <b data-orbit-index="">01</b> /{' '}
            <span data-orbit-total="">{String(PROJECTS.length).padStart(2, '0')}</span>
          </span>
        </div>

        <h2 className="work-orbit__title t-mega lines" id="work-title" data-reveal="">
          <span>
            <span>Made with care.</span>
          </span>
          <span>
            <span className="soft">
              <span className="gradient-text">Built to last.</span>
            </span>
          </span>
        </h2>

        <canvas
          className="work-orbit__canvas"
          data-testid="work-orbit-canvas"
          aria-hidden="true"
        />
        <span className="work-orbit__cursor" aria-hidden="true">
          <span>View</span>
        </span>

        <div className="shell work-orbit__caption">
          <p className="work-orbit__now" aria-live="polite">
            <span className="work__title" data-orbit-title="">
              {PROJECTS[0].title}
            </span>
            <span className="work__tag" data-orbit-tag="">
              {PROJECTS[0].tag}
            </span>
          </p>
          <div className="work-orbit__nav">
            <button
              className="work-orbit__arrow"
              type="button"
              data-orbit-step="-1"
              aria-label="Previous project"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M13 8H3M7 4L3 8l4 4" />
              </svg>
            </button>
            <button
              className="work-orbit__arrow"
              type="button"
              data-orbit-step="1"
              aria-label="Next project"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
            <Button
              compact
              variant="primary"
              href={PROJECTS[0].href}
              target={/^https?:\/\//i.test(PROJECTS[0].href) ? '_blank' : undefined}
              rel={/^https?:\/\//i.test(PROJECTS[0].href) ? 'noopener noreferrer' : undefined}
              label={/^https?:\/\//i.test(PROJECTS[0].href) ? 'Visit website' : 'View case study'}
              dataOrbitLink
              onClick={(e) => {
                const href = e.currentTarget.getAttribute('href') || '#contact';
                if (href.startsWith('#')) {
                  e.preventDefault();
                  onNavigateHash(href);
                } else if (!/^https?:\/\//i.test(href)) {
                  e.preventDefault();
                  onOpenDetail(href);
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="shell work-orbit__list">
        <p className="section__aside" style={{ marginBottom: 'var(--space-lg)' }}>
          Client sites, sales sites, a data story, a hackathon build and a source-available app.
          Every one has a case study behind it.
        </p>
        <ul className="work-grid">
          {PROJECTS.map((project, idx) => {
            const hasDelay = idx % 2 === 1;
            const itemStyle = hasDelay ? ({ '--d': 1 } as React.CSSProperties) : undefined;
            if (project.slot) {
              return (
                <li key={project.id} data-reveal="" style={itemStyle}>
                  <a
                    className="work work--slot"
                    href={project.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateHash(project.href);
                    }}
                  >
                    <span className="work__media">
                      <span className="work__plus" aria-hidden="true">
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        >
                          <path d="M8 3v10M3 8h10" />
                        </svg>
                      </span>
                      <span className="t-heading">
                        Your project.
                        <br />
                        <span className="soft">Could be next.</span>
                      </span>
                    </span>
                    <span className="work__meta">
                      <span className="work__title">{project.title}</span>
                      <span className="work__tag">{project.tag}</span>
                    </span>
                  </a>
                </li>
              );
            }

            const isExternal = /^https?:\/\//i.test(project.href);
            return (
              <li key={project.id} data-reveal="" style={itemStyle}>
                <a
                  className="work"
                  href={project.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  onClick={
                    isExternal
                      ? undefined
                      : (e) => {
                          e.preventDefault();
                          onOpenDetail(project.href);
                        }
                  }
                >
                  <span className="work__media">
                    <img
                      data-parallax=""
                      src={project.img!}
                      alt={project.title}
                      width={1600}
                      height={1000}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="work__go" aria-hidden="true">
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 8h10M9 4l4 4-4 4" />
                      </svg>
                    </span>
                  </span>
                  <span className="work__meta">
                    <span className="work__title">{project.title}</span>
                    <span className="work__tag">{project.tag}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
