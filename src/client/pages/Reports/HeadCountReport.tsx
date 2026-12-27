import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { BarList, Panel, Person, Status } from '@/components/ui';
import { ReportPage, SelectFilter } from './ReportPage';
import { format } from 'date-fns';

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
  // Remember every department, so the list stays full after one is picked.
  const [departments, setDepartments] = useState<string[]>([]);
  useEffect(() => {
    if (department === 'ALL' && response) setDepartments(Object.keys(response.departmentDistribution || {}));
  }, [department, response]);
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
    <ReportPage
      title="Head count"
      description={`${summary.total} people on the list, ${summary.active} of them working today.`}
      search={searchTerm} onSearch={setSearchTerm} searchPlaceholder="Name, code or department"
      isLoading={isLoading} onRefresh={refetch} onExport={handleExport} noun="people"
      filters={
        <>
          <SelectFilter label="Department" value={department} onChange={setDepartment} options={[['ALL', 'All departments'], ...departments.map((d): [string, string] => [d, d])]} />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={[['ALL', 'All statuses'], ['ACTIVE', 'Working'], ['ON_LEAVE', 'On leave'], ['RESIGNED', 'Resigned'], ['TERMINATED', 'Ended by company']]} />
        </>
      }
      figures={[
        { value: summary.total, label: 'people' },
        { value: summary.active, label: 'working' },
        { value: summary.onLeave, label: 'on leave' },
        { value: summary.resigned, label: 'resigned' },
        { value: summary.terminated, label: 'ended by company' },
      ]}
      charts={
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="By department"><BarList items={Object.entries(departmentDistribution).map(([label, d]: [string, any]) => ({ label, value: d.total })).sort((a, b) => b.value - a.value)} /></Panel>
          <Panel title="By nationality"><BarList items={Object.entries(nationalityDistribution).map(([label, value]: [string, any]) => ({ label, value })).sort((a, b) => b.value - a.value)} /></Panel>
        </div>
      }
      head={['Person', 'Department', 'Job', 'Nationality', 'Joined', 'Status']}
      rows={filteredRecords.map((r) => (
        <tr key={r.id}>
          <td><Person name={`${r.firstName} ${r.lastName}`} detail={r.empCode} size={36} /></td>
          <td>{r.department}</td>
          <td>{r.designation}</td>
          <td>{r.nationality}</td>
          <td className="whitespace-nowrap">{r.joinDate ? format(new Date(r.joinDate), 'd MMM yyyy') : ''}</td>
          <td><Status value={r.status} /></td>
        </tr>
      ))}
    />
  );
}
