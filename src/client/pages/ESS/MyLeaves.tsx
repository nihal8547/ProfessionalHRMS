import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { format, differenceInDays } from 'date-fns';
import { Button, CheckRow, Choices, EmptyState, Field, LoadingState, PageHeader, Panel, Split, Status, inputClass, plain, textAction } from '@/components/ui';

const LEAVE_TYPES = [
  { value: 'ANNUAL', label: 'Annual' },
  { value: 'SICK', label: 'Sick' },
  { value: 'HAJJ', label: 'Hajj' },
  { value: 'UNPAID', label: 'Unpaid' }
];

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

export default function MyLeaves() {
  const queryClient = useQueryClient();
  const [startHalfDay, setStartHalfDay] = useState(false);
  const [endHalfDay, setEndHalfDay] = useState(false);
  const [formData, setFormData] = useState({ 
    type: 'ANNUAL', 
    startDate: '', 
    endDate: '', 
    daysRequested: 1, 
    reason: '' 
  });

  const { data: metrics } = useQuery({
    queryKey: ['ess-dashboard'],
    queryFn: async () => {
      const res = await api.get('/ess/dashboard');
      return res.data.data;
    }
  });

  const { data: leaves = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['ess-leaves'],
    queryFn: async () => {
      const res = await api.get('/ess/leaves');
      return res.data.data;
    }
  });

  const calculateDays = (start: string, end: string, sHalf: boolean, eHalf: boolean) => {
    if (!start || !end) return 1;
    const s = new Date(start);
    const e = new Date(end);
    if (s > e) return 0;
    if (start === end) {
      return (sHalf || eHalf) ? 0.5 : 1.0;
    }
    const raw = differenceInDays(e, s) + 1;
    let count = raw;
    if (sHalf) count -= 0.5;
    if (eHalf) count -= 0.5;
    return Math.max(0.5, count);
  };

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = { 
        ...data, 
        leaveType: data.type,
        startHalfDay,
        endHalfDay
      };
      const res = await api.post('/ess/leaves', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setStartHalfDay(false);
      setEndHalfDay(false);
      setFormData({ type: 'ANNUAL', startDate: '', endDate: '', daysRequested: 1, reason: '' });
      toast({ title: 'Request sent', description: 'You will see the answer on this page.', type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Request not sent', description: err.response?.data?.message || 'Please try again.', type: 'error' });
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/ess/leaves/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      toast({ title: 'Request cancelled', type: 'info' });
    },
    onError: (err: any) => {
      toast({ title: 'Request not cancelled', description: err.response?.data?.message || 'Please try again.', type: 'error' });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const handleCancel = (id: string) => {
    if (window.confirm('Cancel this leave request?')) {
      cancelMutation.mutate(id);
    }
  };

  if (isLoading) return <LoadingState />;

  const { startDate, endDate, daysRequested } = formData;
  const wrongOrder = !!startDate && !!endDate && endDate < startDate;
  const remaining = metrics?.leaveBalance?.remaining;
  const after = Number(remaining) - daysRequested;
  const update = (next: Partial<typeof formData>, sHalf = startHalfDay, eHalf = endHalfDay) => {
    const merged = { ...formData, ...next };
    setFormData({ ...merged, daysRequested: calculateDays(merged.startDate, merged.endDate, sHalf, eHalf) });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={remaining != null ? `You have ${days(Number(remaining))} left` : 'My leave'}
        description="Ask for time off and follow your requests."
      />

      <Split
        aside={
          <Panel title="My requests">
            {isError ? (
              <EmptyState title="Your requests did not load" action={<Button onClick={() => refetch()}>Try again</Button>} />
            ) : leaves.length === 0 ? (
              <p className="text-sm text-muted-foreground">You have not asked for leave yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {leaves.map((l: any) => (
                  <li key={l.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{LEAVE_TYPES.find((t) => t.value === l.leaveType)?.label || plain(l.leaveType)}, {days(Number(l.daysRequested))}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(l.startDate), 'd MMM')} to {format(new Date(l.endDate), 'd MMM yyyy')}
                        </p>
                        <p className="text-sm text-muted-foreground">Asked on {format(new Date(l.createdAt), 'd MMM yyyy')}</p>
                      </div>
                      <Status value={l.status} />
                    </div>
                    {l.status === 'PENDING' && (
                      <button type="button" className={`${textAction} -ml-2 text-destructive`} disabled={cancelMutation.isPending} onClick={() => handleCancel(l.id)}>
                        Cancel request
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        }
      >
        <Panel title="Ask for leave">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-medium">What kind?</p>
              <Choices label="Leave type" options={LEAVE_TYPES} value={formData.type} onChange={(type) => setFormData({ ...formData, type })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First day">
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={startDate}
                  onChange={(e) => update({ startDate: e.target.value, endDate: endDate || e.target.value })}
                />
              </Field>
              <Field label="Last day" error={wrongOrder ? 'The last day is before the first day.' : undefined}>
                <input type="date" required className={inputClass} value={endDate} onChange={(e) => update({ endDate: e.target.value })} />
              </Field>
            </div>

            {startDate && endDate && !wrongOrder && (
              startDate === endDate ? (
                <CheckRow
                  label="Only half of the day"
                  checked={startHalfDay || endHalfDay}
                  onChange={(e) => {
                    setStartHalfDay(e.target.checked);
                    setEndHalfDay(e.target.checked);
                    update({}, e.target.checked, e.target.checked);
                  }}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <CheckRow
                    label="First day is a half day"
                    checked={startHalfDay}
                    onChange={(e) => {
                      setStartHalfDay(e.target.checked);
                      update({}, e.target.checked, endHalfDay);
                    }}
                  />
                  <CheckRow
                    label="Last day is a half day"
                    checked={endHalfDay}
                    onChange={(e) => {
                      setEndHalfDay(e.target.checked);
                      update({}, startHalfDay, e.target.checked);
                    }}
                  />
                </div>
              )
            )}

            <Field label="Reason" hint="You can leave this empty.">
              <textarea className={inputClass} rows={3} value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} />
            </Field>

            {startDate && endDate && !wrongOrder && (
              <p className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground" aria-live="polite">
                <span className="font-medium">{days(daysRequested)}.</span>{' '}
                {formData.type === 'ANNUAL' && remaining != null &&
                  (after >= 0 ? `You will have ${days(after)} left after this.` : `This is ${days(-after)} more than you have left.`)}
              </p>
            )}

            <Button type="submit" isLoading={submitMutation.isPending} disabled={wrongOrder}>Send request</Button>
          </form>
        </Panel>
      </Split>
    </div>
  );
}
