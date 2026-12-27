import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { BarList, Panel, Person, Status, plain } from '@/components/ui';
import { DateFilter, ReportPage, SelectFilter, num, sumBy } from './ReportPage';
import { format } from 'date-fns';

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
  const department = 'ALL';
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

  const byType = Object.entries(summary.leaveTypeDays || {}).map(([key, value]) => ({ key, value: Number(value) })).sort((a, b) => b.value - a.value);
  const topType = byType[0];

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
    <ReportPage
      title="Leave"
      description={`${summary.totalRequests} requests for ${summary.totalDaysRequested} days.${topType ? ` ${plain(topType.key)} leave is the biggest part.` : ''}`}
      search={searchTerm} onSearch={setSearchTerm} searchPlaceholder="Name, department or reason"
      isLoading={isLoading} onRefresh={refetch} onExport={handleExport} noun="requests" minWidth={900}
      filters={
        <>
          <SelectFilter label="Type" value={leaveType} onChange={setLeaveType} options={[['ALL', 'All leave types'], ['ANNUAL', 'Annual'], ['SICK', 'Sick'], ['MATERNITY', 'Maternity'], ['HAJJ', 'Hajj'], ['UNPAID', 'Unpaid'], ['ABSENCE', 'Absence']]} />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={[['ALL', 'All statuses'], ['APPROVED', 'Approved'], ['PENDING', 'Waiting'], ['REJECTED', 'Declined'], ['CANCELLED', 'Cancelled']]} />
          <DateFilter label="From" value={startDate} onChange={setStartDate} />
          <DateFilter label="To" value={endDate} onChange={setEndDate} />
        </>
      }
      figures={[
        { value: summary.totalRequests, label: 'requests' },
        { value: summary.totalDaysRequested, label: 'days asked for' },
        { value: summary.approvedDays, label: 'days approved' },
        { value: summary.leaveTypeDays?.SICK || 0, label: 'sick days' },
      ]}
      charts={
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Days by type"><BarList items={byType.map((t) => ({ label: plain(t.key), value: t.value }))} /></Panel>
          <Panel title="Days by department"><BarList items={sumBy(filteredRecords, (r) => r.department, (r) => r.daysRequested)} /></Panel>
        </div>
      }
      head={['Person', 'Type', 'Dates', num('Days'), 'Reason', 'Status']}
      rows={filteredRecords.map((r) => (
        <tr key={r.id}>
          <td><Person name={r.employeeName} detail={`${r.empCode}, ${r.department}`} size={36} /></td>
          <td>{plain(r.leaveType)}</td>
          <td className="whitespace-nowrap">{r.startDate && r.endDate ? `${format(new Date(r.startDate), 'd MMM')} to ${format(new Date(r.endDate), 'd MMM yyyy')}` : ''}</td>
          <td className="text-right tabular-nums">{r.daysRequested}</td>
          <td className="max-w-[240px]">{r.reason}</td>
          <td><Status value={r.status} /></td>
        </tr>
      ))}
    />
  );
}
