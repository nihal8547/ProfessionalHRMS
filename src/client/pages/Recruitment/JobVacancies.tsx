import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Briefcase, MapPin, Building, Calendar, Edit2, Trash2, X, Check, Eye } from 'lucide-react';
import { Button } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';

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

  const publicLink = `${window.location.origin}/apply/${user?.companyId}`;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Job Vacancies</h2>
          <p className="text-sm text-slate-500">Manage public job postings and vacancies.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => window.open(publicLink, '_blank')} className="flex items-center">
            <Eye className="w-4 h-4 mr-2" /> View Public Page
          </Button>
          <Button onClick={() => setIsModalOpen(true)} className="flex items-center">
            <Plus className="w-4 h-4 mr-2" /> Post Vacancy
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-500">Loading vacancies...</div>
        ) : vacancies.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-xl border border-slate-200">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-slate-900">No vacancies posted</h3>
            <p className="text-slate-500 mb-4">Create your first job vacancy to start receiving applications.</p>
            <Button onClick={() => setIsModalOpen(true)}>Post a Vacancy</Button>
          </div>
        ) : (
          vacancies.map((vacancy: any) => (
            <div key={vacancy.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">{vacancy.title}</h3>
                    <p className="text-sm text-slate-500 font-medium">{vacancy.department}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${vacancy.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                    {vacancy.isActive ? 'Active' : 'Closed'}
                  </div>
                </div>
                
                <div className="space-y-2 mb-6">
                  <div className="flex items-center text-sm text-slate-600">
                    <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                    {vacancy.location || 'Remote / Not specified'}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <Building className="w-4 h-4 mr-2 text-slate-400" />
                    {vacancy.employmentType || 'Full-time'}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                    Closing: {vacancy.closingDate ? new Date(vacancy.closingDate).toLocaleDateString() : 'Open until filled'}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <span className="text-xs text-slate-400">Posted {new Date(vacancy.createdAt).toLocaleDateString()}</span>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => { setEditingVacancy(vacancy); setIsModalOpen(true); }}
                      className="p-1.5 text-slate-400 hover:text-primary transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => {
                        if (window.confirm('Delete this vacancy?')) deleteMutation.mutate(vacancy.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10 rounded-t-xl">
              <h2 className="text-xl font-bold">{editingVacancy ? 'Edit Vacancy' : 'Post New Vacancy'}</h2>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="vacancy-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Job Title *</label>
                    <input name="title" defaultValue={editingVacancy?.title} required className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Senior Frontend Developer" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Department</label>
                    <input name="department" defaultValue={editingVacancy?.department} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Engineering" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Location</label>
                    <input name="location" defaultValue={editingVacancy?.location} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Doha, Qatar" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Employment Type</label>
                    <select name="employmentType" defaultValue={editingVacancy?.employmentType || 'Full-time'} className="w-full px-3 py-2 border rounded-md">
                      <option>Full-time</option>
                      <option>Part-time</option>
                      <option>Contract</option>
                      <option>Internship</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">Job Description *</label>
                    <textarea name="description" defaultValue={editingVacancy?.description} required rows={4} className="w-full px-3 py-2 border rounded-md" placeholder="Describe the role..." />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">Requirements</label>
                    <textarea name="requirements" defaultValue={editingVacancy?.requirements} rows={4} className="w-full px-3 py-2 border rounded-md" placeholder="List the requirements..." />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">Skills (Comma separated)</label>
                    <input name="skills" defaultValue={editingVacancy?.skills} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. React, Node.js, TypeScript" />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Closing Date (Optional)</label>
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
                      className="w-full px-3 py-2 border rounded-md" 
                    />
                  </div>
                  
                  <div className="flex items-center space-x-3 pt-8">
                    <input type="checkbox" name="isActive" defaultChecked={editingVacancy ? editingVacancy.isActive : true} id="isActive" className="w-4 h-4 text-primary rounded border-slate-300" />
                    <label htmlFor="isActive" className="text-sm font-medium text-slate-700">Currently Active / Published</label>
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 bg-white rounded-b-xl">
              <Button type="button" variant="outline" onClick={handleCloseModal}>Cancel</Button>
              <Button type="submit" form="vacancy-form" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving...' : 'Save Vacancy'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
