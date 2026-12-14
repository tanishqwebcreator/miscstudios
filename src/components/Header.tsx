import React from 'react';

interface HeaderProps {
  menuOpen: boolean;
  onOpenMenu: () => void;
  onNavigateHash: (hash: string) => void;
  onOpenDetail: (href: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  menuOpen,
  onOpenMenu,
  onNavigateHash,
  onOpenDetail,
}) => {
  return (
    <header className="site-header">
      <a
        className="brand"
        href="#top"
        aria-label="Nexora Studios, back to top"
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
        />
        <span className="brand__word">NEXORA STUDIOS</span>
      </a>

      <nav className="header-actions" aria-label="Quick links">
        <a
          className="header-control header-control--cta"
          aria-label="Contact"
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHash('#contact');
          }}
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
            <path d="M3 5.5l7 5 7-5" />
          </svg>
          <span className="header-control__label--desktop">Contact</span>
        </a>

        <a
          className="header-control header-control--hide-sm"
          href="about"
          onClick={(e) => {
            e.preventDefault();
            onOpenDetail('about');
          }}
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="10" cy="7" r="3" />
            <path d="M4 17c.7-3 3-4.7 6-4.7s5.3 1.7 6 4.7" />
          </svg>
          <span className="header-control__label--desktop">About</span>
        </a>

        <button
          className="header-control"
          type="button"
          data-menu-open=""
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={onOpenMenu}
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3.5 7.5h13M3.5 12.5h13" />
          </svg>
          <span>Menu</span>
        </button>
      </nav>
    </header>
  );
};
