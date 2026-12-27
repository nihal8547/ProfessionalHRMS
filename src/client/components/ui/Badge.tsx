import React from 'react';
import { cn } from './Button';

type BadgeTone = 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple' | 'orange' | 'indigo' | 'magenta';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

// Four meanings only: good, waiting, bad and neutral.
const toneStyles: Record<BadgeTone, string> = {
  emerald: 'bg-soft text-soft-foreground',
  sky: 'bg-soft text-soft-foreground',
  indigo: 'bg-soft text-soft-foreground',
  purple: 'bg-soft text-soft-foreground',
  amber: 'bg-wait text-wait-foreground',
  orange: 'bg-wait text-wait-foreground',
  rose: 'bg-bad text-bad-foreground',
  magenta: 'bg-bad text-bad-foreground',
  slate: 'bg-muted text-muted-foreground',
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'slate', dot = false, className }) => (
  <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium', toneStyles[tone], className)}>
    {dot && <span className="h-2 w-2 rounded-full bg-current" />}
    {children}
  </span>
);
