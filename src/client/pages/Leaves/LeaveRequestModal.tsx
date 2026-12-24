import React, { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, Calendar, AlertCircle, Upload } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { SearchableSelect } from '@/components/ui/SearchableSelect';

const leaveSchema = z.object({
  employeeId: z.string().optional(),
  leaveType: z.enum(['ANNUAL', 'SICK', 'MATERNITY', 'HAJJ', 'UNPAID', 'ABSENCE']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
}).refine(data => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) <= new Date(data.endDate);
  }
  return true;
}, {
  message: 'End date cannot be before start date',
  path: ['endDate']
});

type LeaveFormValues = z.infer<typeof leaveSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  dailyWage?: number; // Needed to estimate LOP for sick leave
  initialData?: any;
}

export default function LeaveRequestModal({ isOpen, onClose, onSuccess, dailyWage = 150, initialData }: Props) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_MANAGER';
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attachmentBase64, setAttachmentBase64] = useState<string | null>(null);

  // Half-Day states for Due (Start) & To (End) dates
  const [startHalfDay, setStartHalfDay] = useState(false);
  const [startHalfSession, setStartHalfSession] = useState<'FIRST_HALF' | 'SECOND_HALF'>('FIRST_HALF');
  const [endHalfDay, setEndHalfDay] = useState(false);
  const [endHalfSession, setEndHalfSession] = useState<'FIRST_HALF' | 'SECOND_HALF'>('SECOND_HALF');

  const { register, handleSubmit, watch, reset, control, formState: { errors } } = useForm<LeaveFormValues>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leaveType: 'ANNUAL'
    }
  });

  const leaveType = watch('leaveType');
  const startDate = watch('startDate');
  const endDate = watch('endDate');

  // Reset internal states when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        let startStr = '';
        let endStr = '';
        try {
          if (initialData.startDate) startStr = format(new Date(initialData.startDate), 'yyyy-MM-dd');
          if (initialData.endDate) endStr = format(new Date(initialData.endDate), 'yyyy-MM-dd');
        } catch {
          startStr = initialData.startDate ? String(initialData.startDate).split('T')[0] : '';
          endStr = initialData.endDate ? String(initialData.endDate).split('T')[0] : '';
        }

        reset({
          employeeId: initialData.employeeId || initialData.employee?.id || '',
          leaveType: initialData.leaveType,
          startDate: startStr,
          endDate: endStr,
          reason: initialData.reason || '',
        });
        setAttachmentBase64(initialData.attachmentUrl || null);
        const requested = Number(initialData.daysRequested || 0);
        if (requested % 1 !== 0) {
          setStartHalfDay(true);
        } else {
          setStartHalfDay(false);
          setEndHalfDay(false);
        }
      } else {
        reset({
          leaveType: 'ANNUAL',
          employeeId: '',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
        });
        setAttachmentBase64(null);
        setStartHalfDay(false);
        setEndHalfDay(false);
      }
      
      if (isAdmin) {
        setIsLoadingEmployees(true);
        api.get('/employees?limit=1000').then(res => setEmployees(res.data.data)).catch(console.error).finally(() => setIsLoadingEmployees(false));
      }
    }
  }, [isOpen, isAdmin, reset, initialData]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachmentBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const selectedEmployeeId = watch('employeeId');

  const { data: serverPreview } = useQuery({
    queryKey: ['leavePreview', leaveType, startDate, endDate, startHalfDay, endHalfDay, selectedEmployeeId],
    queryFn: async () => {
      if (!startDate || !endDate) return null;
      try {
        const res = await api.post('/leaves/calculate-preview', {
          leaveType,
          startDate,
          endDate,
          startHalfDay,
          endHalfDay,
          employeeId: selectedEmployeeId || undefined
        });
        return res.data.data;
      } catch {
        return null;
      }
    },
    enabled: !!startDate && !!endDate
  });

  const selectedDaysCount = useMemo(() => {
    if (serverPreview?.daysRequested !== undefined && serverPreview?.daysRequested !== null) {
      return serverPreview.daysRequested;
    }
    if (!startDate || !endDate) return null;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) return null;

    if (startDate === endDate) {
      return (startHalfDay || endHalfDay) ? 0.5 : 1.0;
    }

    const fullCalendarDays = differenceInDays(end, start) + 1;
    let days = fullCalendarDays;
    if (startHalfDay) days -= 0.5;
    if (endHalfDay) days -= 0.5;
    return Math.max(0.5, days);
  }, [serverPreview, startDate, endDate, startHalfDay, endHalfDay]);

  // Calculate Sick Leave Slabs based on Qatar Labor Law Art 82 via Backend Engine
  const sickLeaveCalculation = useMemo(() => {
    if (leaveType !== 'SICK') return null;
    if (serverPreview?.sickLeaveBreakdown) {
      const b = serverPreview.sickLeaveBreakdown;
      const lopEstimate = (b.days50 * (dailyWage * 0.5)) + (b.days0 * dailyWage);
      return {
        totalDays: b.daysRequested,
        days100: b.days100,
        days50: b.days50,
        days0: b.days0,
        lopEstimate
      };
    }
    return null;
  }, [leaveType, serverPreview, dailyWage]);

  const onSubmit = async (data: LeaveFormValues) => {
    setIsSubmitting(true);
    try {
      const calculatedDays = selectedDaysCount !== null ? selectedDaysCount : 1;
      const payload = {
        ...data,
        daysRequested: calculatedDays,
        startHalfDay,
        startHalfSession: startHalfDay ? startHalfSession : null,
        endHalfDay,
        endHalfSession: endHalfDay ? endHalfSession : null,
        attachmentBase64
      };

      if (initialData?.id) {
        await api.put(`/leaves/${initialData.id}`, payload);
        toast({ title: 'Success', description: 'Leave request updated successfully', type: 'success' });
      } else {
        await api.post('/leaves/apply', payload);
        toast({ title: 'Success', description: 'Leave request submitted successfully', type: 'success' });
      }
      onSuccess();
      onClose();
      reset();
      setAttachmentBase64(null);
    } catch (error: any) {
      console.error('Failed to apply/update leave', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to submit leave request.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-xl rounded-t-2xl sm:rounded-2xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border shrink-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Leave Request' : 'Apply For Leave'}
          </h2>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          <form id="leave-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
            
            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Select Employee *</label>
                <SearchableSelect
                  name="employeeId"
                  control={control}
                  options={employees.map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName} (${e.empCode})` }))}
                  placeholder="Search employee..."
                  isLoading={isLoadingEmployees}
                />
                {errors.employeeId && <p className="text-destructive text-xs mt-1">{errors.employeeId.message}</p>}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-medium">Leave Type</label>
              <select {...register('leaveType')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary">
                <option value="ANNUAL">Annual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="MATERNITY">Maternity Leave</option>
                <option value="HAJJ">Hajj Leave</option>
                <option value="UNPAID">Unpaid Leave</option>
                <option value="ABSENCE">Absence (Unexcused)</option>
              </select>
              {errors.leaveType && <p className="text-xs text-destructive">{errors.leaveType.message}</p>}
            </div>

            {leaveType === 'SICK' && (
              <div className="space-y-2 p-4 bg-red-50/50 dark:bg-red-950/20 border border-red-100 rounded-lg animate-in fade-in slide-in-from-top-1">
                <label className="text-sm font-medium text-red-900 dark:text-red-300 flex items-center">
                  <Upload className="w-4 h-4 mr-2" />
                  Medical Certificate (Required)
                </label>
                <input 
                  type="file" 
                  accept="image/*,.pdf" 
                  onChange={handleFileUpload} 
                  required={!initialData}
                  className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-red-100 file:text-red-700 hover:file:bg-red-200" 
                />
                <p className="text-xs text-red-700/80 dark:text-red-400/80">Please upload a clear picture or PDF of the official medical certificate.</p>
              </div>
            )}

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Start Date (From / Due Date)</label>
                  <input type="date" {...register('startDate')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" />
                  {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">End Date (To Date)</label>
                  <input type="date" {...register('endDate')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" />
                  {errors.endDate && <p className="text-xs text-destructive">{errors.endDate.message}</p>}
                </div>
              </div>

              {/* Half-Day Options for Start & End Dates */}
              {startDate && endDate && (
                <div className="bg-muted/40 p-3 rounded-lg border border-border space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                    <span>Half-Day Options</span>
                    {selectedDaysCount !== null && (
                      <span className="font-mono text-primary font-bold lowercase">
                        {selectedDaysCount} {selectedDaysCount === 0.5 ? 'day (half day)' : selectedDaysCount === 1 ? 'day' : 'days'}
                      </span>
                    )}
                  </div>

                  {startDate === endDate ? (
                    <div>
                      <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={startHalfDay || endHalfDay}
                          onChange={(e) => {
                            setStartHalfDay(e.target.checked);
                            setEndHalfDay(e.target.checked);
                          }}
                          className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                        />
                        <span>Single Day: Apply as Half Day (0.5 Day)</span>
                      </label>
                      {(startHalfDay || endHalfDay) && (
                        <div className="mt-2 pl-6 flex gap-4 text-xs">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="singleHalfSession"
                              checked={startHalfSession === 'FIRST_HALF'}
                              onChange={() => {
                                setStartHalfSession('FIRST_HALF');
                                setEndHalfSession('FIRST_HALF');
                              }}
                            />
                            First Half / Morning
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="singleHalfSession"
                              checked={startHalfSession === 'SECOND_HALF'}
                              onChange={() => {
                                setStartHalfSession('SECOND_HALF');
                                setEndHalfSession('SECOND_HALF');
                              }}
                            />
                            Second Half / Afternoon
                          </label>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="p-2 bg-background/80 rounded border border-border">
                        <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={startHalfDay}
                            onChange={(e) => setStartHalfDay(e.target.checked)}
                            className="rounded border-input text-primary focus:ring-primary h-3.5 w-3.5"
                          />
                          <span>Start Date Half Day (-0.5d)</span>
                        </label>
                        {startHalfDay && (
                          <select
                            value={startHalfSession}
                            onChange={(e: any) => setStartHalfSession(e.target.value)}
                            className="mt-1.5 w-full text-xs px-2 py-1 border rounded bg-background"
                          >
                            <option value="SECOND_HALF">Second Half / Afternoon</option>
                            <option value="FIRST_HALF">First Half / Morning</option>
                          </select>
                        )}
                      </div>

                      <div className="p-2 bg-background/80 rounded border border-border">
                        <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={endHalfDay}
                            onChange={(e) => setEndHalfDay(e.target.checked)}
                            className="rounded border-input text-primary focus:ring-primary h-3.5 w-3.5"
                          />
                          <span>End Date Half Day (-0.5d)</span>
                        </label>
                        {endHalfDay && (
                          <select
                            value={endHalfSession}
                            onChange={(e: any) => setEndHalfSession(e.target.value)}
                            className="mt-1.5 w-full text-xs px-2 py-1 border rounded bg-background"
                          >
                            <option value="FIRST_HALF">First Half / Morning</option>
                            <option value="SECOND_HALF">Second Half / Afternoon</option>
                          </select>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedDaysCount !== null && selectedDaysCount > 0 && leaveType !== 'SICK' && (
              <div className="bg-primary/5 border border-primary/20 text-primary p-3 rounded-lg flex items-center justify-between shadow-sm animate-in fade-in zoom-in-95 duration-200">
                <span className="text-sm font-medium flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Total Leave Duration
                </span>
                <span className="font-bold text-lg font-mono">
                  {selectedDaysCount} {selectedDaysCount === 0.5 ? 'Day (Half Day)' : selectedDaysCount === 1 ? 'Day' : 'Days'}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-medium">Reason / Remarks</label>
              <textarea {...register('reason')} rows={3} className="w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-xl resize-none bg-background" placeholder="Provide additional details..." />
              {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
            </div>

            {/* Qatar Sick Leave Slab Visualizer */}
            {leaveType === 'SICK' && sickLeaveCalculation && sickLeaveCalculation.totalDays > 0 && (
              <div className="bg-muted/50 p-4 rounded-xl border border-border">
                <h4 className="text-sm font-semibold flex items-center mb-3">
                  <AlertCircle className="h-4 w-4 mr-1.5 text-primary" />
                  Qatar Labor Law: Sick Leave Projection
                </h4>
                
                <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden flex mb-3">
                  {sickLeaveCalculation.days100 > 0 && (
                    <div 
                      style={{ width: `${(sickLeaveCalculation.days100 / sickLeaveCalculation.totalDays) * 100}%` }} 
                      className="h-full bg-green-500 transition-all"
                      title={`${sickLeaveCalculation.days100} days at 100% pay`}
                    ></div>
                  )}
                  {sickLeaveCalculation.days50 > 0 && (
                    <div 
                      style={{ width: `${(sickLeaveCalculation.days50 / sickLeaveCalculation.totalDays) * 100}%` }} 
                      className="h-full bg-yellow-400 transition-all"
                      title={`${sickLeaveCalculation.days50} days at 50% pay`}
                    ></div>
                  )}
                  {sickLeaveCalculation.days0 > 0 && (
                    <div 
                      style={{ width: `${(sickLeaveCalculation.days0 / sickLeaveCalculation.totalDays) * 100}%` }} 
                      className="h-full bg-red-500 transition-all"
                      title={`${sickLeaveCalculation.days0} days unpaid`}
                    ></div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs text-center mb-4">
                  <div>
                    <span className="block font-bold text-green-600 dark:text-green-400">{sickLeaveCalculation.days100} Days</span>
                    <span className="text-muted-foreground">100% Pay (Days 1-14)</span>
                  </div>
                  <div>
                    <span className="block font-bold text-yellow-600 dark:text-yellow-400">{sickLeaveCalculation.days50} Days</span>
                    <span className="text-muted-foreground">50% Pay (Days 15-42)</span>
                  </div>
                  <div>
                    <span className="block font-bold text-red-600 dark:text-red-400">{sickLeaveCalculation.days0} Days</span>
                    <span className="text-muted-foreground">0% Pay (Days 43+)</span>
                  </div>
                </div>

                {sickLeaveCalculation.lopEstimate > 0 && (
                  <div className="bg-destructive/10 text-destructive p-2.5 rounded-lg text-sm flex items-start border border-destructive/20">
                    <AlertCircle className="h-4 w-4 mr-2 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold block">Salary Deduction Warning</span>
                      This request exceeds 14 fully-paid sick days. Estimated deduction from upcoming payroll: 
                      <strong className="ml-1 text-base">QAR {sickLeaveCalculation.lopEstimate.toFixed(2)}</strong>.
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-border bg-muted/30 flex items-center justify-end gap-2.5 shrink-0">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2.5 min-h-[44px] border border-input rounded-xl hover:bg-muted transition-colors text-xs sm:text-sm font-semibold"
          >
            Cancel
          </button>
          <button 
            form="leave-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center justify-center px-6 py-2.5 min-h-[44px] bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 text-xs sm:text-sm font-semibold shadow-sm"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" /> {initialData ? 'Update Request' : 'Submit Request'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
