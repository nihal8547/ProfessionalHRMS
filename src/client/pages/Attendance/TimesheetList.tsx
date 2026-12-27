import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, Moon } from 'lucide-react';
import { addDays, format, isAfter, isSameDay, startOfWeek } from 'date-fns';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Button, Chip, Dialog, EmptyState, Field, Figures, IconAction, KeyValues, LoadingState, PageHeader, Person, SearchBox, Table, inputClass } from '@/components/ui';

type Show = 'ALL' | 'PRESENT' | 'ABSENT' | 'OVERTIME';

const isLate = (checkIn: string) => {
  const d = new Date(checkIn);
  return d.getHours() * 60 + d.getMinutes() > 8 * 60 + 15;
};
const hours = (rec: any) => (Number(rec?.regularHours) || 0) + (Number(rec?.overtimeHours) || 0);
const short = (n: number) => `${Number(n.toFixed(1))} h`;

export default function TimesheetList() {
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<Show>('ALL');
  const [isRamadanActive, setIsRamadanActive] = useState(false);
  const [open, setOpen] = useState<{ person: any; day: Date; record: any } | null>(null);

  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const results = useQueries({
    queries: days.map((day) => {
      const date = format(day, 'yyyy-MM-dd');
      return {
        queryKey: ['timesheets', date, isRamadanActive],
        enabled: !isAfter(day, today),
        queryFn: async () => {
          const records: any[] = [];
          for (let page = 1, last = 1; page <= last; page++) {
            const res = await api.get('/attendance/daily', { params: { date, isRamadan: isRamadanActive, page, limit: 100 } });
            records.push(...(res.data.data.records || []));
            last = res.data.data.pagination?.totalPages || 1;
          }
          return records;
        },
      };
    }),
  });

  const isLoading = results.some((r) => r.isLoading);
  const dataKey = results.map((r) => r.dataUpdatedAt).join();

  const people = useMemo(() => {
    const map = new Map<string, { person: any; byDay: any[] }>();
    results.forEach((r, i) => (r.data || []).forEach((rec: any) => {
      const id = rec.employee?.id || rec.employeeId;
      if (!map.has(id)) map.set(id, { person: rec.employee, byDay: Array(7).fill(null) });
      map.get(id)!.byDay[i] = rec;
    }));
    return [...map.values()]
      .map((p) => ({
        ...p,
        total: p.byDay.reduce((sum, rec) => sum + hours(rec), 0),
        overtime: p.byDay.reduce((sum, rec) => sum + (Number(rec?.overtimeHours) || 0), 0),
        absent: p.byDay.some((rec, i) => !rec?.checkIn && days[i].getDay() < 5 && !isAfter(days[i], today) && !isSameDay(days[i], today)),
      }))
      .sort((a, b) => `${a.person?.firstName} ${a.person?.lastName}`.localeCompare(`${b.person?.firstName} ${b.person?.lastName}`));
  }, [dataKey, weekStart]);

  const departments = [...new Set(people.map((p) => p.person?.department).filter(Boolean))].sort() as string[];

  const shown = people.filter((p) => {
    const term = searchTerm.trim().toLowerCase();
    if (term && !`${p.person?.firstName} ${p.person?.lastName} ${p.person?.empCode}`.toLowerCase().includes(term)) return false;
    if (departmentFilter !== 'ALL' && p.person?.department !== departmentFilter) return false;
    if (statusFilter === 'PRESENT') return !p.absent;
    if (statusFilter === 'ABSENT') return p.absent;
    if (statusFilter === 'OVERTIME') return p.overtime > 0;
    return true;
  });

  const handleExport = () => {
    const exportData = shown.flatMap((p) => p.byDay.map((r, i) => ({ r, day: days[i], person: p.person })))
      .filter(({ day }) => !isAfter(day, today))
      .map(({ r, day, person }) => ({
        'Date': format(day, 'yyyy-MM-dd'),
        'Emp Code': person?.empCode || '',
        'Employee Name': `${person?.firstName || ''} ${person?.lastName || ''}`,
        'Department': person?.department || 'General',
        'Shift': r?.shift?.name || 'Standard 8h',
        'Check In': r?.checkIn ? format(new Date(r.checkIn), 'HH:mm:ss') : '--',
        'Check Out': r?.checkOut ? format(new Date(r.checkOut), 'HH:mm:ss') : '--',
        'Regular Hours': r?.regularHours || r?.totalHours || '0.00',
        'Overtime Hours': r?.overtimeHours || '0.00',
        'Status': r?.status || (r?.checkIn ? 'PRESENT' : 'ABSENT'),
      }));
    exportToExcel(exportData, `Timesheets_${format(weekStart, 'yyyy-MM-dd')}`);
  };

  const sameMonth = days[0].getMonth() === days[6].getMonth();
  const range = `${format(days[0], sameMonth ? 'd' : 'd MMM')} to ${format(days[6], 'd MMM')}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hours for the week"
        description={`${format(days[0], sameMonth ? 'd' : 'd MMMM')} to ${format(days[6], 'd MMMM')}. Yellow means late, pink means absent. Select a day to see the punches.`}
        actions={
          <>
            <Button variant={isRamadanActive ? 'secondary' : 'ghost'} aria-pressed={isRamadanActive} onClick={() => setIsRamadanActive(!isRamadanActive)}>
              <Moon className="h-[1.125rem] w-[1.125rem]" />{isRamadanActive ? 'Ramadan hours on' : 'Ramadan hours'}
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={shown.length === 0}><Download className="h-[1.125rem] w-[1.125rem]" />Download Excel</Button>
          </>
        }
      />

      <Figures
        items={[
          { value: people.length, label: 'people with punches' },
          { value: short(people.reduce((s, p) => s + p.total, 0)), label: 'worked' },
          { value: short(people.reduce((s, p) => s + p.overtime, 0)), label: 'overtime' },
          { value: people.reduce((s, p) => s + p.byDay.filter((r) => r?.checkIn && isLate(r.checkIn)).length, 0), label: 'late arrivals' },
        ]}
      />

      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name or employee code" />
        <Field label="Department" className="w-[calc(50%-6px)] sm:w-48">
          <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className={inputClass}>
            <option value="ALL">All departments</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Show" className="w-[calc(50%-6px)] sm:w-44">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as Show)} className={inputClass}>
            <option value="ALL">Everyone</option>
            <option value="PRESENT">No absence</option>
            <option value="ABSENT">Absent some day</option>
            <option value="OVERTIME">With overtime</option>
          </select>
        </Field>
        <div className="ml-auto flex items-center gap-1">
          <IconAction label="Week before" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft /></IconAction>
          <span className="min-w-[120px] text-center font-medium">{range}</span>
          <IconAction label="Week after" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight /></IconAction>
        </div>
      </div>

      {isLoading ? <LoadingState /> : (
        <section className="rounded-2xl bg-card p-3 sm:p-4">
          <Table
            minWidth={940}
            head={['Person', ...days.map((d) => format(d, 'EEE d')), 'Total', 'Overtime']}
            empty={<EmptyState title="No hours to show">Choose another week or clear the filters.</EmptyState>}
          >
            {shown.map((p) => (
              <tr key={p.person?.id}>
                <td><Person name={`${p.person?.firstName} ${p.person?.lastName}`} detail={`${p.person?.department || 'General'}, ${p.person?.empCode}`} /></td>
                {days.map((day, i) => {
                  const rec = p.byDay[i];
                  const label = `${p.person?.firstName}, ${format(day, 'EEEE d MMMM')}`;
                  const worked = hours(rec);
                  return (
                    <td key={i} className="!px-1">
                      {rec?.checkIn ? (
                        <button type="button" aria-label={`${label}: ${worked ? short(worked) : 'at work'}${isLate(rec.checkIn) ? ', late' : ''}`} onClick={() => setOpen({ person: p.person, day, record: rec })} className="min-h-[2.75rem] rounded-lg px-1 hover:bg-muted">
                          {isLate(rec.checkIn) ? <Chip tone="wait" className="text-sm">{worked ? short(worked) : 'In'}</Chip> : <span className="px-2">{worked ? short(worked) : isSameDay(day, today) ? 'In' : 'No out'}</span>}
                        </button>
                      ) : isAfter(day, today) || isSameDay(day, today) ? <span className="px-3 text-muted-foreground">-</span>
                        : day.getDay() >= 5 ? <span className="px-3 text-muted-foreground">Rest</span>
                        : <Chip tone="bad">Absent</Chip>}
                    </td>
                  );
                })}
                <td className="whitespace-nowrap font-medium">{short(p.total)}</td>
                <td className="whitespace-nowrap">{p.overtime ? short(p.overtime) : '0'}</td>
              </tr>
            ))}
          </Table>
        </section>
      )}

      {open && (
        <Dialog onClose={() => setOpen(null)} title={`${open.person?.firstName} ${open.person?.lastName}`} description={format(open.day, 'EEEE, d MMMM yyyy')}>
          <KeyValues items={[
            ['Came in', format(new Date(open.record.checkIn), 'HH:mm')],
            ['Left', open.record.checkOut ? format(new Date(open.record.checkOut), 'HH:mm') : 'No punch out'],
            ['Shift', open.record.shift?.name || 'Standard day'],
            ['Normal hours', short(Number(open.record.regularHours) || 0)],
            ['Overtime', short(Number(open.record.overtimeHours) || 0)],
          ]} />
        </Dialog>
      )}
    </div>
  );
}
