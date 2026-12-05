import React, { useEffect, useRef, useState } from 'react';

interface NavigationMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigateHash: (hash: string) => void;
  onOpenDetail: (href: string) => void;
}

const MENU_ITEMS = [
  { index: '01', label: 'Studio', href: '#top', isHash: true },
  { index: '02', label: 'How it works', href: '#process', isHash: true },
  { index: '03', label: 'Work', href: '#work', isHash: true },
  { index: '04', label: 'Pricing', href: '#pricing', isHash: true },
  { index: '05', label: 'FAQ', href: '#faq', isHash: true },
  { index: '06', label: 'About', href: 'about', isHash: false },
];

export const NavigationMenu: React.FC<NavigationMenuProps> = ({
  open,
  onClose,
  onNavigateHash,
  onOpenDetail,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const linksContainerRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>('top');

  // Open/close native <dialog> via showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open && dialog.showModal) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Listen for native Escape key close event
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Scroll-spy for .is-here active highlight
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const ids = ['top', 'process', 'work', 'pricing', 'faq'];
    const visible = new Set<string>();
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        });
        for (const id of ids) {
          if (visible.has(id)) {
            setActiveId(id);
            return;
          }
        }
        if (visible.size === 0) setActiveId('');
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    return () => spy.disconnect();
  }, []);

  const moveHighlight = (el: HTMLAnchorElement) => {
    const hl = highlightRef.current;
    if (!hl) return;
    hl.style.transform = `translateY(${el.offsetTop}px)`;
    hl.style.height = `${el.offsetHeight}px`;
    hl.style.opacity = '1';
  };

  const hideHighlight = () => {
    const hl = highlightRef.current;
    if (!hl) return;
    hl.style.opacity = '0';
  };

  return (
    <dialog
      ref={dialogRef}
      className="menu"
      id="site-menu"
      data-menu=""
      data-lenis-prevent=""
      aria-label="Main navigation"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="menu__panel" data-lenis-prevent="">
        <div className="menu__top">
          <span className="menu__title">Menu</span>
          <button
            className="menu__close"
            type="button"
            data-menu-close=""
            aria-label="Close navigation"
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

        <nav
          ref={linksContainerRef}
          className="menu__links"
          aria-label="Main navigation"
          onPointerLeave={hideHighlight}
          onBlur={(e) => {
            if (
              linksContainerRef.current &&
              !linksContainerRef.current.contains(e.relatedTarget as Node | null)
            ) {
              hideHighlight();
            }
          }}
        >
          <span ref={highlightRef} className="menu__highlight" aria-hidden="true" />
          {MENU_ITEMS.map((item, idx) => {
            const isHere = item.isHash && item.href.slice(1) === activeId;
            return (
              <a
                key={item.index}
                href={item.href}
                className={isHere ? 'is-here' : undefined}
                style={{ '--i': idx } as React.CSSProperties}
                onPointerEnter={(e) => moveHighlight(e.currentTarget)}
                onFocus={(e) => moveHighlight(e.currentTarget)}
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  if (item.isHash) {
                    requestAnimationFrame(() => onNavigateHash(item.href));
                  } else {
                    requestAnimationFrame(() => onOpenDetail(item.href));
                  }
                }}
              >
                <span className="menu__index">{item.index}</span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="menu__foot">
          <span className="status">Available for new projects</span>
        </div>
      </div>
    </dialog>
  );
};
