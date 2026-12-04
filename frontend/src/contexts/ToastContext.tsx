import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  title?: string;
  duration?: number; // Duration in milliseconds. 0 = sticky (does not auto-dismiss)
  action?: ToastAction;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  duration: number;
  action?: ToastAction;
  createdAt: number;
}

export interface ToastMethods {
  success: (message: string, options?: ToastOptions) => string;
  error: (message: string, options?: ToastOptions) => string;
  warning: (message: string, options?: ToastOptions) => string;
  info: (message: string, options?: ToastOptions) => string;
  dismiss: (id: string) => void;
}

export interface ToastContextType extends ToastMethods {
  toasts: ToastItem[];
  addToast: (type: ToastType, message: string, options?: ToastOptions) => string;
  dismissToast: (id: string) => void;
  toast: ToastMethods;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Global event bus for non-React callers (e.g. Axios interceptors)
type GlobalToastListener = (type: ToastType, message: string, options?: ToastOptions) => void;
let globalToastListener: GlobalToastListener | null = null;

export const dispatchGlobalToast = (type: ToastType, message: string, options?: ToastOptions) => {
  if (globalToastListener) {
    globalToastListener(type, message, options);
  } else {
    // Fallback to console if mounted before provider
    console.warn(`[Toast:${type.toUpperCase()}] ${options?.title ? options.title + ': ' : ''}${message}`);
  }
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, message: string, options?: ToastOptions): string => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const duration = options?.duration !== undefined ? options.duration : 4500;

    const newItem: ToastItem = {
      id,
      type,
      message,
      title: options?.title,
      duration,
      action: options?.action,
      createdAt: Date.now(),
    };

    setToasts((prev) => {
      // Limit to 5 concurrent toasts to prevent viewport clutter
      const trimmed = prev.length >= 5 ? prev.slice(prev.length - 4) : prev;
      return [...trimmed, newItem];
    });

    if (duration > 0) {
      setTimeout(() => {
        dismissToast(id);
      }, duration);
    }

    return id;
  }, [dismissToast]);

  // Connect global listener
  useEffect(() => {
    globalToastListener = (type, message, options) => {
      addToast(type, message, options);
    };
    return () => {
      globalToastListener = null;
    };
  }, [addToast]);

  const toastHelpers = useMemo(() => ({
    success: (message: string, options?: ToastOptions) => addToast('success', message, options),
    error: (message: string, options?: ToastOptions) => addToast('error', message, options),
    warning: (message: string, options?: ToastOptions) => addToast('warning', message, options),
    info: (message: string, options?: ToastOptions) => addToast('info', message, options),
    dismiss: (id: string) => dismissToast(id),
  }), [addToast, dismissToast]);

  const value = useMemo(() => ({
    toasts,
    addToast,
    dismissToast,
    toast: toastHelpers,
    ...toastHelpers,
  }), [toasts, addToast, dismissToast, toastHelpers]);

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
