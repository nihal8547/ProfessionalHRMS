import { useQuery } from '@tanstack/react-query';
import { 
  Users, AlertTriangle, FileText, Moon, Sun, Clock, Building, UserPlus, FileSignature, 
  Calculator, Plane, ArrowRight, ShieldAlert, CheckCircle2, CircleDashed
} from 'lucide-react';
import api from '@/lib/api';
import { Link } from 'react-router-dom';
import { StatusCard } from '@/components/ui/StatusCard';

export default function Dashboard() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: async () => {
      const res = await api.get('/dashboard/metrics');
      return res.data.data;
    }
  });

  if (isLoading || !metrics) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Executive Dashboard</h1>
          <p className="text-sm text-muted-foreground">Qatar HRMS Operations Overview</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Link to="/employees" className="flex items-center px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-md text-sm font-medium transition-colors border border-primary/20">
            <UserPlus className="h-4 w-4 mr-1.5" /> Add Employee
          </Link>
          <Link to="/payroll" className="flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md text-sm font-medium transition-colors border border-blue-200">
            <FileText className="h-4 w-4 mr-1.5" /> Generate SIF
          </Link>
          <Link to="/settlements" className="flex items-center px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-md text-sm font-medium transition-colors border border-green-200">
            <Calculator className="h-4 w-4 mr-1.5" /> Calc Gratuity
          </Link>
          <button className="flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md text-sm font-medium transition-colors border border-gray-300">
            <FileSignature className="h-4 w-4 mr-1.5" /> Issue NOC
          </button>
        </div>
      </div>

      {/* Summer / Ramadan Banners */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metrics.attendance.isRamadan && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex items-center shadow-sm">
            <div className="bg-indigo-100 p-2 rounded-full mr-3">
              <Moon className="h-5 w-5 text-indigo-700" />
            </div>
            <div>
              <h4 className="font-semibold text-indigo-900 text-sm">Ramadan Shift Active</h4>
              <p className="text-indigo-700 text-xs">Standard working hours reduced to 6 hours/day (Qatar Labor Law).</p>
            </div>
          </div>
        )}
        
        {metrics.isSummerBanActive && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center shadow-sm">
            <div className="bg-orange-100 p-2 rounded-full mr-3">
              <Sun className="h-5 w-5 text-orange-700" />
            </div>
            <div>
              <h4 className="font-semibold text-orange-900 text-sm">Summer Midday Work Ban</h4>
              <p className="text-orange-700 text-xs">Outdoor work prohibited 10:00 AM - 3:30 PM (June 1 - Sept 15).</p>
            </div>
          </div>
        )}
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          title="Active Workforce"
          value={metrics.activeWorkforce.active + metrics.activeWorkforce.probation}
          icon={Users}
          variant="primary"
        >
          <div className="flex gap-3">
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-white/80 mr-1.5"></span> {metrics.activeWorkforce.active} Active</span>
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-white/50 mr-1.5"></span> {metrics.activeWorkforce.probation} Probation</span>
          </div>
        </StatusCard>

        <StatusCard
          title="Expiry Risk (15 Days)"
          value={`${metrics.criticalExpiries} Docs`}
          icon={ShieldAlert}
          variant="danger"
        >
          Requires immediate HR intervention.
        </StatusCard>

        <StatusCard
          title="Est. WPS Payroll"
          value={`QAR ${(metrics.monthlyPayroll.estimateQar / 1000).toFixed(1)}k`}
          icon={FileText}
          variant="success"
        >
          <div className="flex items-center">
            Status: <span className="font-semibold text-white ml-1">{metrics.monthlyPayroll.status}</span>
          </div>
        </StatusCard>

        <StatusCard
          title="Today's Attendance"
          value={`${metrics.attendance.presentPct}%`}
          icon={Clock}
          variant="purple"
        >
          <div className="flex justify-between w-full">
            <span><strong>{metrics.attendance.onTime}</strong> On Time</span>
            <span><strong className="text-white/80">{metrics.attendance.late}</strong> Late</span>
            <span><strong className="text-white/60">{metrics.attendance.absent}</strong> Absent</span>
          </div>
        </StatusCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Compliance Widget */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-border shadow-sm flex flex-col">
          <div className="p-5 border-b border-border flex justify-between items-center">
            <h2 className="font-semibold flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-primary" /> 
              Compliance & Expiry Alerts
            </h2>
            <Link to="/compliance/expiry" className="text-xs font-medium text-primary hover:underline flex items-center">
              View Tracker <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </div>
          <div className="p-0 overflow-hidden flex-1">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-muted-foreground">
                <tr>
                  <th className="text-left font-medium py-3 px-5">Document</th>
                  <th className="text-left font-medium py-3 px-5">Entity / Name</th>
                  <th className="text-left font-medium py-3 px-5">Expires In</th>
                  <th className="text-right font-medium py-3 px-5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.expiriesList.map((doc, idx) => (
                  <tr key={idx} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-5 font-medium">{doc.type}</td>
                    <td className="py-3 px-5">{doc.name}</td>
                    <td className="py-3 px-5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                        doc.severity === 'red' ? 'bg-red-100 text-red-700' :
                        doc.severity === 'orange' ? 'bg-orange-100 text-orange-700' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {doc.daysLeft} days
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button className="text-xs text-primary font-medium hover:underline">
                        Remind / Renew
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leaves & Timeline */}
        <div className="space-y-6 flex flex-col">
          
          <div className="bg-card rounded-xl border border-border shadow-sm p-5">
            <h2 className="font-semibold flex items-center mb-4 text-sm">
              <Plane className="h-4 w-4 mr-2 text-primary" /> 
              On Leave Today
            </h2>
            <div className="space-y-3">
              {metrics.todayLeaves.map((l, i) => (
                <div key={i} className="flex justify-between items-center text-sm p-2 rounded-md bg-muted/30">
                  <span className="font-medium">{l.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    l.type === 'Sick' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    {l.type}
                  </span>
                </div>
              ))}
              {metrics.todayLeaves.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2">No employees on leave today.</p>
              )}
            </div>
            <Link to="/leaves" className="block text-center text-xs font-medium text-primary mt-4 hover:underline">
              Manage Approvals
            </Link>
          </div>

          <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex-1">
            <h2 className="font-semibold flex items-center mb-4 text-sm">
              <Building className="h-4 w-4 mr-2 text-primary" /> 
              WPS Payroll Pipeline
            </h2>
            
            <div className="relative pl-6 space-y-6 before:absolute before:inset-y-0 before:left-2.5 before:w-0.5 before:bg-muted mb-4 mt-2">
              
              <div className="relative">
                <div className="absolute -left-[1.6rem] bg-white rounded-full">
                  <CheckCircle2 className="h-5 w-5 text-green-500 bg-white" />
                </div>
                <p className="text-sm font-semibold">Draft Generated</p>
                <p className="text-xs text-muted-foreground">Timesheets & Overtime merged</p>
              </div>
              
              <div className="relative">
                <div className="absolute -left-[1.6rem] bg-white rounded-full">
                  <CheckCircle2 className="h-5 w-5 text-green-500 bg-white" />
                </div>
                <p className="text-sm font-semibold">Reviewed</p>
                <p className="text-xs text-muted-foreground">Deductions & Adjustments verified</p>
              </div>

              <div className="relative">
                <div className="absolute -left-[1.6rem] bg-white rounded-full">
                  <CircleDashed className="h-5 w-5 text-primary bg-white animate-spin-slow" />
                </div>
                <p className="text-sm font-semibold text-primary">SIF Generation</p>
                <p className="text-xs text-muted-foreground">Pending QCB format validation</p>
              </div>

              <div className="relative">
                <div className="absolute -left-[1.6rem] bg-white rounded-full">
                  <div className="h-5 w-5 rounded-full border-2 border-muted bg-white"></div>
                </div>
                <p className="text-sm font-medium text-muted-foreground">Bank Upload</p>
              </div>

            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
