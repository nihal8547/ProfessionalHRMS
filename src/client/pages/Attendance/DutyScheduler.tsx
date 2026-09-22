import { useState, useEffect, useMemo } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Settings, Plus, Copy, Save, AlertCircle, Clock, AlertTriangle, Sun, Moon, Edit2, Trash2, X } from 'lucide-react';
import { format, addDays, subDays, startOfWeek, isSameDay, getMonth, parseISO, addWeeks, subWeeks } from 'date-fns';
import api from '@/lib/api';
import { Button, PageLoader } from '@/components/ui';
import CreateShiftModal from './components/CreateShiftModal';
import { useQueryClient } from '@tanstack/react-query';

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
      alert('Schedule saved successfully!');
    } catch (error) {
      console.error('Failed to save schedule:', error);
      alert('Error saving schedule');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteShift = async (shiftId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this shift? All assignments using this shift will be removed.')) {
      try {
        await api.delete(`/shifts/${shiftId}`);
        fetchSchedule(currentWeekStart);
      } catch (error) {
        console.error('Error deleting shift:', error);
        alert('Failed to delete shift');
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


  if (isLoading && employees.length === 0) {
    return <PageLoader text="Loading Schedule..." />;
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto p-6 animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center">
            <CalendarDays className="h-6 w-6 mr-2 text-primary" />
            Duty Schedule & Shift Rostering
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage weekly employee shifts ensuring Qatar Labor Law compliance.
          </p>
        </div>
        
        <div className="flex items-center space-x-3 bg-card p-1.5 rounded-xl border border-slate-200 shadow-sm">
          <Button variant="ghost" size="icon" onClick={handlePrevWeek}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="font-semibold text-sm px-4 min-w-[200px] text-center text-slate-800">
            {format(weekDays[0], 'MMM dd')} - {format(weekDays[6], 'MMM dd, yyyy')}
          </div>
          <Button variant="ghost" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex items-center space-x-3">
          <Button 
            variant="outline"
            onClick={() => {
              setEditingShift(null);
              setIsCreateModalOpen(true);
            }}
          >
            Create
          </Button>
          <Button 
            variant="outline"
            onClick={() => setIsManageModalOpen(true)}
          >
            <Settings className="w-4 h-4 mr-2" /> Manage Shifts
          </Button>

          <Button 
            variant="primary"
            onClick={handleSave}
            isLoading={isSaving}
          >
            <Save className="h-4 w-4 mr-2" />
            Save Schedule
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-custom">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-4 py-4 font-semibold min-w-[250px] sticky left-0 bg-muted/50 z-10 border-r border-border">Employee & Status</th>
                {weekDays.map(day => (
                  <th key={day.toISOString()} className="px-2 py-4 font-semibold text-center min-w-[140px] border-r border-border">
                    <div className="flex flex-col">
                      <span className="text-foreground">{format(day, 'EEEE')}</span>
                      <span className="text-muted-foreground mt-0.5">{format(day, 'MMM dd')}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {employees.map(emp => {
                const stats = statsMap.get(emp.id) || { totalHours: 0, maxHours: 48, isOvertime: false, hasSummerViolation: false };
                return (
                  <tr key={emp.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-4 py-3 sticky left-0 bg-card group-hover:bg-muted/50 z-10 border-r border-border">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{emp.firstName} {emp.lastName}</span>
                        <span className="text-xs text-muted-foreground">{emp.empCode} • {emp.department}</span>
                        
                        <div className="mt-2 flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${stats.isOvertime ? 'bg-destructive/10 text-destructive' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                            <Clock className="h-3 w-3 mr-1" />
                            {stats.totalHours.toFixed(1)} / {stats.maxHours}h
                          </span>
                          {stats.hasSummerViolation && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] font-bold" title="Summer Outdoor Violation (10:00 - 15:30)">
                              <Sun className="h-3 w-3 mr-1" />
                              Violation
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    
                    {weekDays.map(day => {
                      const dateStr = format(day, 'yyyy-MM-dd');
                      const assignment = assignmentMap.get(`${emp.id}_${dateStr}`);
                      const isFriday = day.getDay() === 5;
                      
                      return (
                        <td key={dateStr} className={`px-2 py-2 border-r border-border ${isFriday ? 'bg-slate-50 dark:bg-slate-900/30' : ''}`}>
                          <div 
                            onClick={() => setSelectedCell({ employeeId: emp.id, day, dateStr, assignment })}
                            className={`w-full min-h-[32px] text-xs p-1.5 rounded border cursor-pointer hover:ring-1 hover:ring-primary transition-colors flex items-center justify-center text-center ${
                              assignment?.isOffDay 
                                ? 'bg-muted text-muted-foreground border-transparent font-medium' 
                                : assignment?.shiftId 
                                  ? 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/50 font-medium' 
                                  : 'bg-transparent border-border text-muted-foreground border-dashed'
                            }`}
                          >
                            {assignment?.isOffDay ? 'Off Day' : assignment?.shiftId ? shifts.find(s => s.id === assignment.shiftId)?.name : '--'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Legend & Law Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-blue-50/50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-100 dark:border-blue-900">
          <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 flex items-center mb-2">
            <AlertTriangle className="h-4 w-4 mr-1.5" />
            Qatar Labor Law Standards
          </h4>
          <ul className="text-xs space-y-1 text-blue-800 dark:text-blue-400 list-disc list-inside">
            <li>Standard maximum working hours: <strong>48 hours/week</strong> (8 hrs/day for 6 days).</li>
            <li>Ramadan maximum working hours: <strong>36 hours/week</strong> (6 hrs/day for 6 days).</li>
            <li>Friday is the designated weekly rest day for all workers (except shift workers).</li>
          </ul>
        </div>
        
        <div className="bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-100 dark:border-amber-900">
          <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-300 flex items-center mb-2">
            <Sun className="h-4 w-4 mr-1.5" />
            Summer Working Hours
          </h4>
          <p className="text-xs text-amber-800 dark:text-amber-400">
            From <strong>June 1 to September 15</strong>, outdoor work is prohibited between <strong>10:00 AM and 3:30 PM</strong>. Assigning outdoor shifts during these hours will trigger a violation warning on the roster.
          </p>
        </div>
      </div>
      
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-2xl rounded-xl border border-border shadow-lg flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-xl font-semibold">Manage Shift Profiles</h2>
              <button onClick={() => setIsManageModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {shifts.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No shift profiles available.</p>
              ) : (
                shifts.filter(Boolean).map(s => (
                  <div key={s.id} className="flex items-center justify-between p-4 border border-border rounded-lg bg-background">
                    <div>
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.colorCode }}></div>
                        {s.name}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {s.startTime} - {s.endTime}
                        {s.splitStartTime && ` (Split: ${s.splitStartTime} - ${s.splitEndTime})`}
                      </div>
                      <div className="flex gap-2 mt-2">
                        {s.isRamadan && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Ramadan</span>}
                        {s.isOutdoor && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Outdoor</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setIsManageModalOpen(false);
                          handleEditShift(s);
                        }} 
                        className="p-2 border border-border rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                        title="Edit Shift"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteShift(s.id)} 
                        className="p-2 border border-border rounded-lg hover:bg-muted text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete Shift"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-sm rounded-xl border border-border shadow-lg flex flex-col p-6 animate-in zoom-in-95">
            <h3 className="text-lg font-semibold mb-1">Assign Shift</h3>
            <p className="text-sm text-muted-foreground mb-4 pb-4 border-b border-border">
              {format(selectedCell.day, 'EEEE, MMM dd, yyyy')} <br />
              <span className="font-medium text-foreground">
                {employees.find(e => e.id === selectedCell.employeeId)?.firstName} {employees.find(e => e.id === selectedCell.employeeId)?.lastName}
              </span>
            </p>
            
            <div className="space-y-3">
              <button
                onClick={() => {
                  updateAssignment(selectedCell.employeeId, selectedCell.day, null, false);
                  setSelectedCell(null);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${!selectedCell.assignment?.shiftId && !selectedCell.assignment?.isOffDay ? 'border-primary bg-primary/5 ring-1 ring-primary font-medium text-primary' : 'hover:bg-muted text-muted-foreground'}`}
              >
                -- Unassigned --
              </button>
              
              <button
                onClick={() => {
                  updateAssignment(selectedCell.employeeId, selectedCell.day, null, true);
                  setSelectedCell(null);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-semibold text-red-600 transition-colors ${selectedCell.assignment?.isOffDay ? 'border-red-500 bg-red-50 ring-1 ring-red-500 dark:bg-red-950/30' : 'hover:bg-red-50 dark:hover:bg-red-950/20'}`}
              >
                Off Day (Rest)
              </button>

              <div className="pt-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Available Shifts</p>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2 scrollbar-custom">
                  {shifts.map(s => s && (
                    <button
                      key={s.id}
                      onClick={() => {
                        updateAssignment(selectedCell.employeeId, selectedCell.day, s.id, false);
                        setSelectedCell(null);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${selectedCell.assignment?.shiftId === s.id ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted'}`}
                    >
                      <div className="font-medium text-foreground">{s.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {s.startTime} - {s.endTime}
                        {s.splitStartTime ? <span className="block mt-0.5">Split: {s.splitStartTime} - {s.splitEndTime}</span> : ''}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-border flex justify-end">
              <button onClick={() => setSelectedCell(null)} className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-medium hover:bg-muted/80">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// Add X import back in the top if it fails, wait X comes from lucide-react? Yes, it's missing in imports. Let's fix that too.
