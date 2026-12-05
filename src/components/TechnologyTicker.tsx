import React from 'react';
import { TECHNOLOGIES } from '../data/approach';

export const TechnologyTicker: React.FC = () => {
  return (
    <div className="marquee" aria-label="Tools I use">
      <ul className="marquee__track">
        {TECHNOLOGIES.map((tech) => (
          <li key={`a-${tech}`} className="chip">
            {tech}
          </li>
        ))}
      </ul>
      <ul className="marquee__track" aria-hidden="true">
        {TECHNOLOGIES.map((tech) => (
          <li key={`b-${tech}`} className="chip">
            {tech}
          </li>
        ))}
      </ul>
    </div>
  );
};
