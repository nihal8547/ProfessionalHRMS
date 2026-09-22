import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { CalendarDays, Plane, Clock, CheckCircle2 } from 'lucide-react';
import { StatusCard } from '@/components/ui/StatusCard';
import { format } from 'date-fns';

export default function EmployeeDashboard() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['ess-dashboard'],
    queryFn: async () => {
      const res = await api.get('/ess/dashboard');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="p-8 text-center">Loading your dashboard...</div>;
  if (!metrics) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {metrics.profile.firstName}!
        </h1>
        <p className="text-muted-foreground mt-1">Here is your current status overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatusCard 
          title="Remaining Leave Balance" 
          value={`${metrics.leaveBalance.remaining} days`} 
          icon={Plane} 
          variant="primary" 
        />
        <StatusCard 
          title="Used Leaves" 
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
