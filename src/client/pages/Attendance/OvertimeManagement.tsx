import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import OvertimeRequestModal from './OvertimeRequestModal';
import { Button, Choices, EmptyState, Field, IconAction, LoadingState, PageHeader, Person, SearchBox, Status, Table, inputClass } from '@/components/ui';

const money = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} QAR`;

export default function OvertimeManagement() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editOvertime, setEditOvertime] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const currentMonth = format(new Date(), 'yyyy-MM');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  const deleteOvertimeMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/overtime/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['overtimes'] }),
    onError: () => alert('Failed to delete overtime record'),
  });

  const { data: overtimes, isLoading, refetch } = useQuery({
    queryKey: ['overtimes'],
    queryFn: async () => {
      const res = await api.get('/overtime');
      return res.data.data || [];
    }
  });

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return format(d, 'yyyy-MM');
  });

  const filteredData = (overtimes || []).filter((row: any) => {
    const matchesSearch = 
      row.employee.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.employee.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.employee.empCode.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
    
    const matchesMonth = selectedMonth === 'ALL' || format(new Date(row.date), 'yyyy-MM') === selectedMonth;

    return matchesSearch && matchesStatus && matchesMonth;
  });

  const waiting = (overtimes || []).filter((row: any) => row.status === 'PENDING').length;
  const sum = (key: string) => filteredData.reduce((total: number, row: any) => total + (Number(row[key]) || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={selectedMonth === 'ALL' ? 'Overtime' : `Overtime in ${format(new Date(`${selectedMonth}-01T00:00:00`), 'MMMM')}`}
        description={`${Number(sum('hours').toFixed(1)).toLocaleString()} hours, ${money(sum('totalAmount'))}. ${waiting === 0 ? 'Nothing waits for an answer.' : waiting === 1 ? 'One request waits for an answer.' : `${waiting} requests wait for an answer.`}`}
        actions={<Button onClick={() => { setEditOvertime(null); setIsModalOpen(true); }}><Plus className="h-[1.125rem] w-[1.125rem]" />Log overtime</Button>}
      />

      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name or employee code" />
        <Field label="Month" className="w-44">
          <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={inputClass}>
            <option value="ALL">All months</option>
            {monthOptions.map((m) => <option key={m} value={m}>{format(new Date(`${m}-01T00:00:00`), 'MMMM yyyy')}</option>)}
          </select>
        </Field>
        <Choices
          label="Status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'PENDING', label: waiting ? `Waiting ${waiting}` : 'Waiting' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'PAID_IN_PAYROLL', label: 'Paid' },
            { value: 'REJECTED', label: 'Declined' },
          ]}
        />
      </div>

      {isLoading ? <LoadingState /> : (
        <section className="rounded-2xl bg-card p-3 sm:p-4">
          <Table minWidth={860} head={['Person', 'When', 'Rate', 'Pay', 'Reason', 'Status', '']} empty={<EmptyState title="No overtime here">Choose another month or status.</EmptyState>}>
            {filteredData.map((row: any) => (
              <tr key={row.id}>
                <td><Person name={`${row.employee.firstName} ${row.employee.lastName}`} detail={`${row.employee.empCode}, ${row.employee.department}`} /></td>
                <td><div className="whitespace-nowrap font-medium">{format(new Date(row.date), 'EEE d MMM')}</div><div className="whitespace-nowrap text-xs text-muted-foreground">{Number(row.hours)} {Number(row.hours) === 1 ? 'hour' : 'hours'}</div></td>
                <td>{row.rateType === 'DAY_REGULAR' ? '1.25x' : '1.50x'}</td>
                <td className="whitespace-nowrap font-medium">{money(Number(row.totalAmount))}</td>
                <td className="max-w-[240px]">{row.reason || '-'}</td>
                <td><Status value={row.status} label={row.status === 'REJECTED' ? 'Declined' : undefined} /></td>
                <td className="whitespace-nowrap text-right">
                  {row.status === 'PENDING' && (
                    <>
                      <Link to="/approvals"><Button variant="outline">Answer</Button></Link>
                      <IconAction label="Edit" onClick={() => { setEditOvertime(row); setIsModalOpen(true); }}><Pencil /></IconAction>
                    </>
                  )}
                  <IconAction label="Delete" danger onClick={() => { if (confirm('Delete this overtime record? This cannot be undone.')) deleteOvertimeMutation.mutate(row.id); }}><Trash2 /></IconAction>
                </td>
              </tr>
            ))}
          </Table>
        </section>
      )}
      <p className="text-sm text-muted-foreground">Day overtime pays 1.25 times the hourly rate. Night and holiday overtime pays 1.50 times.</p>

      <OvertimeRequestModal
        isOpen={isModalOpen}
        initialData={editOvertime}
        onClose={() => {
          setIsModalOpen(false);
          setEditOvertime(null);
        }}
        onSuccess={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ['payroll'] });
          setEditOvertime(null);
        }}
      />
    </div>
  );
}
