import React, { useEffect, useRef, useState } from 'react';
import { PRICING_PLANS, type PricingPlan } from '../data/pricing';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { Button } from './Button';

interface PricingProps {
  onSelectProjectSize: (size: 'small' | 'larger' | 'unknown') => void;
  onNavigateHash: (hash: string) => void;
}

const TickerNumber: React.FC<{ value: string }> = ({ value }) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [rolled, setRolled] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      const t = window.setTimeout(() => setRolled(true), 150);
      return () => window.clearTimeout(t);
    }

    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(() => setRolled(true), 150);
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [reduced]);

  if (reduced) {
    return <span className="num">{value}</span>;
  }

  let digitIdx = 0;
  return (
    <span ref={ref} className={`num ticker${rolled ? ' is-rolled' : ''}`}>
      <span className="ticker__src">{value}</span>
      <span className="ticker__vis" aria-hidden="true">
        {Array.from(value).map((ch, idx) => {
          if (/\d/.test(ch)) {
            const n = 10 + Number(ch);
            const i = digitIdx++;
            return (
              <span key={idx} className="ticker__col">
                <span
                  className="ticker__reel"
                  style={{ '--n': n, '--i': i } as React.CSSProperties}
                >
                  {Array.from({ length: n + 1 }, (_, k) => (
                    <span key={k}>{k % 10}</span>
                  ))}
                </span>
              </span>
            );
          }
          return <span key={idx}>{ch}</span>;
        })}
      </span>
    </span>
  );
};

export const Pricing: React.FC<PricingProps> = ({
  onSelectProjectSize,
  onNavigateHash,
}) => {
  const handlePick = (
    e: React.MouseEvent<HTMLElement>,
    size: PricingPlan['id']
  ) => {
    e.preventDefault();
    onSelectProjectSize(size);
    onNavigateHash('#contact');
  };

  return (
    <section
      className="section"
      id="pricing"
      data-surface="paper"
      aria-labelledby="pricing-title"
    >
      <div className="shell">
        <div className="section__head">
          <div className="section__intro">
            <span className="eyebrow">Pricing</span>
            <h2 className="t-display lines" id="pricing-title" data-reveal="">
              <span>
                <span>Choose.</span>
              </span>
              <span>
                <span className="soft">Your project.</span>
              </span>
            </h2>
          </div>
          <p className="section__aside" data-reveal="">
            One fixed price per project, agreed before any work starts. Pick the size that fits,
            or let’s work it out together.
          </p>
        </div>

        <div className="plans">
          {PRICING_PLANS.map((plan, idx) => (
            <article
              key={plan.id}
              className={`plan ${plan.className}`}
              data-reveal=""
              style={idx > 0 ? ({ '--d': idx } as React.CSSProperties) : undefined}
            >
              <div className="plan__tile">
                <div className="grain" aria-hidden="true" />
                <div className="plan__name-row">
                  <h3 className="t-title">{plan.name}</h3>
                  {plan.badge ? <span className="plan__badge">{plan.badge}</span> : null}
                </div>
                <div className="plan__price">
                  <span className="plan__from">{plan.fromLabel}</span>
                  {plan.isTextAmount ? (
                    <span className="plan__amount plan__amount--text">{plan.amount}</span>
                  ) : (
                    <span className="plan__amount">
                      <TickerNumber value={plan.amount} />
                      {plan.unit ? <span className="plan__unit">{plan.unit}</span> : null}
                    </span>
                  )}
                </div>
              </div>

              <div className="plan__body">
                <p className="plan__desc">{plan.description}</p>
                <ul className="checklist">
                  {plan.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
                <Button
                  block
                  variant={plan.variant}
                  href="#contact"
                  label={plan.ctaLabel}
                  dataProjectSize={plan.id}
                  onClick={(e) => handlePick(e, plan.id)}
                />
              </div>
            </article>
          ))}
        </div>

        <div className="plans__note" data-reveal="">
          <p className="t-heading">
            Something else in mind?
            <br />
            <span className="soft">Let’s work out the scope together.</span>
          </p>
          <Button
            variant="secondary"
            href="#contact"
            label="Book a free intro call"
            dataProjectSize="unknown"
            onClick={(e) => handlePick(e, 'unknown')}
          />
        </div>
      </div>
    </section>
  );
};
