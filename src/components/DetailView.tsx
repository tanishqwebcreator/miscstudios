import React, { useEffect, useRef } from 'react';
import { PROJECTS } from '../data/projects';
import { Button } from './Button';
import { Signature } from '@/components/Signature';

interface DetailViewProps {
  activeHref: string | null;
  onClose: () => void;
  onNavigateHash: (hash: string) => void;
}

interface DetailContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  body: string[];
  tags: string[];
  image?: string | null;
  isPortrait?: boolean;
}

function resolveContent(href: string): DetailContent {
  if (href === 'about') {
    return {
      eyebrow: 'About',
      title: 'Tanishq Sharma',
      subtitle: 'Creative developer & designer.',
      body: [
        'Nexora Studios is the independent studio of Tanishq Sharma. You work directly with one person from the first intro call and wireframes all the way through frontend/backend engineering, security hardening, and post-launch handover.',
        'Every project starts with clear architecture and a fixed quote before a single line of code is written—no handoffs between separate sales, design, and engineering teams.',
      ],
      tags: ['Design -> Code', 'Security-First'],
      image: '/assets/aistudio/download_ae41be08.jpg',
      isPortrait: true,
    };
  }

  if (href === 'detail-pages/services/ux-design') {
    return {
      eyebrow: 'Service · 01',
      title: 'UX Design',
      subtitle: 'Research-led flows and custom interfaces.',
      body: [
        'Every screen begins with the people using it. User journeys, information architecture, and wireframes come before visual styling so navigation stays effortless across desktop, tablet, and mobile.',
        'You receive interactive prototypes and two structured rounds of feedback before development begins.',
      ],
      tags: ['User Research', 'Information Architecture', 'Design Systems', '2 Feedback Rounds'],
    };
  }

  if (href === 'detail-pages/services/web-development') {
    return {
      eyebrow: 'Service · 02',
      title: 'Web Development',
      subtitle: 'Fast, resilient sites, CMS platforms, and 3D interactions.',
      body: [
        'Built with clean semantics, modern TypeScript, GSAP or Three.js motion where it serves the story, and Storyblok CMS when your team needs effortless content editing.',
        'Every build is tested across devices, tuned for Core Web Vitals and accessibility, and shipped with validated inputs and up-to-date dependencies.',
      ],
      tags: ['Next.js / React', 'Three.js / GSAP', 'Storyblok CMS', 'Hardened Security'],
    };
  }

  if (href === 'detail-pages/career') {
    return {
      eyebrow: 'Background',
      title: 'Career & Craft',
      subtitle: 'Bridging visual craft, interactive engineering, and application security.',
      body: [
        'With hands-on experience spanning UX design, modern frontend ecosystems (Next.js, Three.js, D3, GSAP), backend APIs (Node.js, MongoDB), and web security hardening, Nexora Studios focuses on small, focused builds with high accountability.',
        'Available for select client projects, interactive data stories, and product launch sites.',
      ],
      tags: ['Creative Development', 'UI Engineering', 'Data Visualisation', 'Pen-Testing Mindset'],
    };
  }

  if (href.startsWith('detail-pages/work/case-study')) {
    const query = href.split('?')[1] || '';
    const projectId = new URLSearchParams(query).get('project');
    const project = PROJECTS.find((p) => p.id === projectId) || PROJECTS[0];
    return {
      eyebrow: project.tag,
      title: project.title,
      subtitle: 'Selected case study from Nexora Studios.',
      body: [
        project.summary,
        'Thoughtfully designed and engineered end-to-end with responsive layouts, accessible controls, and bespoke visual details matching the client’s brand.',
      ],
      tags: project.deliverables,
      image: project.img,
    };
  }

  return {
    eyebrow: 'Nexora Studios',
    title: 'Project Details',
    subtitle: 'Design, build and secure.',
    body: ['Start with a free, no-obligation intro call to scope your next project.'],
    tags: ['Fixed Quote', 'Same-Day Reply'],
  };
}

export const DetailView: React.FC<DetailViewProps> = ({
  activeHref,
  onClose,
  onNavigateHash,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeHref) {
      if (!dialog.open && dialog.showModal) {
        dialog.showModal();
      }
      dialog.scrollTop = 0;
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeHref]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const content = activeHref ? resolveContent(activeHref) : null;

  return (
    <dialog
      ref={dialogRef}
      className="detail-dialog"
      data-lenis-prevent=""
      aria-label={content ? content.title : 'Details'}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {content ? (
        <div className="detail-dialog__panel" data-lenis-prevent="">
          <div className="detail-dialog__top">
            <span className="eyebrow">{content.eyebrow}</span>
            <button
              type="button"
              className="menu__close"
              aria-label="Close detail dialog"
              onClick={onClose}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          </div>

          <h2 className="t-display">{content.title}</h2>
          <p className="t-heading soft">{content.subtitle}</p>

          {content.image && content.isPortrait ? (
            <div className="detail-dialog__profile">
              <div className="detail-dialog__portrait">
                <img
                  src={content.image}
                  alt={content.title}
                  width={225}
                  height={225}
                />
              </div>
              <div style={{ display: 'grid', gap: 'var(--space-sm)', alignContent: 'start' }}>
                {content.body.map((paragraph, i) => (
                  <p key={i} style={{ color: 'var(--ink-soft)', maxWidth: '58ch' }}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <>
              {content.image ? (
                <div className="detail-dialog__media">
                  <img src={content.image} alt={content.title} />
                </div>
              ) : null}

              <div style={{ display: 'grid', gap: 'var(--space-sm)' }}>
                {content.body.map((paragraph, i) => (
                  <p key={i} style={{ color: 'var(--ink-soft)', maxWidth: '58ch' }}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </>
          )}

          {activeHref === 'about' ? (
            <Signature
              mode="play"
              pen="fountain"
              role="Founder, Nexora Studios"
              autoplay
              frame
              line
              inkColor="var(--brand-ink)"
            />
          ) : null}

          <ul className="pills">
            {content.tags.map((tag) => (
              <li
                key={tag}
                className="pill"
                style={{
                  borderColor: 'var(--rule)',
                  color: 'var(--brand-ink)',
                }}
              >
                {tag}
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
            <Button
              variant="primary"
              href="#contact"
              label="Start a project"
              caption="Free intro call"
              onClick={(e) => {
                e.preventDefault();
                onClose();
                requestAnimationFrame(() => onNavigateHash('#contact'));
              }}
            />
            <Button
              variant="grey"
              label="Close"
              onClick={onClose}
            />
          </div>
        </div>
      ) : null}
    </dialog>
  );
};
