import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { UserMinus, CheckCircle, ShieldAlert, Plane, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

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
      const msg = error.response?.data?.message || (error.response?.data?.errors && error.response.data.errors.map((e: any) => e.message).join(', ')) || 'Failed to submit offboarding record';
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
    if (window.confirm('Are you sure you want to delete this offboarding record?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading offboarding hub...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <UserMinus className="mr-2 h-6 w-6 text-primary" />
            Offboarding Hub
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage employee resignations, EOSB settlement, and visa cancellations.
          </p>
        </div>
        <button
          onClick={() => {
            setIsInitiating(!isInitiating);
            if (isInitiating) {
              setEditingId(null);
              setFormData({ employeeId: '', resignationDate: '', lastWorkingDay: '', noticePeriodDays: 30, reason: '' });
            }
          }}
          className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
        >
          {isInitiating ? 'Cancel' : 'Initiate Offboarding'}
        </button>
      </div>

      {isInitiating && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm border-t-4 border-t-red-500">
          <h2 className="text-lg font-semibold mb-4 text-red-600 flex items-center">
            <ShieldAlert className="w-5 h-5 mr-2" /> {editingId ? 'Edit Offboarding Record' : 'Start Offboarding Process'}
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
                <label className="block text-sm font-medium mb-1">Notice Period (Days)</label>
                <input 
                  type="number" min="0"
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.noticePeriodDays}
                  onChange={(e) => setFormData({...formData, noticePeriodDays: Number(e.target.value)})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Resignation Date</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.resignationDate}
                  onChange={(e) => setFormData({...formData, resignationDate: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Last Working Day</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.lastWorkingDay}
                  onChange={(e) => setFormData({...formData, lastWorkingDay: e.target.value})}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reason for Leaving</label>
              <textarea 
                className="w-full px-3 py-2 border border-input rounded-md"
                value={formData.reason}
                onChange={(e) => setFormData({...formData, reason: e.target.value})}
                rows={2}
                required
                placeholder="e.g., Relocation, Career Growth, Personal..."
              />
            </div>
            <button 
              type="submit" 
              disabled={submitMutation.isPending}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Processing...' : 'Confirm Offboarding'}
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {records.length === 0 ? (
          <div className="bg-card p-8 text-center rounded-xl border border-border">
            <p className="text-muted-foreground">No employees are currently offboarding.</p>
          </div>
        ) : (
          records.map((record: any) => (
            <div key={record.id} className="bg-card rounded-xl border border-border p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-foreground">
                    {record.employee.firstName} {record.employee.lastName} <span className="text-muted-foreground text-sm font-normal ml-2">({record.employee.empCode})</span>
                  </h3>
                  <div className="text-sm text-muted-foreground mt-1 flex gap-4">
                    <span>Resigned: {format(new Date(record.resignationDate), 'MMM d, yyyy')}</span>
                    <span>LWD: <strong className="text-foreground">{format(new Date(record.lastWorkingDay), 'MMM d, yyyy')}</strong></span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    record.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                  }`}>
                    {record.status}
                  </div>
                  <button 
                    onClick={() => handleEdit(record)}
                    className="text-muted-foreground hover:text-primary transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(record.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress Checklists */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                
                {/* Clearance */}
                <div className="border border-border rounded-lg p-4 bg-muted/20">
                  <h4 className="font-semibold text-sm mb-3 flex items-center">
                    <CheckCircle className="w-4 h-4 mr-2" /> 1. Assets & Clearance
                  </h4>
                  <div className="flex justify-between items-center">
                    <span className={`text-sm ${record.clearanceStatus === 'CLEARED' ? 'text-green-600 font-medium' : 'text-muted-foreground'}`}>
                      {record.clearanceStatus}
                    </span>
                    {record.clearanceStatus === 'PENDING' && record.status !== 'COMPLETED' && (
                      <button 
                        onClick={() => updateStatusMutation.mutate({ id: record.id, updates: { clearanceStatus: 'CLEARED' } })}
                        className="text-xs bg-primary/10 text-primary px-2 py-1 rounded hover:bg-primary/20"
                      >
                        Mark Cleared
                      </button>
                    )}
                  </div>
                </div>

                {/* Visa Cancellation */}
                <div className="border border-border rounded-lg p-4 bg-muted/20">
                  <h4 className="font-semibold text-sm mb-3 flex items-center">
                    <Plane className="w-4 h-4 mr-2" /> 2. Visa Cancellation
                  </h4>
                  <div className="flex justify-between items-center">
                    <span className={`text-sm ${record.visaCancellationStatus === 'CANCELLED' ? 'text-green-600 font-medium' : 'text-muted-foreground'}`}>
                      {record.visaCancellationStatus}
                    </span>
                    {record.visaCancellationStatus === 'PENDING' && record.status !== 'COMPLETED' && (
                      <button 
                        onClick={() => updateStatusMutation.mutate({ id: record.id, updates: { visaCancellationStatus: 'CANCELLED' } })}
                        className="text-xs bg-primary/10 text-primary px-2 py-1 rounded hover:bg-primary/20"
                      >
                        Mark Cancelled
                      </button>
                    )}
                  </div>
                </div>

                {/* Final Settlement */}
                <div className="border border-border rounded-lg p-4 bg-muted/20 flex flex-col justify-center items-center text-center">
                  <h4 className="font-semibold text-sm mb-2">3. EOSB Settlement</h4>
                  {record.status === 'COMPLETED' ? (
                    <span className="text-sm text-green-600 font-medium flex items-center">
                      <CheckCircle className="w-4 h-4 mr-1" /> Calculated & Finalized
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        if (confirm('Completing this will auto-calculate EOSB (End of Service Benefit) and terminate the employee profile. Ensure Clearance and Visa are complete. Proceed?')) {
                          updateStatusMutation.mutate({ id: record.id, updates: { status: 'COMPLETED' } })
                        }
                      }}
                      className="w-full text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded-md hover:bg-primary/90 transition-colors"
                    >
                      Finalize & Calculate EOSB
                    </button>
                  )}
                </div>

              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
