import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Clock, Plus, Filter, Search, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { DataTable, Button, Select, SearchInput } from '@/components/ui';
import OvertimeRequestModal from './OvertimeRequestModal';

export default function OvertimeManagement() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editOvertime, setEditOvertime] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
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

  const columns = [
    { 
      header: 'Employee', 
      accessor: (row: any) => (
        <div>
          <div className="font-medium text-foreground">{row.employee.firstName} {row.employee.lastName}</div>
          <div className="text-xs text-muted-foreground">{row.employee.empCode} | {row.employee.department}</div>
        </div>
      )
    },
    { 
      header: 'Date & Hours', 
      accessor: (row: any) => (
        <div>
          <div className="text-sm font-medium">{format(new Date(row.date), 'dd MMM yyyy')}</div>
          <div className="text-xs font-semibold text-blue-600 mt-0.5">{row.hours} Hours</div>
        </div>
      )
    },
    { 
      header: 'Rate Type', 
      accessor: (row: any) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          row.rateType === 'DAY_REGULAR' ? 'bg-muted text-foreground' : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
        }`}>
          {row.rateType === 'DAY_REGULAR' ? 'Regular (1.25x)' : 'Night/Weekend (1.50x)'}
        </span>
      )
    },
    { 
      header: 'Payout Amount', 
      accessor: (row: any) => (
        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
          QAR {Number(row.totalAmount).toFixed(2)}
        </span>
      )
    },
    { header: 'Reason', accessor: (row: any) => <span className="text-sm text-muted-foreground">{row.reason || '-'}</span> },
    { 
      header: 'Status', 
      accessor: (row: any) => {
        const colors: any = {
          PENDING: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
          APPROVED: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
          REJECTED: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
          PAID_IN_PAYROLL: 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
        };
        return (
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${colors[row.status]}`}>
            {row.status.replace(/_/g, ' ')}
          </span>
        );
      }
    },
    { 
      header: 'Actions',
      accessor: (row: any) => (
        <div className="flex items-center gap-2">
          {row.status === 'PENDING' && (
            <button
              onClick={() => { setEditOvertime(row); setIsModalOpen(true); }}
              className="inline-flex items-center p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
              title="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => {
              if (confirm(`Delete this overtime record? This cannot be undone.`)) {
                deleteOvertimeMutation.mutate(row.id);
              }
            }}
            className="inline-flex items-center p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  const filteredData = (overtimes || []).filter((row: any) => {
    const matchesSearch = 
      row.employee.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.employee.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.employee.empCode.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
    
    const matchesMonth = selectedMonth === 'ALL' || format(new Date(row.date), 'yyyy-MM') === selectedMonth;

    return matchesSearch && matchesStatus && matchesMonth;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Clock className="mr-2 h-6 w-6 text-primary" />
            Overtime Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Manage and track employee overtime hours compliant with Qatar Labor Law.</p>
        </div>
        
        <Button 
          onClick={() => { setEditOvertime(null); setIsModalOpen(true); }}
          className="shadow-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Log Overtime
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 max-w-md">
          <SearchInput
            placeholder="Search by employee name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-36"
          >
            <option value="ALL">All Months</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="PAID_IN_PAYROLL">Paid in Payroll</option>
            <option value="REJECTED">Rejected</option>
          </Select>
        </div>
      </div>

      <DataTable columns={columns} data={filteredData} isLoading={isLoading} className="border-none shadow-none" />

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
