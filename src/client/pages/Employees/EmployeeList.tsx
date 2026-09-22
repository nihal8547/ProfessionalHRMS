import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, AlertTriangle, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { DataTable, Button, Select, Badge } from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';

interface Employee {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  qidNumber: string;
  department: string;
  status: string;
  profileImageUrl?: string;
  documents: {
    docType: string;
    expiryDate: string;
  }[];
  liveStatus?: {
    code: string;
    label: string;
    tone: 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple';
    isQidExpired: boolean;
    isQidExpiring: boolean;
  };
}

export default function EmployeeList() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/employees/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
    onError: () => alert('Failed to delete employee'),
  });

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['employees', searchTerm, page, statusFilter],
    queryFn: async () => {
      const params: any = { search: searchTerm, page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/employees', { params });
      return res.data;
    }
  });

  const employees = (response?.data as Employee[]) || [];
  const meta = response?.meta || { total: 0 };

  const checkExpiryWarning = (docs: Employee['documents']) => {
    if (!docs) return false;
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    return docs.some(doc => {
      if (doc.docType === 'QID' || doc.docType === 'PASSPORT') {
        const expiry = new Date(doc.expiryDate);
        return expiry <= thirtyDaysFromNow;
      }
      return false;
    });
  };

  const columns: any[] = [
    { 
      header: 'Employee', 
      accessor: (row: Employee) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold overflow-hidden border border-border">
            {row.profileImageUrl ? (
              <img src={row.profileImageUrl} alt={`${row.firstName} ${row.lastName}`} className="w-full h-full object-cover" />
            ) : (
              <span>{row.firstName[0]}{row.lastName[0]}</span>
            )}
          </div>
          <div>
            <div className="font-medium text-foreground">{row.firstName} {row.lastName}</div>
            <div className="text-xs text-muted-foreground">{row.empCode}</div>
          </div>
        </div>
      )
    },
    { header: 'QID Number', accessor: 'qidNumber' },
    { header: 'Department', accessor: 'department' },
    { 
      header: 'Status', 
      accessor: (row: Employee) => {
        if (!row.liveStatus) {
          // Fallback if liveStatus is not returned yet
          return <Badge tone="slate">Loading...</Badge>;
        }
        
        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge 
              tone={row.liveStatus.tone} 
              dot={row.liveStatus.code === 'ON_DUTY'}
            >
              {row.liveStatus.label}
            </Badge>
            {row.liveStatus.isQidExpired && (
              <Badge tone="rose">⚠️ QID Expired</Badge>
            )}
            {!row.liveStatus.isQidExpired && row.liveStatus.isQidExpiring && (
              <Badge tone="amber">⏳ QID Expiring</Badge>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (row: Employee) => (
        <div className="flex items-center gap-2">
          <Link
            to={`/employees/${row.id}`}
            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 rounded-md transition-colors"
          >
            View
            <ChevronRight className="w-3 h-3 ml-1" />
          </Link>
          <button
            onClick={() => { setEditEmployee(row); setIsAddModalOpen(true); }}
            className="inline-flex items-center justify-center p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            title="Edit Employee"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete ${row.firstName} ${row.lastName}? This cannot be undone.`)) {
                deleteMutation.mutate(row.id);
              }
            }}
            className="inline-flex items-center justify-center p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
            title="Delete Employee"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Employees</h1>
          <p className="text-sm text-muted-foreground">Manage your workforce and compliance.</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select 
            value={statusFilter} 
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-40"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="PROBATION">Probation</option>
            <option value="TERMINATED">Terminated</option>
            <option value="RESIGNED">Resigned</option>
          </Select>
          <Button 
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Employee
          </Button>
        </div>
      </div>

      <DataTable 
        data={employees} 
        columns={columns as any} 
        isLoading={isLoading}
        onSearch={(term) => { setSearchTerm(term); setPage(1); }}
        searchPlaceholder="Search by Name, QID, or Code..."
        serverSide={true}
        totalRecords={meta.total}
        currentPage={page}
        onPageChange={setPage}
      />

      <AddEditEmployeeModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setEditEmployee(null); }}
        onSuccess={() => refetch()}
        employee={editEmployee}
      />
    </div>
  );
}
