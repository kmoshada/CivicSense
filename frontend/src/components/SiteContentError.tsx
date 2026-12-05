import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './ui/Button';

interface SiteContentErrorProps {
  error: string;
  onRetry: () => void;
  title?: string;
}

export const SiteContentError: React.FC<SiteContentErrorProps> = ({
  error,
  onRetry,
  title = 'Unable to load this page',
}) => (
  <div
    role="alert"
    className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="text-sm font-bold">{title}</h2>
        <p className="break-words text-xs leading-relaxed text-amber-900">{error}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-3 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Retry
        </Button>
      </div>
    </div>
  </div>
);

export const ContentSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-xl border border-slate-200 bg-white p-5 ${className}`}
  >
    <div className="h-4 w-2/5 rounded bg-slate-200" />
    <div className="mt-4 h-3 w-full rounded bg-slate-100" />
    <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
  </div>
);
