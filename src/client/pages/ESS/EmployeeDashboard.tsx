import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Clock, CreditCard, FileText, User } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, EmptyState, LoadingState, PageHeader, Panel, Progress, Sadu, Table, money } from '@/components/ui';
import { DigitalIdCardModal } from '@/components/corporate/DigitalIdCardModal';
import PayslipModal from '@/components/payroll/PayslipModal';
import { payslipMonth, toPayslipRecord } from './payslip';
import { useMyAppraisals } from './useMyAppraisals';

const QATAR = 'Asia/Qatar';

const clockTime = (value: string | Date) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: QATAR });

const span = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
};

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};

/** Minutes between two HH:MM times. Night shifts end the next day. */
const between = (start?: string | null, end?: string | null) => {
  if (!start || !end) return 0;
  return (toMinutes(end) - toMinutes(start) + 1440) % 1440;
};

const shiftHours = (shift: any) =>
  between(shift?.startTime, shift?.endTime) + between(shift?.splitStartTime, shift?.splitEndTime);

const shiftText = (entry: any) => {
  if (entry.isOffDay) return 'Rest day';
  const shift = entry.shift;
  if (!shift?.startTime || !shift?.endTime) return shift?.name || 'No shift';
  const second = shift.splitStartTime && shift.splitEndTime ? `, ${shift.splitStartTime} to ${shift.splitEndTime}` : '';
  return `${shift.startTime} to ${shift.endTime}${second}`;
};

export default function EmployeeDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [payslip, setPayslip] = useState<any>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(timer);
  }, []);

  const { data: metrics, isLoading, isError, refetch } = useQuery({
    queryKey: ['ess-dashboard'],
    queryFn: async () => {
      const res = await api.get('/ess/dashboard');
      return res.data.data;
    }
  });

  const { data: todayPunch } = useQuery({
    queryKey: ['today-attendance-punch'],
    queryFn: async () => {
      try {
        const res = await api.get('/ess/attendance/today');
        return res.data.data;
      } catch {
        return null;
      }
    }
  });

  const { data: payslips = [] } = useQuery({
    queryKey: ['ess-payslips'],
    queryFn: async () => {
      const res = await api.get('/ess/payslips');
      return res.data.data;
    }
  });

  const { appraisals } = useMyAppraisals();

  const punchMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/ess/attendance/punch', {});
      return res.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['today-attendance-punch'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setNow(new Date());
      toast({ title: 'Punch saved', description: data?.message, type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Punch not saved', description: err.response?.data?.message || 'Please try again.', type: 'error' });
    }
  });

  if (isLoading) return <LoadingState />;
  if (isError || !metrics) {
    return (
      <EmptyState title="Your home page did not load" action={<Button onClick={() => refetch()}>Try again</Button>}>
        Check your connection and try again.
      </EmptyState>
    );
  }

  const { profile, leaveBalance, pendingRequests, upcomingShifts } = metrics;
  const today = now.toLocaleDateString('en-CA', { timeZone: QATAR });
  const hour = Number(now.toLocaleTimeString('en-GB', { hour: '2-digit', timeZone: QATAR }));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayShift = upcomingShifts.find((s: any) => s.date.slice(0, 10) === today);

  const isClockedIn = todayPunch?.status === 'CLOCKED_IN';
  const checkIn = todayPunch?.record?.checkIn;
  const checkOut = todayPunch?.record?.checkOut;
  const worked = checkIn ? ((checkOut ? new Date(checkOut) : now).getTime() - new Date(checkIn).getTime()) / 60000 : 0;
  const left = todayShift && !todayShift.isOffDay ? shiftHours(todayShift.shift) - worked : 0;

  const leaveTotal = Number(leaveBalance.total) || 0;
  const leaveUsed = Number(leaveBalance.used) || 0;
  const waiting = pendingRequests === 1 ? 'One request is waiting.' : pendingRequests > 1 ? `${pendingRequests} requests are waiting.` : '';
  const latest = payslips[0];
  const openReviews = appraisals.filter((a: any) => a.status === 'SELF_EVALUATION_PENDING' || a.status === 'PENDING');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${profile.firstName}`}
        description={`${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: QATAR })}. ${
          !todayShift ? 'No shift is planned for you today.' : todayShift.isOffDay ? 'Today is your rest day.' : `Your shift today is ${shiftText(todayShift)}.`
        }`}
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <section className="overflow-hidden rounded-2xl bg-sidebar text-white" aria-label="Punch">
            <div className="flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
              <div>
                <p className="text-base">
                  {checkOut
                    ? `You came in at ${clockTime(checkIn)} and left at ${clockTime(checkOut)}`
                    : checkIn
                    ? `You came in at ${clockTime(checkIn)}`
                    : 'You have not come in yet'}
                </p>
                <p className="mt-1 text-4xl font-medium tabular-nums sm:text-5xl">{checkIn ? span(worked) : clockTime(now)}</p>
                <p className="mt-2 text-sm">
                  {checkOut
                    ? 'Your hours for today are saved.'
                    : isClockedIn && left > 0
                    ? `${span(left)} left in your shift`
                    : isClockedIn && todayShift && !todayShift.isOffDay
                    ? 'Your shift hours are done'
                    : checkIn
                    ? `It is ${clockTime(now)} in Qatar`
                    : 'Time in Qatar'}
                </p>
              </div>
              {todayPunch?.qrOnly ? (
                <p className="max-w-[260px] rounded-xl bg-sidebar-tile px-5 py-4 text-sm">To mark attendance, scan the QR code at your work place with the phone app.</p>
              ) : <button
                type="button"
                onClick={() => punchMutation.mutate()}
                disabled={punchMutation.isPending}
                className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-8 text-lg font-medium text-[#0B3B3F] hover:bg-[#E3EFEE] disabled:opacity-60 sm:w-auto"
              >
                <Clock className="h-5 w-5" />
                {punchMutation.isPending ? 'Saving…' : isClockedIn ? 'Punch out' : 'Punch in'}
              </button>}
            </div>
            <Sadu height={12} />
          </section>

          <Panel title="Your next shifts" flush>
            <Table
              minWidth={0}
              head={['Day', 'Shift', <span key="h" className="block text-right">Hours</span>]}
              empty={<EmptyState title="No shifts are planned for you yet" />}
            >
              {upcomingShifts.map((entry: any) => (
                <tr key={entry.id}>
                  <td>{format(new Date(entry.date.slice(0, 10) + 'T00:00'), 'EEEE d MMMM')}</td>
                  <td>
                    {shiftText(entry)}
                    {!entry.isOffDay && entry.shift?.startTime && <span className="block text-sm text-muted-foreground">{entry.shift.name}</span>}
                  </td>
                  <td className="text-right tabular-nums">
                    {entry.date.slice(0, 10) === today ? 'Today' : entry.isOffDay || !shiftHours(entry.shift) ? '' : span(shiftHours(entry.shift))}
                  </td>
                </tr>
              ))}
            </Table>
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel>
            <p className="text-sm text-muted-foreground">Leave left</p>
            <p className="mt-1 text-4xl font-medium tabular-nums">{leaveBalance.remaining} days</p>
            <Progress className="mt-4" value={leaveTotal ? (leaveUsed / leaveTotal) * 100 : 0} label="Leave used" />
            <p className="mt-3 text-sm text-muted-foreground">
              {leaveUsed} of {leaveTotal} days used. {waiting}
            </p>
            <Button className="mt-4 w-full" onClick={() => navigate('/ess/leaves')}>Ask for leave</Button>
          </Panel>

          <Panel title="Latest payslip">
            {latest ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{payslipMonth(latest)}</p>
                  <p className="text-sm text-muted-foreground">{money(latest.netSalary)} QAR</p>
                </div>
                <Button variant="outline" onClick={() => setPayslip(toPayslipRecord(latest))}>Open</Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Your first payslip shows here after payday.</p>
            )}
          </Panel>

          <Panel title="To do">
            {openReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing is waiting for you.</p>
            ) : (
              <ul className="space-y-4">
                {openReviews.map((review: any) => (
                  <li key={review.id} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">Write your self review</p>
                      <p className="text-sm text-muted-foreground">
                        {review.reviewPeriod}{review.dueDate ? `, due ${format(new Date(review.dueDate), 'd MMMM')}` : ''}
                      </p>
                    </div>
                    <Button variant="outline" onClick={() => navigate(`/performance/evaluate/${review.id}`)}>Start</Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" className="px-2" onClick={() => setIdCardOpen(true)}><CreditCard className="h-4 w-4" />ID card</Button>
            <Link to="/ess/profile" className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-lg border border-input bg-card px-2 text-sm font-medium text-primary hover:bg-muted">
              <User className="h-4 w-4" />Profile
            </Link>
            <Link to="/letters" className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-lg border border-input bg-card px-2 text-sm font-medium text-primary hover:bg-muted">
              <FileText className="h-4 w-4" />Letter
            </Link>
          </div>
        </div>
      </div>

      <DigitalIdCardModal isOpen={idCardOpen} onClose={() => setIdCardOpen(false)} employeeData={profile} />
      <PayslipModal isOpen={!!payslip} onClose={() => setPayslip(null)} record={payslip} />
    </div>
  );
}
