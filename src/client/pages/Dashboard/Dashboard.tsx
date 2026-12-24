import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users, AlertTriangle, FileText, Moon, Sun, Plane, ArrowRight,
  UserPlus, FileSignature, UploadCloud, RefreshCw, Search,
  ArrowUpDown, Filter, CheckCircle2, ClipboardCheck, Building2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { addDays, format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import api from '@/lib/api';
import { StatusCard } from '@/components/ui/StatusCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DigitalIdCardModal } from '@/components/corporate/DigitalIdCardModal';

const CHART_COLORS = ['#F7931E', '#3B82F6', '#EC4899', '#4F46E5', '#10B981', '#8B5CF6'];

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [idCardOpen, setIdCardOpen] = useState(false);

  // Headcount Trend Filters
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedMonths, setSelectedMonths] = useState<number>(6);

  // Upcoming Expiries Table Controls
  const [expirySearch, setExpirySearch] = useState('');
  const [expirySortAsc, setExpirySortAsc] = useState(true);
  const [expiryPriorityFilter, setExpiryPriorityFilter] = useState<'ALL' | 'High' | 'Medium' | 'Low'>('ALL');
  const [showExpirySearch, setShowExpirySearch] = useState(false);

  const { data: metrics, isLoading: isMetricsLoading, isFetching: isFetchingMetrics } = useQuery({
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

  // Available departments from real data
  const departments = useMemo(() => {
    const byDept = reportSummary?.headcount?.byDepartment || {};
    return Object.keys(byDept).sort();
  }, [reportSummary]);

  // Real cumulative headcount trend over last N months from employee joinDates
  const headcountTrendData = useMemo(() => {
    const emps: any[] = headcountReport?.employees || [];
    const filtered = selectedDept === 'ALL'
      ? emps
      : emps.filter((e) => (e.department || 'General') === selectedDept);

    const now = new Date();
    const points = [];
    for (let i = selectedMonths - 1; i >= 0; i--) {
      const targetMonth = subMonths(now, i);
      const monthEnd = endOfMonth(targetMonth);
      const monthStart = startOfMonth(targetMonth);

      const totalUpToMonth = filtered.filter((e) => {
        if (!e.joinDate) return true;
        return new Date(e.joinDate) <= monthEnd;
      }).length;

      const joinedThisMonth = filtered.filter((e) => {
        if (!e.joinDate) return false;
        const jd = new Date(e.joinDate);
        return jd >= monthStart && jd <= monthEnd;
      }).length;

      points.push({
        label: format(targetMonth, 'MMM yyyy'),
        shortLabel: format(targetMonth, 'MMM'),
        headcount: totalUpToMonth,
        joined: joinedThisMonth,
      });
    }
    return points;
  }, [headcountReport, selectedDept, selectedMonths]);

  // Donut chart data: Employees by Department
  const departmentDonutData = useMemo(() => {
    const byDept: Record<string, number> = reportSummary?.headcount?.byDepartment || {};
    const total = reportSummary?.headcount?.total || 0;
    return Object.entries(byDept)
      .map(([name, count], idx) => ({
        name,
        value: count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [reportSummary]);

  // Upcoming Expiries enriched + filtered + sorted
  const filteredExpiries = useMemo(() => {
    const raw: any[] = metrics?.expiriesList || [];
    const today = new Date();
    return raw
      .map((item, idx) => {
        const priority = item.daysLeft <= 7 ? 'High' : item.daysLeft <= 15 ? 'Medium' : 'Low';
        const statusLabel = item.daysLeft <= 7 ? 'Critical' : item.daysLeft <= 15 ? 'Expiring Soon' : 'Upcoming';
        const expiryDate = format(addDays(today, item.daysLeft), 'yyyy-MM-dd');
        const dotColor = CHART_COLORS[idx % CHART_COLORS.length];
        return {
          ...item,
          priority,
          statusLabel,
          expiryDate,
          dotColor,
        };
      })
      .filter((item) => {
        if (expiryPriorityFilter !== 'ALL' && item.priority !== expiryPriorityFilter) return false;
        if (expirySearch.trim()) {
          const q = expirySearch.toLowerCase();
          return item.name?.toLowerCase().includes(q) || item.type?.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => (expirySortAsc ? a.daysLeft - b.daysLeft : b.daysLeft - a.daysLeft));
  }, [metrics, expiryPriorityFilter, expirySearch, expirySortAsc]);

  const totalEmployees = reportSummary?.headcount?.total ?? (metrics ? metrics.activeWorkforce.active + metrics.activeWorkforce.terminated : 0);
  const onLeaveCount = reportSummary?.headcount?.onLeave ?? metrics?.todayLeaves?.length ?? 0;
  const pendingCount = pendingApprovals.length;
  const expiringCount = metrics?.expiriesList?.length ?? 0;

  // Mini bar sparkline data from headcount trend
  const miniBarData = headcountTrendData.slice(-6).map((d) => ({ name: d.shortLabel, v: d.headcount }));

  if (isMetricsLoading || isSummaryLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-muted/50 border border-border" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 h-80 rounded-xl bg-muted/50 border border-border" />
          <div className="h-80 rounded-xl bg-muted/50 border border-border" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Highlights Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[16px] sm:text-[18px] font-semibold text-foreground tracking-tight">
          Highlights
        </h1>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isFetchingMetrics}
          className="rounded-xl"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetchingMetrics ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      {/* Compliance / Labor Law Notices */}
      {(metrics?.attendance?.isRamadan || metrics?.isSummerBanActive) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {metrics?.attendance?.isRamadan && (
            <div className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Moon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-medium text-foreground text-[13px]">Ramadan Working Hours</h4>
                <p className="text-muted-foreground text-xs truncate">Standard schedule reduced to 6 hours/day under Qatar Labor Law.</p>
              </div>
            </div>
          )}
          {metrics?.isSummerBanActive && (
            <div className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[#F7931E]/12 text-[#F7931E] flex items-center justify-center shrink-0">
                <Sun className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-medium text-foreground text-[13px]">Summer Midday Work Ban</h4>
                <p className="text-muted-foreground text-xs truncate">Outdoor work prohibited 10:00 AM – 3:30 PM (Jun 1 – Sep 15).</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatusCard
          title="Total Employees"
          value={String(totalEmployees).padStart(2, '0')}
          icon={Users}
          variant="orange"
          rightVisual={
            miniBarData.length > 0 ? (
              <div className="w-20 h-11">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={miniBarData}>
                    <Bar dataKey="v" fill="#F7931E" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null
          }
        >
          <div className="flex items-center justify-between text-xs">
            <span>{reportSummary?.headcount?.active ?? metrics?.activeWorkforce?.active ?? 0} Active</span>
            <Link to="/employees" className="text-[#F7931E] font-medium hover:underline">View all</Link>
          </div>
        </StatusCard>

        <StatusCard
          title="On Leave"
          value={String(onLeaveCount).padStart(2, '0')}
          unit="Today"
          icon={Plane}
          variant="primary"
        >
          <div className="flex items-center justify-between text-xs">
            <span>{metrics?.todayLeaves?.length || 0} scheduled today</span>
            <Link to="/leaves" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">Leave hub</Link>
          </div>
        </StatusCard>

        <StatusCard
          title="Pending Approvals"
          value={String(pendingCount).padStart(2, '0')}
          icon={ClipboardCheck}
          variant="purple"
        >
          <div className="flex items-center justify-between text-xs">
            <span>Leaves, loans, expenses & OT</span>
            <Link to="/approvals" className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">Review</Link>
          </div>
        </StatusCard>

        <StatusCard
          title="Documents Expiring"
          value={String(expiringCount).padStart(2, '0')}
          unit="30 Days"
          icon={AlertTriangle}
          variant="danger"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="text-rose-600 dark:text-rose-400 font-medium">
              {metrics?.criticalExpiries || 0} critical (&le;15d)
            </span>
            <Link to="/compliance/expiry" className="text-rose-600 dark:text-rose-400 font-medium hover:underline">Tracker</Link>
          </div>
        </StatusCard>
      </div>

      {/* Middle Row: Headcount Trend Area Chart (2 cols) + Department Donut Chart (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Large Orange Gradient Area Chart */}
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">Headcount Trend</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Cumulative workforce growth based on employee join dates</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={selectedMonths}
                onChange={(e) => setSelectedMonths(Number(e.target.value))}
                className="h-8 px-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
              >
                <option value={3}>Last 3 Months</option>
                <option value={6}>Last 6 Months</option>
                <option value={12}>Last 12 Months</option>
              </select>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={headcountTrendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="headcountOrangeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F7931E" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#F7931E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="shortLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-xs min-w-[140px]">
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <span className="font-semibold text-foreground">{data.label}</span>
                          {data.joined > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{data.joined} joined</span>
                          )}
                        </div>
                        <div className="text-muted-foreground">
                          Headcount: <strong className="text-foreground">{data.headcount}</strong>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-[#F7931E] rounded-full" style={{ width: '100%' }} />
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="headcount"
                  stroke="#F7931E"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#headcountOrangeGradient)"
                  activeDot={{ r: 5, fill: '#F7931E', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart: Employees by Department */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
              <h2 className="text-[15px] font-semibold text-foreground">Employees by Department</h2>
            </div>
            <Link to="/reports/headcount" className="text-xs text-muted-foreground hover:text-foreground">
              Details
            </Link>
          </div>

          {departmentDonutData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-xs text-muted-foreground">
              No department data available yet.
            </div>
          ) : (
            <>
              <div className="relative h-[180px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departmentDonutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {departmentDonutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any) => [`${value} employees`, name]}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] text-muted-foreground font-medium">Total Staff</span>
                  <span className="text-2xl font-bold text-foreground leading-tight tabular-nums">{totalEmployees}</span>
                </div>
              </div>

              {/* Legend Chips Below */}
              <div className="grid grid-cols-2 gap-2 mt-3">
                {departmentDonutData.slice(0, 6).map((dept) => (
                  <div
                    key={dept.name}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border/60 text-xs min-w-0"
                    title={`${dept.name}: ${dept.value} (${dept.pct}%)`}
                  >
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: dept.color }} />
                    <span className="text-muted-foreground truncate flex-1">{dept.name}:</span>
                    <span className="font-semibold text-foreground shrink-0">{dept.pct}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Row: Upcoming Expiries Table (2 cols) + Quick Actions Card (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Table: Upcoming Expiries */}
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden">
          <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#F7931E]" strokeWidth={1.75} />
              <h2 className="text-[15px] font-semibold text-foreground">Upcoming Expiries</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showExpirySearch && (
                <input
                  type="text"
                  value={expirySearch}
                  onChange={(e) => setExpirySearch(e.target.value)}
                  placeholder="Search employee or doc..."
                  className="h-8 px-2.5 rounded-lg border border-border bg-muted/40 text-xs text-foreground focus:outline-none focus:border-[#F7931E] w-44"
                  autoFocus
                />
              )}
              <button
                type="button"
                onClick={() => setShowExpirySearch((s) => !s)}
                className="h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                title="Search Expiries"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpirySortAsc((s) => !s)}
                className="h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted/60 flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                Sort
              </button>
              <div className="relative flex items-center">
                <Filter className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                <select
                  value={expiryPriorityFilter}
                  onChange={(e) => setExpiryPriorityFilter(e.target.value as any)}
                  className="h-8 pl-7 pr-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
                >
                  <option value="ALL">Filter: All</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-[13px] min-w-[540px]">
              <thead className="bg-muted/60 text-muted-foreground border-b border-border text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="text-left font-semibold py-3.5 px-5">Employee</th>
                  <th className="text-left font-semibold py-3.5 px-4">Document</th>
                  <th className="text-left font-semibold py-3.5 px-4">Expiry Date</th>
                  <th className="text-left font-semibold py-3.5 px-4">Status</th>
                  <th className="text-left font-semibold py-3.5 px-5">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredExpiries.slice(0, 6).map((doc, idx) => (
                  <tr key={idx} className="hover:bg-[#F7931E]/[0.04] dark:hover:bg-muted/40 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-foreground">
                      <div className="flex items-center gap-2.5">
                        <span className="h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0" style={{ backgroundColor: doc.dotColor }}>
                          {doc.name?.[0]?.toUpperCase() || 'E'}
                        </span>
                        <span className="truncate max-w-[180px]">{doc.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-xs font-medium text-foreground">
                        {doc.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground tabular-nums">{doc.expiryDate}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone={doc.priority === 'High' ? 'rose' : doc.priority === 'Medium' ? 'orange' : 'sky'}>
                        {doc.statusLabel} ({doc.daysLeft}d)
                      </Badge>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-foreground">{doc.priority}</td>
                  </tr>
                ))}
                {filteredExpiries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                      <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto mb-1.5 opacity-80" />
                      No matching documents expiring within 30 days.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side Card: Quick Actions */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">Quick Actions</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Common HR workflows in one click
            </p>

            <div className="mt-4 space-y-2.5">
              <Link
                to="/employees"
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-[#F7931E]/12 text-[#F7931E] flex items-center justify-center shrink-0">
                    <UserPlus className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-foreground">Add Employee</div>
                    <div className="text-[11px] text-muted-foreground truncate">Onboard staff & QID profile</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
              </Link>

              <Link
                to="/letters"
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <FileSignature className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-foreground">Generate Letter</div>
                    <div className="text-[11px] text-muted-foreground truncate">Salary certificates & NOCs</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
              </Link>

              <Link
                to="/documents"
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <UploadCloud className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-foreground">Upload Document</div>
                    <div className="text-[11px] text-muted-foreground truncate">Company CR, licenses & cards</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
              </Link>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
            <Link to="/payroll" className="flex-1">
              <Button variant="outline" size="sm" className="w-full rounded-xl">
                <FileText className="h-3.5 w-3.5 mr-1.5" />
                WPS Payroll
              </Button>
            </Link>
            <Link to="/employees" className="flex-1">
              <Button variant="primary" size="sm" className="w-full rounded-xl">
                Directory <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Digital Corporate ID Modal */}
      <DigitalIdCardModal isOpen={idCardOpen} onClose={() => setIdCardOpen(false)} />
    </div>
  );
}
