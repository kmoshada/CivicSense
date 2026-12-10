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
    className="rounded-2xl border border-amber-200/90 bg-amber-50/80 p-5 sm:p-6 text-amber-950 shadow-2xs"
  >
    <div className="flex items-start gap-3.5">
      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <h2 className="text-sm sm:text-base font-bold text-amber-950">{title}</h2>
        <p className="break-words text-xs sm:text-sm leading-relaxed text-amber-900/90">{error}</p>
        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100/70"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </Button>
        </div>
      </div>
    </div>
  </div>
);

export const ContentSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 ${className}`}
  >
    <div className="h-4 w-2/5 rounded-lg bg-slate-200/80" />
    <div className="mt-4 h-3 w-full rounded-lg bg-slate-100" />
    <div className="mt-2 h-3 w-5/6 rounded-lg bg-slate-100" />
  </div>
);
