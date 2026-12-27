import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { addDays, differenceInCalendarDays, format } from 'date-fns';
import { Button, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, Person, Status, Steps, inputClass } from '@/components/ui';

export default function OffboardingHub() {
  const queryClient = useQueryClient();
  const [isInitiating, setIsInitiating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    employeeId: '', resignationDate: '', lastWorkingDay: '', noticePeriodDays: 30, reason: '' 
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      // Only show active employees for initiation
      return res.data.data.filter((e: any) => e.status === 'ACTIVE');
    }
  });

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['offboarding-records'],
    queryFn: async () => {
      const res = await api.get('/offboarding');
      return res.data.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (editingId) {
        const res = await api.put(`/offboarding/${editingId}`, data);
        return res.data;
      } else {
        const res = await api.post('/offboarding', data);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offboarding-records'] });
      setIsInitiating(false);
      setEditingId(null);
      setFormData({ employeeId: '', resignationDate: '', lastWorkingDay: '', noticePeriodDays: 30, reason: '' });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || (error.response?.data?.errors && error.response.data.errors.map((e: any) => e.message).join(', ')) || 'Not saved. Please try again.';
      alert(msg);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/offboarding/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offboarding-records'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete record');
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: any }) => {
      const res = await api.patch(`/offboarding/${id}/status`, updates);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offboarding-records'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update offboarding status');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const handleEdit = (record: any) => {
    let rDate = '';
    let lDate = '';
    try {
      if (record.resignationDate) rDate = format(new Date(record.resignationDate), 'yyyy-MM-dd');
      if (record.lastWorkingDay) lDate = format(new Date(record.lastWorkingDay), 'yyyy-MM-dd');
    } catch {
      rDate = record.resignationDate ? String(record.resignationDate).split('T')[0] : '';
      lDate = record.lastWorkingDay ? String(record.lastWorkingDay).split('T')[0] : '';
    }
    setFormData({
      employeeId: record.employeeId || record.employee?.id || '',
      resignationDate: rDate,
      lastWorkingDay: lDate,
      noticePeriodDays: Number(record.noticePeriodDays) || 30,
      reason: record.reason || ''
    });
    setEditingId(record.id);
    setIsInitiating(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this leaving record?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <LoadingState />;

  const leaving = records.filter((r: any) => r.status !== 'COMPLETED');
  const closeForm = () => {
    setIsInitiating(false);
    setEditingId(null);
    setFormData({ employeeId: '', resignationDate: '', lastWorkingDay: '', noticePeriodDays: 30, reason: '' });
  };
  const setDates = (change: Partial<typeof formData>) => {
    const next = { ...formData, ...change };
    if (next.resignationDate) {
      next.lastWorkingDay = format(addDays(new Date(`${next.resignationDate}T00:00:00`), next.noticePeriodDays || 0), 'yyyy-MM-dd');
    }
    setFormData(next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={leaving.length === 0 ? 'Nobody is leaving' : leaving.length === 1 ? '1 person is leaving' : `${leaving.length} people are leaving`}
        description="Each person goes through the same four steps, so nothing gets missed."
        actions={<Button onClick={() => setIsInitiating(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Someone is leaving</Button>}
      />

      {records.length === 0 && <div className="rounded-2xl bg-card"><EmptyState title="No one to show">When someone resigns, add them here to start the steps.</EmptyState></div>}

      <div className="space-y-4">
        {records.map((record: any) => {
          const done = record.status === 'COMPLETED';
          const cleared = record.clearanceStatus === 'CLEARED';
          const visa = record.visaCancellationStatus === 'CANCELLED';
          const current = done ? 4 : !cleared ? 1 : !visa ? 2 : 3;
          const days = differenceInCalendarDays(new Date(record.lastWorkingDay), new Date());
          return (
            <article key={record.id} className="rounded-2xl bg-card p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <Person size={48} name={`${record.employee.firstName} ${record.employee.lastName}`} detail={[record.employee.designation, record.employee.department, record.employee.empCode].filter(Boolean).join(', ')} />
                <div className="flex items-center gap-3">
                  <div className="sm:text-right">
                    <div className="font-medium">Last day {format(new Date(record.lastWorkingDay), 'd MMMM yyyy')}</div>
                    <div className="text-sm text-muted-foreground">{done ? 'All steps done' : days > 0 ? `${days} days left` : days === 0 ? 'Today' : `${-days} days ago`}</div>
                  </div>
                  {done && <Status value="COMPLETED" />}
                </div>
              </div>
              <Steps current={current} items={['Resignation received', 'Items returned', 'Visa cancelled', 'Final settlement']} />
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {!done && !cleared && <Button disabled={updateStatusMutation.isPending} onClick={() => updateStatusMutation.mutate({ id: record.id, updates: { clearanceStatus: 'CLEARED' } })}>Mark items as returned</Button>}
                {!done && !visa && <Button variant={cleared ? 'primary' : 'outline'} disabled={updateStatusMutation.isPending} onClick={() => updateStatusMutation.mutate({ id: record.id, updates: { visaCancellationStatus: 'CANCELLED' } })}>Mark visa as cancelled</Button>}
                {!done && (
                  <Button
                    variant={cleared && visa ? 'primary' : 'outline'}
                    disabled={updateStatusMutation.isPending}
                    onClick={() => {
                      const missing = !cleared || !visa ? 'Some steps are still open. ' : '';
                      if (confirm(`${missing}This works out the end of service pay and closes ${record.employee.firstName}'s employee record. Continue?`)) {
                        updateStatusMutation.mutate({ id: record.id, updates: { status: 'COMPLETED' } });
                      }
                    }}
                  >
                    Work out final settlement
                  </Button>
                )}
                <span className="ml-auto flex">
                  <IconAction label="Edit dates" onClick={() => handleEdit(record)}><Edit2 /></IconAction>
                  <IconAction label="Delete" danger onClick={() => handleDelete(record.id)}><Trash2 /></IconAction>
                </span>
              </div>
              {record.reason && <p className="mt-3 text-sm text-muted-foreground">Resigned {format(new Date(record.resignationDate), 'd MMMM yyyy')}. Reason: {record.reason}</p>}
            </article>
          );
        })}
      </div>

      {isInitiating && (
        <Dialog
          onClose={closeForm}
          title={editingId ? 'Edit dates and reason' : 'Someone is leaving'}
          footer={
            <>
              <Button variant="outline" onClick={closeForm}>Cancel</Button>
              <Button type="submit" form="leaving-form" isLoading={submitMutation.isPending}>{editingId ? 'Save changes' : 'Start the steps'}</Button>
            </>
          }
        >
          <form id="leaving-form" onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <Field label="Who?" className="sm:col-span-2"><select className={inputClass} value={formData.employeeId} onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })} required>
              <option value="">Choose a person</option>
              {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>)}
            </select></Field>
            <Field label="Resignation date"><input type="date" className={inputClass} value={formData.resignationDate} onChange={(e) => setDates({ resignationDate: e.target.value })} required /></Field>
            <Field label="Notice period in days"><input type="number" min="0" className={inputClass} value={formData.noticePeriodDays} onChange={(e) => setDates({ noticePeriodDays: Number(e.target.value) })} required /></Field>
            <Field label="Last working day" hint="Worked out from the notice period. You can change it." className="sm:col-span-2"><input type="date" className={inputClass} value={formData.lastWorkingDay} onChange={(e) => setFormData({ ...formData, lastWorkingDay: e.target.value })} required /></Field>
            <Field label="Reason" className="sm:col-span-2"><textarea rows={2} className={inputClass} placeholder="Relocation, career growth, personal" value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} required /></Field>
          </form>
        </Dialog>
      )}
    </div>
  );
}
