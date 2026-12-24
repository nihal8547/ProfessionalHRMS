import React, { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, AlertTriangle, Info, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '@/lib/api';
import { SearchableSelect } from '@/components/ui/SearchableSelect';

const overtimeSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  date: z.string().min(1, 'Date is required'),
  hours: z.number().min(0.5, 'Minimum 0.5 hours required'),
  rateType: z.enum(['DAY_REGULAR', 'NIGHT_WEEKEND']),
  reason: z.string().optional()
});

type OvertimeFormValues = z.infer<typeof overtimeSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function OvertimeRequestModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm<OvertimeFormValues>({
    resolver: zodResolver(overtimeSchema),
    defaultValues: {
      rateType: 'DAY_REGULAR',
      hours: 1,
      date: format(new Date(), 'yyyy-MM-dd')
    }
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        let dateStr = '';
        if (initialData.date) {
          try {
            dateStr = format(new Date(initialData.date), 'yyyy-MM-dd');
          } catch {
            dateStr = String(initialData.date).split('T')[0];
          }
        }
        reset({
          employeeId: initialData.employeeId || initialData.employee?.id || '',
          date: dateStr || format(new Date(), 'yyyy-MM-dd'),
          hours: Number(initialData.hours) || Number(initialData.overtimeHours) || 1,
          rateType: initialData.rateType || (initialData.isHoliday ? 'NIGHT_WEEKEND' : 'DAY_REGULAR'),
          reason: initialData.reason || ''
        });
      } else {
        reset({
          employeeId: '',
          date: format(new Date(), 'yyyy-MM-dd'),
          rateType: 'DAY_REGULAR',
          hours: 1,
          reason: ''
        });
      }
      setApiError(null);
    }
  }, [isOpen, initialData, reset]);

  const { data: employeesData } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data || [];
    }
  });

  const selectedEmployeeId = watch('employeeId');
  const watchedHours = watch('hours');
  const watchedRate = watch('rateType');

  const selectedEmployee = useMemo(() => {
    if (!employeesData || !selectedEmployeeId) return null;
    return employeesData.find((emp: any) => emp.id === selectedEmployeeId);
  }, [employeesData, selectedEmployeeId]);

  const payoutPreview = useMemo(() => {
    if (!selectedEmployee || !watchedHours || watchedHours <= 0) return null;
    const basic = Number(selectedEmployee.basicSalary) || 0;
    if (basic <= 0) return 0;
    
    const hourly = (basic / 30) / 8;
    const multiplier = watchedRate === 'DAY_REGULAR' ? 1.25 : 1.50;
    return (hourly * multiplier * watchedHours).toFixed(2);
  }, [selectedEmployee, watchedHours, watchedRate]);


  const onSubmit = async (data: OvertimeFormValues) => {
    try {
      setApiError(null);
      setIsSubmitting(true);
      if (initialData?.id) {
        await api.put(`/overtime/${initialData.id}`, data);
      } else {
        await api.post('/overtime', data);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      setApiError(error.response?.data?.message || 'Failed to submit overtime');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-background rounded-t-2xl sm:rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-border flex flex-col max-h-[92vh] sm:max-h-[90vh]">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border bg-muted/30">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground flex items-center">
            <Clock className="w-5 h-5 mr-2 text-primary" />
            {initialData ? 'Edit Overtime Record' : 'Log Overtime'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-2 hover:bg-muted rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {apiError && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-start">
              <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
              {apiError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Employee <span className="text-destructive">*</span></label>
            <SearchableSelect
              name="employeeId"
              control={control}
              options={(employeesData || []).map((emp: any) => ({
                value: emp.id,
                label: `${emp.firstName} ${emp.lastName} (${emp.empCode})`
              }))}
              placeholder="Select Employee..."
            />
            {errors.employeeId && <p className="text-sm text-destructive mt-1">{errors.employeeId.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Date <span className="text-destructive">*</span></label>
              <input type="date" {...register('date')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-input rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-background" />
              {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Hours <span className="text-destructive">*</span></label>
              <input type="number" step="0.5" {...register('hours', { valueAsNumber: true })} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-input rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-background" />
              {errors.hours && <p className="text-sm text-destructive mt-1">{errors.hours.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Rate Type <span className="text-destructive">*</span></label>
            <select {...register('rateType')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-input rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-background">
              <option value="DAY_REGULAR">Regular Day Overtime (1.25x)</option>
              <option value="NIGHT_WEEKEND">Night (9PM-6AM) or Friday/Holiday (1.50x)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Reason (Required if {'>'} 2 hours)</label>
            <textarea {...register('reason')} rows={3} placeholder="Provide reason..." className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-input rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-background resize-none" />
          </div>



          {payoutPreview !== null && (
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-start">
              <Info className="w-5 h-5 text-primary mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-foreground">Estimated Payout Preview</h4>
                <p className="text-sm text-muted-foreground mt-1">Based on a basic salary of QAR {selectedEmployee.basicSalary}, the calculated payout for {watchedHours} hours is <strong className="text-primary font-bold">QAR {payoutPreview}</strong>.</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end pt-4 border-t border-border gap-2.5">
            <button type="button" onClick={onClose} className="px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="flex items-center justify-center px-6 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm">
              <Send className="w-4 h-4 mr-1.5" />
              {isSubmitting ? 'Saving...' : initialData ? 'Update Record' : 'Submit Overtime'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
