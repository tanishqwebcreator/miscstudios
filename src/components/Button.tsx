import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'grey' | 'ink' | 'dark';

interface ButtonProps {
  label: string;
  caption?: string;
  variant?: ButtonVariant;
  href?: string;
  compact?: boolean;
  block?: boolean;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  target?: string;
  rel?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  dataProjectSize?: 'small' | 'larger' | 'unknown';
  dataOrbitLink?: boolean;
}

const ArrowIcon = () => (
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
);

export const Button: React.FC<ButtonProps> = ({
  label,
  caption,
  variant = 'primary',
  href,
  compact = false,
  block = false,
  className = '',
  type = 'button',
  disabled = false,
  target,
  rel,
  onClick,
  dataProjectSize,
  dataOrbitLink,
}) => {
  const classes = [
    'btn',
    compact ? 'btn--compact' : '',
    block ? 'btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="btn__copy">
        <span className="btn__label">{label}</span>
        {caption ? <span className="btn__caption">{caption}</span> : null}
      </span>
      <span className="btn__reveal" aria-hidden="true">
        <span className="btn__copy">
          <span className="btn__label">{label}</span>
          {caption ? <span className="btn__caption">{caption}</span> : null}
        </span>
      </span>
      <span className="btn__arrow" aria-hidden="true">
        <ArrowIcon />
      </span>
    </>
  );

  if (href) {
    return (
      <a
        className={classes}
        data-variant={variant}
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        {...(dataProjectSize ? { 'data-project-size': dataProjectSize } : {})}
        {...(dataOrbitLink ? { 'data-orbit-link': '' } : {})}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      className={classes}
      data-variant={variant}
      type={type}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  );
};
