import React from 'react';
import { LucideIcon } from 'lucide-react';

export type StatusCardVariant = 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'orange' | 'dark';

interface StatusCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  variant?: StatusCardVariant;
  children?: React.ReactNode;
  className?: string;
}

const variantStyles: Record<StatusCardVariant, string> = {
  primary: 'from-blue-600 to-blue-400 shadow-blue-500/20',
  success: 'from-emerald-500 to-emerald-400 shadow-emerald-500/20',
  warning: 'from-amber-500 to-yellow-400 shadow-amber-500/20',
  danger: 'from-rose-500 to-pink-500 shadow-rose-500/20',
  purple: 'from-purple-600 to-purple-400 shadow-purple-500/20',
  orange: 'from-orange-500 to-amber-500 shadow-orange-500/20',
  dark: 'from-slate-700 to-slate-600 shadow-slate-500/20',
};

export const StatusCard: React.FC<StatusCardProps> = ({
  title,
  value,
  icon: Icon,
  variant = 'primary',
  children,
  className = ''
}) => {
  return (
    <div 
      className={`relative overflow-hidden rounded-xl p-5 text-white shadow-lg bg-gradient-to-br ${variantStyles[variant]} ${className} hover:-translate-y-1 hover:shadow-xl transition-all duration-300`}
    >
      {/* Background Watermark Icon */}
      <div className="absolute -right-4 -bottom-4 opacity-20 pointer-events-none transform rotate-12">
        <Icon className="w-32 h-32" strokeWidth={1.5} />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full justify-between">
        <div>
          <h3 className="text-sm font-medium text-white/90 uppercase tracking-wider mb-1">{title}</h3>
          <p className="text-3xl font-bold tracking-tight text-white drop-shadow-sm">{value}</p>
        </div>
        
        {children && (
          <div className="mt-4 pt-3 border-t border-white/20 text-xs text-white/90 font-medium">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};
