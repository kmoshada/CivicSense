import React from 'react';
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
    default: 'bg-slate-100 text-slate-700 border-slate-200/90',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/90',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/90',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/90',
    info: 'bg-brand-50 text-brand-700 border-brand-200/90',
    purple: 'bg-purple-50 text-purple-700 border-purple-200/90',
  };

  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-tight transition-colors',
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
      return (
        <Badge variant="info">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
          Submitted
        </Badge>
      );
    case 'Routed':
      return (
        <Badge variant="success">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Routed
        </Badge>
      );
    case 'In Review':
    case 'Investigating':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          {status}
        </Badge>
      );
    case 'Resolved':
      return (
        <Badge variant="success" className="bg-teal-50 text-teal-800 border-teal-200">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
          Resolved
        </Badge>
      );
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
