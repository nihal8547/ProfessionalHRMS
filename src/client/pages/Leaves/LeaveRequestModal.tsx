import React, { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Button, Choices, Dialog, Field, KeyValues, Note, inputClass } from '@/components/ui';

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
  const isAdmin = ['SUPER_ADMIN', 'Super Admin', 'HR_MANAGER', 'HR Manager'].includes(user?.role || '');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attachmentBase64, setAttachmentBase64] = useState<string | null>(null);

  // Half-Day states for Due (Start) & To (End) dates
  const [startHalfDay, setStartHalfDay] = useState(false);
  const [startHalfSession, setStartHalfSession] = useState<'FIRST_HALF' | 'SECOND_HALF'>('FIRST_HALF');
  const [endHalfDay, setEndHalfDay] = useState(false);
  const [endHalfSession, setEndHalfSession] = useState<'FIRST_HALF' | 'SECOND_HALF'>('SECOND_HALF');

  const { register, handleSubmit, watch, reset, setValue, control, formState: { errors } } = useForm<LeaveFormValues>({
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
        toast({ title: 'Leave saved', description: 'The request is updated.', type: 'success' });
      } else {
        await api.post('/leaves/apply', payload);
        toast({ title: 'Request sent', description: 'You get an answer in your notifications.', type: 'success' });
      }
      onSuccess();
      onClose();
      reset();
      setAttachmentBase64(null);
    } catch (error: any) {
      console.error('Failed to apply/update leave', error);
      toast({
        title: 'Not sent',
        description: error.response?.data?.message || 'Please try again.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const single = startDate && startDate === endDate;
  const sessions = (value: string, onChange: (v: any) => void, label: string) => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass + ' mt-2'}>
      <option value="FIRST_HALF">Morning</option>
      <option value="SECOND_HALF">Afternoon</option>
    </select>
  );
  const check = 'flex min-h-[2.75rem] cursor-pointer items-center gap-3 text-sm';

  return (
    <Dialog
      onClose={onClose}
      title={initialData ? 'Edit leave' : isAdmin ? 'Book leave for someone' : 'Ask for leave'}
      description="We count the days and check the balance for you."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button form="leave-form" type="submit" isLoading={isSubmitting}>{initialData ? 'Save changes' : 'Send request'}</Button>
        </>
      }
    >
      <form id="leave-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {isAdmin && (
          <div>
            <span className="mb-1.5 block text-sm font-medium">Who?</span>
            <SearchableSelect
              name="employeeId"
              control={control}
              options={employees.map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName} (${e.empCode})` }))}
              placeholder="Choose a person"
              isLoading={isLoadingEmployees}
            />
            {errors.employeeId && <p role="alert" className="mt-1.5 text-xs text-bad-foreground">{errors.employeeId.message}</p>}
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-sm font-medium">What kind of leave?</span>
          <Choices
            label="Kind of leave"
            value={leaveType}
            onChange={(v) => setValue('leaveType', v, { shouldDirty: true })}
            options={[
              { value: 'ANNUAL', label: 'Annual' },
              { value: 'SICK', label: 'Sick' },
              { value: 'MATERNITY', label: 'Maternity' },
              { value: 'HAJJ', label: 'Hajj' },
              { value: 'UNPAID', label: 'Unpaid' },
              { value: 'ABSENCE', label: 'Absence' },
            ]}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First day off" error={errors.startDate?.message}><input type="date" {...register('startDate')} className={inputClass} /></Field>
          <Field label="Last day off" error={errors.endDate?.message}><input type="date" {...register('endDate')} className={inputClass} /></Field>
        </div>

        {startDate && endDate && (single ? (
          <div className="!mt-2">
            <label className={check}>
              <input type="checkbox" className="h-5 w-5" checked={startHalfDay || endHalfDay} onChange={(e) => { setStartHalfDay(e.target.checked); setEndHalfDay(e.target.checked); }} />
              Only half of the day
            </label>
            {(startHalfDay || endHalfDay) && sessions(startHalfSession, (v) => { setStartHalfSession(v); setEndHalfSession(v); }, 'Which half')}
          </div>
        ) : (
          <div className="!mt-2 grid gap-x-5 sm:grid-cols-2">
            <div>
              <label className={check}><input type="checkbox" className="h-5 w-5" checked={startHalfDay} onChange={(e) => setStartHalfDay(e.target.checked)} />Only half of the first day</label>
              {startHalfDay && sessions(startHalfSession, setStartHalfSession, 'Which half of the first day')}
            </div>
            <div>
              <label className={check}><input type="checkbox" className="h-5 w-5" checked={endHalfDay} onChange={(e) => setEndHalfDay(e.target.checked)} />Only half of the last day</label>
              {endHalfDay && sessions(endHalfSession, setEndHalfSession, 'Which half of the last day')}
            </div>
          </div>
        ))}

        {leaveType === 'SICK' && (
          <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-input p-6 text-center hover:bg-muted focus-within:border-primary">
            <Upload className="h-5 w-5 text-primary" />
            <span className="font-medium">{attachmentBase64 ? 'Certificate added. Select to change it.' : 'Medical certificate'}</span>
            <span className="text-sm text-muted-foreground">Needed for sick leave. A clear photo or a PDF.</span>
            <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} required={!initialData && !attachmentBase64} className="sr-only" />
          </label>
        )}

        <Field label="Reason" error={errors.reason?.message}><textarea {...register('reason')} rows={3} className={inputClass} placeholder="Anything the approver should know" /></Field>

        {selectedDaysCount !== null && selectedDaysCount > 0 && leaveType !== 'SICK' && (
          <Note tone="ok"><strong className="font-medium">{selectedDaysCount} {selectedDaysCount === 1 ? 'day' : 'days'}</strong> of leave</Note>
        )}

        {leaveType === 'SICK' && sickLeaveCalculation && sickLeaveCalculation.totalDays > 0 && (
          <div className="rounded-xl bg-muted p-5">
            <h3 className="text-lg font-medium">{sickLeaveCalculation.totalDays} sick {sickLeaveCalculation.totalDays === 1 ? 'day' : 'days'}</h3>
            <p className="mb-3 text-sm text-muted-foreground">How this is paid under Qatar labour law</p>
            <div aria-hidden="true" className="mb-2 flex h-5 gap-0.5 overflow-hidden rounded-md">
              {sickLeaveCalculation.days100 > 0 && <div className="bg-primary" style={{ flexGrow: sickLeaveCalculation.days100 }} />}
              {sickLeaveCalculation.days50 > 0 && <div className="bg-ochre-400" style={{ flexGrow: sickLeaveCalculation.days50 }} />}
              {sickLeaveCalculation.days0 > 0 && <div className="bg-plum-500" style={{ flexGrow: sickLeaveCalculation.days0 }} />}
            </div>
            <KeyValues items={[
              ['Days 1 to 14', `${sickLeaveCalculation.days100} days, full pay`],
              ['Days 15 to 42', `${sickLeaveCalculation.days50} days, half pay`],
              ['After day 42', `${sickLeaveCalculation.days0} days, no pay`],
            ]} />
            {sickLeaveCalculation.lopEstimate > 0 && (
              <div className="mt-3"><Note tone="wait">About {sickLeaveCalculation.lopEstimate.toFixed(2)} QAR comes off the next salary.</Note></div>
            )}
          </div>
        )}
      </form>
    </Dialog>
  );
}
