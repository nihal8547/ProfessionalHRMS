import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Download, RefreshCw, Filter, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

interface LeaveRecord {
  id: string;
  empCode: string;
  employeeName: string;
  department: string;
  designation: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  daysRequested: number;
  status: string;
  reason: string;
}

export default function LeaveReport() {
  const [department, setDepartment] = useState('ALL');
  const [leaveType, setLeaveType] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-leaves', department, leaveType, status, startDate, endDate],
    queryFn: async () => {
      const res = await api.get('/reports/leaves', {
        params: { department, leaveType, status, startDate, endDate }
      });
      return res.data.data;
    }
  });

  const summary = response?.summary || {
    totalRequests: 0,
    totalDaysRequested: 0,
    approvedDays: 0,
    leaveTypeCounts: {},
    leaveTypeDays: {},
  };
  const records: LeaveRecord[] = response?.records || [];

  const filteredRecords = records.filter(rec => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      rec.empCode.toLowerCase().includes(term) ||
      rec.employeeName.toLowerCase().includes(term) ||
      rec.department.toLowerCase().includes(term) ||
      rec.leaveType.toLowerCase().includes(term) ||
      rec.reason.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    const exportData = filteredRecords.map(rec => ({
      'Employee Code': rec.empCode,
      'Employee Name': rec.employeeName,
      'Department': rec.department,
      'Designation': rec.designation,
      'Leave Type': rec.leaveType,
      'Start Date': rec.startDate ? new Date(rec.startDate).toLocaleDateString() : 'N/A',
      'End Date': rec.endDate ? new Date(rec.endDate).toLocaleDateString() : 'N/A',
      'Days Requested': rec.daysRequested,
      'Status': rec.status,
      'Reason': rec.reason,
    }));
    exportToExcel(exportData, 'Leave_Report', 'Leaves');
  };

  return (
    <div className="space-y-6">
      {/* Top Reports Navigation Tabs */}
      <ReportsNavTabs currentTitle="Leaves & Vacations" showBackToHub={true} />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl text-primary">
              <CalendarDays className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Leave & Vacation Report</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Track employee leaves, vacations, sick leaves, and approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-foreground bg-muted/60 hover:bg-muted rounded-xl transition-colors border border-border"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            onClick={handleExport}
            disabled={filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-sm transition-all"
          >
            <Download className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Leave Requests</span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg"><CalendarDays className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-foreground mt-2">{summary.totalRequests}</div>
          <div className="text-xs text-muted-foreground mt-1">Total requests recorded</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Days Requested</span>
            <span className="p-2 bg-purple-500/10 text-purple-600 rounded-lg"><Clock className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-purple-600 mt-2">{summary.totalDaysRequested}</div>
          <div className="text-xs text-muted-foreground mt-1">Calendar days off requested</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Approved Leave Days</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg"><CheckCircle2 className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{summary.approvedDays}</div>
          <div className="text-xs text-muted-foreground mt-1">Authorized leave days</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Annual Leave Share</span>
            <span className="p-2 bg-amber-500/10 text-amber-600 rounded-lg"><AlertCircle className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-amber-600 mt-2">
            {summary.leaveTypeDays['ANNUAL'] || 0} Days
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {summary.leaveTypeCounts['ANNUAL'] || 0} Annual leave requests
          </div>
        </div>
      </div>

      {/* Leave Type Breakdown Cards */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-foreground mb-4">Leave Types Distribution</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {['ANNUAL', 'SICK', 'MATERNITY', 'HAJJ', 'UNPAID', 'ABSENCE'].map((type) => {
            const count = summary.leaveTypeCounts[type] || 0;
            const days = summary.leaveTypeDays[type] || 0;
            return (
              <div key={type} className="p-3.5 bg-muted/40 rounded-xl border border-border">
                <div className="text-xs font-semibold text-muted-foreground">{type}</div>
                <div className="text-lg font-bold text-foreground mt-1">{days} <span className="text-xs font-normal text-muted-foreground">days</span></div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{count} requests</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Toolbar & Data Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Filter className="h-4 w-4" /> Filters:
            </div>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="ALL">All Leave Types</option>
              <option value="ANNUAL">Annual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="MATERNITY">Maternity</option>
              <option value="HAJJ">Hajj</option>
              <option value="UNPAID">Unpaid</option>
              <option value="ABSENCE">Absence</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs bg-background border border-border rounded-xl px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <span className="text-muted-foreground">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs bg-background border border-border rounded-xl px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search employee, dept, reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-64 text-xs bg-background border border-border rounded-xl px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-xs text-left whitespace-nowrap min-w-[800px]">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-semibold border-b border-border">
              <tr>
                <th className="px-5 py-3.5">Emp Code</th>
                <th className="px-5 py-3.5">Employee Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Leave Type</th>
                <th className="px-5 py-3.5">Start Date</th>
                <th className="px-5 py-3.5">End Date</th>
                <th className="px-5 py-3.5 text-center">Days</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    <div className="flex justify-center items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Loading Leave Records...
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    No matching leave requests found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((l) => (
                  <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-foreground">{l.empCode}</td>
                    <td className="px-5 py-3.5 font-medium text-foreground">{l.employeeName}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{l.department}</td>
                    <td className="px-5 py-3.5 font-semibold text-primary">{l.leaveType}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {l.startDate ? new Date(l.startDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {l.endDate ? new Date(l.endDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-center font-bold text-foreground">{l.daysRequested}</td>
                    <td className="px-5 py-3.5 text-muted-foreground max-w-xs truncate">{l.reason}</td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge
                        tone={
                          l.status === 'APPROVED'
                            ? 'emerald'
                            : l.status === 'PENDING'
                            ? 'amber'
                            : l.status === 'REJECTED'
                            ? 'rose'
                            : 'slate'
                        }
                      >
                        {l.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-muted/20 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Showing {filteredRecords.length} leave records</span>
        </div>
      </div>
    </div>
  );
}
