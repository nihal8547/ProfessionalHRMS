import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { AlertTriangle, Plus, Scale, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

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
    if (window.confirm('Are you sure you want to delete this disciplinary action?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading disciplinary records...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Scale className="mr-2 h-6 w-6 text-primary" />
            Disciplinary Tracker
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Log warnings, suspensions, and salary deductions for compliance tracking.
          </p>
        </div>
        <button
          onClick={() => {
            setIsAdding(!isAdding);
            if (isAdding) {
              setEditingId(null);
              setFormData({ employeeId: '', type: 'VERBAL_WARNING', date: '', reason: '', deductionAmount: 0 });
            }
          }}
          className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          {isAdding ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> Log Action</>}
        </button>
      </div>

      {isAdding && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-red-600 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2" /> {editingId ? 'Edit Disciplinary Action' : 'Log Disciplinary Action'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Action Type</label>
                <select 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  required
                >
                  <option value="VERBAL_WARNING">Verbal Warning</option>
                  <option value="WRITTEN_WARNING">Written Warning</option>
                  <option value="SUSPENSION">Suspension</option>
                  <option value="DEDUCTION">Salary Deduction</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date of Action</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  required
                />
              </div>
              {formData.type === 'DEDUCTION' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Deduction Amount (QAR)</label>
                  <input 
                    type="number" min="0" step="0.01"
                    className="w-full px-3 py-2 border border-input rounded-md"
                    value={formData.deductionAmount}
                    onChange={(e) => setFormData({...formData, deductionAmount: Number(e.target.value)})}
                    required
                  />
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reason / Incident Details</label>
              <textarea 
                className="w-full px-3 py-2 border border-input rounded-md"
                value={formData.reason}
                onChange={(e) => setFormData({...formData, reason: e.target.value})}
                rows={3}
                required
                placeholder="Describe the misconduct or policy violation..."
              />
            </div>
            <button 
              type="submit" 
              disabled={submitMutation.isPending}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Saving...' : 'Save Record'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {actions.map((action: any) => (
            <div key={action.id} className="p-3.5 space-y-2 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground text-xs">
                    {action.employee?.firstName} {action.employee?.lastName}
                  </div>
                  <span className="font-semibold text-rose-600 text-xs">
                    {action.type.replace('_', ' ')}
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  action.status === 'ACTIVE' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
                  action.status === 'APPEALED' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
                  'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                }`}>
                  {action.status}
                </span>
              </div>

              <div className="text-xs p-2 rounded-lg bg-muted/40 space-y-1">
                <p className="text-foreground">{action.reason}</p>
                {action.deductionAmount > 0 && (
                  <p className="text-amber-600 font-semibold font-mono text-[11px]">
                    Deduction: QAR {action.deductionAmount}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span>Date: {format(new Date(action.date), 'MMM d, yyyy')}</span>
                <div className="flex items-center gap-1.5">
                  {action.status === 'ACTIVE' && (
                    <button 
                      onClick={() => updateStatusMutation.mutate({ id: action.id, status: 'RESOLVED' })}
                      className="text-primary font-semibold text-xs border border-primary/20 bg-primary/5 px-2 py-0.5 rounded"
                    >
                      Resolve
                    </button>
                  )}
                  <button 
                    onClick={() => handleEdit(action)}
                    className="p-1 text-muted-foreground hover:text-foreground rounded border border-border"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleDelete(action.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded border border-border"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {actions.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No disciplinary records found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[650px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Action Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Reason</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {actions.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No disciplinary records found.</td></tr>
            ) : (
              actions.map((action: any) => (
                <tr key={action.id} className="hover:bg-muted/30">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {action.employee.firstName} {action.employee.lastName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="font-semibold text-red-600">{action.type.replace('_', ' ')}</span>
                    {action.deductionAmount > 0 && <div className="text-xs text-muted-foreground mt-0.5">Deduct: QAR {action.deductionAmount}</div>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {format(new Date(action.date), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 text-sm max-w-xs truncate" title={action.reason}>
                    {action.reason}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      action.status === 'ACTIVE' ? 'bg-red-100 text-red-700' :
                      action.status === 'APPEALED' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {action.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-2">
                    {action.status === 'ACTIVE' && (
                      <button 
                        onClick={() => updateStatusMutation.mutate({ id: action.id, status: 'RESOLVED' })}
                        className="text-primary hover:underline text-xs"
                      >
                        Resolve
                      </button>
                    )}
                    <button 
                      onClick={() => handleEdit(action)}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4 inline-block" />
                    </button>
                    <button 
                      onClick={() => handleDelete(action.id)}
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
