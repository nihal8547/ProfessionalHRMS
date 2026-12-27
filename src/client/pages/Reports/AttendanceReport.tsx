import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { exportToExcel } from '@/lib/exportExcel';
import { BarList, Panel, Person, Status } from '@/components/ui';
import { DateFilter, ReportPage, SelectFilter, num, sumBy } from './ReportPage';
import { format } from 'date-fns';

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
  const department = 'ALL';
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

  const lateByDay = sumBy(filteredRecords.filter((r) => r.status === 'LATE'), (r) => format(new Date(r.date), 'EEEE'), () => 1);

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
    <ReportPage
      title="Attendance"
      description={`${summary.totalRecords.toLocaleString()} working days on record, with ${summary.lateCount} late arrivals.`}
      search={searchTerm} onSearch={setSearchTerm} searchPlaceholder="Name or department"
      isLoading={isLoading} onRefresh={refetch} onExport={handleExport} noun="days" minWidth={880}
      filters={
        <>
          <SelectFilter label="Status" value={statusFilter} onChange={setStatusFilter} options={[['ALL', 'All statuses'], ['PRESENT', 'On time'], ['LATE', 'Late'], ['ABSENT', 'Absent']]} />
          <DateFilter label="From" value={startDate} onChange={setStartDate} />
          <DateFilter label="To" value={endDate} onChange={setEndDate} />
        </>
      }
      figures={[
        { value: summary.presentCount.toLocaleString(), label: 'days on time' },
        { value: summary.lateCount, label: 'late' },
        { value: summary.absentCount, label: 'absent', bad: summary.absentCount > 0 },
        { value: `${summary.totalRegularHours.toLocaleString()} h`, label: 'normal hours' },
        { value: `${summary.totalOvertimeHours.toLocaleString()} h`, label: 'overtime' },
      ]}
      charts={
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Overtime hours by department"><BarList items={sumBy(filteredRecords, (r) => r.department, (r) => r.overtimeHours)} format={(n) => `${Math.round(n * 10) / 10} h`} /></Panel>
          <Panel title="Late arrivals by weekday">
            {lateByDay.length ? <BarList items={lateByDay} /> : <p className="text-sm text-muted-foreground">Nobody came late in these days.</p>}
          </Panel>
        </div>
      }
      head={['Person', 'Date', 'In', 'Out', num('Hours'), num('Overtime'), 'Status']}
      rows={filteredRecords.map((r) => (
        <tr key={r.id}>
          <td><Person name={r.employeeName} detail={`${r.empCode}, ${r.department}`} size={36} /></td>
          <td className="whitespace-nowrap">{r.date ? format(new Date(r.date), 'd MMM yyyy') : ''}</td>
          <td className="tabular-nums">{r.checkIn ? format(new Date(r.checkIn), 'HH:mm') : 'None'}</td>
          <td className="tabular-nums">{r.checkOut ? format(new Date(r.checkOut), 'HH:mm') : 'None'}</td>
          <td className="text-right tabular-nums">{r.regularHours} h</td>
          <td className="text-right tabular-nums">{r.overtimeHours ? `${r.overtimeHours} h` : 0}</td>
          <td><Status value={r.status} label={r.status === 'PRESENT' ? 'On time' : undefined} /></td>
        </tr>
      ))}
    />
  );
}
