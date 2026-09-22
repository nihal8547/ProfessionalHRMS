import React from 'react';
import { cn } from './Button';

type Tone = 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}

const toneStyles: Record<Tone, { bg: string; text: string; dot: string }> = {
  emerald: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-800 dark:text-emerald-400', dot: 'bg-emerald-500' },
  rose: { bg: 'bg-rose-100 dark:bg-rose-900/30', text: 'text-rose-800 dark:text-rose-400', dot: 'bg-rose-500' },
  amber: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-800 dark:text-amber-400', dot: 'bg-amber-500' },
  slate: { bg: 'bg-slate-100 dark:bg-slate-900/30', text: 'text-slate-800 dark:text-slate-400', dot: 'bg-slate-500' },
  sky: { bg: 'bg-sky-100 dark:bg-sky-900/30', text: 'text-sky-800 dark:text-sky-400', dot: 'bg-sky-500' },
  purple: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-800 dark:text-purple-400', dot: 'bg-purple-500' },
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'slate', dot = false, className }) => {
  const styles = toneStyles[tone];

  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium', styles.bg, styles.text, className)}>
      {dot && (
        <span className="relative flex h-2 w-2 mr-1.5">
          <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', styles.dot)}></span>
          <span className={cn('relative inline-flex rounded-full h-2 w-2', styles.dot)}></span>
        </span>
      )}
      {children}
    </span>
  );
};
