import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Button, Chip, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, Person, Table, inputClass, type Tone } from '@/components/ui';

const ACTION: Record<string, [string, Tone]> = {
  VERBAL_WARNING: ['Verbal warning', 'neutral'],
  WRITTEN_WARNING: ['Written warning', 'wait'],
  SUSPENSION: ['Suspension', 'bad'],
  DEDUCTION: ['Salary deduction', 'bad'],
};

export default function DisciplinaryTracker() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ employeeId: '', type: 'VERBAL_WARNING', date: '', reason: '', deductionAmount: 0 });

  // Fetch employees for dropdown
  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    }
  });

  // Fetch disciplinary actions
  const { data: actions = [], isLoading } = useQuery({
    queryKey: ['disciplinary-actions'],
    queryFn: async () => {
      const res = await api.get('/performance/disciplinary');
      return res.data.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (editingId) {
        const res = await api.put(`/performance/disciplinary/${editingId}`, data);
        return res.data;
      } else {
        const res = await api.post('/performance/disciplinary', data);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disciplinary-actions'] });
      setIsAdding(false);
      setEditingId(null);
      setFormData({ employeeId: '', type: 'VERBAL_WARNING', date: '', reason: '', deductionAmount: 0 });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/performance/disciplinary/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disciplinary-actions'] });
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string, status: string }) => {
      const res = await api.patch(`/performance/disciplinary/${id}/status`, { status });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disciplinary-actions'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const handleEdit = (action: any) => {
    let aDate = '';
    try {
      if (action.date) aDate = format(new Date(action.date), 'yyyy-MM-dd');
    } catch {
      aDate = action.date ? String(action.date).split('T')[0] : '';
    }
    setFormData({
      employeeId: action.employeeId || action.employee?.id || '',
      type: action.type || 'VERBAL_WARNING',
      date: aDate,
      reason: action.reason || '',
      deductionAmount: Number(action.deductionAmount) || 0
    });
    setEditingId(action.id);
    setIsAdding(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this record?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <LoadingState />;

  const openCount = actions.filter((a: any) => a.status === 'ACTIVE').length;
  const closeForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ employeeId: '', type: 'VERBAL_WARNING', date: '', reason: '', deductionAmount: 0 });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warnings and deductions"
        description={`${openCount} ${openCount === 1 ? 'is' : 'are'} open. Every record keeps its date and reason.`}
        actions={<Button onClick={() => setIsAdding(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Record a warning</Button>}
      />
      <section className="rounded-2xl bg-card p-3 sm:p-4">
        <Table
          minWidth={800}
          head={['Person', 'What happened', 'Action', 'Status', '']}
          empty={<EmptyState title="No warnings recorded">That is good news.</EmptyState>}
        >
          {actions.map((action: any) => (
            <tr key={action.id}>
              <td><Person name={`${action.employee?.firstName} ${action.employee?.lastName}`} detail={format(new Date(action.date), 'd MMMM yyyy')} /></td>
              <td className="max-w-[360px]">{action.reason}</td>
              <td><Chip tone={ACTION[action.type]?.[1]}>{action.deductionAmount > 0 ? `${Number(action.deductionAmount).toLocaleString()} QAR deduction` : ACTION[action.type]?.[0] || action.type}</Chip></td>
              <td>{action.status === 'ACTIVE' ? 'Open' : action.status === 'APPEALED' ? 'Appealed' : 'Resolved'}</td>
              <td className="whitespace-nowrap text-right">
                {action.status === 'ACTIVE' && <Button variant="ghost" onClick={() => updateStatusMutation.mutate({ id: action.id, status: 'RESOLVED' })}>Resolve</Button>}
                <IconAction label="Edit" onClick={() => handleEdit(action)}><Edit2 /></IconAction>
                <IconAction label="Delete" danger onClick={() => handleDelete(action.id)}><Trash2 /></IconAction>
              </td>
            </tr>
          ))}
        </Table>
      </section>

      {isAdding && (
        <Dialog
          onClose={closeForm}
          title={editingId ? 'Edit record' : 'Record a warning'}
          footer={
            <>
              <Button variant="outline" onClick={closeForm}>Cancel</Button>
              <Button type="submit" form="warning-form" isLoading={submitMutation.isPending}>Save record</Button>
            </>
          }
        >
          <form id="warning-form" onSubmit={handleSubmit} className="grid gap-5">
            <Field label="Who?"><select className={inputClass} value={formData.employeeId} onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })} required>
              <option value="">Choose a person</option>
              {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>)}
            </select></Field>
            <Field label="What action?">
              <select className={inputClass} value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} required>
                {Object.entries(ACTION).map(([v, [l]]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Date"><input type="date" className={inputClass} value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required /></Field>
            {formData.type === 'DEDUCTION' && (
              <Field label="Deduction in QAR"><input type="number" min="0" step="0.01" className={inputClass} value={formData.deductionAmount} onChange={(e) => setFormData({ ...formData, deductionAmount: Number(e.target.value) })} required /></Field>
            )}
            <Field label="What happened?"><textarea rows={4} className={inputClass} placeholder="Describe it in plain words" value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} required /></Field>
          </form>
        </Dialog>
      )}
    </div>
  );
}
