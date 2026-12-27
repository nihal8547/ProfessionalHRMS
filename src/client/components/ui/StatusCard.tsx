import React from 'react';
import { LucideIcon } from 'lucide-react';

export type StatusCardVariant = 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'orange' | 'dark';

interface StatusCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  variant?: StatusCardVariant;
  badge?: React.ReactNode;
  rightVisual?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/** A single figure with an optional note under it. Only `danger` changes the number's colour. */
export const StatusCard: React.FC<StatusCardProps> = ({
  title,
  value,
  unit,
  variant = 'primary',
  badge,
  rightVisual,
  children,
  className = ''
}) => (
  <div className={`flex min-w-0 flex-col justify-between rounded-2xl bg-card p-5 text-card-foreground ${className}`}>
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className={`text-3xl font-medium tabular-nums ${variant === 'danger' ? 'text-bad-foreground' : ''}`}>
          {value}
          {unit && <span className="ml-1.5 text-sm font-normal text-muted-foreground">{unit}</span>}
        </p>
        <p className="pt-1 text-sm text-muted-foreground">{title}</p>
      </div>
      {rightVisual || badge ? <div className="shrink-0">{rightVisual || badge}</div> : null}
    </div>
    {children && <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">{children}</div>}
  </div>
);
