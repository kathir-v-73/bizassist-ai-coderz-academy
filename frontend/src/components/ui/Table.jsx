import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export function Table({ children, className = '' }) {
  return (
    <div className={`w-full overflow-x-auto rounded-xl border border-borderWarm bg-white ${className}`}>
      <table className="w-full text-left text-sm border-collapse">{children}</table>
    </div>
  );
}

export function Pagination({ page, totalPages, total, onPageChange }) {
  if (total <= 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-ink-muted">
      <span>
        Page <strong className="text-ink">{page}</strong> of{' '}
        <strong className="text-ink">{totalPages}</strong> ({total} total)
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
