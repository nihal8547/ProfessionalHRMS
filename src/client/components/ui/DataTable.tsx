import React, { ReactNode, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { cn, Button } from './Button';
import { SearchInput, Select } from './FormElements';
import { TableSkeleton } from './SkeletonLoaders';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => ReactNode;
  accessor?: string | ((item: T) => ReactNode); // Backward compatibility
  className?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor?: (item: T) => string;
  isLoading?: boolean;
  emptyIcon?: ReactNode;
  emptyTitle?: string;
  emptyMessage?: string; // Backward compatibility
  emptyDescription?: string;
  emptyAction?: ReactNode;
  className?: string;
  
  // Pagination & Search
  onSearch?: (term: string) => void;
  searchPlaceholder?: string;
  serverSide?: boolean;
  totalRecords?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor = (item: any) => item.id || Math.random().toString(),
  isLoading,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyMessage,
  emptyDescription,
  emptyAction,
  className,
  onSearch,
  searchPlaceholder,
  serverSide,
  totalRecords = 0,
  currentPage = 1,
  onPageChange
}: DataTableProps<T>) {

  const [localSearch, setLocalSearch] = useState('');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearch(e.target.value);
    if (onSearch) onSearch(e.target.value);
  };

  const totalPages = Math.ceil(totalRecords / 10) || 1;

  return (
    <div className={cn('bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col', className)}>
      {onSearch && (
        <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between">
          <div className="w-full max-w-md">
            <SearchInput 
              placeholder={searchPlaceholder || 'Search...'} 
              value={localSearch}
              onChange={handleSearchChange}
            />
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={5} columns={columns.length} />
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    className={cn(
                      'px-4 py-3 text-xs font-semibold text-slate-700 uppercase tracking-wider',
                      col.className
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center">
                      {emptyIcon && <div className="mb-3 text-slate-400">{emptyIcon}</div>}
                      <h3 className="text-sm font-medium text-slate-900">{emptyMessage || emptyTitle}</h3>
                      {emptyDescription && <p className="text-sm mt-1 mb-4">{emptyDescription}</p>}
                      {emptyAction && <div>{emptyAction}</div>}
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((item, rowIndex) => (
                  <tr key={keyExtractor(item)} className="hover:bg-slate-50/75 transition-colors">
                    {columns.map((col, colIndex) => (
                      <td
                        key={colIndex}
                        className={cn(
                          'px-4 py-3 text-sm text-slate-800',
                          col.className
                        )}
                      >
                        {col.cell ? col.cell(item) : 
                       col.accessor ? (typeof col.accessor === 'function' ? col.accessor(item) : String(item[col.accessor as keyof T])) : 
                       (col.accessorKey ? String(item[col.accessorKey]) : null)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {serverSide && totalRecords > 0 && !isLoading && (
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-900">{((currentPage - 1) * 10) + 1}</span> to <span className="font-medium text-slate-900">{Math.min(currentPage * 10, totalRecords)}</span> of <span className="font-medium text-slate-900">{totalRecords}</span> records
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage <= 1}
              onClick={() => onPageChange?.(currentPage - 1)}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange?.(currentPage + 1)}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
