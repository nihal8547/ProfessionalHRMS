import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import { Button, Chip, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, inputClass } from '@/components/ui';

export default function JobVacancies() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState<any>(null);
  
  const { data: vacancies = [], isLoading } = useQuery({
    queryKey: ['vacancies'],
    queryFn: async () => {
      const res = await api.get('/vacancies');
      return res.data.data;
    }
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingVacancy) {
        await api.put(`/vacancies/${editingVacancy.id}`, data);
      } else {
        await api.post('/vacancies', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vacancies'] });
      handleCloseModal();
    }
  });
  
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/vacancies/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vacancies'] });
    }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    saveMutation.mutate({
      title: formData.get('title'),
      department: formData.get('department'),
      location: formData.get('location'),
      employmentType: formData.get('employmentType'),
      description: formData.get('description'),
      requirements: formData.get('requirements'),
      skills: formData.get('skills'),
      isActive: formData.get('isActive') === 'on',
      closingDate: formData.get('closingDate') || null,
    });
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingVacancy(null);
  };

  const { data: candidates = [] } = useQuery({
    queryKey: ['candidates'],
    queryFn: async () => {
      const res = await api.get('/onboarding');
      return res.data.data;
    }
  });

  const openCount = vacancies.filter((v: any) => v.isActive).length;
  const publicLink = `${window.location.origin}/apply/${user?.companyId}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={openCount === 1 ? '1 open job' : `${openCount} open jobs`}
        description="These show on your public careers page. Close a job to hide it."
        actions={
          <>
            <Button variant="outline" onClick={() => window.open(publicLink, '_blank')}><Eye className="h-[1.125rem] w-[1.125rem]" />See public page</Button>
            <Button onClick={() => setIsModalOpen(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Post a job</Button>
          </>
        }
      />

      {isLoading ? <LoadingState /> : vacancies.length === 0 ? (
        <div className="rounded-2xl bg-card">
          <EmptyState title="No jobs posted yet" action={<Button onClick={() => setIsModalOpen(true)}>Post a job</Button>}>
            Post your first job and people can start to apply.
          </EmptyState>
        </div>
      ) : (
        <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))]">
          {vacancies.map((vacancy: any) => {
            const applied = candidates.filter((c: any) => c.appliedPosition?.trim().toLowerCase() === vacancy.title?.trim().toLowerCase()).length;
            return (
              <article key={vacancy.id} className="flex flex-col rounded-2xl bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <Chip tone={vacancy.isActive ? 'ok' : 'neutral'}>{vacancy.isActive ? 'Open' : 'Closed'}</Chip>
                  <span className="text-sm text-muted-foreground">{vacancy.closingDate ? `Closes ${format(new Date(vacancy.closingDate), 'd MMM')}` : 'No closing date'}</span>
                </div>
                <h2 className="mt-4 text-xl font-medium">{vacancy.title}</h2>
                <p className="text-sm text-muted-foreground">{[vacancy.department, vacancy.location, vacancy.employmentType || 'Full-time'].filter(Boolean).join(', ')}</p>
                <p className="mb-5 mt-3 text-base"><span className="font-medium">{applied}</span> {applied === 1 ? 'person' : 'people'} applied</p>
                <div className="mt-auto flex items-center gap-2">
                  <Link to="/recruitment"><Button variant="outline">See candidates</Button></Link>
                  <Button variant="ghost" onClick={() => { setEditingVacancy(vacancy); setIsModalOpen(true); }}>Edit</Button>
                  <span className="ml-auto">
                    <IconAction label={`Delete ${vacancy.title}`} danger onClick={() => { if (window.confirm(`Delete the job "${vacancy.title}"?`)) deleteMutation.mutate(vacancy.id); }}><Trash2 /></IconAction>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <Dialog
          wide
          onClose={handleCloseModal}
          title={editingVacancy ? 'Edit job' : 'Post a job'}
          footer={
            <>
              <Button type="button" variant="outline" onClick={handleCloseModal}>Cancel</Button>
              <Button type="submit" form="vacancy-form" isLoading={saveMutation.isPending}>{editingVacancy ? 'Save changes' : 'Post job'}</Button>
            </>
          }
        >
          <form id="vacancy-form" onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <Field label="Job title"><input name="title" defaultValue={editingVacancy?.title} required className={inputClass} placeholder="Site supervisor" /></Field>
            <Field label="Department"><input name="department" defaultValue={editingVacancy?.department} className={inputClass} placeholder="Operations" /></Field>
            <Field label="Place"><input name="location" defaultValue={editingVacancy?.location} className={inputClass} placeholder="Doha, Qatar" /></Field>
            <Field label="Type">
              <select name="employmentType" defaultValue={editingVacancy?.employmentType || 'Full-time'} className={inputClass}>
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Internship</option>
              </select>
            </Field>
            <Field label="What will they do?" className="sm:col-span-2"><textarea name="description" defaultValue={editingVacancy?.description} required rows={4} className={inputClass} placeholder="Describe the role" /></Field>
            <Field label="What must they have?" className="sm:col-span-2"><textarea name="requirements" defaultValue={editingVacancy?.requirements} rows={4} className={inputClass} placeholder="List the requirements" /></Field>
            <Field label="Skills" hint="Put a comma between skills." className="sm:col-span-2"><input name="skills" defaultValue={editingVacancy?.skills} className={inputClass} placeholder="AutoCAD, SAP, Arabic" /></Field>
            <Field label="Closing date (optional)">
              <input
                type="date"
                name="closingDate"
                defaultValue={(() => {
                  if (!editingVacancy?.closingDate) return '';
                  try {
                    return format(new Date(editingVacancy.closingDate), 'yyyy-MM-dd');
                  } catch {
                    return String(editingVacancy.closingDate).split('T')[0];
                  }
                })()}
                className={inputClass}
              />
            </Field>
            <label className="flex min-h-[2.875rem] items-center gap-3 self-end text-sm font-medium">
              <input type="checkbox" name="isActive" defaultChecked={editingVacancy ? editingVacancy.isActive : true} className="h-5 w-5" />
              Show on the careers page
            </label>
          </form>
        </Dialog>
      )}
    </div>
  );
}
