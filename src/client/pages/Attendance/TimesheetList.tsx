import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Search, Filter, Download, Calendar, Users, AlertTriangle, CheckCircle2, Moon } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { StatusCard } from '@/components/ui/StatusCard';
import { Badge } from '@/components/ui/Badge';

export default function TimesheetList() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRamadanActive, setIsRamadanActive] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['timesheets', selectedDate, isRamadanActive, departmentFilter, searchTerm],
    queryFn: async () => {
      const res = await api.get('/attendance/daily', {
        params: {
          date: selectedDate,
          isRamadan: isRamadanActive,
          department: departmentFilter !== 'ALL' ? departmentFilter : undefined,
          search: searchTerm || undefined
        }
      });
      return res.data.data;
    }
  });

  const records = data?.records || [];

  // Summary Metrics directly from backend
  const metrics = data?.metrics ? {
    total: data.metrics.totalScheduled || records.length,
    present: data.metrics.presentCount || 0,
    late: data.metrics.late || 0,
    absent: data.metrics.absent || 0,
    totalOt: data.metrics.overtimeHours || 0
  } : { total: records.length, present: 0, late: 0, absent: 0, totalOt: 0 };

  // Unique Departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r: any) => {
      if (r.employee?.department) set.add(r.employee.department);
    });
    return Array.from(set);
  }, [records]);

  // Filtered Records
  const filteredRecords = useMemo(() => {
    return records.filter((r: any) => {
      const emp = r.employee || {};
      const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
      const code = (emp.empCode || '').toLowerCase();
      const term = searchTerm.toLowerCase();

      const matchesSearch = fullName.includes(term) || code.includes(term);
      const matchesDept = departmentFilter === 'ALL' || emp.department === departmentFilter;

      let matchesStatus = true;
      if (statusFilter === 'PRESENT') matchesStatus = !!r.checkIn;
      else if (statusFilter === 'ABSENT') matchesStatus = !r.checkIn;
      else if (statusFilter === 'OVERTIME') matchesStatus = Number(r.overtimeHours) > 0;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [records, searchTerm, departmentFilter, statusFilter]);

  const handleExport = () => {
    const exportData = filteredRecords.map((r: any) => ({
      'Emp Code': r.employee?.empCode || '',
      'Employee Name': `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`,
      'Department': r.employee?.department || 'General',
      'Shift': r.shift?.name || 'Standard 8h',
      'Check In': r.checkIn ? format(new Date(r.checkIn), 'HH:mm:ss') : '--',
      'Check Out': r.checkOut ? format(new Date(r.checkOut), 'HH:mm:ss') : '--',
      'Regular Hours': r.regularHours || r.totalHours || '0.00',
      'Overtime Hours': r.overtimeHours || '0.00',
      'Status': r.status || (r.checkIn ? 'PRESENT' : 'ABSENT')
    }));

    exportToExcel(exportData, `Timesheets_${selectedDate}`);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Clock className="mr-2 h-6 w-6 text-primary" />
            Timesheet Records
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and monitor daily biometric punches, shift assignments, and overtime
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative">
            <Calendar className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-9 pr-3 py-2 border border-input rounded-lg text-sm bg-background"
            />
          </div>

          <button
            onClick={() => setIsRamadanActive(!isRamadanActive)}
            className={`flex items-center px-3 py-2 rounded-lg text-sm border transition-colors ${
              isRamadanActive
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200'
                : 'bg-background hover:bg-muted text-muted-foreground'
            }`}
          >
            <Moon className="h-4 w-4 mr-1.5" />
            Ramadan Mode (36h)
          </button>

          <button
            onClick={handleExport}
            disabled={filteredRecords.length === 0}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatusCard
          title="Total Staff Scheduled"
          value={metrics.total.toString()}
          icon={Users}
          variant="primary"
        />
        <StatusCard
          title="Present Today"
          value={metrics.present.toString()}
          icon={CheckCircle2}
          variant="success"
        />
        <StatusCard
          title="Late Arrivals"
          value={metrics.late.toString()}
          icon={AlertTriangle}
          variant="warning"
        />
        <StatusCard
          title="Total Overtime Hours"
          value={`${metrics.totalOt.toFixed(1)} hrs`}
          icon={Clock}
          variant="purple"
        />
      </div>

      {/* Filters Toolbar */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-col md:flex-row gap-4 justify-between items-center shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name or employee code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-input rounded-lg text-sm bg-background placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 border border-input rounded-lg text-sm bg-background"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-input rounded-lg text-sm bg-background"
          >
            <option value="ALL">All Attendance Status</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent / No Punch</option>
            <option value="OVERTIME">With Overtime</option>
          </select>
        </div>
      </div>

      {/* Timesheets Data Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-primary/50" />
              Loading daily timesheet records...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No timesheet records found for {selectedDate}.
            </div>
          ) : (
            filteredRecords.map((rec: any, idx: number) => {
              const checkInTime = rec.checkIn ? format(new Date(rec.checkIn), 'hh:mm a') : '--';
              const checkOutTime = rec.checkOut ? format(new Date(rec.checkOut), 'hh:mm a') : '--';
              const isPresent = !!rec.checkIn;
              const otHours = Number(rec.overtimeHours) || 0;

              return (
                <div key={rec.id || idx} className="p-3.5 space-y-2 bg-card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                        {(rec.employee?.firstName?.[0] || 'E') + (rec.employee?.lastName?.[0] || '')}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-foreground">
                          {rec.employee?.firstName} {rec.employee?.lastName}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {rec.employee?.empCode} • {rec.employee?.department || 'General'}
                        </div>
                      </div>
                    </div>
                    {isPresent ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        Present
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                        Absent
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 p-2 rounded-lg bg-muted/40 text-center text-[10px]">
                    <div>
                      <span className="text-muted-foreground uppercase text-[9px]">Check-In</span>
                      <p className="font-mono font-semibold text-foreground mt-0.5">{checkInTime}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground uppercase text-[9px]">Check-Out</span>
                      <p className="font-mono font-semibold text-foreground mt-0.5">{checkOutTime}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground uppercase text-[9px]">Hours</span>
                      <p className="font-bold text-foreground mt-0.5">{rec.totalHours ? `${rec.totalHours}h` : '--'}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground uppercase text-[9px]">Overtime</span>
                      <p className="font-bold text-amber-600 mt-0.5 font-mono">{otHours > 0 ? `+${otHours}h` : '0h'}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[800px]">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Shift
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Check-In
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Check-Out
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Work Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Overtime
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground">
                    <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-primary/50" />
                    Loading daily timesheet records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground">
                    No timesheet records found matching criteria for {selectedDate}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec: any, idx: number) => {
                  const checkInTime = rec.checkIn ? format(new Date(rec.checkIn), 'hh:mm a') : '--';
                  const checkOutTime = rec.checkOut ? format(new Date(rec.checkOut), 'hh:mm a') : '--';
                  const isPresent = !!rec.checkIn;
                  const otHours = Number(rec.overtimeHours) || 0;

                  return (
                    <tr key={rec.id || idx} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs mr-3">
                            {(rec.employee?.firstName?.[0] || 'E') + (rec.employee?.lastName?.[0] || '')}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {rec.employee?.firstName} {rec.employee?.lastName}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              {rec.employee?.empCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                        {rec.employee?.department || 'General'}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                        {rec.shift?.name || 'Standard Day'}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-foreground">
                        {checkInTime}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-foreground">
                        {checkOutTime}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                        {rec.totalHours ? `${rec.totalHours} hrs` : '--'}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {otHours > 0 ? (
                          <span className="text-amber-600 font-semibold font-mono">+{otHours} hrs</span>
                        ) : (
                          <span className="text-muted-foreground font-mono">0.0</span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {isPresent ? (
                          <Badge tone="emerald">Present</Badge>
                        ) : (
                          <Badge tone="rose">Absent</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
