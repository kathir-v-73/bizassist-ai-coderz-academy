import React from 'react';

const TONES = {
  neutral: 'bg-gray-100 text-ink border-gray-200',
  amethyst: 'bg-amethyst-soft text-amethyst border-amethyst/20',
  gold: 'bg-champagne-light/60 text-champagne-deep border-champagne/40',
  success: 'bg-emerald-50 text-emeraldStatus border-emerald-200',
  warning: 'bg-amber-50 text-amberStatus border-amber-200',
  danger: 'bg-rose-50 text-rubyStatus border-rose-200',
  info: 'bg-blue-50 text-sapphireStatus border-blue-200',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
