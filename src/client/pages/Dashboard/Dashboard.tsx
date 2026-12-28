import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { addDays, endOfMonth, format, subMonths } from 'date-fns';
import {
  Banknote, CalendarRange, Check, FileText, FileUp, Moon, Pencil, RefreshCw, Sun, UserPlus
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { BarList, Button, Chip, LoadingState, Note, PageHeader, Panel, Person, plain } from '@/components/ui';

const linkButton = 'inline-flex min-h-[2.75rem] items-center justify-center rounded-lg px-4 text-sm font-medium';

function Task({ icon: Icon, title, detail, to, action, main }: {
  icon: typeof Check; title: string; detail: string; to: string; action: string; main?: boolean;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-foreground"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="text-base font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{detail}</div>
      </div>
      <Link to={to} className={`${linkButton} ${main ? 'bg-primary text-primary-foreground hover:opacity-90' : 'border border-input text-primary hover:bg-muted'}`}>{action}</Link>
    </li>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: metrics, isLoading: isMetricsLoading, isFetching } = useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: async () => {
      const res = await api.get('/dashboard/metrics');
      return res.data.data;
    }
  });

  const { data: reportSummary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['reports-summary-dashboard'],
    queryFn: async () => {
      const res = await api.get('/reports/summary');
      return res.data.data;
    }
  });

  const { data: headcountReport } = useQuery({
    queryKey: ['reports-headcount-dashboard'],
    queryFn: async () => {
      const res = await api.get('/reports/headcount');
      return res.data.data;
    }
  });

  const { data: pendingApprovals = [] } = useQuery({
    queryKey: ['pending-approvals-dashboard'],
    queryFn: async () => {
      const res = await api.get('/approvals/pending');
      return res.data.data || [];
    }
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard', 'metrics'] });
    queryClient.invalidateQueries({ queryKey: ['reports-summary-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['reports-headcount-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['pending-approvals-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
  };

  // People employed at the end of each of the last 7 months, from their join dates
  const trend = useMemo(() => {
    const people: any[] = headcountReport?.records || [];
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const month = subMonths(now, 6 - i);
      const end = endOfMonth(month);
      return {
        label: format(month, 'MMM'),
        value: people.filter((e) => !e.joinDate || new Date(e.joinDate) <= end).length,
      };
    });
  }, [headcountReport]);

  const departments = useMemo(
    () => Object.entries((reportSummary?.headcount?.departments || {}) as Record<string, number>)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value),
    [reportSummary]
  );

  if (isMetricsLoading || isSummaryLoading) return <LoadingState text="Loading your day…" />;

  const total = reportSummary?.headcount?.total ?? metrics?.activeWorkforce?.active ?? 0;
  const expiries: any[] = [...(metrics?.expiriesList || [])].sort((a, b) => a.daysLeft - b.daysLeft);
  const away: any[] = metrics?.todayLeaves || [];
  const attendance = metrics?.attendance || {};
  const inToday = reportSummary?.attendance?.presentToday ?? (attendance.onTime || 0) + (attendance.late || 0);
  const expected = reportSummary?.attendance?.totalActive ?? inToday + (attendance.absent || 0);
  const payroll = reportSummary?.payroll;

  const kinds = pendingApprovals.reduce((acc: Record<string, number>, a: any) => {
    acc[a.type] = (acc[a.type] || 0) + 1;
    return acc;
  }, {});
  const kindText = Object.entries(kinds).map(([type, count]) => `${count} ${type.toLowerCase()}`).join(', ');

  const taskCount = (pendingApprovals.length ? 1 : 0) + (expiries.length ? 1 : 0) + 1;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.employee?.firstName || user?.name?.split(' ')[0] || '';

  const parts = [
    { label: 'on time', value: attendance.onTime || 0, color: 'bg-teal-700' },
    { label: 'late', value: attendance.late || 0, color: 'bg-ochre-400' },
    { label: 'on leave', value: away.length, color: 'bg-teal-300' },
    { label: 'not in yet', value: attendance.absent || 0, color: 'bg-plum-600' },
  ];
  const partsTotal = parts.reduce((sum, p) => sum + p.value, 0);
  const trendMax = Math.max(1, ...trend.map((t) => t.value));
  const grew = trend[trend.length - 1].value - trend[0].value;

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description={`${format(new Date(), 'EEEE, d MMMM')}. ${taskCount === 1 ? 'One thing needs' : `${taskCount} things need`} you today.`}
        actions={
          <Button variant="outline" onClick={handleRefresh} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      {attendance.isRamadan && (
        <Note tone="ok" icon={<Moon className="h-5 w-5" />}>Ramadan hours apply: 6 working hours a day under Qatar labour law.</Note>
      )}
      {metrics?.isSummerBanActive && (
        <Note tone="wait" icon={<Sun className="h-5 w-5" />}>Midday break rule applies: no outdoor work from 10:00 to 15:30 until 15 September.</Note>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_374px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Needs you">
            <ul>
              {pendingApprovals.length > 0 && (
                <Task
                  icon={Check}
                  main
                  title={`${pendingApprovals.length} ${pendingApprovals.length === 1 ? 'request needs' : 'requests need'} your answer`}
                  detail={kindText}
                  to="/approvals"
                  action="Answer them"
                />
              )}
              {expiries.length > 0 && (
                <Task
                  icon={FileText}
                  title={`${expiries.length} ${expiries.length === 1 ? 'paper runs' : 'papers run'} out within 30 days`}
                  detail={`First: ${expiries[0].name}, ${plain(expiries[0].type)}, on ${format(addDays(new Date(), expiries[0].daysLeft), 'd MMM')}.`}
                  to="/compliance/expiry"
                  action="See papers"
                />
              )}
              <Task
                icon={Banknote}
                title={`${format(new Date(), 'MMMM')} payroll: ${plain(metrics?.monthlyPayroll?.status) || 'not started'}`}
                detail={`About ${Number(metrics?.monthlyPayroll?.estimateQar || 0).toLocaleString()} QAR.${payroll?.month ? ` Last one: ${payroll.month}/${payroll.year}, ${plain(payroll.status).toLowerCase()}.` : ''}`}
                to="/payroll"
                action="Open payroll"
              />
            </ul>
          </Panel>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { to: '/employees?add=1', icon: UserPlus, label: 'Add a person' },
              { to: '/letters', icon: Pencil, label: 'Write a letter' },
              { to: '/documents', icon: FileUp, label: 'Upload a paper' },
              { to: '/attendance/scheduler', icon: CalendarRange, label: 'Plan the roster' },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="flex min-h-[3.5rem] items-center gap-3 rounded-xl bg-card px-4 text-sm font-medium hover:bg-soft">
                <a.icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-primary" />
                {a.label}
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="People over 7 months">
              <p className="mb-4 text-sm text-muted-foreground">
                {total} people now{grew > 0 ? `, up ${grew} since ${trend[0].label}` : ''}.
              </p>
              <div className="grid grid-cols-7 items-end gap-2">
                {trend.map((t, i) => (
                  <div key={t.label} title={`${t.label}: ${t.value} people`} className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{i === 0 || i === trend.length - 1 ? t.value : '\u00a0'}</span>
                    <span
                      className={`w-full max-w-[36px] rounded-t ${i === trend.length - 1 ? 'bg-teal-700 dark:bg-teal-400' : 'bg-teal-300 dark:bg-teal-700'}`}
                      style={{ height: Math.max(2, (t.value / trendMax) * 110) }}
                    />
                    {t.label}
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title="By department" actions={<Link to="/reports/headcount" className="text-sm font-medium text-primary hover:underline">Full report</Link>}>
              <BarList items={departments} />
            </Panel>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel title="Who is in" actions={<Link to="/attendance" className="text-sm font-medium text-primary hover:underline">See everyone</Link>}>
            <p className="mb-4 text-base text-muted-foreground">
              <strong className="font-medium text-foreground">{inToday} of {expected}</strong> people expected today have punched in.
            </p>
            {partsTotal > 0 && (
              <div role="img" aria-label={parts.map((p) => `${p.value} ${p.label}`).join(', ')} className="mb-4 flex h-11 gap-0.5">
                {parts.filter((p) => p.value > 0).map((p) => (
                  <div key={p.label} title={`${p.value} ${p.label}`} className={`min-w-[10px] rounded ${p.color}`} style={{ flex: p.value }} />
                ))}
              </div>
            )}
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {parts.map((p) => (
                <li key={p.label} className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-[3px] ${p.color}`} />
                  <span className="font-medium">{p.value}</span> {p.label}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Away today">
            {away.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nobody is on leave today.</p>
            ) : (
              <ul className="space-y-4">
                {away.map((a, i) => <li key={i}><Person name={a.name} detail={`${plain(a.type)} leave`} /></li>)}
              </ul>
            )}
            <Link to="/leaves" className="mt-4 inline-flex min-h-[2.5rem] items-center text-sm font-medium text-primary hover:underline">Open leave</Link>
          </Panel>

          {expiries.length > 0 && (
            <Panel title="Papers running out" actions={<Link to="/compliance/expiry" className="text-sm font-medium text-primary hover:underline">All papers</Link>}>
              <ul className="space-y-4">
                {expiries.slice(0, 5).map((doc, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <Person name={doc.name} detail={plain(doc.type)} />
                    <Chip tone={doc.daysLeft <= 7 ? 'bad' : doc.daysLeft <= 15 ? 'wait' : 'neutral'}>{doc.daysLeft <= 0 ? 'Run out' : `${doc.daysLeft} days`}</Chip>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
