import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'default',
  ...props
}) => {
  const variantStyles = {
    default: 'bg-slate-100 text-slate-800 border-slate-200',
    success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-100 text-amber-800 border-amber-200',
    danger: 'bg-rose-100 text-rose-800 border-rose-200',
    info: 'bg-brand-100 text-brand-800 border-brand-200',
    purple: 'bg-purple-100 text-purple-800 border-purple-200',
  };

  return (
    <span
      className={twMerge(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'Submitted':
      return <Badge variant="info">Submitted</Badge>;
    case 'Routed':
      return <Badge variant="success">Routed</Badge>;
    case 'Investigating':
      return <Badge variant="warning">Investigating</Badge>;
    case 'Resolved':
      return <Badge variant="default">Resolved</Badge>;
    case 'Private Case (Closed)':
      return <Badge variant="purple">Private Case</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
};

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  switch (severity) {
    case 'Critical':
      return <Badge variant="danger">Critical</Badge>;
    case 'High':
      return <Badge variant="warning">High</Badge>;
    case 'Moderate':
      return <Badge variant="info">Moderate</Badge>;
    case 'Low':
      return <Badge variant="default">Low</Badge>;
    default:
      return <Badge>{severity}</Badge>;
  }
};
