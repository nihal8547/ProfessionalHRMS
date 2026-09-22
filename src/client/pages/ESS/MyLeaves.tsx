import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plane, Plus, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function MyLeaves() {
  const queryClient = useQueryClient();
  const [isRequesting, setIsRequesting] = useState(false);
  const [formData, setFormData] = useState({ type: 'ANNUAL', startDate: '', endDate: '', daysRequested: 1, reason: '' });

  const { data: leaves = [], isLoading } = useQuery({
    queryKey: ['ess-leaves'],
    queryFn: async () => {
      const res = await api.get('/ess/leaves');
      return res.data.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = { ...data, leaveType: data.type };
      const res = await api.post('/ess/leaves', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setIsRequesting(false);
      setFormData({ type: 'ANNUAL', startDate: '', endDate: '', daysRequested: 1, reason: '' });
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/ess/leaves/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const handleCancel = (id: string) => {
    if (window.confirm('Are you sure you want to cancel this leave request?')) {
      cancelMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading leaves...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Plane className="mr-2 h-6 w-6 text-primary" />
            My Leaves & Vacations
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            View your leave history and submit new requests.
          </p>
        </div>

        <button
          onClick={() => setIsRequesting(!isRequesting)}
          className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm"
        >
          {isRequesting ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> Request Leave</>}
        </button>
      </div>

      {isRequesting && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Submit New Leave Request</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Leave Type</label>
                <select 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  required
                >
                  <option value="ANNUAL">Annual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="HAJJ">Hajj Leave</option>
                  <option value="UNPAID">Unpaid Leave</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Days</label>
                <input 
                  type="number" min="0.5" step="0.5"
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.daysRequested}
                  onChange={(e) => setFormData({...formData, daysRequested: Number(e.target.value)})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.startDate}
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">End Date</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.endDate}
                  onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reason (Optional)</label>
              <textarea 
                className="w-full px-3 py-2 border border-input rounded-md"
                value={formData.reason}
                onChange={(e) => setFormData({...formData, reason: e.target.value})}
                rows={2}
              />
            </div>
            <button 
              type="submit" 
              disabled={submitMutation.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Leave History</h2>
        </div>
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date Range</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Days</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Applied On</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {leaves.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No leave history found.</td></tr>
            ) : (
              leaves.map((l: any) => (
                <tr key={l.id}>
                  <td className="px-6 py-4 font-medium text-sm">{l.leaveType}</td>
                  <td className="px-6 py-4 text-sm">{format(new Date(l.startDate), 'MMM d, yyyy')} - {format(new Date(l.endDate), 'MMM d, yyyy')}</td>
                  <td className="px-6 py-4 text-sm">{l.daysRequested}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      l.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                      l.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">{format(new Date(l.createdAt), 'MMM d, yyyy')}</td>
                  <td className="px-6 py-4 text-sm text-right">
                    {l.status === 'PENDING' && (
                      <button 
                        onClick={() => handleCancel(l.id)}
                        className="text-red-600 hover:text-red-800 transition-colors font-medium text-xs border border-red-200 bg-red-50 hover:bg-red-100 px-2 py-1 rounded"
                      >
                        Cancel
                      </button>
                    )}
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
