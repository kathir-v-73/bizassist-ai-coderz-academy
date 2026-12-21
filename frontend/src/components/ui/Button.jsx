import React from 'react';

const VARIANTS = {
  primary: 'bg-amethyst hover:bg-amethyst-hover text-white shadow-sm',
  secondary: 'bg-white border border-borderWarm text-ink hover:bg-ivory',
  gold: 'bg-champagne hover:bg-[#c59f47] text-indigoNight-deep font-semibold',
  danger: 'bg-rubyStatus hover:bg-[#a4283e] text-white',
  ghost: 'bg-transparent text-ink-muted hover:text-ink hover:bg-black/5',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2 text-sm rounded-xl',
  lg: 'px-5 py-2.5 text-sm rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
