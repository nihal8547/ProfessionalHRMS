import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Download, Edit2, Plane, Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Button, Choices, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, Person, Status, inputClass } from '@/components/ui';

const TRIP: Record<string, string> = { ANNUAL_LEAVE: 'Annual leave', FINAL_EXIT: 'Final exit', BUSINESS_TRIP: 'Business trip' };

export default function FlightTickets() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [show, setShow] = useState<'ALL' | 'PENDING' | 'BOOKED'>('ALL');
  const [booking, setBooking] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({ cost: '', ticketUrl: '' });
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
      const msg = error.response?.data?.message || (error.response?.data?.errors && error.response.data.errors.map((e: any) => e.message).join(', ')) || 'Not saved. Please try again.';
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
    if (window.confirm('Delete this ticket request?')) {
      deleteMutation.mutate(id);
    }
  };


  const handleBookTicket = (e: React.FormEvent) => {
    e.preventDefault();
    updateStatusMutation.mutate(
      {
        id: booking.id,
        updates: { status: 'BOOKED', cost: Number(bookingForm.cost), ...(bookingForm.ticketUrl && { ticketUrl: bookingForm.ticketUrl }) },
      },
      { onSuccess: () => setBooking(null) }
    );
  };

  if (isLoading) return <LoadingState />;

  const toBook = tickets.filter((t: any) => t.status === 'PENDING').length;
  const shown = tickets.filter((t: any) => show === 'ALL' || t.status === show);
  const closeForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ employeeId: '', requestType: 'ANNUAL_LEAVE', destination: '', preferredDate: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flight tickets"
        description={toBook === 0 ? 'Every ticket is booked.' : toBook === 1 ? '1 ticket still needs booking.' : `${toBook} tickets still need booking.`}
        actions={<Button onClick={() => setIsAdding(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Request a ticket</Button>}
      />
      <Choices
        label="Show"
        value={show}
        onChange={setShow}
        options={[
          { value: 'ALL', label: `All ${tickets.length}` },
          { value: 'PENDING', label: `To book ${toBook}` },
          { value: 'BOOKED', label: `Booked ${tickets.filter((t: any) => t.status === 'BOOKED').length}` },
        ]}
      />
      <div className="space-y-2.5">
        {shown.length === 0 && <div className="rounded-2xl bg-card"><EmptyState title="No tickets here" /></div>}
        {shown.map((ticket: any) => (
          <article key={ticket.id} className="grid grid-cols-1 items-center gap-x-6 gap-y-3 rounded-2xl bg-card px-5 py-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1fr)_340px]">
            <Person name={`${ticket.employee?.firstName} ${ticket.employee?.lastName}`} detail={TRIP[ticket.requestType] || ticket.requestType} />
            <div className="flex items-center gap-3 text-lg font-medium">Doha <Plane className="h-5 w-5 shrink-0 text-primary" aria-label="to" /> {ticket.destination}</div>
            <div>
              <div className="font-medium">{format(new Date(ticket.preferredDate), 'd MMMM yyyy')}</div>
              <div className="text-sm text-muted-foreground">{ticket.cost ? `${Number(ticket.cost).toLocaleString()} QAR` : 'Cost not set'}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Status value={ticket.status} label={ticket.status === 'PENDING' ? 'To book' : undefined} />
              {ticket.status === 'PENDING' && <Button onClick={() => { setBooking(ticket); setBookingForm({ cost: '', ticketUrl: '' }); }}>Mark as booked</Button>}
              {ticket.ticketUrl && (
                <a href={ticket.ticketUrl} target="_blank" rel="noopener noreferrer"><Button variant="outline"><Download className="h-[1.125rem] w-[1.125rem]" />Ticket</Button></a>
              )}
              <span className="flex">
                <IconAction label="Edit" onClick={() => handleEdit(ticket)}><Edit2 /></IconAction>
                <IconAction label="Delete" danger onClick={() => handleDelete(ticket.id)}><Trash2 /></IconAction>
              </span>
            </div>
          </article>
        ))}
      </div>

      {booking && (
        <Dialog
          onClose={() => setBooking(null)}
          title="Mark as booked"
          description={`${booking.employee?.firstName} ${booking.employee?.lastName}, Doha to ${booking.destination}`}
          footer={
            <>
              <Button variant="outline" onClick={() => setBooking(null)}>Cancel</Button>
              <Button type="submit" form="booking-form" isLoading={updateStatusMutation.isPending}>Mark as booked</Button>
            </>
          }
        >
          <form id="booking-form" onSubmit={handleBookTicket} className="grid gap-5">
            <Field label="Ticket cost in QAR"><input type="number" min="0" step="0.01" required autoFocus className={inputClass} value={bookingForm.cost} onChange={(e) => setBookingForm({ ...bookingForm, cost: e.target.value })} /></Field>
            <Field label="Link to the ticket (optional)" hint="If the airline or agent sent a link, paste it here."><input type="url" className={inputClass} placeholder="https://" value={bookingForm.ticketUrl} onChange={(e) => setBookingForm({ ...bookingForm, ticketUrl: e.target.value })} /></Field>
          </form>
        </Dialog>
      )}

      {isAdding && (
        <Dialog
          onClose={closeForm}
          title={editingId ? 'Edit ticket' : 'Request a ticket'}
          footer={
            <>
              <Button variant="outline" onClick={closeForm}>Cancel</Button>
              <Button type="submit" form="ticket-form" isLoading={submitMutation.isPending}>{editingId ? 'Save changes' : 'Request ticket'}</Button>
            </>
          }
        >
          <form id="ticket-form" onSubmit={handleSubmit} className="grid gap-5">
            <Field label="Who?"><select className={inputClass} value={formData.employeeId} onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })} required>
              <option value="">Choose a person</option>
              {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>)}
            </select></Field>
            <Field label="What for?">
              <select className={inputClass} value={formData.requestType} onChange={(e) => setFormData({ ...formData, requestType: e.target.value })} required>
                {Object.entries(TRIP).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Flying to"><input type="text" className={inputClass} placeholder="Kochi" value={formData.destination} onChange={(e) => setFormData({ ...formData, destination: e.target.value })} required /></Field>
            <Field label="Travel date"><input type="date" className={inputClass} value={formData.preferredDate} onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })} required /></Field>
          </form>
        </Dialog>
      )}
    </div>
  );
}
