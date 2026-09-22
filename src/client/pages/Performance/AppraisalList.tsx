import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Star, Plus, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function AppraisalList() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ employeeId: '', reviewPeriod: '', rating: 5, comments: '' });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees');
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

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (editingId) {
        const res = await api.put(`/performance/appraisals/${editingId}`, data);
        return res.data;
      } else {
        const res = await api.post('/performance/appraisals', data);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appraisals'] });
      setIsAdding(false);
      setEditingId(null);
      setFormData({ employeeId: '', reviewPeriod: '', rating: 5, comments: '' });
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

  const handleEdit = (appr: any) => {
    setFormData({
      employeeId: appr.employeeId,
      reviewPeriod: appr.reviewPeriod,
      rating: appr.rating,
      comments: appr.comments || ''
    });
    setEditingId(appr.id);
    setIsAdding(true);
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
        <button
          onClick={() => {
            setIsAdding(!isAdding);
            if (isAdding) {
              setEditingId(null);
              setFormData({ employeeId: '', reviewPeriod: '', rating: 5, comments: '' });
            }
          }}
          className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          {isAdding ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> New Appraisal</>}
        </button>
      </div>

      {isAdding && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">{editingId ? 'Edit Performance Review' : 'Submit Performance Review'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <label className="block text-sm font-medium mb-1">Rating (1-5)</label>
                <input 
                  type="number" min="1" max="5"
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.rating}
                  onChange={(e) => setFormData({...formData, rating: Number(e.target.value)})}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Manager's Comments</label>
              <textarea 
                className="w-full px-3 py-2 border border-input rounded-md"
                value={formData.comments}
                onChange={(e) => setFormData({...formData, comments: e.target.value})}
                rows={3}
                placeholder="Highlight strengths and areas for improvement..."
              />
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

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Period</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Rating</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Comments</th>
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
                    <div className="flex items-center text-yellow-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < appr.rating ? 'fill-current' : 'text-gray-300'}`} />
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm max-w-xs truncate" title={appr.comments}>
                    {appr.comments || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {format(new Date(appr.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-2">
                    <button 
                      onClick={() => handleEdit(appr)}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4 inline-block" />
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
  );
}
