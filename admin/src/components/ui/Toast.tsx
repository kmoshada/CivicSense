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
        bgClass: 'bg-white border-emerald-300 text-slate-800 shadow-lg',
        iconClass: 'text-emerald-600 bg-emerald-50 border border-emerald-200',
        titleClass: 'text-emerald-800 font-bold',
        defaultTitle: 'Authority Action Successful',
      };
    case 'error':
      return {
        icon: AlertCircle,
        bgClass: 'bg-white border-rose-300 text-slate-800 shadow-lg',
        iconClass: 'text-rose-600 bg-rose-50 border border-rose-200',
        titleClass: 'text-rose-800 font-bold',
        defaultTitle: 'Authority Error',
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        bgClass: 'bg-white border-amber-300 text-slate-800 shadow-lg',
        iconClass: 'text-amber-600 bg-amber-50 border border-amber-200',
        titleClass: 'text-amber-800 font-bold',
        defaultTitle: 'Authority Notice',
      };
    case 'info':
    default:
      return {
        icon: Info,
        bgClass: 'bg-white border-sky-300 text-slate-800 shadow-lg',
        iconClass: 'text-sky-600 bg-sky-50 border border-sky-200',
        titleClass: 'text-sky-800 font-bold',
        defaultTitle: 'System Notification',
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
      className={`pointer-events-auto w-full max-w-sm sm:max-w-md p-3.5 rounded-xl border shadow-2xl backdrop-blur-md transition-all duration-300 animate-toast-slide-in flex items-start space-x-3 ${config.bgClass}`}
    >
      <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${config.iconClass}`}>
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-0.5">
        <h4 className={`text-xs ${config.titleClass}`}>
          {toast.title || config.defaultTitle}
        </h4>
        <p className="text-xs leading-relaxed text-slate-600 break-words font-medium">
          {toast.message}
        </p>

        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
            className="mt-2 inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 border border-slate-200 transition"
          >
            <span>{toast.action.label}</span>
            <ExternalLink className="w-3 h-3 text-slate-500" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition shrink-0"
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
      aria-label="Authority Notifications"
      className="fixed bottom-5 right-5 z-[9999] flex flex-col space-y-2 pointer-events-none max-w-md w-full px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <ToastElement key={t.id} toast={t} onDismiss={dismissToast} />
      ))}
    </div>
  );
};
