import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './Button';

export const TableSkeleton = ({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden w-full">
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3">
                <div className="h-4 bg-slate-200/70 rounded animate-pulse w-3/4"></div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td key={colIndex} className="px-4 py-4">
                  <div className={cn(
                    "h-4 bg-slate-200/70 rounded animate-pulse",
                    colIndex === 0 ? "w-1/2" : colIndex === columns - 1 ? "w-1/4" : "w-3/4"
                  )}></div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const CardSkeleton = () => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className="h-4 bg-slate-200/70 rounded animate-pulse w-1/3"></div>
      <div className="h-8 w-8 bg-slate-200/70 rounded-full animate-pulse"></div>
    </div>
    <div className="h-8 bg-slate-200/70 rounded animate-pulse w-1/2 mb-2"></div>
    <div className="h-4 bg-slate-200/70 rounded animate-pulse w-2/3"></div>
  </div>
);

export const PageLoader = ({ text = "Loading HRMS data..." }: { text?: string }) => (
  <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
    <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mb-4" />
    <p className="text-slate-500 font-medium">{text}</p>
  </div>
);
