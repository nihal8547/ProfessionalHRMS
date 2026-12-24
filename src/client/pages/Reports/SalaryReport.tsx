import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Banknote, Download, RefreshCw, Filter, CheckCircle2, AlertCircle, Building, DollarSign } from 'lucide-react';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

interface SalaryRecord {
  id: string;
  empCode: string;
  employeeName: string;
  department: string;
  designation: string;
  bankName: string;
  bankIban: string;
  hasValidIban: boolean;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  overtimePay: number;
  deductions: number;
  netSalary: number;
}

export default function SalaryReport() {
  const currentDate = new Date();
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [year, setYear] = useState(currentDate.getFullYear());
  const [department, setDepartment] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-salary', month, year, department],
    queryFn: async () => {
      const res = await api.get('/reports/salary', {
        params: { month, year, department }
      });
      return res.data.data;
    }
  });

  const batchInfo = response?.batchInfo || {};
  const summary = response?.summary || {
    totalEmployees: 0,
    totalBasic: 0,
    totalHousing: 0,
    totalTransport: 0,
    totalOther: 0,
    totalAllowances: 0,
    totalOvertimePay: 0,
    totalDeductions: 0,
    totalNetSalary: 0,
    validIbanCount: 0,
    wpsComplianceRate: 0,
  };
  const records: SalaryRecord[] = response?.records || [];

  const filteredRecords = records.filter(rec => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      rec.empCode.toLowerCase().includes(term) ||
      rec.employeeName.toLowerCase().includes(term) ||
      rec.department.toLowerCase().includes(term) ||
      rec.bankName.toLowerCase().includes(term) ||
      rec.bankIban.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    const exportData = filteredRecords.map(rec => ({
      'Employee Code': rec.empCode,
      'Employee Name': rec.employeeName,
      'Department': rec.department,
      'Designation': rec.designation,
      'Bank Name': rec.bankName,
      'IBAN': rec.bankIban,
      'Basic Salary (QAR)': rec.basicSalary.toFixed(2),
      'Housing Allowance (QAR)': rec.housingAllowance.toFixed(2),
      'Transport Allowance (QAR)': rec.transportAllowance.toFixed(2),
      'Other Allowances (QAR)': rec.otherAllowances.toFixed(2),
      'Overtime Pay (QAR)': rec.overtimePay.toFixed(2),
      'Deductions (QAR)': rec.deductions.toFixed(2),
      'Net Salary (QAR)': rec.netSalary.toFixed(2),
      'WPS Ready': rec.hasValidIban ? 'Yes' : 'No',
    }));
    exportToExcel(exportData, `Salary_Report_${month}_${year}`, 'Salary');
  };

  const months = [
    { num: 1, name: 'January' }, { num: 2, name: 'February' }, { num: 3, name: 'March' },
    { num: 4, name: 'April' }, { num: 5, name: 'May' }, { num: 6, name: 'June' },
    { num: 7, name: 'July' }, { num: 8, name: 'August' }, { num: 9, name: 'September' },
    { num: 10, name: 'October' }, { num: 11, name: 'November' }, { num: 12, name: 'December' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Reports Navigation Tabs */}
      <ReportsNavTabs currentTitle="Salary & Payroll" showBackToHub={true} />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl text-primary">
              <Banknote className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Salary & Payroll Report</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Compensation analysis, WPS salary registers, allowances, and bank transfers.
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
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Net Payroll</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg"><Banknote className="h-4 w-4" /></span>
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            QAR {summary.totalNetSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">{summary.totalEmployees} employees listed</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Basic Pay</span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg"><DollarSign className="h-4 w-4" /></span>
          </div>
          <div className="text-2xl font-bold text-foreground mt-2">
            QAR {summary.totalBasic.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Core contract basic pay</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Allowances</span>
            <span className="p-2 bg-purple-500/10 text-purple-600 rounded-lg"><Building className="h-4 w-4" /></span>
          </div>
          <div className="text-2xl font-bold text-purple-600 mt-2">
            QAR {summary.totalAllowances.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Housing, Transport & Other</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Overtime Pay</span>
            <span className="p-2 bg-indigo-500/10 text-indigo-600 rounded-lg"><DollarSign className="h-4 w-4" /></span>
          </div>
          <div className="text-2xl font-bold text-indigo-600 mt-2">
            QAR {summary.totalOvertimePay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Extra duty compensation</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">WPS IBAN Compliance</span>
            <span className="p-2 bg-amber-500/10 text-amber-600 rounded-lg"><CheckCircle2 className="h-4 w-4" /></span>
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2">{summary.wpsComplianceRate}%</div>
          <div className="text-xs text-muted-foreground mt-1">
            {summary.validIbanCount} of {summary.totalEmployees} valid IBANs
          </div>
        </div>
      </div>

      {/* Batch Status Alert Banner */}
      <div className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <Badge tone={batchInfo.id ? 'emerald' : 'sky'}>
            {batchInfo.status || 'ESTIMATED'}
          </Badge>
          <span className="text-xs font-medium text-foreground">
            Report Period: {months.find(m => m.num === month)?.name} {year}
          </span>
          {batchInfo.sifFileName && (
            <span className="text-xs text-muted-foreground">
              (SIF: {batchInfo.sifFileName})
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          Calculated according to Qatar Labor Law WPS specifications.
        </div>
      </div>

      {/* Filter Toolbar & Data Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Filter className="h-4 w-4" /> Period:
            </div>

            <select
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value, 10))}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {months.map(m => (
                <option key={m.num} value={m.num}>{m.name}</option>
              ))}
            </select>

            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10))}
              className="text-xs bg-background border border-border rounded-xl px-3 py-2 font-medium focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {[currentDate.getFullYear() - 1, currentDate.getFullYear(), currentDate.getFullYear() + 1].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search employee, dept, bank..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-64 text-xs bg-background border border-border rounded-xl px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-xs text-left whitespace-nowrap min-w-[850px]">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-semibold border-b border-border">
              <tr>
                <th className="px-5 py-3.5">Emp Code</th>
                <th className="px-5 py-3.5">Employee Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Bank / IBAN</th>
                <th className="px-5 py-3.5 text-right">Basic (QAR)</th>
                <th className="px-5 py-3.5 text-right">Allowances</th>
                <th className="px-5 py-3.5 text-right">Overtime</th>
                <th className="px-5 py-3.5 text-right">Deductions</th>
                <th className="px-5 py-3.5 text-right">Net Pay (QAR)</th>
                <th className="px-5 py-3.5 text-center">WPS Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-muted-foreground">
                    <div className="flex justify-center items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Loading Salary Records...
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-muted-foreground">
                    No matching salary records found for this period.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-foreground">{item.empCode}</td>
                    <td className="px-5 py-3.5 font-medium text-foreground">{item.employeeName}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{item.department}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <div className="font-medium text-foreground">{item.bankName}</div>
                      <div className="text-[11px] font-mono text-muted-foreground">{item.bankIban}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground">
                      {item.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5 text-right text-muted-foreground">
                      {(item.housingAllowance + item.transportAllowance + item.otherAllowances).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5 text-right text-purple-600">
                      {item.overtimePay > 0 ? `+${item.overtimePay.toFixed(2)}` : '0.00'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-rose-600">
                      {item.deductions > 0 ? `-${item.deductions.toFixed(2)}` : '0.00'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-600 text-sm">
                      {item.netSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge tone={item.hasValidIban ? 'emerald' : 'amber'}>
                        {item.hasValidIban ? 'WPS Ready' : 'Incomplete IBAN'}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-muted/20 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Showing {filteredRecords.length} payroll entries</span>
        </div>
      </div>
    </div>
  );
}
