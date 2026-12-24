import React from 'react';
import { cn } from './Button';

type Tone = 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple' | 'orange' | 'indigo' | 'magenta';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}

const toneStyles: Record<Tone, { bg: string; text: string; dot: string }> = {
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-500' },
  rose: { bg: 'bg-rose-500/10', text: 'text-rose-700 dark:text-rose-400', dot: 'bg-rose-500' },
  amber: { bg: 'bg-amber-500/10', text: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-500' },
  orange: { bg: 'bg-[#F7931E]/12', text: 'text-[#C26D08] dark:text-[#F7931E]', dot: 'bg-[#F7931E]' },
  slate: { bg: 'bg-muted', text: 'text-muted-foreground', dot: 'bg-muted-foreground' },
  sky: { bg: 'bg-blue-500/10', text: 'text-blue-700 dark:text-blue-400', dot: 'bg-blue-500' },
  indigo: { bg: 'bg-indigo-500/10', text: 'text-indigo-700 dark:text-indigo-400', dot: 'bg-indigo-500' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-700 dark:text-purple-400', dot: 'bg-purple-500' },
  magenta: { bg: 'bg-pink-500/10', text: 'text-pink-700 dark:text-pink-400', dot: 'bg-pink-500' },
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
