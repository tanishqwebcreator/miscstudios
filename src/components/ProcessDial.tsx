import React, { useEffect, useRef } from 'react';
import type Lenis from 'lenis';
import { PROCESS_STEPS } from '../data/processSteps';
import { mountProcessDial } from '../engines/processDialEngine';

interface ProcessDialProps {
  getLenis: () => Lenis | null;
  onOpenDetail: (href: string) => void;
}

export const ProcessDial: React.FC<ProcessDialProps> = ({ getLenis, onOpenDetail }) => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    return mountProcessDial(sectionRef.current, getLenis);
  }, [getLenis]);

  return (
    <section
      ref={sectionRef}
      className="pdial"
      id="process"
      data-surface="void"
      data-pdial=""
      aria-labelledby="process-title"
    >
      <span id="services" aria-hidden="true" />
      <div className="pdial__stage">
        <div className="grain" aria-hidden="true" />
        <div className="shell pdial__top">
          <span className="eyebrow">How it works</span>
          <h2 className="pdial__heading" id="process-title">
            From first call to launch.
          </h2>
          <span className="counter pdial__counter">
            <b data-pdial-index="">01</b> / 05
          </span>
        </div>

        <div className="pdial__dial" aria-hidden="true">
          <div className="pdial__ring" />
          <div className="pdial__wheel">
            {PROCESS_STEPS.map((item, i) => (
              <span
                key={item.step}
                className={`pdial__num${i === 0 ? ' is-active' : ''}`}
                style={{ '--i': i } as React.CSSProperties}
              >
                <span>
                  <i />
                  {item.step}
                </span>
              </span>
            ))}
          </div>
        </div>

        <canvas
          className="pdial__particles"
          data-testid="process-particles"
          aria-hidden="true"
        />

        <ol className="pdial__steps">
          {PROCESS_STEPS.map((item) => (
            <li key={item.step} className="pdial__step" data-icon={item.iconPath}>
              <span className="pdial__label">{item.label}</span>
              <h3 className="t-display">{item.title}</h3>
              <p>{item.description}</p>
              <ul className="pills">
                {item.tags.map((tag) => (
                  <li key={tag} className="pill">
                    {tag}
                  </li>
                ))}
              </ul>
              {item.link ? (
                <a
                  className="link-arrow"
                  href={item.link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDetail(item.link!.href);
                  }}
                >
                  {item.link.label} <span aria-hidden="true">→</span>
                </a>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
