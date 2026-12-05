import React from 'react';
import { FAQ_GROUPS } from '../data/faq';

export const FAQ: React.FC = () => {
  return (
    <section
      className="section"
      id="faq"
      data-surface="paper"
      aria-labelledby="faq-title"
      style={{ paddingTop: 'var(--space-lg)' }}
    >
      <div className="shell">
        <hr style={{ marginBottom: 'var(--space-2xl)' }} />
        <div className="faq">
          <div className="faq__head">
            <span className="eyebrow">FAQ</span>
            <h2 className="t-display lines" id="faq-title" data-reveal="">
              <span>
                <span>Your questions.</span>
              </span>
              <span>
                <span className="soft">My answers.</span>
              </span>
            </h2>
            <p className="section__aside">
              Not in the list? Ask it in the form below. I reply the same day.
            </p>
          </div>

          <div className="faq__list">
            {FAQ_GROUPS.map((group) => (
              <div key={group.title} className="faq__group">
                <h3 className="faq__group-title">{group.title}</h3>
                {group.items.map((item) => (
                  <details key={item.question} className="qa" name="faq">
                    <summary>
                      {item.question}
                      <span className="qa__icon" aria-hidden="true" />
                    </summary>
                    <p className="qa__answer">
                      {item.parts.map((part, i) =>
                        part.strong ? (
                          <strong key={i}>{part.text}</strong>
                        ) : (
                          <React.Fragment key={i}>{part.text}</React.Fragment>
                        )
                      )}
                    </p>
                  </details>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
