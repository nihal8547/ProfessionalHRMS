import { useQuery } from '@tanstack/react-query';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { BarList, Button, LoadingState, PageHeader, Panel, money } from '@/components/ui';

export default function ReportsDashboard() {
  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['reports-summary'],
    queryFn: async () => {
      const res = await api.get('/reports/summary');
      return res.data.data;
    }
  });

  const headcount = response?.headcount || { total: 0, active: 0, onLeave: 0, departments: {} };
  const leaves = response?.leaves || { totalDaysThisMonth: 0, pendingCount: 0 };
  const attendance = response?.attendance || { presentToday: 0, totalActive: 0, attendanceRate: 0 };
  const payroll = response?.payroll || { totalNetPay: 0, wpsReadyCount: 0, status: 'ESTIMATED' };

  const { data: templates = [] } = useQuery<any[]>({
    queryKey: ['report-templates'],
    queryFn: async () => (await api.get('/advanced-reports/templates')).data.data || [],
  });

  const month = payroll.month ? new Date(2000, payroll.month - 1).toLocaleString('en-US', { month: 'long' }) : '';
  const reports = [
    { to: '/reports/headcount', title: 'How many people do we have?', text: 'By department, nationality and status', value: headcount.total, unit: 'people' },
    { to: '/reports/leaves', title: 'Who took leave?', text: 'Annual, sick and other leave', value: leaves.totalDaysThisMonth, unit: 'days this month' },
    { to: '/reports/attendance', title: 'Who came, and who was late?', text: 'Punches, hours and overtime', value: attendance.presentToday, unit: `in today, of ${attendance.totalActive}` },
    { to: '/reports/salary', title: 'What did we pay?', text: 'Basic, allowances, overtime and WPS status', value: money(payroll.totalNetPay), unit: `QAR${month ? ` in ${month}` : ''}` },
    { to: '/reports/employees', title: 'Everything about our people', text: 'Papers, pay and bank details in one list', value: headcount.active, unit: 'working now' },
    { to: '/reports/advanced', title: 'Build your own', text: 'Choose the columns, make a chart, email it every week', value: templates.length, unit: templates.length === 1 ? 'saved report' : 'saved reports' },
  ];
  const departments = Object.entries(headcount.departments || {}).map(([label, value]) => ({ label, value: Number(value) })).sort((x, y) => y.value - x.value);

  return (
    <div className="space-y-6">
      <PageHeader
        title="What do you want to know?"
        description="Pick a question. Every report downloads to Excel."
        actions={<Button variant="ghost" onClick={() => refetch()}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>}
      />
      {isLoading ? <LoadingState /> : (
        <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          {reports.map((r) => (
            <Link key={r.to} to={r.to} className="group flex flex-col rounded-2xl bg-card p-6 hover:ring-2 hover:ring-primary">
              <span className="text-lg font-medium">{r.title}</span>
              <span className="mt-1 text-sm text-muted-foreground">{r.text}</span>
              <span className="mb-4 mt-4 text-sm"><b className="mr-1.5 text-2xl font-medium tabular-nums">{r.value}</b>{r.unit}</span>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:underline">Open report <ChevronRight className="h-4 w-4" /></span>
            </Link>
          ))}
        </div>
      )}
      {departments.length > 0 && <Panel title="People in each department"><BarList items={departments} /></Panel>}
    </div>
  );
}
