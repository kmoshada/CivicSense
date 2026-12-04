import React from 'react';
import { IncidentSeverity, IncidentStatusType } from '../../services/adminApi';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline' | 'slate';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    default: 'bg-slate-800 text-slate-200 border-slate-700',
    success: 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60',
    warning: 'bg-amber-950/80 text-amber-300 border-amber-800/60',
    danger: 'bg-rose-950/80 text-rose-300 border-rose-800/60',
    info: 'bg-sky-950/80 text-sky-300 border-sky-800/60',
    outline: 'bg-transparent text-slate-300 border-slate-700',
    slate: 'bg-slate-900 text-slate-400 border-slate-800',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-1.5 py-0.5',
    md: 'text-xs px-2.5 py-0.5',
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: IncidentStatusType | string }> = ({ status }) => {
  switch (status) {
    case 'Resolved':
      return <Badge variant="success">Resolved</Badge>;
    case 'Investigating':
      return <Badge variant="warning">Investigating</Badge>;
    case 'In Review':
      return <Badge variant="info">In Review</Badge>;
    case 'Routed':
      return <Badge variant="default">Routed</Badge>;
    case 'Submitted':
      return <Badge variant="slate">Submitted</Badge>;
    case 'Private Case (Closed)':
      return <Badge variant="danger">Private Property</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export const SeverityBadge: React.FC<{ severity: IncidentSeverity | string }> = ({ severity }) => {
  switch (severity) {
    case 'Critical':
      return (
        <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5 animate-pulse" />
          Critical
        </span>
      );
    case 'High':
      return (
        <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          High
        </span>
      );
    case 'Moderate':
      return (
        <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
          Moderate
        </span>
      );
    case 'Low':
    default:
      return (
        <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
          Low
        </span>
      );
  }
};
