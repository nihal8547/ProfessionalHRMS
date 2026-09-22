import React, { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, Calendar, AlertCircle, Upload } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import api from '@/lib/api';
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
        reset({
          employeeId: initialData.employeeId,
          leaveType: initialData.leaveType,
          startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : '',
          endDate: initialData.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : '',
          reason: initialData.reason || '',
        });
      } else {
        reset({
          leaveType: 'ANNUAL',
          employeeId: '',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
        });
        setAttachmentBase64(null);
      }
      
      if (isAdmin) {
        setIsLoadingEmployees(true);
        api.get('/employees').then(res => setEmployees(res.data.data)).catch(console.error).finally(() => setIsLoadingEmployees(false));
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

  const selectedDaysCount = useMemo(() => {
    if (!startDate || !endDate) return null;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) return null;
    return differenceInDays(end, start) + 1;
  }, [startDate, endDate]);

  // Calculate Sick Leave Slabs based on Qatar Labor Law Art 82
  const sickLeaveCalculation = useMemo(() => {
    if (leaveType !== 'SICK' || !startDate || !endDate) return null;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) return null;

    // +1 because it's inclusive (e.g. taking 1st to 1st is 1 day)
    const totalDays = differenceInDays(end, start) + 1;
    
    // Note: This ideally requires fetching historical sick days taken in the current year.
    // For this UI, we assume this is the first sick leave of the year.
    const historicalSickDaysThisYear = 0; 
    
    let days100 = 0; // Days 1-14: 100% Pay
    let days50 = 0;  // Days 15-42: 50% Pay
    let days0 = 0;   // Days 43+: 0% Pay

    let currentDayIndex = historicalSickDaysThisYear + 1;
    let lopEstimate = 0;

    for (let i = 0; i < totalDays; i++) {
      if (currentDayIndex <= 14) {
        days100++;
      } else if (currentDayIndex <= 42) {
        days50++;
        lopEstimate += (dailyWage * 0.5); // Losing 50% of wage
      } else {
        days0++;
        lopEstimate += dailyWage; // Losing 100% of wage
      }
      currentDayIndex++;
    }

    return { totalDays, days100, days50, days0, lopEstimate };
  }, [leaveType, startDate, endDate, dailyWage]);

  const onSubmit = async (data: LeaveFormValues) => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...data,
        attachmentBase64
      };

      if (initialData?.id) {
        await api.put(`/leaves/${initialData.id}`, payload);
      } else {
        await api.post('/leaves/apply', payload);
      }
      onSuccess();
      onClose();
      reset();
      setAttachmentBase64(null);
    } catch (error: any) {
      console.error('Failed to apply/update leave', error);
      alert(error.response?.data?.message || 'Failed to apply/update leave.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-xl rounded-xl border border-border shadow-lg flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Leave Request' : 'Apply For Leave'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[80vh]">
          <form id="leave-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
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
              <select {...register('leaveType')} className="w-full px-3 py-2 border rounded-md focus:ring-primary/50 focus:border-primary">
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Start Date</label>
                <input type="date" {...register('startDate')} className="w-full px-3 py-2 border rounded-md" />
                {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">End Date</label>
                <input type="date" {...register('endDate')} className="w-full px-3 py-2 border rounded-md" />
                {errors.endDate && <p className="text-xs text-destructive">{errors.endDate.message}</p>}
              </div>
            </div>

            {selectedDaysCount !== null && selectedDaysCount > 0 && leaveType !== 'SICK' && (
              <div className="bg-primary/5 border border-primary/20 text-primary p-3 rounded-lg flex items-center justify-between shadow-sm animate-in fade-in zoom-in-95 duration-200">
                <span className="text-sm font-medium flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Total Leave Duration
                </span>
                <span className="font-bold text-lg">{selectedDaysCount} Day{selectedDaysCount > 1 ? 's' : ''}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-medium">Reason / Remarks</label>
              <textarea {...register('reason')} rows={3} className="w-full px-3 py-2 border rounded-md resize-none" placeholder="Provide additional details..." />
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

        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border border-input rounded-md hover:bg-muted transition-colors mr-3 text-sm font-medium"
          >
            Cancel
          </button>
          <button 
            form="leave-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm font-medium"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" /> {initialData ? 'Update Request' : 'Submit Request'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
