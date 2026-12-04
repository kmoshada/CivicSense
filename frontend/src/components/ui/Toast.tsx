import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  ExternalLink
} from 'lucide-react';
import { useToast, ToastItem, ToastType } from '../../contexts/ToastContext';

const getToastConfig = (type: ToastType) => {
  switch (type) {
    case 'success':
      return {
        icon: CheckCircle2,
        bgClass: 'bg-emerald-950/95 border-emerald-600/80 text-emerald-100 shadow-emerald-950/50',
        iconClass: 'text-emerald-400 bg-emerald-900/50',
        titleClass: 'text-emerald-300 font-bold',
        defaultTitle: 'Success',
      };
    case 'error':
      return {
        icon: AlertCircle,
        bgClass: 'bg-rose-950/95 border-rose-600/80 text-rose-100 shadow-rose-950/50',
        iconClass: 'text-rose-400 bg-rose-900/50',
        titleClass: 'text-rose-300 font-bold',
        defaultTitle: 'Error',
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        bgClass: 'bg-amber-950/95 border-amber-600/80 text-amber-100 shadow-amber-950/50',
        iconClass: 'text-amber-400 bg-amber-900/50',
        titleClass: 'text-amber-300 font-bold',
        defaultTitle: 'Notice',
      };
    case 'info':
    default:
      return {
        icon: Info,
        bgClass: 'bg-slate-900/95 border-sky-600/80 text-slate-100 shadow-slate-950/50',
        iconClass: 'text-sky-400 bg-sky-900/50',
        titleClass: 'text-sky-300 font-bold',
        defaultTitle: 'Information',
      };
  }
};

export const ToastElement: React.FC<{ toast: ToastItem; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  const config = getToastConfig(toast.type);
  const Icon = config.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto w-full max-w-sm sm:max-w-md p-3.5 rounded-xl border shadow-xl backdrop-blur-md transition-all duration-300 animate-toast-slide-in flex items-start space-x-3 ${config.bgClass}`}
    >
      <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${config.iconClass}`}>
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-0.5">
        <h4 className={`text-xs ${config.titleClass}`}>
          {toast.title || config.defaultTitle}
        </h4>
        <p className="text-xs leading-relaxed text-slate-200 break-words font-medium">
          {toast.message}
        </p>

        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
            className="mt-2 inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition"
          >
            <span>{toast.action.label}</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-[9999] flex flex-col space-y-2 pointer-events-none max-w-md w-full px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <ToastElement key={t.id} toast={t} onDismiss={dismissToast} />
      ))}
    </div>
  );
};
