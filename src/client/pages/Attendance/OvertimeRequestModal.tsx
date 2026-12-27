import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, AlertTriangle, Info, Clock, Plus, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '@/lib/api';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { toast } from '@/hooks/useToast';

const overtimeEntrySchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  date: z.string().min(1, 'Date is required'),
  hours: z.number().min(0.5, 'Minimum 0.5 hours required').max(12, 'Max 12 hours per day'),
  rateType: z.enum(['DAY_REGULAR', 'NIGHT_WEEKEND']),
  reason: z.string().optional(),
});

const overtimeFormSchema = z.object({
  entries: z.array(overtimeEntrySchema).min(1, 'At least one overtime entry is required'),
});

type OvertimeFormValues = z.infer<typeof overtimeFormSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

const createEmptyEntry = () => ({
  employeeId: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  hours: 1,
  rateType: 'DAY_REGULAR' as const,
  reason: '',
});

export default function OvertimeRequestModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm<OvertimeFormValues>({
    resolver: zodResolver(overtimeFormSchema),
    defaultValues: {
      entries: [createEmptyEntry()],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'entries',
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
          entries: [
            {
              employeeId: initialData.employeeId || initialData.employee?.id || '',
              date: dateStr || format(new Date(), 'yyyy-MM-dd'),
              hours: Number(initialData.hours) || Number(initialData.overtimeHours) || 1,
              rateType: initialData.rateType || (initialData.isHoliday ? 'NIGHT_WEEKEND' : 'DAY_REGULAR'),
              reason: initialData.reason || '',
            },
          ],
        });
      } else {
        reset({
          entries: [createEmptyEntry()],
        });
      }
      setApiError(null);
    }
  }, [isOpen, initialData, reset]);

  const { data: employeesData = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data || [];
    },
  });

  const employeeOptions = useMemo(
    () =>
      employeesData.map((emp: any) => ({
        value: emp.id,
        label: `${emp.firstName} ${emp.lastName} (${emp.empCode})`,
      })),
    [employeesData]
  );

  const watchedEntries = watch('entries') || [];

  const getEntryPayout = (entry: any) => {
    if (!entry?.employeeId || !entry?.hours || entry.hours <= 0) return null;
    const emp = employeesData.find((e: any) => e.id === entry.employeeId);
    if (!emp) return null;
    const basic = Number(emp.basicSalary) || 0;
    if (basic <= 0) return 0;
    const hourly = basic / 30 / 8;
    const multiplier = entry.rateType === 'DAY_REGULAR' ? 1.25 : 1.5;
    return Number((hourly * multiplier * Number(entry.hours)).toFixed(2));
  };

  const totalPayout = useMemo(() => {
    return watchedEntries.reduce((sum, entry) => {
      const p = getEntryPayout(entry);
      return sum + (p || 0);
    }, 0);
  }, [watchedEntries, employeesData]);

  const onSubmit = async (data: OvertimeFormValues) => {
    try {
      setApiError(null);
      setIsSubmitting(true);
      if (initialData?.id) {
        await api.put(`/overtime/${initialData.id}`, data.entries[0]);
        toast({ title: 'Overtime Updated', description: 'Record updated successfully', type: 'success' });
      } else if (data.entries.length === 1) {
        await api.post('/overtime', data.entries[0]);
        toast({ title: 'Overtime Logged', description: 'Overtime request submitted', type: 'success' });
      } else {
        await api.post('/overtime/bulk', { entries: data.entries });
        toast({
          title: 'Multiple Overtime Logged',
          description: `${data.entries.length} overtime records submitted`,
          type: 'success',
        });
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

  const isEditMode = Boolean(initialData?.id);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-border flex flex-col max-h-[92vh] sm:max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/30">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-foreground flex items-center">
              <Clock className="w-5 h-5 mr-2 text-[#F7931E]" />
              {isEditMode ? 'Edit Overtime Record' : 'Log Overtime'}
            </h2>
            {!isEditMode && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Add one or multiple overtime entries in a single submission.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 hover:bg-muted rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {apiError && (
            <div className="p-3 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-xl text-xs sm:text-sm flex items-start">
              <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
              {apiError}
            </div>
          )}

          <div className="space-y-4">
            {fields.map((field, index) => {
              const entryValues = watchedEntries[index];
              const entryPayout = getEntryPayout(entryValues);
              const entryErrors = errors.entries?.[index];

              return (
                <div
                  key={field.id}
                  className="p-4 rounded-xl border border-border bg-muted/20 space-y-3 relative"
                >
                  {!isEditMode && (
                    <div className="flex items-center justify-between pb-2 border-b border-border/60">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-[#F7931E]/15 text-[#F7931E] flex items-center justify-center text-[11px] font-bold">
                          {index + 1}
                        </span>
                        Overtime Entry #{index + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        {entryPayout !== null && (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            Est: QAR {entryPayout.toFixed(2)}
                          </span>
                        )}
                        {fields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="p-1 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                            title="Remove entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Employee <span className="text-destructive">*</span>
                    </label>
                    <SearchableSelect
                      name={`entries.${index}.employeeId`}
                      control={control}
                      options={employeeOptions}
                      placeholder="Select Employee..."
                    />
                    {entryErrors?.employeeId && (
                      <p className="text-xs text-destructive mt-1">{entryErrors.employeeId.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        Date <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="date"
                        {...register(`entries.${index}.date`)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-border rounded-xl focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] outline-none bg-card text-foreground"
                      />
                      {entryErrors?.date && (
                        <p className="text-xs text-destructive mt-1">{entryErrors.date.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        Hours <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        {...register(`entries.${index}.hours`, { valueAsNumber: true })}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-border rounded-xl focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] outline-none bg-card text-foreground"
                      />
                      {entryErrors?.hours && (
                        <p className="text-xs text-destructive mt-1">{entryErrors.hours.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        Rate Type <span className="text-destructive">*</span>
                      </label>
                      <select
                        {...register(`entries.${index}.rateType`)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-border rounded-xl focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] outline-none bg-card text-foreground"
                      >
                        <option value="DAY_REGULAR">Regular (1.25x)</option>
                        <option value="NIGHT_WEEKEND">Night / Holiday (1.50x)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Reason (Optional)
                    </label>
                    <input
                      type="text"
                      {...register(`entries.${index}.reason`)}
                      placeholder="Provide reason..."
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-border rounded-xl focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] outline-none bg-card text-foreground"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {!isEditMode && (
            <button
              type="button"
              onClick={() =>
                append({
                  employeeId: '',
                  date: watchedEntries[watchedEntries.length - 1]?.date || format(new Date(), 'yyyy-MM-dd'),
                  hours: 1,
                  rateType: watchedEntries[watchedEntries.length - 1]?.rateType || 'DAY_REGULAR',
                  reason: '',
                })
              }
              className="w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-[#F7931E]/40 hover:border-[#F7931E] bg-[#F7931E]/5 hover:bg-[#F7931E]/10 text-[#C26D08] dark:text-[#F7931E] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Overtime
            </button>
          )}

          {totalPayout > 0 && (
            <div className="p-3.5 bg-[#F7931E]/8 border border-[#F7931E]/25 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Info className="w-4 h-4 text-[#F7931E] shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-foreground">
                  Total Estimated Payout ({fields.length} {fields.length === 1 ? 'entry' : 'entries'})
                </span>
              </div>
              <strong className="text-sm sm:text-base font-bold text-[#F7931E] tabular-nums">
                QAR {totalPayout.toFixed(2)}
              </strong>
            </div>
          )}

          <div className="flex items-center justify-end pt-3 border-t border-border gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center px-5 py-2 text-xs sm:text-sm font-semibold bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4 mr-1.5" />
              {isSubmitting
                ? 'Saving...'
                : isEditMode
                ? 'Update Record'
                : fields.length > 1
                ? `Submit ${fields.length} Overtimes`
                : 'Submit Overtime'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
