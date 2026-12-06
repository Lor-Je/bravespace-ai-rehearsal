import React from 'react';
import { SeverityLevel } from '../../types';
import { AlertTriangle, AlertCircle, Info, ShieldAlert } from 'lucide-react';

interface SeverityBadgeProps {
  severity: SeverityLevel | string;
  threatScore?: number;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  threatScore,
  size = 'md',
  showIcon = true,
}) => {
  const normSeverity = severity || 'Moderate';

  let badgeStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  let dotStyle = 'bg-slate-400';

  switch (normSeverity) {
    case 'Critical':
      badgeStyle = 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      dotStyle = 'bg-rose-500';
      break;
    case 'High':
      badgeStyle = 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      dotStyle = 'bg-amber-500';
      break;
    case 'Moderate':
      badgeStyle = 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800';
      dotStyle = 'bg-sky-500';
      break;
    case 'Low':
      badgeStyle = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      dotStyle = 'bg-emerald-500';
      break;
  }

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-1 font-medium',
    lg: 'text-xs px-3 py-1 font-semibold',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border ${badgeStyle} ${sizeStyles[size]} transition-colors`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle} shrink-0`} />
      <span>{normSeverity}</span>
      {threatScore !== undefined && (
        <span className="text-[10px] font-mono opacity-80 ml-0.5">
          ({threatScore})
        </span>
      )}
    </span>
  );
};