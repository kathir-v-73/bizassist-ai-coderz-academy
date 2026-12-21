import React from 'react';
import { Button } from './Button';

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-[16px] border border-dashed border-borderWarm bg-white/70 p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-champagne-light/50 text-champagne-deep flex items-center justify-center mb-3">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 text-sm text-ink-muted max-w-md">{description}</p>}
      {actionLabel && onAction && (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
