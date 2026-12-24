import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, CheckCircle, AlertTriangle, XCircle, Download, RefreshCw, Filter, Flame } from 'lucide-react';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

interface AttendanceRecord {
  id: string;
  date: string;
  empCode: string;
  employeeName: string;
  department: string;
  checkIn: string | null;
  checkOut: string | null;
  regularHours: number;
  overtimeHours: number;
  isRamadan: boolean;
  isHoliday: boolean;
  status: 'PRESENT' | 'LATE' | 'ABSENT';
}

export default function AttendanceReport() {
  const [department, setDepartment] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-attendance', department, startDate, endDate],
    queryFn: async () => {
      const res = await api.get('/reports/attendance', {
        params: { department, startDate, endDate }
      });
      return res.data.data;
    }
  });

  const summary = response?.summary || {
    totalRecords: 0,
    presentCount: 0,
    lateCount: 0,
    absentCount: 0,
    totalRegularHours: 0,
    totalOvertimeHours: 0,
  };
  const records: AttendanceRecord[] = response?.records || [];

  const filteredRecords = records.filter(rec => {
    if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      rec.empCode.toLowerCase().includes(term) ||
      rec.employeeName.toLowerCase().includes(term) ||
      rec.department.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    const exportData = filteredRecords.map(rec => ({
      'Date': rec.date ? new Date(rec.date).toLocaleDateString() : 'N/A',
      'Employee Code': rec.empCode,
      'Employee Name': rec.employeeName,
      'Department': rec.department,
      'Check In': rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A',
      'Check Out': rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A',
      'Regular Hours': rec.regularHours,
      'Overtime Hours': rec.overtimeHours,
      'Status': rec.status,
      'Ramadan Shift': rec.isRamadan ? 'Yes' : 'No',
    }));
    exportToExcel(exportData, 'Attendance_Report', 'Attendance');
  };

  return (
    <div className="space-y-6">
      {/* Top Reports Navigation Tabs */}
      <ReportsNavTabs currentTitle="Attendance & Shifts" showBackToHub={true} />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl text-primary">
              <Clock className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Attendance & Timesheet Report</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Biometric punches, check-in times, regular duty hours, and overtime records.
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Recorded</span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg"><Clock className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-foreground mt-2">{summary.totalRecords}</div>
          <div className="text-xs text-muted-foreground mt-1">Punches & logs</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Present</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg"><CheckCircle className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{summary.presentCount}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {summary.totalRecords > 0 ? Math.round((summary.presentCount / summary.totalRecords) * 100) : 0}% attendance
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Late Arrivals</span>
            <span className="p-2 bg-amber-500/10 text-amber-600 rounded-lg"><AlertTriangle className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-amber-600 mt-2">{summary.lateCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Punched after grace time</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Regular Hours</span>
            <span className="p-2 bg-indigo-500/10 text-indigo-600 rounded-lg"><Clock className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-indigo-600 mt-2">{summary.totalRegularHours}h</div>
          <div className="text-xs text-muted-foreground mt-1">Standard shift duty</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Overtime Hours</span>
            <span className="p-2 bg-purple-500/10 text-purple-600 rounded-lg"><Flame className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-purple-600 mt-2">{summary.totalOvertimeHours}h</div>
          <div className="text-xs text-muted-foreground mt-1">Logged OT hours</div>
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
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="ABSENT">Absent</option>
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
              placeholder="Search employee, dept..."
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
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Emp Code</th>
                <th className="px-5 py-3.5">Employee Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Check In</th>
                <th className="px-5 py-3.5">Check Out</th>
                <th className="px-5 py-3.5 text-center">Regular Hrs</th>
                <th className="px-5 py-3.5 text-center">OT Hrs</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    <div className="flex justify-center items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Loading Attendance Records...
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    No matching attendance logs found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((att) => (
                  <tr key={att.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5 text-muted-foreground font-medium">
                      {att.date ? new Date(att.date).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-foreground">{att.empCode}</td>
                    <td className="px-5 py-3.5 font-medium text-foreground">{att.employeeName}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{att.department}</td>
                    <td className="px-5 py-3.5 text-foreground font-medium">
                      {att.checkIn
                        ? new Date(att.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-foreground font-medium">
                      {att.checkOut
                        ? new Date(att.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-center font-semibold text-foreground">
                      {att.regularHours}h
                    </td>
                    <td className="px-5 py-3.5 text-center font-semibold text-purple-600">
                      {att.overtimeHours > 0 ? `+${att.overtimeHours}h` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge
                        tone={
                          att.status === 'PRESENT'
                            ? 'emerald'
                            : att.status === 'LATE'
                            ? 'amber'
                            : 'rose'
                        }
                      >
                        {att.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-muted/20 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Showing {filteredRecords.length} attendance records</span>
        </div>
      </div>
    </div>
  );
}
