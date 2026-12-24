import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Download, RefreshCw, Filter, ShieldAlert, CreditCard, Building2 } from 'lucide-react';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

interface MasterEmployeeRecord {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  qidNumber: string;
  passportNumber: string;
  nationality: string;
  department: string;
  designation: string;
  joinDate: string;
  status: string;
  phone: string;
  basicSalary: number;
  totalAllowances: number;
  grossSalary: number;
  bankName: string;
  bankIban: string;
  qidExpiryDate: string | null;
  passportExpiryDate: string | null;
  isQidExpiringSoon: boolean;
}

export default function EmployeeReport() {
  const [department, setDepartment] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [nationality, setNationality] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-employees', department, status, nationality, searchTerm],
    queryFn: async () => {
      const res = await api.get('/reports/employees', {
        params: { department, status, nationality, search: searchTerm }
      });
      return res.data.data;
    }
  });

  const summary = response?.summary || {
    totalRecords: 0,
    activeCount: 0,
    expiringQidCount: 0,
    activeBankCount: 0,
  };
  const records: MasterEmployeeRecord[] = response?.records || [];

  const handleExport = () => {
    const exportData = records.map(rec => ({
      'Employee Code': rec.empCode,
      'Full Name': rec.fullName,
      'QID Number': rec.qidNumber,
      'Passport Number': rec.passportNumber,
      'Nationality': rec.nationality,
      'Department': rec.department,
      'Designation': rec.designation,
      'Join Date': rec.joinDate ? new Date(rec.joinDate).toLocaleDateString() : 'N/A',
      'Basic Salary (QAR)': rec.basicSalary.toFixed(2),
      'Total Allowances (QAR)': rec.totalAllowances.toFixed(2),
      'Gross Salary (QAR)': rec.grossSalary.toFixed(2),
      'Bank Name': rec.bankName,
      'Bank IBAN': rec.bankIban,
      'QID Expiry Date': rec.qidExpiryDate ? new Date(rec.qidExpiryDate).toLocaleDateString() : 'N/A',
      'Passport Expiry Date': rec.passportExpiryDate ? new Date(rec.passportExpiryDate).toLocaleDateString() : 'N/A',
      'Status': rec.status,
    }));
    exportToExcel(exportData, 'Employee_Master_Report', 'Employees');
  };

  return (
    <div className="space-y-6">
      {/* Top Reports Navigation Tabs */}
      <ReportsNavTabs currentTitle="Employee Directory" showBackToHub={true} />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl text-primary">
              <Users className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Employee Master Report</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Complete employee census with legal credentials, compensation, and compliance records.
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
            disabled={records.length === 0}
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
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Headcount</span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg"><Users className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-foreground mt-2">{summary.totalRecords}</div>
          <div className="text-xs text-muted-foreground mt-1">Total roster records</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active Employees</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg"><Users className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{summary.activeCount}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {summary.totalRecords > 0 ? Math.round((summary.activeCount / summary.totalRecords) * 100) : 0}% active workforce
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Expiring QIDs (30d)</span>
            <span className="p-2 bg-rose-500/10 text-rose-600 rounded-lg"><ShieldAlert className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-rose-600 mt-2">{summary.expiringQidCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Urgent renewals required</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Verified IBANs</span>
            <span className="p-2 bg-purple-500/10 text-purple-600 rounded-lg"><CreditCard className="h-4 w-4" /></span>
          </div>
          <div className="text-3xl font-bold text-purple-600 mt-2">{summary.activeBankCount}</div>
          <div className="text-xs text-muted-foreground mt-1">WPS compliant profiles</div>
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
              placeholder="Search by code, name, QID, passport..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-72 text-xs bg-background border border-border rounded-xl px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-xs text-left whitespace-nowrap min-w-[800px]">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-semibold border-b border-border">
              <tr>
                <th className="px-5 py-3.5">Emp Code</th>
                <th className="px-5 py-3.5">Full Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Designation</th>
                <th className="px-5 py-3.5">QID Number</th>
                <th className="px-5 py-3.5">QID Expiry</th>
                <th className="px-5 py-3.5 text-right">Basic (QAR)</th>
                <th className="px-5 py-3.5 text-right">Gross (QAR)</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    <div className="flex justify-center items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Loading Employee Master Records...
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    No matching employee records found.
                  </td>
                </tr>
              ) : (
                records.map((emp) => (
                  <tr key={emp.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-foreground">{emp.empCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-foreground">{emp.fullName}</div>
                      <div className="text-[11px] text-muted-foreground">{emp.nationality}</div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{emp.department}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{emp.designation}</td>
                    <td className="px-5 py-3.5 font-mono text-foreground">{emp.qidNumber}</td>
                    <td className="px-5 py-3.5">
                      <span className={emp.isQidExpiringSoon ? 'text-rose-600 font-semibold flex items-center gap-1' : 'text-muted-foreground'}>
                        {emp.qidExpiryDate ? new Date(emp.qidExpiryDate).toLocaleDateString() : 'N/A'}
                        {emp.isQidExpiringSoon && <ShieldAlert className="h-3.5 w-3.5 inline text-rose-600" />}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-foreground">
                      {emp.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-foreground">
                      {emp.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
          <span>Showing {records.length} employee master records</span>
        </div>
      </div>
    </div>
  );
}
