import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Star, Plus, Trash2, Settings, ClipboardList } from 'lucide-react';
import { format } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';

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
    if (window.confirm('Are you sure you want to delete this appraisal?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading appraisals...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Star className="mr-2 h-6 w-6 text-primary" />
            Performance Appraisals
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track and manage employee KPIs and periodic performance reviews.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/performance/templates" className="flex items-center px-3 py-2 bg-card border border-border text-foreground rounded-xl hover:bg-muted transition-colors text-xs font-medium">
            <Settings className="w-4 h-4 mr-1.5 text-muted-foreground" /> Templates
          </Link>
          <button
            onClick={() => {
              setIsAdding(!isAdding);
              if (isAdding) {
                setFormData({ employeeId: '', reviewPeriod: '', templateId: '', dueDate: '' });
              }
            }}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            {isAdding ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> New Appraisal</>}
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Start New Appraisal</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Employee</label>
                <select 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({...formData, employeeId: e.target.value})}
                  required
                >
                  <option value="">Select Employee...</option>
                  {employees.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Review Period</label>
                <input 
                  type="text" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  placeholder="e.g. Q3 2026 or Annual 2026"
                  value={formData.reviewPeriod}
                  onChange={(e) => setFormData({...formData, reviewPeriod: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Template</label>
                <select 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.templateId}
                  onChange={(e) => setFormData({...formData, templateId: e.target.value})}
                  required
                >
                  <option value="">Select Template...</option>
                  {templates.map((tpl: any) => (
                    <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  required
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={submitMutation.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Saving...' : 'Save Appraisal'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {appraisals.map((appr: any) => (
            <div key={appr.id} className="p-3.5 space-y-2 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground text-xs">
                    {appr.employee?.firstName} {appr.employee?.lastName}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-medium">
                    {appr.reviewPeriod}
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  appr.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                  appr.status === 'OVERDUE' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
                  'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                }`}>
                  {appr.status.replace(/_/g, ' ')}
                </span>
              </div>

              {appr.status === 'COMPLETED' && (
                <div className="flex items-center gap-1 text-amber-500 text-xs">
                  <span className="text-[10px] text-muted-foreground font-medium mr-1">Rating:</span>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < appr.rating ? 'fill-current' : 'text-muted-foreground/30'}`} />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span>Date: {format(new Date(appr.createdAt), 'MMM d, yyyy')}</span>
                <div className="flex items-center gap-1.5">
                  <button 
                    onClick={() => navigate(`/performance/evaluate/${appr.id}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary px-2.5 py-1 bg-primary/10 rounded-lg border border-primary/20"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    Evaluate
                  </button>
                  <button 
                    onClick={() => handleDelete(appr.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg border border-border"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {appraisals.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No appraisals found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[650px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Period</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Rating</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Submitted On</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {appraisals.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No appraisals found.</td></tr>
            ) : (
              appraisals.map((appr: any) => (
                <tr key={appr.id} className="hover:bg-muted/30">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {appr.employee.firstName} {appr.employee.lastName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {appr.reviewPeriod}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      appr.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      appr.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {appr.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {appr.status === 'COMPLETED' ? (
                      <div className="flex items-center text-yellow-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < appr.rating ? 'fill-current' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {format(new Date(appr.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-2">
                    <button 
                      onClick={() => navigate(`/performance/evaluate/${appr.id}`)}
                      className="text-primary hover:text-primary/80 transition-colors mr-2 font-medium"
                      title="Evaluate"
                    >
                      <ClipboardList className="w-4 h-4 inline-block mr-1" />
                      View
                    </button>
                    <button 
                      onClick={() => handleDelete(appr.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 inline-block" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
