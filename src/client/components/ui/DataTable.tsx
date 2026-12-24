import React, { ReactNode, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, Table as TableIcon, ArrowRight } from 'lucide-react';
import { cn, Button } from './Button';
import { SearchInput } from './FormElements';
import { TableSkeleton } from './SkeletonLoaders';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => ReactNode;
  accessor?: string | ((item: T) => ReactNode); // Backward compatibility
  className?: string;
  hideOnMobile?: boolean;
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
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearch(e.target.value);
    if (onSearch) onSearch(e.target.value);
  };

  const totalPages = Math.ceil(totalRecords / 10) || 1;

  // Helper to render cell content safely
  const renderCellContent = (item: T, col: Column<T>) => {
    if (col.cell) {
      return col.cell(item);
    }
    if (col.accessor) {
      if (typeof col.accessor === 'function') {
        return col.accessor(item) ?? <span className="text-muted-foreground font-normal">-</span>;
      }
      const val = item[col.accessor as keyof T];
      return val !== undefined && val !== null && String(val).trim() !== '' && String(val) !== 'undefined'
        ? String(val)
        : <span className="text-muted-foreground font-normal">-</span>;
    }
    if (col.accessorKey) {
      const val = item[col.accessorKey];
      return val !== undefined && val !== null && String(val).trim() !== '' && String(val) !== 'undefined'
        ? String(val)
        : <span className="text-muted-foreground font-normal">-</span>;
    }
    return <span className="text-muted-foreground font-normal">-</span>;
  };

  // Identify primary column (usually col 0) and action column (usually last col)
  const primaryCol = columns[0];
  const lastCol = columns.length > 1 ? columns[columns.length - 1] : null;
  const isLastColAction = lastCol && (lastCol.header.toLowerCase().includes('action') || lastCol.header.toLowerCase() === '');
  const middleColumns = columns.slice(1, isLastColAction ? columns.length - 1 : columns.length);

  return (
    <div className={cn('bg-card rounded-2xl border border-border shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col', className)}>
      {/* Search & Mobile View Switcher Toolbar */}
      <div className="p-3 sm:p-4 border-b border-border bg-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {onSearch ? (
          <div className="w-full sm:max-w-md">
            <SearchInput 
              placeholder={searchPlaceholder || 'Search records...'} 
              value={localSearch}
              onChange={handleSearchChange}
            />
          </div>
        ) : (
          <div />
        )}

        {/* Mobile View Toggle Switch (Cards vs Table) */}
        <div className="flex sm:hidden items-center justify-end gap-1.5 self-end">
          <span className="text-[11px] text-muted-foreground font-medium">View:</span>
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
            <button
              type="button"
              onClick={() => setMobileViewMode('cards')}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all',
                mobileViewMode === 'cards'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="h-3 w-3" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode('table')}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all',
                mobileViewMode === 'table'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <TableIcon className="h-3 w-3" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} columns={columns.length} />
      ) : data.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground">
          <div className="flex flex-col items-center justify-center">
            {emptyIcon && <div className="mb-3 text-muted-foreground/60">{emptyIcon}</div>}
            <h3 className="text-sm font-semibold text-foreground">{emptyMessage || emptyTitle}</h3>
            {emptyDescription && <p className="text-xs text-muted-foreground mt-1 mb-4">{emptyDescription}</p>}
            {emptyAction && <div className="mt-2">{emptyAction}</div>}
          </div>
        </div>
      ) : (
        <>
          {/* ============================================================ */}
          {/* MOBILE ADAPTIVE CARD VIEW (Visible only on mobile when in cards mode) */}
          {/* ============================================================ */}
          {mobileViewMode === 'cards' && (
            <div className="block sm:hidden divide-y divide-border/60">
              {data.map((item) => (
                <div key={keyExtractor(item)} className="p-3.5 space-y-2.5 bg-card hover:bg-muted/20 transition-colors">
                  {/* Card Header: Primary Column + Top Badge or Action */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      {primaryCol && renderCellContent(item, primaryCol)}
                    </div>
                  </div>

                  {/* Card Body: Key Attributes Grid */}
                  {middleColumns.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-xs">
                      {middleColumns.map((col, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                            {col.header}
                          </p>
                          <div className="text-xs text-foreground font-medium truncate">
                            {renderCellContent(item, col)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Card Footer: Action Buttons (if present) */}
                  {isLastColAction && lastCol && (
                    <div className="pt-2 border-t border-border/40 flex items-center justify-end gap-2 flex-wrap">
                      {renderCellContent(item, lastCol)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ============================================================ */}
          {/* FULL RESPONSIVE TABLE VIEW (Desktop always; Mobile when toggled) */}
          {/* ============================================================ */}
          <div 
            className={cn(
              'overflow-x-auto flex-1 scrollbar-custom',
              mobileViewMode === 'cards' ? 'hidden sm:block' : 'block'
            )}
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {/* Horizontal Swipe Hint for Mobile */}
            <div className="sm:hidden px-3 py-1.5 bg-muted/40 border-b border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Scroll sideways for more details</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground animate-pulse" />
            </div>

            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[650px]">
              <thead className="bg-muted/60 border-b border-border">
                <tr>
                  {columns.map((col, idx) => (
                    <th
                      key={idx}
                      className={cn(
                        'px-4 sm:px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider',
                        col.className
                      )}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.map((item) => (
                  <tr key={keyExtractor(item)} className="hover:bg-[#F7931E]/[0.04] dark:hover:bg-muted/40 transition-colors">
                    {columns.map((col, colIndex) => (
                      <td
                        key={colIndex}
                        className={cn(
                          'px-4 sm:px-5 py-3.5 text-[13px] text-foreground',
                          col.className
                        )}
                      >
                        {renderCellContent(item, col)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination Footer */}
      {serverSide && totalRecords > 0 && !isLoading && (
        <div className="p-3 sm:p-4 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="text-xs text-muted-foreground text-center sm:text-left">
            Showing <span className="font-semibold text-foreground">{((currentPage - 1) * 10) + 1}</span> to{' '}
            <span className="font-semibold text-foreground">{Math.min(currentPage * 10, totalRecords)}</span> of{' '}
            <span className="font-semibold text-foreground">{totalRecords}</span> records
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage <= 1}
              onClick={() => onPageChange?.(currentPage - 1)}
              className="text-xs min-h-[38px] px-3 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <span className="text-xs text-muted-foreground px-1 font-mono">
              {currentPage} / {totalPages}
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange?.(currentPage + 1)}
              className="text-xs min-h-[38px] px-3 active:scale-95"
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
