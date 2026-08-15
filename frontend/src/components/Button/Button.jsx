import './Button.css';

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  onClick,
  id,
  ...props
}) {
  return (
    <button
      id={id}
      type={type}
      className={[
        'gt-btn',
        `gt-btn--${variant}`,
        `gt-btn--${size}`,
        fullWidth ? 'gt-btn--full' : '',
        loading ? 'gt-btn--loading' : '',
      ].filter(Boolean).join(' ')}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading && (
        <span className="gt-btn-spinner" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round"/>
          </svg>
        </span>
      )}
      <span className={loading ? 'gt-btn-text--hidden' : ''}>{children}</span>
    </button>
  );
}
