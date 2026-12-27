import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { BarList, Chip, Panel, Person, money } from '@/components/ui';
import { ReportPage, SelectFilter, num, sumBy } from './ReportPage';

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
  const department = 'ALL';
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
    <ReportPage
      title="Salary"
      description={`${months.find((m) => m.num === month)?.name} ${year}: ${money(summary.totalNetSalary)} QAR. ${summary.validIbanCount} of ${summary.totalEmployees} people are ready for WPS.${batchInfo.id ? '' : ' This month is not locked, so these are estimates.'}`}
      search={searchTerm} onSearch={setSearchTerm} searchPlaceholder="Name, department or bank"
      isLoading={isLoading} onRefresh={refetch} onExport={handleExport} noun="people" minWidth={980}
      filters={
        <>
          <SelectFilter label="Month" value={month} onChange={(v) => setMonth(Number(v))} options={months.map((m): [number, string] => [m.num, m.name])} />
          <SelectFilter label="Year" value={year} onChange={(v) => setYear(Number(v))} options={[-1, 0, 1].map((d): [number, string] => [currentDate.getFullYear() + d, String(currentDate.getFullYear() + d)])} />
        </>
      }
      figures={[
        { value: money(summary.totalNetSalary), label: 'QAR to pay' },
        { value: money(summary.totalBasic), label: 'basic' },
        { value: money(summary.totalAllowances), label: 'allowances' },
        { value: money(summary.totalOvertimePay), label: 'overtime' },
        { value: summary.totalEmployees - summary.validIbanCount, label: 'without a good IBAN', bad: summary.totalEmployees > summary.validIbanCount },
      ]}
      charts={<Panel title="Cost by department"><BarList items={sumBy(filteredRecords, (r) => r.department, (r) => r.netSalary)} format={(n) => `${money(Math.round(n))} QAR`} /></Panel>}
      head={['Person', 'Bank', num('Basic'), num('Allowances'), num('Overtime'), num('Deductions'), num('They get'), 'WPS']}
      rows={filteredRecords.map((r) => (
        <tr key={r.id}>
          <td><Person name={r.employeeName} detail={`${r.empCode}, ${r.department}`} size={36} /></td>
          <td><span className="block">{r.bankName}</span><span className="block text-xs text-muted-foreground">{r.bankIban}</span></td>
          <td className="text-right tabular-nums">{money(r.basicSalary)}</td>
          <td className="text-right tabular-nums">{money(r.housingAllowance + r.transportAllowance + r.otherAllowances)}</td>
          <td className="text-right tabular-nums">{money(r.overtimePay)}</td>
          <td className="text-right tabular-nums">{money(r.deductions)}</td>
          <td className="text-right font-medium tabular-nums">{money(r.netSalary)}</td>
          <td><Chip tone={r.hasValidIban ? 'ok' : 'bad'}>{r.hasValidIban ? 'Ready' : 'Check IBAN'}</Chip></td>
        </tr>
      ))}
    />
  );
}
