import React from 'react';
import { Sparkles } from 'lucide-react';

export function AIBadge({ variant = 'draft', className = '' }) {
  const label =
    variant === 'suggestion'
      ? 'AI suggestion — editable'
      : 'AI draft – review before sending';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amethyst-soft text-amethyst border border-amethyst/25 ${className}`}
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
