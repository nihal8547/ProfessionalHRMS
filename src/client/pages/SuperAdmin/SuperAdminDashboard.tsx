import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  Building2,
  Users,
  CreditCard,
  TrendingUp,
  ShieldCheck,
  Search,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Clock,
  LogOut,
  ChevronRight,
  X,
  Mail,
  Lock,
  Loader2,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';

interface Tenant {
  id: string;
  nameEn: string;
  nameAr?: string;
  crNumber?: string;
  molId?: string;
  createdAt: string;
  employeeCount: number;
  userCount: number;
  primaryAdminEmail: string;
  subscription: {
    id: string;
    planCode: 'STARTER' | 'GROWTH' | 'ENTERPRISE';
    planName: string;
    status: 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'EXPIRED' | 'CANCELED' | 'SUSPENDED';
    cycle: 'MONTHLY' | 'ANNUAL';
    currentPeriodEnd: string;
    daysRemaining: number;
    maxEmployees: number;
    priceMonthly: string;
  } | null;
}

interface PlatformMetrics {
  totalCompanies: number;
  totalEmployees: number;
  totalUsers: number;
  activeSubscriptions: number;
  trialingSubscriptions: number;
  monthlyRecurringRevenue: number;
}

export default function SuperAdminDashboard() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  // Super Admin Login Form State
  const [adminEmail, setAdminEmail] = useState('admin@webbea.qa');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Platform Dashboard State
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Edit Subscription Modal State
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [editPlanCode, setEditPlanCode] = useState<'STARTER' | 'GROWTH' | 'ENTERPRISE'>('GROWTH');
  const [editStatus, setEditStatus] = useState<string>('ACTIVE');
  const [extendDays, setExtendDays] = useState<number>(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || (user as any)?.isSuperAdmin || user?.companyId === 'PLATFORM_SUPER_ADMIN';

  // Load Dashboard Data
  const loadPlatformData = async () => {
    try {
      setIsLoading(true);
      const [metricsRes, tenantsRes] = await Promise.all([
        api.get('/saas/admin/metrics'),
        api.get('/saas/admin/tenants', {
          params: {
            search: searchTerm,
            status: statusFilter !== 'ALL' ? statusFilter : undefined
          }
        })
      ]);

      setMetrics(metricsRes.data.data);
      setTenants(tenantsRes.data.data.tenants);
    } catch (err: any) {
      console.error('Failed to load platform data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      loadPlatformData();
      const interval = setInterval(() => {
        loadPlatformData();
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [isSuperAdmin, statusFilter]);

  // Handle Search submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuperAdmin) loadPlatformData();
  };

  // Super Admin Direct Login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoginLoading(true);
      setLoginError(null);
      const res = await api.post('/saas/admin/login', {
        email: adminEmail,
        password: adminPassword
      });

      login(res.data.data.accessToken, res.data.data.admin);
    } catch (err: any) {
      setLoginError(err.response?.data?.message || 'Invalid admin credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  // Open Edit Subscription Modal
  const openEditModal = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setEditPlanCode(tenant.subscription?.planCode || 'GROWTH');
    setEditStatus(tenant.subscription?.status || 'ACTIVE');
    setExtendDays(0);
    setUpdateMessage(null);
  };

  // Save Tenant Subscription Changes
  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;

    try {
      setIsUpdating(true);
      setUpdateMessage(null);

      await api.put(`/saas/admin/tenants/${selectedTenant.id}/subscription`, {
        planCode: editPlanCode,
        status: editStatus,
        extendDays: extendDays > 0 ? extendDays : undefined
      });

      setUpdateMessage('Subscription successfully updated!');
      await loadPlatformData();
      setTimeout(() => setSelectedTenant(null), 1200);
    } catch (err: any) {
      setUpdateMessage(err.response?.data?.message || 'Failed to update subscription');
    } finally {
      setIsUpdating(false);
    }
  };

  // Render Login Card if not authenticated as Super Admin
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 text-foreground relative overflow-hidden">
        {/* Glowing Background Blobs */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex p-4 rounded-2xl bg-primary/10 border border-primary/20 shadow-xl mb-4">
              <ShieldCheck className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              SaaS Control Plane
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Webbea Multi-Tenant Platform Administration
            </p>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl">
            <form onSubmit={handleAdminLogin} className="space-y-5">
              {loginError && (
                <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Super Admin Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
                    className="block w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    placeholder="admin@webbea.qa"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Platform Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    required
                    className="block w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    placeholder="••••••••••••"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-[11px] flex items-center justify-between">
                  <span>Default: <code>Admin@Webbea2026!</code></span>
                  <button
                    type="button"
                    onClick={() => setAdminPassword('Admin@Webbea2026!')}
                    className="text-primary hover:underline font-bold"
                  >
                    Auto-Fill
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {loginLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Sign In to SaaS Console <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          </div>

          <div className="mt-8 text-center text-xs text-slate-500">
            Alfa HRMS SaaS • Multi-Tenant GCC Platform Engine
          </div>
        </div>
      </div>
    );
  }

  // Super Admin Control Plane Dashboard
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  SaaS Platform Control Plane
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Live GCC
                  </span>
                </h1>
                <p className="text-xs text-slate-400">
                  Manage all tenant workspaces, subscription tiers, and platform revenue
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadPlatformData}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Refresh Platform Metrics"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={() => navigate('/')}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Layers className="h-4 w-4 text-primary" />
              <span>Tenant View</span>
            </button>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Platform KPI Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Companies</span>
              <Building2 className="h-5 w-5 text-blue-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {metrics?.totalCompanies || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <span className="text-emerald-400 font-semibold">{metrics?.activeSubscriptions || 0} active</span>
              <span>•</span>
              <span className="text-blue-400 font-semibold">{metrics?.trialingSubscriptions || 0} trialing</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Managed Workforce</span>
              <Users className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {metrics?.totalEmployees || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Active employees across all companies
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Monthly Revenue (MRR)</span>
              <CreditCard className="h-5 w-5 text-indigo-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              QAR {Number(metrics?.monthlyRecurringRevenue || 0).toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              ARR: QAR {(Number(metrics?.monthlyRecurringRevenue || 0) * 12).toLocaleString()}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">14-Day Free Trials</span>
              <Clock className="h-5 w-5 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {metrics?.trialingSubscriptions || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Evaluating companies in trial funnel
            </div>
          </div>
        </div>

        {/* Tenant Search & Filters */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search companies by name, CR number, or MOL ID..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs font-medium">
            {['ALL', 'ACTIVE', 'TRIALING', 'SUSPENDED', 'PAST_DUE', 'EXPIRED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === status
                    ? status === 'SUSPENDED'
                      ? 'bg-rose-500 text-white font-bold shadow-sm'
                      : 'bg-primary text-primary-foreground font-bold shadow-sm'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Tenants Table */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
            <table className="w-full text-left text-xs text-slate-300 min-w-[850px] whitespace-nowrap">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-6">Company / Organization</th>
                  <th className="py-4 px-6">Primary Admin</th>
                  <th className="py-4 px-6">Plan Tier</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Seat Usage</th>
                  <th className="py-4 px-6">Renewal / Period End</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                      Loading tenant workspaces...
                    </td>
                  </tr>
                ) : tenants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No companies match your search criteria.
                    </td>
                  </tr>
                ) : (
                  tenants.map((t) => {
                    const sub = t.subscription;
                    const isTrial = sub?.status === 'TRIALING';
                    const isPastDue = sub?.status === 'PAST_DUE';
                    const isActive = sub?.status === 'ACTIVE';
                    const isSuspended = sub?.status === 'SUSPENDED';
                    const isExpired = sub?.status === 'EXPIRED';

                    return (
                      <tr key={t.id} className="hover:bg-slate-850/50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="font-bold text-white text-sm">
                            {t.nameEn}
                          </div>
                          {t.nameAr && <div className="text-[11px] text-slate-400 font-arabic">{t.nameAr}</div>}
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            CR: {t.crNumber || 'N/A'} {t.molId && `• Mol: ${t.molId}`}
                          </div>
                        </td>

                        <td className="py-4 px-6">
                          <div className="text-slate-300 font-medium">{t.primaryAdminEmail}</div>
                          <div className="text-[10px] text-slate-500">
                            Created: {new Date(t.createdAt).toLocaleDateString()}
                          </div>
                        </td>

                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            sub?.planCode === 'ENTERPRISE'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              : sub?.planCode === 'GROWTH'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                          }`}>
                            {sub?.planCode || 'GROWTH'}
                          </span>
                        </td>

                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                            isSuspended
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 ring-1 ring-rose-500/30'
                              : isActive
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : isTrial
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : isPastDue
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              isSuspended ? 'bg-rose-500 animate-pulse' : isActive ? 'bg-emerald-400' : isTrial ? 'bg-blue-400' : 'bg-rose-400'
                            }`}></span>
                            {sub?.status || 'TRIALING'}
                            {isTrial && sub && ` (${sub.daysRemaining}d left)`}
                          </span>
                        </td>

                        <td className="py-4 px-6">
                          <div className="font-semibold text-white">
                            {t.employeeCount} <span className="text-slate-500 font-normal">/ {sub?.maxEmployees || 20}</span>
                          </div>
                          <div className="w-24 h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, (t.employeeCount / (sub?.maxEmployees || 20)) * 100)}%`
                              }}
                            ></div>
                          </div>
                        </td>

                        <td className="py-4 px-6 text-slate-400">
                          {sub?.currentPeriodEnd ? (
                            <div>
                              <div>{new Date(sub.currentPeriodEnd).toLocaleDateString()}</div>
                              <div className="text-[10px] text-slate-500 capitalize">{sub.cycle.toLowerCase()} cycle</div>
                            </div>
                          ) : (
                            'N/A'
                          )}
                        </td>

                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => openEditModal(t)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs flex items-center gap-1.5 ml-auto transition-colors border border-slate-700/60"
                          >
                            <Sliders className="h-3.5 w-3.5 text-primary" />
                            <span>Manage</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Manage Subscription Modal */}
        {selectedTenant && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
              <button
                onClick={() => setSelectedTenant(null)}
                className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-6">
                <div className="flex items-center gap-2 mb-1">
                  <Building2 className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-bold text-white">
                    {selectedTenant.nameEn}
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Update subscription plan tier, status, or grant free trial extension
                </p>
              </div>

              {updateMessage && (
                <div className="mb-4 p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                  {updateMessage}
                </div>
              )}

              <form onSubmit={handleSaveSubscription} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    Plan Tier
                  </label>
                  <select
                    value={editPlanCode}
                    onChange={(e) => setEditPlanCode(e.target.value as any)}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="STARTER">Starter Tier (QAR 199/mo • 20 Seats)</option>
                    <option value="GROWTH">Growth WPS & Payroll (QAR 499/mo • 100 Seats)</option>
                    <option value="ENTERPRISE">Enterprise Suite (QAR 999/mo • 5,000 Seats)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    Subscription Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="ACTIVE">ACTIVE (Full access)</option>
                    <option value="TRIALING">TRIALING (14-day free trial)</option>
                    <option value="SUSPENDED">SUSPENDED (Lock Workspace & Block Login)</option>
                    <option value="PAST_DUE">PAST_DUE (Payment failed / grace period)</option>
                    <option value="EXPIRED">EXPIRED (License finished)</option>
                    <option value="CANCELED">CANCELED (Terminated)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    Extend Period / Trial Days
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={extendDays}
                      onChange={(e) => setExtendDays(parseInt(e.target.value) || 0)}
                      className="w-24 py-2 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExtendDays(14)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                      >
                        +14 Days
                      </button>
                      <button
                        type="button"
                        onClick={() => setExtendDays(30)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                      >
                        +30 Days
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedTenant(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold flex items-center gap-1.5 disabled:opacity-50 shadow-md shadow-primary/20"
                  >
                    {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
