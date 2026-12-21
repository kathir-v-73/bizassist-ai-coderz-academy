import React from 'react';
import { FileText } from 'lucide-react';

export function SourceCard({ source }) {
  const pct = typeof source.score === 'number' ? Math.round(source.score * 100) : null;
  return (
    <div className="rounded-xl border border-borderWarm bg-ivory/70 p-3 text-xs">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 font-semibold text-ink">
          <FileText className="h-3.5 w-3.5 text-champagne-deep shrink-0" aria-hidden="true" />
          <span className="truncate">{source.title}</span>
        </div>
        {pct !== null && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-champagne-light/60 text-champagne-deep">
            {pct}% match
          </span>
        )}
      </div>
      <p className="text-ink-muted leading-relaxed line-clamp-3">{source.chunkText}</p>
    </div>
  );
}
