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

const variantStyles: Record<StatusCardVariant, { card: string; iconBg: string; divider: string }> = {
  orange: {
    card: 'bg-gradient-to-br from-[#FFF7ED] via-card to-card dark:from-[#F7931E]/15 dark:via-card dark:to-card border-[#F7931E]/25',
    iconBg: 'bg-[#F7931E] text-white shadow-sm shadow-[#F7931E]/25',
    divider: 'border-[#F7931E]/15',
  },
  primary: {
    card: 'bg-gradient-to-br from-blue-50/90 via-card to-card dark:from-blue-500/15 dark:via-card dark:to-card border-blue-200/80 dark:border-blue-500/25',
    iconBg: 'bg-blue-500 text-white shadow-sm shadow-blue-500/25',
    divider: 'border-blue-200/50 dark:border-blue-500/20',
  },
  purple: {
    card: 'bg-gradient-to-br from-indigo-50/90 via-card to-card dark:from-indigo-500/15 dark:via-card dark:to-card border-indigo-200/80 dark:border-indigo-500/25',
    iconBg: 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/25',
    divider: 'border-indigo-200/50 dark:border-indigo-500/20',
  },
  danger: {
    card: 'bg-gradient-to-br from-rose-50/90 via-card to-card dark:from-rose-500/15 dark:via-card dark:to-card border-rose-200/80 dark:border-rose-500/25',
    iconBg: 'bg-rose-500 text-white shadow-sm shadow-rose-500/25',
    divider: 'border-rose-200/50 dark:border-rose-500/20',
  },
  success: {
    card: 'bg-gradient-to-br from-emerald-50/90 via-card to-card dark:from-emerald-500/15 dark:via-card dark:to-card border-emerald-200/80 dark:border-emerald-500/25',
    iconBg: 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25',
    divider: 'border-emerald-200/50 dark:border-emerald-500/20',
  },
  warning: {
    card: 'bg-gradient-to-br from-amber-50/90 via-card to-card dark:from-amber-500/15 dark:via-card dark:to-card border-amber-200/80 dark:border-amber-500/25',
    iconBg: 'bg-amber-500 text-white shadow-sm shadow-amber-500/25',
    divider: 'border-amber-200/50 dark:border-amber-500/20',
  },
  dark: {
    card: 'bg-card border-border',
    iconBg: 'bg-foreground text-background',
    divider: 'border-border',
  },
};

export const StatusCard: React.FC<StatusCardProps> = ({
  title,
  value,
  unit,
  icon: Icon,
  variant = 'orange',
  badge,
  rightVisual,
  children,
  className = ''
}) => {
  const theme = variantStyles[variant] || variantStyles.orange;

  return (
    <div
      className={`text-card-foreground rounded-2xl p-4 sm:p-5 border shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.06)] transition-all duration-200 flex flex-col justify-between min-w-0 ${theme.card} ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg}`}>
            <Icon className="w-4 h-4" strokeWidth={2} />
          </div>
          <span className="text-[13px] font-semibold text-foreground/80 truncate">{title}</span>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <p className="text-[30px] sm:text-[32px] leading-none font-bold tracking-tight text-foreground tabular-nums">
              {value}
            </p>
            {unit && (
              <span className="text-xs font-medium text-muted-foreground">{unit}</span>
            )}
          </div>
        </div>
        {rightVisual && <div className="shrink-0">{rightVisual}</div>}
      </div>

      {children && (
        <div className={`mt-3 pt-2.5 border-t text-xs text-muted-foreground ${theme.divider}`}>
          {children}
        </div>
      )}
    </div>
  );
};
