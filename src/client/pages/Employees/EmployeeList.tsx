import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, AlertTriangle, ChevronRight, Pencil, Trash2, Share2, Copy, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { DataTable, Button, Select, Badge } from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';

interface Employee {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  qidNumber: string;
  department?: string;
  designation?: string;
  status: string;
  profileImageUrl?: string;
  documents?: {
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
  const [isCopied, setIsCopied] = useState(false);
  const { user } = useAuth();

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
      accessor: (row: Employee) => {
        const initial1 = row.firstName?.[0] || '';
        const initial2 = row.lastName?.[0] || '';
        const initials = (initial1 + initial2).toUpperCase() || 'EMP';
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex-shrink-0 h-9 w-9 rounded-full bg-[#F7931E]/12 flex items-center justify-center text-[#C26D08] dark:text-[#F7931E] font-semibold text-xs overflow-hidden border border-[#F7931E]/20">
              {row.profileImageUrl ? (
                <img src={row.profileImageUrl} alt={`${row.firstName || ''} ${row.lastName || ''}`} className="w-full h-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="font-medium text-[13px] text-foreground truncate max-w-[200px]">{row.firstName || ''} {row.lastName || ''}</div>
              <div className="text-xs text-muted-foreground truncate">{row.empCode || '-'}</div>
            </div>
          </div>
        );
      }
    },
    { 
      header: 'QID Number', 
      accessor: (row: Employee) => (
        <span className="font-mono text-sm text-foreground">
          {row.qidNumber && row.qidNumber !== 'undefined' ? row.qidNumber : '-'}
        </span>
      )
    },
    { 
      header: 'Department', 
      accessor: (row: Employee) => {
        const dept = (row.department && row.department !== 'undefined') ? row.department : 'General';
        const desig = (row.designation && row.designation !== 'undefined') ? row.designation : null;
        return (
          <div>
            <div className="font-medium text-foreground">{dept}</div>
            {desig && <div className="text-xs text-muted-foreground">{desig}</div>}
          </div>
        );
      }
    },
    { 
      header: 'Status', 
      accessor: (row: Employee) => {
        const live = row.liveStatus;
        const statusLabel = live?.label || row.status || 'Active';
        const tone = live?.tone || (row.status === 'ACTIVE' ? 'emerald' : 'slate');

        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge 
              tone={tone} 
              dot={live?.code === 'ON_DUTY'}
            >
              {statusLabel}
            </Badge>
            {live?.isQidExpired && (
              <Badge tone="rose">⚠️ QID Expired</Badge>
            )}
            {!live?.isQidExpired && live?.isQidExpiring && (
              <Badge tone="amber">⏳ QID Expiring</Badge>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (row: Employee) => (
        <div className="flex items-center gap-1.5">
          <Link
            to={`/employees/${row.id}`}
            className="inline-flex items-center justify-center px-2.5 py-1.5 text-xs font-medium bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg transition-colors"
          >
            View
            <ChevronRight className="w-3 h-3 ml-1 text-muted-foreground" />
          </Link>
          <button
            onClick={() => { setEditEmployee(row); setIsAddModalOpen(true); }}
            className="inline-flex items-center justify-center p-1.5 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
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
            className="inline-flex items-center justify-center p-1.5 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
            title="Delete Employee"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[16px] sm:text-[18px] font-semibold tracking-tight text-foreground">Employees</h1>
            <Badge tone="orange">{meta.total} Total</Badge>
          </div>
          <p className="text-[13px] text-muted-foreground mt-0.5">Manage your workforce, documentation, and compliance.</p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto shrink-0">
          <Select 
            value={statusFilter} 
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-36 shrink-0 text-xs"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="PROBATION">Probation</option>
            <option value="TERMINATED">Terminated</option>
            <option value="RESIGNED">Resigned</option>
          </Select>
          <Button 
            variant="outline"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={() => {
              const url = `${window.location.origin}/register-employee/${user?.companyId || 'default-company-id'}`;
              navigator.clipboard.writeText(url);
              setIsCopied(true);
              setTimeout(() => setIsCopied(false), 2000);
            }}
          >
            {isCopied ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
            {isCopied ? 'Copied' : 'Link'}
          </Button>
          <Button 
            variant="outline"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={() => {
              const url = `${window.location.origin}/register-employee/${user?.companyId || 'default-company-id'}`;
              window.open(url, '_blank');
            }}
          >
            <Share2 className="h-3.5 w-3.5 mr-1" />
            Open
          </Button>
          <Button 
            onClick={() => setIsAddModalOpen(true)}
            size="sm"
            className="rounded-xl font-semibold shrink-0"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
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
