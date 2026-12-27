import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { Chip, Person, Status, money } from '@/components/ui';
import { ReportPage, SelectFilter, num } from './ReportPage';
import { format } from 'date-fns';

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
  const department = 'ALL';
  const [status, setStatus] = useState('ALL');
  const nationality = 'ALL';
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['report-employees', department, status, nationality, searchTerm],
    queryFn: async () => {
      const res = await api.get('/reports/employees', {
        params: { department, status, nationality, search: searchTerm }
      });
      return res.data.data;
    },
    placeholderData: keepPreviousData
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
    <ReportPage
      title="Employees"
      description="The full list with papers, pay and bank details."
      search={searchTerm} onSearch={setSearchTerm} searchPlaceholder="Name, code, QID or passport"
      isLoading={isLoading} onRefresh={refetch} onExport={handleExport} noun="people" minWidth={900}
      filters={<SelectFilter label="Status" value={status} onChange={setStatus} options={[['ALL', 'All statuses'], ['ACTIVE', 'Working'], ['ON_LEAVE', 'On leave'], ['RESIGNED', 'Resigned'], ['TERMINATED', 'Ended by company']]} />}
      figures={[
        { value: summary.totalRecords, label: 'people' },
        { value: summary.activeCount, label: 'working' },
        { value: summary.expiringQidCount, label: 'QIDs run out in 30 days', bad: summary.expiringQidCount > 0 },
        { value: summary.activeBankCount, label: 'have an IBAN' },
      ]}
      head={['Person', 'Job', 'Qatar ID', 'Runs out', num('Basic'), num('Total pay'), 'Status']}
      rows={records.map((r) => (
        <tr key={r.id}>
          <td><Person name={r.fullName} detail={`${r.empCode}, ${r.nationality}`} size={36} /></td>
          <td><span className="block">{r.designation}</span><span className="block text-xs text-muted-foreground">{r.department}</span></td>
          <td className="tabular-nums">{r.qidNumber}</td>
          <td className="whitespace-nowrap">{!r.qidExpiryDate ? 'Not added' : r.isQidExpiringSoon ? <Chip tone="bad">{format(new Date(r.qidExpiryDate), 'd MMM yyyy')}</Chip> : format(new Date(r.qidExpiryDate), 'd MMM yyyy')}</td>
          <td className="text-right tabular-nums">{money(r.basicSalary)}</td>
          <td className="text-right font-medium tabular-nums">{money(r.grossSalary)}</td>
          <td><Status value={r.status} /></td>
        </tr>
      ))}
    />
  );
}
