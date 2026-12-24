import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  CalendarDays, Plane, Clock, CheckCircle2, CreditCard, 
  MapPin, ShieldCheck, ChevronRight, FileText, Sparkles, User 
} from 'lucide-react';
import { StatusCard } from '@/components/ui/StatusCard';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { DigitalIdCardModal } from '@/components/corporate/DigitalIdCardModal';

export default function EmployeeDashboard() {
  const queryClient = useQueryClient();
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [qatarTime, setQatarTime] = useState('');
  const [punchMsg, setPunchMsg] = useState<string | null>(null);

  useEffect(() => {
    const updateTime = () => {
      setQatarTime(
        new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: metrics, isLoading } = useQuery({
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

  const punchMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/ess/attendance/punch', {});
      return res.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['today-attendance-punch'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setPunchMsg(data.message || 'Punch logged successfully!');
      setTimeout(() => setPunchMsg(null), 4000);
    }
  });

  if (isLoading) return <div className="p-8 text-center text-sm text-muted-foreground">Loading your corporate portal...</div>;
  if (!metrics) return null;

  const isClockedIn = todayPunch?.status === 'CLOCKED_IN';
  const checkInStr = todayPunch?.record?.checkIn
    ? new Date(todayPunch.record.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="space-y-5">
      {/* Corporate Executive Welcome Banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-white p-5 sm:p-6 shadow-xl border border-slate-800 relative overflow-hidden">
        {/* Subtle holographic glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-slate-700 border-2 border-white/20 flex items-center justify-center text-xl font-black text-white shrink-0 shadow-md">
              {metrics.profile.firstName?.[0]}{metrics.profile.lastName?.[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {metrics.profile.firstName} {metrics.profile.lastName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Verified
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {metrics.profile.designation} • {metrics.profile.department}
              </p>
              <div className="text-[10px] text-slate-400 font-mono mt-1">
                EMP ID: {metrics.profile.empCode} • QID: {metrics.profile.qidNumber}
              </div>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-white/10">
            <Link
              to="/ess/profile"
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 flex items-center gap-1.5 transition-colors shadow-sm active:scale-95"
            >
              <User className="h-3.5 w-3.5 text-blue-400" />
              <span>My Profile</span>
            </Link>

            <button
              onClick={() => setIdCardOpen(true)}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 flex items-center gap-1.5 transition-colors shadow-sm active:scale-95"
            >
              <CreditCard className="h-3.5 w-3.5 text-amber-400" />
              <span>Digital Corporate ID</span>
            </button>

            <button
              onClick={() => punchMutation.mutate()}
              disabled={punchMutation.isPending}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center gap-1.5 ${
                isClockedIn
                  ? 'bg-rose-500 hover:bg-rose-600 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {punchMutation.isPending
                  ? 'Processing...'
                  : isClockedIn
                  ? `Clock Out (${checkInStr})`
                  : 'Clock In Now'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Qatar Time & Status Line */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>State of Qatar (AST):</span>
            <span className="font-mono font-bold text-white">{qatarTime}</span>
          </div>
          {punchMsg && (
            <span className="text-emerald-400 font-medium text-xs flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> {punchMsg}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatusCard 
          title="Remaining Leave Balance" 
          value={`${metrics.leaveBalance.remaining} days`} 
          icon={Plane} 
          variant="primary" 
        />
        <StatusCard 
          title="Used Leaves This Year" 
          value={`${metrics.leaveBalance.used} days`} 
          icon={CalendarDays} 
          variant="warning" 
        />
        <StatusCard 
          title="Pending Requests" 
          value={metrics.pendingRequests} 
          icon={Clock} 
          variant="purple" 
        />
      </div>

      <DigitalIdCardModal
        isOpen={idCardOpen}
        onClose={() => setIdCardOpen(false)}
        employeeData={metrics.profile}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30">
            <h2 className="font-semibold flex items-center">
              <CalendarDays className="w-5 h-5 mr-2 text-primary" />
              Upcoming Duty Schedule
            </h2>
          </div>
          <div className="divide-y divide-border">
            {metrics.upcomingShifts.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">No upcoming shifts scheduled.</div>
            ) : (
              metrics.upcomingShifts.map((shift: any) => (
                <div key={shift.id} className="p-4 flex justify-between items-center hover:bg-muted/30 transition-colors">
                  <div>
                    <div className="font-medium">{format(new Date(shift.date), 'EEEE, MMM do, yyyy')}</div>
                    <div className="text-sm text-muted-foreground">{shift.shift?.name || 'No Shift'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{shift?.shift?.startTime && shift?.shift?.endTime ? `${shift.shift.startTime} - ${shift.shift.endTime}` : '--:--'}</div>
                    {shift.isOffDay ? (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">OFF DAY</span>
                    ) : (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">WORKING</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 flex flex-col justify-center items-center text-center">
          <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
          <h3 className="text-xl font-bold mb-2">You are all caught up!</h3>
          <p className="text-muted-foreground">
            You have no pending tasks or compliance actions required. Have a great day!
          </p>
        </div>
      </div>
    </div>
  );
}
