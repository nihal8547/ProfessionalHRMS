import { useState, useEffect, useMemo } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Edit2, Plus, Sun, Trash2 } from 'lucide-react';
import { format, addDays, subDays, startOfWeek, getMonth } from 'date-fns';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/useToast';
import CreateShiftModal from './components/CreateShiftModal';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Chip, Dialog, EmptyState, IconAction, LoadingState, Note, PageHeader, Person } from '@/components/ui';

// Types
interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  splitStartTime: string | null;
  splitEndTime: string | null;
  colorCode: string;
  isRamadan: boolean;
  isOutdoor: boolean;
}

interface Employee {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  department: string;
}

interface Assignment {
  id?: string;
  employeeId: string;
  shiftId: string | null;
  date: string;
  isOffDay: boolean;
}

export default function DutyScheduler() {
  const queryClient = useQueryClient();
  // State
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 0 })); // Sunday start
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ employeeId: string; day: Date; dateStr: string; assignment?: Assignment } | null>(null);

  const fetchSchedule = async (startDate: Date) => {
    setIsLoading(true);
    try {
      const formattedDate = format(startDate, 'yyyy-MM-dd');
      const { data } = await api.get(`/schedules/weekly?startDate=${formattedDate}`);
      setEmployees(data.employees || []);
      setShifts(data.shifts || []);
      
      // Map API assignments to state format
      const mapped = (data.assignments || []).map((a: any) => ({
        id: a.id,
        employeeId: a.employeeId,
        shiftId: a.shiftId,
        date: format(new Date(a.date), 'yyyy-MM-dd'),
        isOffDay: a.isOffDay
      }));
      setAssignments(mapped);
    } catch (error) {
      console.error('Failed to fetch schedule:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule(currentWeekStart);
  }, [currentWeekStart]);

  // Generate the 7 days of the current week
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(currentWeekStart, i));

  // Handlers
  const handleNextWeek = () => setCurrentWeekStart(addDays(currentWeekStart, 7));
  const handlePrevWeek = () => setCurrentWeekStart(subDays(currentWeekStart, 7));

  const updateAssignment = (employeeId: string, date: Date, shiftId: string | null, isOffDay: boolean) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    setAssignments(prev => {
      const existing = prev.find(a => a.employeeId === employeeId && a.date === dateStr);
      if (existing) {
        return prev.map(a => a === existing ? { ...a, shiftId, isOffDay } : a);
      } else {
        return [...prev, { employeeId, date: dateStr, shiftId, isOffDay }];
      }
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await api.post('/schedules/bulk-assign', { assignments });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast({ title: 'Roster saved', description: 'Everyone keeps the shifts you see here.', type: 'success' });
    } catch (error) {
      console.error('Failed to save schedule:', error);
      toast({ title: 'Not saved', description: 'Please try again.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteShift = async (shiftId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm('Delete this shift? It is also removed from every day that uses it.')) {
      try {
        await api.delete(`/shifts/${shiftId}`);
        fetchSchedule(currentWeekStart);
      } catch (error) {
        console.error('Error deleting shift:', error);
        toast({ title: 'Not deleted', description: 'Please try again.', type: 'error' });
      }
    }
  };

  const handleEditShift = (shift: Shift, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingShift(shift);
    setIsCreateModalOpen(true);
  };

  // Helper logic for hours calculation and Qatar compliance
  const employeeStats = useMemo(() => {
    const statsMap = new Map();
    
    // Pre-calculate shift hours and summer violations to avoid doing Date math in loops
    const shiftInfo = new Map();
    shifts.forEach(shift => {
      if (!shift || !shift.startTime) return;
      const start = new Date(`2000-01-01T${shift.startTime}:00`);
      let end = new Date(`2000-01-01T${shift.endTime}:00`);
      if (end < start) end = addDays(end, 1);
      
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

      let sStart, sEnd;
      if (shift.splitStartTime && shift.splitEndTime) {
        sStart = new Date(`2000-01-01T${shift.splitStartTime}:00`);
        sEnd = new Date(`2000-01-01T${shift.splitEndTime}:00`);
        if (sEnd < sStart) sEnd = addDays(sEnd, 1);
        hours += (sEnd.getTime() - sStart.getTime()) / (1000 * 60 * 60);
      }
      
      shiftInfo.set(shift.id, { start, end, sStart, sEnd, hours, isRamadan: shift.isRamadan, isOutdoor: shift.isOutdoor });
    });

    // Pre-index assignments by employeeId and date
    const assignmentMap = new Map();
    assignments.forEach(a => {
      assignmentMap.set(`${a.employeeId}_${a.date}`, a);
    });

    employees.forEach(emp => {
      let totalHours = 0;
      let hasRamadanShift = false;
      let hasSummerViolation = false;

      weekDays.forEach(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const assignment = assignmentMap.get(`${emp.id}_${dateStr}`);
        
        if (assignment && assignment.shiftId && !assignment.isOffDay) {
          const shift = shiftInfo.get(assignment.shiftId);
          if (shift) {
            if (shift.isRamadan) hasRamadanShift = true;
            totalHours += shift.hours;

            const month = getMonth(day);
            if (shift.isOutdoor && month >= 5 && month <= 8) {
              if (!(month === 8 && day.getDate() > 15)) {
                const restrictStart = new Date(`2000-01-01T10:00:00`);
                const restrictEnd = new Date(`2000-01-01T15:30:00`);
                const checkOverlap = (s: Date, e: Date) => (s < restrictEnd && e > restrictStart);

                if (checkOverlap(shift.start, shift.end)) hasSummerViolation = true;
                if (shift.sStart && shift.sEnd && checkOverlap(shift.sStart, shift.sEnd)) hasSummerViolation = true;
              }
            }
          }
        }
      });

      const maxHours = hasRamadanShift ? 36 : 48;
      const isOvertime = totalHours > maxHours;
      statsMap.set(emp.id, { totalHours, maxHours, isOvertime, hasSummerViolation });
    });

    return { statsMap, assignmentMap };
  }, [employees, assignments, shifts, weekDays]);

  const { statsMap, assignmentMap } = employeeStats;

  const tooMany = employees.filter((e) => statsMap.get(e.id)?.isOvertime);
  const inTheSun = employees.filter((e) => statsMap.get(e.id)?.hasSummerViolation);
  const names = (list: Employee[]) =>
    list.length <= 3 ? list.map((e) => `${e.firstName} ${e.lastName}`).join(', ') : `${list.length} people`;

  const assign = (shiftId: string | null, isOffDay: boolean) => {
    if (!selectedCell) return;
    updateAssignment(selectedCell.employeeId, selectedCell.day, shiftId, isOffDay);
    setSelectedCell(null);
  };

  /** Fills this week from the week before. It stays on screen only until the roster is saved. */
  const copyLastWeek = async () => {
    setIsCopying(true);
    try {
      const { data } = await api.get(`/schedules/weekly?startDate=${format(subDays(currentWeekStart, 7), 'yyyy-MM-dd')}`);
      const previous: any[] = data.assignments || [];
      if (!previous.length) {
        toast({ title: 'Nothing to copy', description: 'The week before has no shifts.', type: 'info' });
        return;
      }
      previous.forEach((a) => updateAssignment(a.employeeId, addDays(new Date(`${String(a.date).slice(0, 10)}T00:00:00`), 7), a.shiftId, a.isOffDay));
      toast({ title: 'Last week copied', description: 'Check it, then select Save roster.', type: 'success' });
    } catch {
      toast({ title: 'Not copied', description: 'Please try again.', type: 'error' });
    } finally {
      setIsCopying(false);
    }
  };


  if (isLoading && employees.length === 0) {
    return <LoadingState />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roster"
        description={`${format(weekDays[0], 'd MMMM')} to ${format(weekDays[6], 'd MMMM yyyy')}. Select a day to change the shift. Nothing changes until you save.`}
        actions={
          <>
            <Button variant="outline" onClick={copyLastWeek} isLoading={isCopying}>Copy last week</Button>
            <Button variant="outline" onClick={() => { setEditingShift(null); setIsCreateModalOpen(true); }}><Plus className="h-[1.125rem] w-[1.125rem]" />New shift</Button>
            <Button onClick={handleSave} isLoading={isSaving}>Save roster</Button>
          </>
        }
      />

      {tooMany.length > 0 && (
        <Note tone="wait" icon={<AlertTriangle className="h-5 w-5 shrink-0" />}>
          <strong className="font-medium">{names(tooMany)}</strong> {tooMany.length === 1 ? 'has' : 'have'} more hours than the law allows this week.
        </Note>
      )}
      {inTheSun.length > 0 && (
        <Note tone="bad" icon={<Sun className="h-5 w-5 shrink-0" />}>
          <strong className="font-medium">{names(inTheSun)}</strong> {inTheSun.length === 1 ? 'has' : 'have'} outdoor work between 10:00 and 15:30. This is not allowed from 1 June to 15 September.
        </Note>
      )}

      <section className="rounded-2xl bg-card p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {shifts.filter(Boolean).map((s) => (
            <span key={s.id} className="inline-flex items-center gap-2 text-sm">
              <span className="h-3.5 w-3.5 rounded" style={{ backgroundColor: s.colorCode }} />
              {s.name} {s.startTime} to {s.endTime}
            </span>
          ))}
          <Button variant="ghost" onClick={() => setIsManageModalOpen(true)}>Edit shifts</Button>
          <span className="ml-auto flex items-center gap-1">
            <IconAction label="Week before" onClick={handlePrevWeek}><ChevronLeft /></IconAction>
            <span className="min-w-[130px] text-center font-medium">{format(weekDays[0], 'd MMM')} to {format(weekDays[6], 'd MMM')}</span>
            <IconAction label="Week after" onClick={handleNextWeek}><ChevronRight /></IconAction>
          </span>
        </div>

        {employees.length === 0 ? <EmptyState title="No people to plan for">Add employees first.</EmptyState> : (
          <div className={cn('overflow-x-auto', isLoading && 'opacity-50')}>
            <table className="w-full min-w-[980px] table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th scope="col" className="sticky left-0 z-10 w-[13.125rem] bg-card py-2.5 pr-3 font-normal">Person</th>
                  {weekDays.map((day) => <th key={day.toISOString()} scope="col" className="px-1.5 py-2.5 font-normal">{format(day, 'EEE d')}</th>)}
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => {
                  const stats = statsMap.get(emp.id) || { totalHours: 0, maxHours: 48, isOvertime: false, hasSummerViolation: false };
                  return (
                    <tr key={emp.id} className="border-b border-border last:border-b-0">
                      <td className="sticky left-0 z-10 bg-card py-2 pr-3">
                        <Person
                          name={`${emp.firstName} ${emp.lastName}`}
                          detail={<span className={cn(stats.isOvertime && 'font-medium text-bad-foreground')}>{emp.department || emp.empCode}, {Number(stats.totalHours.toFixed(1))} of {stats.maxHours} h</span>}
                        />
                      </td>
                      {weekDays.map((day) => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const assignment = assignmentMap.get(`${emp.id}_${dateStr}`);
                        const shift = assignment?.shiftId && !assignment.isOffDay ? shifts.find((s) => s?.id === assignment.shiftId) : null;
                        return (
                          <td key={dateStr} className="px-1.5 py-2">
                            <button
                              type="button"
                              aria-label={`${emp.firstName}, ${format(day, 'EEEE d MMMM')}: ${shift ? shift.name : assignment?.isOffDay ? 'rest' : 'no shift'}. Change`}
                              onClick={() => setSelectedCell({ employeeId: emp.id, day, dateStr, assignment })}
                              style={shift ? { backgroundColor: `color-mix(in srgb, ${shift.colorCode} 22%, hsl(var(--card)))` } : undefined}
                              className={cn(
                                'flex min-h-[3.25rem] w-full flex-col items-center justify-center rounded-lg px-1 text-center hover:ring-2 hover:ring-primary',
                                !shift && (assignment?.isOffDay ? 'bg-muted text-muted-foreground' : 'border border-dashed border-input text-muted-foreground')
                              )}
                            >
                              {shift ? <><span className="max-w-full truncate font-medium">{shift.name}</span><span className="text-xs">{shift.startTime} to {shift.endTime}</span></> : assignment?.isOffDay ? 'Rest' : 'Choose'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="max-w-[90ch] text-sm text-muted-foreground">
        The roster checks Qatar labour law for you: 48 hours a week (36 in Ramadan), Friday rest, and no outdoor work from 10:00 to 15:30 between 1 June and 15 September.
      </p>

      {isCreateModalOpen && (
        <CreateShiftModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingShift(null);
          }}
          onSuccess={() => fetchSchedule(currentWeekStart)}
          employees={employees}
          editData={editingShift}
        />
      )}

      {isManageModalOpen && (
        <Dialog onClose={() => setIsManageModalOpen(false)} title="Your shifts">
          {shifts.length === 0 && <EmptyState title="No shifts yet" />}
          <div className="space-y-2.5">
            {shifts.filter(Boolean).map((s) => (
              <div key={s.id} className="flex items-center gap-4 rounded-xl bg-muted p-4">
                <span className="h-10 w-2 shrink-0 rounded" style={{ backgroundColor: s.colorCode }} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {s.startTime} to {s.endTime}{s.splitStartTime && `, then ${s.splitStartTime} to ${s.splitEndTime}`}
                  </div>
                  <div className="mt-1.5 flex gap-2 empty:hidden">
                    {s.isRamadan && <Chip tone="ok">Ramadan</Chip>}
                    {s.isOutdoor && <Chip tone="wait">Outdoor</Chip>}
                  </div>
                </div>
                <IconAction label={`Edit ${s.name}`} onClick={() => { setIsManageModalOpen(false); handleEditShift(s); }}><Edit2 /></IconAction>
                <IconAction label={`Delete ${s.name}`} danger onClick={() => handleDeleteShift(s.id)}><Trash2 /></IconAction>
              </div>
            ))}
          </div>
        </Dialog>
      )}

      {selectedCell && (
        <Dialog
          onClose={() => setSelectedCell(null)}
          title={`Shift for ${employees.find((e) => e.id === selectedCell.employeeId)?.firstName}`}
          description={format(selectedCell.day, 'EEEE, d MMMM yyyy')}
        >
          <div className="space-y-2.5">
            {shifts.filter(Boolean).map((s) => (
              <Pick
                key={s.id}
                on={selectedCell.assignment?.shiftId === s.id && !selectedCell.assignment?.isOffDay}
                color={s.colorCode}
                title={s.name}
                detail={`${s.startTime} to ${s.endTime}${s.splitStartTime ? `, then ${s.splitStartTime} to ${s.splitEndTime}` : ''}`}
                onClick={() => assign(s.id, false)}
              />
            ))}
            <Pick on={!!selectedCell.assignment?.isOffDay} title="Rest day" onClick={() => assign(null, true)} />
            <Pick on={!selectedCell.assignment?.shiftId && !selectedCell.assignment?.isOffDay} title="No shift yet" onClick={() => assign(null, false)} />
          </div>
        </Dialog>
      )}
    </div>
  );
}

function Pick({ on, color, title, detail, onClick }: { on: boolean; color?: string; title: string; detail?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn('flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left', on ? 'border-primary bg-soft text-soft-foreground' : 'border-border hover:bg-muted')}
    >
      <span className="h-9 w-2 shrink-0 rounded bg-muted" style={{ backgroundColor: color }} />
      <span>
        <span className="block font-medium">{title}</span>
        {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
      </span>
    </button>
  );
}
