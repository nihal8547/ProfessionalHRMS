import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, UserCheck, UserMinus, UserX, Download, RefreshCw, Filter, PieChart, Building2 } from 'lucide-react';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

interface HeadcountRecord {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  department: string;
  designation: string;
  nationality: string;
  joinDate: string;
  status: string;
}

export default function HeadCountReport() {
  const [department, setDepartment] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-headcount', department, status],
    queryFn: async () => {
      const res = await api.get('/reports/headcount', {
        params: { department, status }
      });
      return res.data.data;
    }
  });

  const summary = response?.summary || { total: 0, active: 0, onLeave: 0, terminated: 0, resigned: 0 };
  const records: HeadcountRecord[] = response?.records || [];
  const departmentDistribution = response?.departmentDistribution || {};
  const nationalityDistribution = response?.nationalityDistribution || {};

  const filteredRecords = records.filter(rec => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      rec.empCode.toLowerCase().includes(term) ||
      rec.firstName.toLowerCase().includes(term) ||
      rec.lastName.toLowerCase().includes(term) ||
      rec.department.toLowerCase().includes(term) ||
      rec.designation.toLowerCase().includes(term) ||
      rec.nationality.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    const exportData = filteredRecords.map(rec => ({
      'Employee Code': rec.empCode,
      'First Name': rec.firstName,
      'Last Name': rec.lastName,
      'Department': rec.department,
      'Designation': rec.designation,
      'Nationality': rec.nationality,
      'Join Date': rec.joinDate ? new Date(rec.joinDate).toLocaleDateString() : 'N/A',
      'Status': rec.status,
    }));
    exportToExcel(exportData, 'HeadCount_Report', 'Headcount');
  };

  return (
    <div className="space-y-6">
      {/* Top Reports Navigation Tabs */}
      <ReportsNavTabs currentTitle="Head Count Report" showBackToHub={true} />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl text-primary">
              <Users className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Head Count Report</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Workforce distribution by department, designation, and employment status.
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
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Headcount</span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg"><Users className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-foreground mt-2">{summary.total}</div>
          <div className="text-xs text-muted-foreground mt-1">All registered staff</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active Employees</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg"><UserCheck className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{summary.active}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {summary.total > 0 ? Math.round((summary.active / summary.total) * 100) : 0}% of total
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">On Leave</span>
            <span className="p-2 bg-amber-500/10 text-amber-600 rounded-lg"><UserMinus className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-amber-600 mt-2">{summary.onLeave}</div>
          <div className="text-xs text-muted-foreground mt-1">Currently on vacation/sick</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Resigned</span>
            <span className="p-2 bg-purple-500/10 text-purple-600 rounded-lg"><UserMinus className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-purple-600 mt-2">{summary.resigned}</div>
          <div className="text-xs text-muted-foreground mt-1">Completed clearance</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Terminated</span>
            <span className="p-2 bg-rose-500/10 text-rose-600 rounded-lg"><UserX className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-rose-600 mt-2">{summary.terminated}</div>
          <div className="text-xs text-muted-foreground mt-1">Exited employees</div>
        </div>
      </div>

      {/* Analytics Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Distribution */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Department Headcount</h2>
          </div>
          <div className="space-y-3.5">
            {Object.entries(departmentDistribution).length === 0 ? (
              <p className="text-sm text-muted-foreground">No department data available.</p>
            ) : (
              Object.entries(departmentDistribution).map(([dept, data]: [string, any]) => {
                const pct = summary.total > 0 ? Math.round((data.total / summary.total) * 100) : 0;
                return (
                  <div key={dept} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-foreground">{dept}</span>
                      <span className="text-muted-foreground">{data.total} employees ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Nationality Diversity */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Nationality Distribution</h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {Object.entries(nationalityDistribution).length === 0 ? (
              <p className="text-sm text-muted-foreground">No nationality data available.</p>
            ) : (
              Object.entries(nationalityDistribution).map(([nat, count]: [string, any]) => (
                <div
                  key={nat}
                  className="flex items-center gap-2 px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs font-medium text-foreground"
                >
                  <span className="font-semibold">{nat}:</span>
                  <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full font-bold">
                    {count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Data Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Filter className="h-4 w-4" /> Filters:
            </div>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {Object.keys(departmentDistribution).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="RESIGNED">Resigned</option>
              <option value="TERMINATED">Terminated</option>
            </select>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search by name, code, dept..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-64 text-xs bg-background border border-border rounded-xl px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-xs text-left whitespace-nowrap min-w-[750px]">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-semibold border-b border-border">
              <tr>
                <th className="px-5 py-3.5">Emp Code</th>
                <th className="px-5 py-3.5">Employee Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Designation</th>
                <th className="px-5 py-3.5">Nationality</th>
                <th className="px-5 py-3.5">Join Date</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground">
                    <div className="flex justify-center items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Loading Headcount Records...
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground">
                    No matching employee records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((emp) => (
                  <tr key={emp.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-foreground">{emp.empCode}</td>
                    <td className="px-5 py-3.5 font-medium text-foreground">
                      {emp.firstName} {emp.lastName}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{emp.department}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{emp.designation}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{emp.nationality}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {emp.joinDate ? new Date(emp.joinDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge
                        tone={
                          emp.status === 'ACTIVE'
                            ? 'emerald'
                            : emp.status === 'ON_LEAVE'
                            ? 'amber'
                            : emp.status === 'RESIGNED'
                            ? 'purple'
                            : 'rose'
                        }
                      >
                        {emp.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-muted/20 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Showing {filteredRecords.length} records</span>
        </div>
      </div>
    </div>
  );
}
