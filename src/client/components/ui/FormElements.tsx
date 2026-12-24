import React, { InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { cn } from './Button';

// --------------------------------------------------------
// Label & Error Helper
// --------------------------------------------------------
export const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <label className={cn('block text-[13px] font-medium text-foreground mb-1.5', className)}>
    {children}
  </label>
);

export const ErrorMessage = ({ error }: { error?: string }) => {
  if (!error) return null;
  return <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">{error}</p>;
};

// --------------------------------------------------------
// Text / Number Input
// --------------------------------------------------------
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  prefixAddon?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, prefixAddon, type = 'text', ...props }, ref) => {
    return (
      <div className="relative w-full">
        {prefixAddon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-muted-foreground text-xs font-medium">{prefixAddon}</span>
          </div>
        )}
        <input
          type={type}
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-lg border border-border bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange disabled:cursor-not-allowed disabled:opacity-60 transition-colors',
            prefixAddon && 'pl-12',
            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
            className
          )}
          {...props}
        />
        <ErrorMessage error={error} />
      </div>
    );
  }
);
Input.displayName = 'Input';

// --------------------------------------------------------
// Search Input
// --------------------------------------------------------
export const SearchInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </div>
        <input
          ref={ref}
          type="text"
          className={cn(
            'flex h-9 w-full rounded-lg border border-border bg-muted/40 pl-9 pr-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-colors',
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
SearchInput.displayName = 'SearchInput';

// --------------------------------------------------------
// Select
// --------------------------------------------------------
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, error, ...props }, ref) => {
    return (
      <div className={cn('relative inline-block w-full', className)}>
        <select
          ref={ref}
          className={cn(
            'appearance-none flex h-9 w-full rounded-xl border border-border bg-card pl-3 pr-8 py-2 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer',
            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
          )}
          {...props}
        >
          {children}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 pointer-events-none">
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <ErrorMessage error={error} />
      </div>
    );
  }
);
Select.displayName = 'Select';
