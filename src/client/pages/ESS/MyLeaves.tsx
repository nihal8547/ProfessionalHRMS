import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Plane, Plus, Calendar } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

export default function MyLeaves() {
  const queryClient = useQueryClient();
  const [isRequesting, setIsRequesting] = useState(false);
  const [startHalfDay, setStartHalfDay] = useState(false);
  const [endHalfDay, setEndHalfDay] = useState(false);
  const [formData, setFormData] = useState({ 
    type: 'ANNUAL', 
    startDate: '', 
    endDate: '', 
    daysRequested: 1, 
    reason: '' 
  });

  const { data: leaves = [], isLoading } = useQuery({
    queryKey: ['ess-leaves'],
    queryFn: async () => {
      const res = await api.get('/ess/leaves');
      return res.data.data;
    }
  });

  const calculateDays = (start: string, end: string, sHalf: boolean, eHalf: boolean) => {
    if (!start || !end) return 1;
    const s = new Date(start);
    const e = new Date(end);
    if (s > e) return 0;
    if (start === end) {
      return (sHalf || eHalf) ? 0.5 : 1.0;
    }
    const raw = differenceInDays(e, s) + 1;
    let days = raw;
    if (sHalf) days -= 0.5;
    if (eHalf) days -= 0.5;
    return Math.max(0.5, days);
  };

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = { 
        ...data, 
        leaveType: data.type,
        startHalfDay,
        endHalfDay
      };
      const res = await api.post('/ess/leaves', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setIsRequesting(false);
      setStartHalfDay(false);
      setEndHalfDay(false);
      setFormData({ type: 'ANNUAL', startDate: '', endDate: '', daysRequested: 1, reason: '' });
      toast({ title: 'Success', description: 'Leave request submitted successfully', type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to submit leave request', type: 'error' });
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/ess/leaves/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ess-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      toast({ title: 'Cancelled', description: 'Leave request cancelled successfully', type: 'info' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to cancel leave', type: 'error' });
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
                <label className="block text-sm font-medium mb-1">Total Duration</label>
                <div className="w-full px-3 py-2 border border-input rounded-md bg-muted/30 font-bold font-mono text-primary flex items-center justify-between">
                  <span>{formData.daysRequested} {formData.daysRequested === 0.5 ? 'Day (Half Day)' : formData.daysRequested === 1 ? 'Day' : 'Days'}</span>
                  <span className="text-xs text-muted-foreground font-normal">Auto-calculated</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Date (From / Due Date)</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.startDate}
                  onChange={(e) => {
                    const newStart = e.target.value;
                    const newEnd = formData.endDate || newStart;
                    const days = calculateDays(newStart, newEnd, startHalfDay, endHalfDay);
                    setFormData({...formData, startDate: newStart, endDate: newEnd, daysRequested: days});
                  }}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">End Date (To Date)</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.endDate}
                  onChange={(e) => {
                    const newEnd = e.target.value;
                    const days = calculateDays(formData.startDate, newEnd, startHalfDay, endHalfDay);
                    setFormData({...formData, endDate: newEnd, daysRequested: days});
                  }}
                  required
                />
              </div>
            </div>

            {/* Half-Day Options for Start & End Dates */}
            {formData.startDate && formData.endDate && (
              <div className="bg-muted/30 p-3 rounded-lg border border-border space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                  Half-Day Options
                </span>

                {formData.startDate === formData.endDate ? (
                  <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={startHalfDay || endHalfDay}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setStartHalfDay(checked);
                        setEndHalfDay(checked);
                        const days = calculateDays(formData.startDate, formData.endDate, checked, checked);
                        setFormData({...formData, daysRequested: days});
                      }}
                      className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                    />
                    <span>Single Day: Apply as Half Day (0.5 Day)</span>
                  </label>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer p-2 bg-background rounded border border-border">
                      <input
                        type="checkbox"
                        checked={startHalfDay}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setStartHalfDay(checked);
                          const days = calculateDays(formData.startDate, formData.endDate, checked, endHalfDay);
                          setFormData({...formData, daysRequested: days});
                        }}
                        className="rounded border-input text-primary focus:ring-primary h-3.5 w-3.5"
                      />
                      <span>Start Date Half Day (-0.5 Day)</span>
                    </label>

                    <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer p-2 bg-background rounded border border-border">
                      <input
                        type="checkbox"
                        checked={endHalfDay}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setEndHalfDay(checked);
                          const days = calculateDays(formData.startDate, formData.endDate, startHalfDay, checked);
                          setFormData({...formData, daysRequested: days});
                        }}
                        className="rounded border-input text-primary focus:ring-primary h-3.5 w-3.5"
                      />
                      <span>End Date Half Day (-0.5 Day)</span>
                    </label>
                  </div>
                )}
              </div>
            )}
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

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-primary" />
            <h2 className="font-semibold text-foreground text-sm sm:text-base">Leave History</h2>
          </div>
          <span className="text-xs text-muted-foreground font-medium">{leaves.length} records</span>
        </div>

        {leaves.length === 0 ? (
          <div className="px-6 py-10 text-center text-muted-foreground text-xs sm:text-sm">
            No leave history found.
          </div>
        ) : (
          <>
            {/* Mobile Cards View */}
            <div className="sm:hidden divide-y divide-border">
              {leaves.map((l: any) => (
                <div key={l.id} className="p-3.5 space-y-2 bg-card">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground text-xs">{l.leaveType}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      l.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                      l.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
                      'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                    }`}>
                      {l.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-medium">Dates</p>
                      <p className="text-foreground font-medium mt-0.5">
                        {format(new Date(l.startDate), 'MMM d')} - {format(new Date(l.endDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-medium">Duration</p>
                      <p className="text-foreground font-semibold mt-0.5">{l.daysRequested} Day(s)</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                    <span>Applied: {format(new Date(l.createdAt), 'MMM d, yyyy')}</span>
                    {l.status === 'PENDING' && (
                      <button 
                        onClick={() => handleCancel(l.id)}
                        className="text-rose-600 border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
              <table className="min-w-full divide-y divide-border min-w-[650px]">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Date Range</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Days</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Applied On</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {leaves.map((l: any) => (
                    <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-xs sm:text-sm">{l.leaveType}</td>
                      <td className="px-6 py-4 text-xs sm:text-sm text-foreground">{format(new Date(l.startDate), 'MMM d, yyyy')} - {format(new Date(l.endDate), 'MMM d, yyyy')}</td>
                      <td className="px-6 py-4 text-xs sm:text-sm font-semibold">{l.daysRequested}</td>
                      <td className="px-6 py-4 text-xs sm:text-sm">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          l.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                          l.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
                          'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs sm:text-sm text-muted-foreground">{format(new Date(l.createdAt), 'MMM d, yyyy')}</td>
                      <td className="px-6 py-4 text-xs sm:text-sm text-right">
                        {l.status === 'PENDING' && (
                          <button 
                            onClick={() => handleCancel(l.id)}
                            className="text-rose-600 hover:text-rose-800 transition-colors font-semibold text-xs border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1 rounded-lg"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
