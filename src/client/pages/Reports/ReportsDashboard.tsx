import { useQuery } from '@tanstack/react-query';
import { 
  Users, CalendarDays, Clock, Banknote, FileSpreadsheet, ArrowRight, 
  Building2, RefreshCw, BarChart3, ChevronRight, Settings2
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Badge } from '@/components/ui';
import ReportsNavTabs from './ReportsNavTabs';

export default function ReportsDashboard() {
  const navigate = useNavigate();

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

  const reportModules = [
    {
      title: 'Head Count Report',
      description: 'Departmental staff distribution, employment statuses, and nationality diversity.',
      path: '/reports/headcount',
      icon: Users,
      badge: 'Workforce',
      color: 'blue',
      metrics: [
        { label: 'Total Headcount', value: headcount.total },
        { label: 'Active Employees', value: headcount.active },
      ]
    },
    {
      title: 'Leave Report',
      description: 'Annual vacation trends, sick leave requests, and pending approval workflows.',
      path: '/reports/leaves',
      icon: CalendarDays,
      badge: 'Vacations',
      color: 'amber',
      metrics: [
        { label: 'Days This Month', value: `${leaves.totalDaysThisMonth} Days` },
        { label: 'Pending Approvals', value: leaves.pendingCount },
      ]
    },
    {
      title: 'Attendance Report',
      description: 'Biometric timesheet records, duty shifts, late arrivals, and overtime hours.',
      path: '/reports/attendance',
      icon: Clock,
      badge: 'Timesheets',
      color: 'indigo',
      metrics: [
        { label: 'Today Attendance', value: `${attendance.attendanceRate}%` },
        { label: 'Present Today', value: `${attendance.presentToday} Staff` },
      ]
    },
    {
      title: 'Salary Report',
      description: 'Monthly payroll registers, basic/allowance breakdown, overtime pay, and WPS compliance.',
      path: '/reports/salary',
      icon: Banknote,
      badge: 'Payroll & WPS',
      color: 'emerald',
      metrics: [
        { label: 'Payroll Expense', value: `QAR ${(payroll.totalNetPay || 0).toLocaleString()}` },
        { label: 'WPS Ready', value: `${payroll.wpsReadyCount} IBANs` },
      ]
    },
    {
      title: 'Employee Report',
      description: 'Master employee census, legal documents (QID/Passport) expiry status, and contact registry.',
      path: '/reports/employees',
      icon: FileSpreadsheet,
      badge: 'Master Census',
      color: 'purple',
      metrics: [
        { label: 'Active Roster', value: headcount.active },
        { label: 'Departments', value: Object.keys(headcount.departments || {}).length },
      ]
    },
    {
      title: 'Advanced Custom Reports',
      description: 'Build dynamic reports using Drag & Drop, generate charts, and schedule automated emails.',
      path: '/reports/advanced',
      icon: Settings2,
      badge: 'Advanced Builder',
      color: 'pink',
      metrics: [
        { label: 'Saved Templates', value: '0' },
        { label: 'Active Schedules', value: '0' },
      ]
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Navigation Tabs */}
      <ReportsNavTabs currentTitle="Hub Overview" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2.5 bg-primary/10 rounded-xl text-primary">
              <BarChart3 className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Reports & Analytics Hub</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Generate, filter, and export comprehensive enterprise HR reports to Excel.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-foreground bg-muted/60 hover:bg-muted rounded-xl transition-all border border-border hover:shadow-sm"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Stats
        </button>
      </div>

      {/* Top Level Summary Cards - All Clickable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link 
          to="/reports/headcount"
          className="bg-card border border-border hover:border-blue-500/50 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-blue-600 transition-colors">
              Active Workforce
            </span>
            <span className="p-2 bg-blue-500/10 text-blue-600 rounded-lg group-hover:scale-110 transition-transform">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-foreground mt-2">{headcount.active}</div>
          <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
            <span>Total {headcount.total} staff registered</span>
            <span className="text-blue-600 font-medium group-hover:underline flex items-center">
              View <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link 
          to="/reports/attendance"
          className="bg-card border border-border hover:border-indigo-500/50 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-indigo-600 transition-colors">
              Today Attendance
            </span>
            <span className="p-2 bg-indigo-500/10 text-indigo-600 rounded-lg group-hover:scale-110 transition-transform">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-indigo-600 mt-2">{attendance.attendanceRate}%</div>
          <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
            <span>{attendance.presentToday} of {attendance.totalActive} present</span>
            <span className="text-indigo-600 font-medium group-hover:underline flex items-center">
              View <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link 
          to="/reports/leaves"
          className="bg-card border border-border hover:border-amber-500/50 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-amber-600 transition-colors">
              Monthly Leave Total
            </span>
            <span className="p-2 bg-amber-500/10 text-amber-600 rounded-lg group-hover:scale-110 transition-transform">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-amber-600 mt-2">{leaves.totalDaysThisMonth} Days</div>
          <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
            <span>{leaves.pendingCount} pending approvals</span>
            <span className="text-amber-600 font-medium group-hover:underline flex items-center">
              View <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link 
          to="/reports/salary"
          className="bg-card border border-border hover:border-emerald-500/50 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-emerald-600 transition-colors">
              Payroll Expense
            </span>
            <span className="p-2 bg-emerald-500/10 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform">
              <Banknote className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            QAR {(payroll.totalNetPay || 0).toLocaleString()}
          </div>
          <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
            <span>Status: {payroll.status}</span>
            <span className="text-emerald-600 font-medium group-hover:underline flex items-center">
              View <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </Link>
      </div>

      {/* 5 Report Module Cards - Fully Clickable & Direct Button Navigation */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-foreground">Enterprise Report Modules</h2>
          <span className="text-xs text-muted-foreground">Click any card or button to launch report</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reportModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                onClick={() => navigate(mod.path)}
                className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-primary hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="p-2.5 bg-primary/10 text-primary rounded-xl group-hover:scale-110 transition-transform">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge tone="slate">{mod.badge}</Badge>
                  </div>
                  
                  <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                    {mod.title}
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </h3>
                  
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    {mod.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-border">
                    {mod.metrics.map((m) => (
                      <div key={m.label} className="bg-muted/40 p-2.5 rounded-xl border border-border/50">
                        <div className="text-[11px] text-muted-foreground font-medium">{m.label}</div>
                        <div className="text-sm font-bold text-foreground mt-0.5">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(mod.path);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs rounded-xl shadow-sm transition-all group-hover:shadow"
                  >
                    <span>Open Full Report</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Department Breakdown Section */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Department Overview</h2>
          </div>
          <Link 
            to="/reports/headcount"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            View Department Report <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {Object.entries(headcount.departments).length === 0 ? (
            <p className="text-xs text-muted-foreground col-span-full">No departments found.</p>
          ) : (
            Object.entries(headcount.departments).map(([dept, count]: [string, any]) => (
              <div 
                key={dept} 
                onClick={() => navigate('/reports/headcount')}
                className="p-3 bg-muted/30 hover:bg-muted/70 border border-border hover:border-primary/40 rounded-xl transition-all cursor-pointer group"
              >
                <div className="text-xs text-muted-foreground font-medium truncate group-hover:text-primary transition-colors">
                  {dept}
                </div>
                <div className="text-lg font-bold text-foreground mt-1">
                  {count} <span className="text-xs font-normal text-muted-foreground">staff</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
