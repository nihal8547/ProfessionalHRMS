import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '@/lib/api';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { toast } from '@/hooks/useToast';
import { Button, Dialog, Field, IconAction, Note, inputClass } from '@/components/ui';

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
        toast({ title: 'Overtime saved', description: 'The record is updated.', type: 'success' });
      } else if (data.entries.length === 1) {
        await api.post('/overtime', data.entries[0]);
        toast({ title: 'Overtime sent', description: 'It waits for an answer now.', type: 'success' });
      } else {
        await api.post('/overtime/bulk', { entries: data.entries });
        toast({
          title: 'Overtime sent',
          description: `${data.entries.length} entries wait for an answer now.`,
          type: 'success',
        });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      setApiError(error.response?.data?.message || 'Not sent. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isEditMode = Boolean(initialData?.id);

  return (
    <Dialog wide
      onClose={onClose}
      title={isEditMode ? 'Edit overtime' : 'Log overtime'}
      description={isEditMode ? undefined : 'Add one or more entries and send them together.'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="overtime-form" isLoading={isSubmitting}>{isEditMode ? 'Save changes' : fields.length > 1 ? `Send ${fields.length} entries` : 'Send'}</Button>
            </>
          }
    >
        

        <form id="overtime-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {apiError && <Note tone="bad">{apiError}</Note>}

          <div className="space-y-3">
            {fields.map((field, index) => {
              const entryPayout = getEntryPayout(watchedEntries[index]);
              const entryErrors = errors.entries?.[index];

              return (
                <div key={field.id} className="space-y-4 rounded-xl bg-muted p-4">
                  {!isEditMode && fields.length > 1 && (
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Entry {index + 1}</span>
                      <IconAction label={`Remove entry ${index + 1}`} danger onClick={() => remove(index)}><Trash2 /></IconAction>
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-1.5 block text-sm font-medium">Who?</span>
                      <SearchableSelect name={`entries.${index}.employeeId`} control={control} options={employeeOptions} placeholder="Choose a person" />
                      {entryErrors?.employeeId && <p role="alert" className="mt-1.5 text-xs text-bad-foreground">{entryErrors.employeeId.message}</p>}
                    </div>
                    <Field label="Date" error={entryErrors?.date?.message}><input type="date" {...register(`entries.${index}.date`)} className={inputClass} /></Field>
                    <Field label="Hours" error={entryErrors?.hours?.message}><input type="number" step="0.5" {...register(`entries.${index}.hours`, { valueAsNumber: true })} className={inputClass} /></Field>
                    <Field label="When?">
                      <select {...register(`entries.${index}.rateType`)} className={inputClass}>
                        <option value="DAY_REGULAR">Normal day, 1.25 times</option>
                        <option value="NIGHT_WEEKEND">Night or holiday, 1.50 times</option>
                      </select>
                    </Field>
                    <Field label="Reason (optional)" className="sm:col-span-2"><input type="text" {...register(`entries.${index}.reason`)} placeholder="Late delivery to Al Wakrah" className={inputClass} /></Field>
                  </div>
                  {entryPayout !== null && fields.length > 1 && <p className="text-sm text-muted-foreground">About {entryPayout.toFixed(2)} QAR</p>}
                </div>
              );
            })}
          </div>

          {!isEditMode && (
            <Button type="button" variant="outline" onClick={() => append({
                  employeeId: '',
                  date: watchedEntries[watchedEntries.length - 1]?.date || format(new Date(), 'yyyy-MM-dd'),
                  hours: 1,
                  rateType: watchedEntries[watchedEntries.length - 1]?.rateType || 'DAY_REGULAR',
                  reason: '',
                })}><Plus className="h-[1.125rem] w-[1.125rem]" />Add another</Button>
          )}

          {totalPayout > 0 && (
            <Note tone="ok">This pays about <strong className="font-medium">{totalPayout.toFixed(2)} QAR</strong> in the next payroll.</Note>
          )}

        </form>
    </Dialog>
  );
}
