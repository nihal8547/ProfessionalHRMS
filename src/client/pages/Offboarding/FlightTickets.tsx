import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plane, Plus, Download, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function FlightTickets() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    employeeId: '', requestType: 'ANNUAL_LEAVE', destination: '', preferredDate: '' 
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    }
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['flight-tickets'],
    queryFn: async () => {
      const res = await api.get('/offboarding/tickets');
      return res.data.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (editingId) {
        const res = await api.put(`/offboarding/tickets/${editingId}`, data);
        return res.data;
      } else {
        const res = await api.post('/offboarding/tickets', data);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flight-tickets'] });
      setIsAdding(false);
      setEditingId(null);
      setFormData({ employeeId: '', requestType: 'ANNUAL_LEAVE', destination: '', preferredDate: '' });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || (error.response?.data?.errors && error.response.data.errors.map((e: any) => e.message).join(', ')) || 'Failed to submit flight ticket';
      alert(msg);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/offboarding/tickets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flight-tickets'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete flight ticket');
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: any }) => {
      const res = await api.patch(`/offboarding/tickets/${id}`, updates);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flight-tickets'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update flight ticket');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const handleEdit = (ticket: any) => {
    let pDate = '';
    try {
      if (ticket.preferredDate) pDate = format(new Date(ticket.preferredDate), 'yyyy-MM-dd');
    } catch {
      pDate = ticket.preferredDate ? String(ticket.preferredDate).split('T')[0] : '';
    }
    setFormData({
      employeeId: ticket.employeeId || ticket.employee?.id || '',
      requestType: ticket.requestType || 'ANNUAL_LEAVE',
      destination: ticket.destination || '',
      preferredDate: pDate
    });
    setEditingId(ticket.id);
    setIsAdding(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this flight ticket?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleBookTicket = (ticketId: string) => {
    const cost = prompt("Enter the ticket cost (QAR):");
    if (cost && !isNaN(Number(cost))) {
      updateStatusMutation.mutate({ 
        id: ticketId, 
        updates: { status: 'BOOKED', cost: Number(cost), ticketUrl: 'https://example.com/dummy-ticket.pdf' } 
      });
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading flight tickets...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Plane className="mr-2 h-6 w-6 text-primary" />
            Flight Tickets
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage employee travel requests for annual leave, business trips, or final exit.
          </p>
        </div>
        <button
          onClick={() => {
            setIsAdding(!isAdding);
            if (isAdding) {
              setEditingId(null);
              setFormData({ employeeId: '', requestType: 'ANNUAL_LEAVE', destination: '', preferredDate: '' });
            }
          }}
          className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          {isAdding ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> Request Ticket</>}
        </button>
      </div>

      {isAdding && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">{editingId ? 'Edit Flight Request' : 'New Flight Request'}</h2>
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
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Request Type</label>
                <select 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.requestType}
                  onChange={(e) => setFormData({...formData, requestType: e.target.value})}
                  required
                >
                  <option value="ANNUAL_LEAVE">Annual Leave</option>
                  <option value="FINAL_EXIT">Final Exit (Repatriation)</option>
                  <option value="BUSINESS_TRIP">Business Trip</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Destination (Airport Code/City)</label>
                <input 
                  type="text" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.destination}
                  onChange={(e) => setFormData({...formData, destination: e.target.value})}
                  required
                  placeholder="e.g., DXB, Mumbai, LHR"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Preferred Travel Date</label>
                <input 
                  type="date" 
                  className="w-full px-3 py-2 border border-input rounded-md"
                  value={formData.preferredDate}
                  onChange={(e) => setFormData({...formData, preferredDate: e.target.value})}
                  required
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={submitMutation.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {tickets.map((ticket: any) => (
            <div key={ticket.id} className="p-3.5 space-y-2 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground text-xs">
                    {ticket.employee?.firstName} {ticket.employee?.lastName}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {ticket.employee?.empCode} • {ticket.destination}
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  ticket.status === 'PENDING' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
                  ticket.status === 'BOOKED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                  'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                }`}>
                  {ticket.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] p-2 rounded-lg bg-muted/40">
                <div>
                  <span className="text-muted-foreground uppercase text-[9px] font-semibold">Travel Date:</span>
                  <p className="font-medium text-foreground">{format(new Date(ticket.preferredDate), 'MMM d, yyyy')}</p>
                </div>
                <div>
                  <span className="text-muted-foreground uppercase text-[9px] font-semibold">Cost:</span>
                  <p className="font-bold text-foreground">{ticket.cost ? `QAR ${ticket.cost}` : '-'}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px]">
                <span className="text-muted-foreground capitalize">{ticket.requestType.replace('_', ' ')}</span>
                <div className="flex items-center gap-2">
                  {ticket.status === 'PENDING' && (
                    <button 
                      onClick={() => handleBookTicket(ticket.id)}
                      className="text-primary font-semibold text-xs border border-primary/20 bg-primary/5 px-2.5 py-1 rounded-lg"
                    >
                      Mark Booked
                    </button>
                  )}
                  {ticket.ticketUrl && (
                    <a href={ticket.ticketUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 border border-border px-2 py-1 rounded-lg">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
          {tickets.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No flight requests found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[650px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Type & Destination</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Travel Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Cost</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {tickets.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No flight requests found.</td></tr>
            ) : (
              tickets.map((ticket: any) => (
                <tr key={ticket.id} className="hover:bg-muted/30">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {ticket.employee.firstName} {ticket.employee.lastName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="font-semibold block">{ticket.destination}</span>
                    <span className="text-xs text-muted-foreground">{ticket.requestType.replace('_', ' ')}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {format(new Date(ticket.preferredDate), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      ticket.status === 'PENDING' ? 'bg-orange-100 text-orange-700' :
                      ticket.status === 'BOOKED' ? 'bg-green-100 text-green-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {ticket.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                    {ticket.cost ? `QAR ${ticket.cost}` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-3">
                    {ticket.status === 'PENDING' && (
                      <button 
                        onClick={() => handleBookTicket(ticket.id)}
                        className="text-primary hover:underline"
                      >
                        Mark Booked
                      </button>
                    )}
                    {ticket.ticketUrl && (
                      <a href={ticket.ticketUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground inline-flex items-center">
                        <Download className="w-4 h-4 mr-1" /> PDF
                      </a>
                    )}
                    <button 
                      onClick={() => handleEdit(ticket)}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4 inline-block" />
                    </button>
                    <button 
                      onClick={() => handleDelete(ticket.id)}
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
