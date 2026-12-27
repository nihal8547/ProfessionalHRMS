import React, { useEffect, useState } from 'react';
import { Download, Mail, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, Field, Figures, LoadingState, PageHeader, Panel, SearchBox, Table, inputClass } from '@/components/ui';

const STEP = 100;

/** Shared frame of every report: title, filters, figures, charts and the table. */
export function ReportPage({ title, description, search, onSearch, searchPlaceholder, filters, figures, charts, head, rows, noun, minWidth = 820, isLoading, onRefresh, onExport }: {
  title: string;
  description: string;
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  filters?: React.ReactNode;
  figures: React.ComponentProps<typeof Figures>['items'];
  charts?: React.ReactNode;
  head: React.ReactNode[];
  rows: React.ReactNode[];
  noun: string;
  minWidth?: number;
  isLoading: boolean;
  onRefresh: () => void;
  onExport: () => void;
}) {
  const [limit, setLimit] = useState(STEP);
  useEffect(() => setLimit(STEP), [search, title]);
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        back={{ label: 'All reports', to: '/reports' }}
        actions={
          <>
            <Button variant="ghost" onClick={onRefresh}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
            <Link to="/reports/advanced" className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-primary hover:bg-muted"><Mail className="h-4 w-4" />Schedule by email</Link>
            <Button onClick={onExport} disabled={rows.length === 0}><Download className="mr-2 h-4 w-4" />Download Excel</Button>
          </>
        }
      />
      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={search} onChange={onSearch} placeholder={searchPlaceholder} className="w-full sm:w-80" />
        {filters}
      </div>
      <Figures items={figures} />
      {charts}
      <Panel>
        {isLoading ? <LoadingState /> : (
          <>
            <Table head={head} minWidth={minWidth} empty={<EmptyState title="Nothing matches">Change the filters or the search.</EmptyState>}>{rows.slice(0, limit)}</Table>
            {rows.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
                <span>Showing {Math.min(limit, rows.length).toLocaleString()} of {rows.length.toLocaleString()} {noun}</span>
                {rows.length > limit && <Button variant="outline" onClick={() => setLimit(limit + STEP)}>Show more</Button>}
              </div>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}

export function SelectFilter({ label, value, onChange, options }: { label: string; value: string | number; onChange: (value: string) => void; options: [string | number, string][] }) {
  return (
    <Field label={label} className="min-w-[150px] flex-[0_1_180px]">
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </Field>
  );
}

export function DateFilter({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label} className="min-w-[150px] flex-[0_1_170px]">
      <input type="date" className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/** Right-aligned heading for number columns. */
export const num = (text: string) => <span className="block text-right">{text}</span>;

/** Adds up `amount` per `key` and sorts the biggest first, ready for a BarList. */
export function sumBy<T>(rows: T[], key: (row: T) => string, amount: (row: T) => number) {
  const totals = new Map<string, number>();
  rows.forEach((r) => totals.set(key(r), (totals.get(key(r)) || 0) + amount(r)));
  return [...totals].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
