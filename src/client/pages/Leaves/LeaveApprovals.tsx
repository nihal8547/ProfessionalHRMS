import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, MessageCircle, CalendarClock, Plane, Pencil, Trash2, SlidersHorizontal } from 'lucide-react';
import api from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import LeaveRequestModal from './LeaveRequestModal';
import { format } from 'date-fns';
import { ActionModal } from '@/components/ui/ActionModal';
import { SetLeaveBalanceModal } from './SetLeaveBalanceModal';

export default function LeaveApprovals() {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'BALANCES'>('PENDING');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [editLeave, setEditLeave] = useState<any>(null);
  const [selectedBalanceEmployee, setSelectedBalanceEmployee] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const currentMonth = format(new Date(), 'yyyy-MM');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    id: string;
    status: string;
    title: string;
    message: string;
  }>({ isOpen: false, id: '', status: '', title: '', message: '' });

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['leaves', activeTab, searchTerm],
    queryFn: async () => {
      if (activeTab === 'BALANCES') {
        const res = await api.get('/leaves/balances');
        return res.data.data;
      } else {
        const res = await api.get('/leaves', {
          params: {
            status: activeTab,
            search: searchTerm || undefined,
            limit: 50
          }
        });
        return res.data.leaves;
      }
    }
  });

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return format(d, 'yyyy-MM');
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, comment }: { id: string, status: string, comment?: string }) => {
      const res = await api.put(`/leaves/${id}/status`, { status, comment });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update status');
    }
  });

  const deleteLeaveMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/leaves/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete leave request');
    }
  });

  const handleAction = (id: string, status: string) => {
    if (status === 'REJECTED' || status === 'PENDING') {
      setModalState({
        isOpen: true,
        id,
        status,
        title: status === 'REJECTED' ? 'Reject Leave Request' : 'Request Clarification',
        message: status === 'REJECTED' ? 'Enter rejection reason:' : 'Enter request for clarification:'
      });
    } else {
      updateStatusMutation.mutate({ id, status, comment: '' });
    }
  };

  const handleModalConfirm = (reason?: string) => {
    updateStatusMutation.mutate({ id: modalState.id, status: modalState.status, comment: reason });
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  const filteredData = (data || []).filter((row: any) => {
    let matchesSearch = false;
    let matchesMonth = true;

    if (activeTab === 'BALANCES') {
      matchesSearch = row.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.empCode?.toLowerCase().includes(searchTerm.toLowerCase());
    } else {
      matchesSearch = row.employee?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.employee?.lastName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.employee?.empCode.toLowerCase().includes(searchTerm.toLowerCase());
      matchesMonth = selectedMonth === 'ALL' || format(new Date(row.startDate), 'yyyy-MM') === selectedMonth;
    }

    return matchesSearch && matchesMonth;
  });

  const columns = [
    { 
      header: 'Employee', 
      accessor: (row: any) => (
        <div>
          <div className="font-medium text-foreground">{row.employee?.firstName} {row.employee?.lastName}</div>
          <div className="text-xs text-muted-foreground">{row.employee?.empCode} | {row.employee?.department}</div>
        </div>
      )
    },
    { 
      header: 'Leave Type', 
      accessor: (row: any) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
          row.leaveType === 'SICK' ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20' : 
          row.leaveType === 'ANNUAL' ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20' : 
          row.leaveType === 'MATERNITY' ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20' :
          row.leaveType === 'UNPAID' ? 'bg-muted text-muted-foreground border-border' :
          'bg-[#F7931E]/12 text-[#C26D08] dark:text-[#F7931E] border-[#F7931E]/25'
        }`}>
          {row.leaveType}
        </span>
      )
    },
    { 
      header: 'Duration', 
      accessor: (row: any) => (
        <div>
          <div className="text-sm font-medium">{format(new Date(row.startDate), 'dd MMM yyyy')} <span className="text-muted-foreground mx-1">to</span> {format(new Date(row.endDate), 'dd MMM yyyy')}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{row.daysRequested} Days</div>
        </div>
      )
    },
    { header: 'Reason', accessor: 'reason' },
    { 
      header: 'Actions', 
      accessor: (row: any) => {
        if (activeTab === 'BALANCES') return null;

        return (
          <div className="flex items-center space-x-2">
            {activeTab === 'PENDING' && (
              <>
                <button 
                  onClick={() => handleAction(row.id, 'APPROVED')}
                  disabled={updateStatusMutation.isPending}
                  className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors" 
                  title="Approve Request"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => handleAction(row.id, 'REJECTED')}
                  disabled={updateStatusMutation.isPending}
                  className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-md transition-colors" 
                  title="Reject Request"
                >
                  <X className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => { setEditLeave(row); setIsApplyModalOpen(true); }}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors" 
                  title="Edit Request"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </>
            )}
            <button 
              onClick={() => {
                if (confirm('Delete this leave request? This cannot be undone.')) {
                  deleteLeaveMutation.mutate(row.id);
                }
              }}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors" 
              title="Delete Request"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      }
    }
  ];

  const balanceColumns = [
    { 
      header: 'Employee', 
      accessor: (row: any) => (
        <div>
          <div className="font-medium text-foreground">{row.firstName} {row.lastName}</div>
          <div className="text-xs text-muted-foreground">{row.empCode} | {row.department}</div>
        </div>
      )
    },
    { 
      header: 'Joining Date', 
      accessor: (row: any) => format(new Date(row.joinDate), 'dd MMM yyyy')
    },
    { 
      header: 'Total Entitled', 
      accessor: (row: any) => <span className="font-medium text-blue-600">{row.totalEntitledLeaves} Days</span>
    },
    { 
      header: 'Total Approved', 
      accessor: (row: any) => <span className="font-medium text-purple-600">{row.totalApprovedLeaves} Days</span>
    },
    { 
      header: 'Used Leaves', 
      accessor: (row: any) => <span className="font-medium text-red-600">{row.usedLeaves} Days</span>
    },
    { 
      header: 'Balance', 
      accessor: (row: any) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-bold text-emerald-600 text-sm">{row.balanceLeaves} Days</span>
          {row.isManual ? (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              Manual ({row.customLeaveBalance}d)
            </span>
          ) : (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
              Auto (Tenure)
            </span>
          )}
        </div>
      )
    },
    { 
      header: 'Next Leave In', 
      accessor: (row: any) => row.daysToNextLeave !== null ? (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
          {row.daysToNextLeave} Days ({format(new Date(row.nextLeaveDay), 'dd MMM')})
        </span>
      ) : (
        <span className="text-muted-foreground text-sm">No upcoming leaves</span>
      )
    },
    {
      header: 'Action',
      accessor: (row: any) => (
        <button
          onClick={() => setSelectedBalanceEmployee(row)}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all border border-primary/20 shadow-sm"
          title="Manual Set / Adjust Leave Balance"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Set Balance</span>
        </button>
      )
    }
  ];

  const currentColumns = activeTab === 'BALANCES' ? balanceColumns : columns;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Plane className="h-6 w-6 mr-2 text-primary" />
            Leave Management
          </h1>
          <p className="text-sm text-muted-foreground">Manage and approve employee leave requests.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {activeTab !== 'BALANCES' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 bg-card border border-input rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="ALL">All Months</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          )}

          <button 
            onClick={() => setIsApplyModalOpen(true)}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm font-medium"
          >
            <CalendarClock className="h-4 w-4 mr-2" />
            Apply For Leave
          </button>
        </div>
      </div>

      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-6">
          {[
            { id: 'PENDING', name: 'Pending Approvals' },
            { id: 'APPROVED', name: 'Approved' },
            { id: 'REJECTED', name: 'Rejected' },
            { id: 'BALANCES', name: 'Staff Balances' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      <DataTable 
        data={filteredData} 
        columns={currentColumns} 
        isLoading={isLoading}
        searchPlaceholder="Search by employee name or code..."
        onSearch={setSearchTerm}
        emptyMessage={activeTab === 'BALANCES' ? 'No employee leave balances found.' : `No ${activeTab.toLowerCase()} leave requests found.`}
      />

      <LeaveRequestModal 
        isOpen={isApplyModalOpen} 
        onClose={() => { setIsApplyModalOpen(false); setEditLeave(null); }} 
        onSuccess={() => { queryClient.invalidateQueries({ queryKey: ['leaves'] }); queryClient.invalidateQueries({ queryKey: ['payroll'] }); if (activeTab !== 'PENDING' && activeTab !== 'BALANCES') setActiveTab('PENDING'); setEditLeave(null); }}
        initialData={editLeave}
        dailyWage={200}
      />

      <ActionModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleModalConfirm}
        title={modalState.title}
        message={modalState.message}
        type="prompt"
        confirmText={modalState.status === 'REJECTED' ? 'Reject' : 'Submit'}
        isDanger={modalState.status === 'REJECTED'}
      />

      <SetLeaveBalanceModal
        isOpen={!!selectedBalanceEmployee}
        onClose={() => setSelectedBalanceEmployee(null)}
        employee={selectedBalanceEmployee}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['leaves'] });
        }}
      />
    </div>
  );
}
