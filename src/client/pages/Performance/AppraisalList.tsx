import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, Panel, Person, Status, Table, inputClass } from '@/components/ui';

export default function AppraisalList() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ employeeId: '', reviewPeriod: '', templateId: '', dueDate: '' });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    }
  });

  const { data: appraisals = [], isLoading } = useQuery({
    queryKey: ['appraisals'],
    queryFn: async () => {
      const res = await api.get('/performance/appraisals');
      return res.data.data;
    }
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['performance-templates'],
    queryFn: async () => {
      const res = await api.get('/performance/templates');
      return res.data.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await api.post('/performance/appraisals', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appraisals'] });
      setIsAdding(false);
      setFormData({ employeeId: '', reviewPeriod: '', templateId: '', dueDate: '' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/performance/appraisals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appraisals'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };



  const handleDelete = (id: string) => {
    if (window.confirm('Delete this review? The answers in it are lost.')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <LoadingState />;

  const finished = appraisals.filter((a: any) => a.status === 'COMPLETED').length;
  const yourTurn = appraisals.filter((a: any) => a.status === 'MANAGER_EVALUATION_PENDING');
  const closeForm = () => {
    setIsAdding(false);
    setFormData({ employeeId: '', reviewPeriod: '', templateId: '', dueDate: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description={appraisals.length
          ? `${finished} of ${appraisals.length} are finished. ${yourTurn.length ? `${yourTurn.length} ${yourTurn.length === 1 ? 'is' : 'are'} waiting for you.` : 'None are waiting for you.'}`
          : 'Start a review and the person writes about their own work first.'}
        actions={
          <>
            <Link to="/performance/templates"><Button variant="outline">Edit templates</Button></Link>
            <Button onClick={() => setIsAdding(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Start a review</Button>
          </>
        }
      />

      {yourTurn.length > 0 && (
        <Panel title="Your turn">
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr))]">
            {yourTurn.map((appr: any) => (
              <div key={appr.id} className="flex flex-col rounded-xl bg-muted p-5">
                <Person name={`${appr.employee.firstName} ${appr.employee.lastName}`} detail={appr.employee.designation || appr.employee.empCode} />
                <p className="mb-4 mt-3 text-sm">
                  {appr.employee.firstName} sent the self review{appr.selfEvaluatedAt ? ` on ${format(new Date(appr.selfEvaluatedAt), 'd MMMM')}` : ''}.
                  {appr.dueDate && ` Due ${format(new Date(appr.dueDate), 'd MMMM')}.`}
                </p>
                <Button className="mt-auto w-full" onClick={() => navigate(`/performance/evaluate/${appr.id}`)}>Write your review</Button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="All reviews">
        <Table
          minWidth={720}
          head={['Person', 'Period', 'Where it is', 'Rating', 'Due', '']}
          empty={<EmptyState title="No reviews yet" action={<Button onClick={() => setIsAdding(true)}>Start a review</Button>} />}
        >
          {appraisals.map((appr: any) => (
            <tr key={appr.id}>
              <td><Person name={`${appr.employee?.firstName} ${appr.employee?.lastName}`} detail={appr.employee?.designation} /></td>
              <td>{appr.reviewPeriod}</td>
              <td><Status value={appr.status} label={appr.status === 'COMPLETED' ? 'Finished' : appr.status === 'SELF_EVALUATION_PENDING' ? `Waiting for ${appr.employee?.firstName}` : appr.status === 'MANAGER_EVALUATION_PENDING' ? 'Waiting for you' : undefined} /></td>
              <td>{appr.rating ? `${Number(appr.rating)} of 5` : <span className="text-muted-foreground">Not yet</span>}</td>
              <td>{appr.dueDate ? format(new Date(appr.dueDate), 'd MMM yyyy') : '-'}</td>
              <td className="whitespace-nowrap text-right">
                <Button variant="ghost" onClick={() => navigate(`/performance/evaluate/${appr.id}`)}>{appr.status === 'MANAGER_EVALUATION_PENDING' ? 'Write' : 'Read'}</Button>
                <IconAction label={`Delete the review of ${appr.employee?.firstName}`} danger onClick={() => handleDelete(appr.id)}><Trash2 /></IconAction>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      {isAdding && (
        <Dialog
          onClose={closeForm}
          title="Start a review"
          description="The person gets the questions first. You write yours after they send it."
          footer={
            <>
              <Button variant="outline" onClick={closeForm}>Cancel</Button>
              <Button type="submit" form="review-form" isLoading={submitMutation.isPending}>Start review</Button>
            </>
          }
        >
          <form id="review-form" onSubmit={handleSubmit} className="grid gap-5">
            <Field label="Who?"><select className={inputClass} value={formData.employeeId} onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })} required>
              <option value="">Choose a person</option>
              {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>)}
            </select></Field>
            <Field label="Which period?">
              <input type="text" className={inputClass} placeholder="Annual 2026" value={formData.reviewPeriod} onChange={(e) => setFormData({ ...formData, reviewPeriod: e.target.value })} required />
            </Field>
            <Field label="Which questions?" hint={templates.length ? undefined : 'You have no templates yet. Make one first in Edit templates.'}>
              <select className={inputClass} value={formData.templateId} onChange={(e) => setFormData({ ...formData, templateId: e.target.value })} required>
                <option value="">Choose a template</option>
                {templates.map((tpl: any) => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
              </select>
            </Field>
            <Field label="Finish by">
              <input type="date" className={inputClass} value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} required />
            </Field>
          </form>
        </Dialog>
      )}
    </div>
  );
}
