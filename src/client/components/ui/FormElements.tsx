import React, { InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { cn } from './Button';

// --------------------------------------------------------
// Label & Error Helper
// --------------------------------------------------------
export const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <label className={cn('block text-sm font-medium text-slate-700 mb-1', className)}>
    {children}
  </label>
);

export const ErrorMessage = ({ error }: { error?: string }) => {
  if (!error) return null;
  return <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">{error}</p>;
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
            <span className="text-slate-500 sm:text-sm">{prefixAddon}</span>
          </div>
        )}
        <input
          type={type}
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 transition-colors',
            prefixAddon && 'pl-12',
            error && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20',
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
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          ref={ref}
          type="text"
          className={cn(
            'flex h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors',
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
      <div className="relative w-full">
        <select
          ref={ref}
          className={cn(
            'appearance-none flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-50 transition-colors cursor-pointer',
            error && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </div>
        <ErrorMessage error={error} />
      </div>
    );
  }
);
Select.displayName = 'Select';
