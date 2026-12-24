import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useQuery } from "@tanstack/react-query";
import { AIChatWidget } from "@/components/ai/AIChatWidget";
import {
  Bell,
  User,
  Users,
  LayoutDashboard,
  FileText,
  Settings,
  ShieldAlert,
  LogOut,
  Sun,
  Moon,
  CalendarDays,
  Calculator,
  Banknote,
  Briefcase,
  Mail,
  Inbox,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  CircleDot,
  Star,
  UserMinus,
  BarChart3,
  Menu,
  X,
  CreditCard,
  Sparkles,
  Fingerprint,
  Lock,
  Smartphone,
  Terminal,
  ShieldCheck,
  Search,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { DigitalIdCardModal } from "@/components/corporate/DigitalIdCardModal";
import { CorporateMobileActionHub } from "@/components/corporate/CorporateMobileActionHub";
import PlanUpgradeModal from "@/components/saas/PlanUpgradeModal";
import { SuspendedWorkspaceModal } from "@/components/saas/SuspendedWorkspaceModal";
import PwaInstallPrompt from "@/components/pwa/PwaInstallPrompt";
import OfflineBanner from "@/components/pwa/OfflineBanner";
import { DeveloperDiagnosticsModal } from "@/components/dev/DeveloperDiagnosticsModal";

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [alertsCount, setAlertsCount] = useState(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Core']);
  const [isMinimized, setIsMinimized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [actionHubOpen, setActionHubOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Close mobile drawer whenever location changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    // Fetch unread expiry alerts
    const fetchAlerts = async () => {
      try {
        const { data } = await api.get("/alerts/unread-count");
        setAlertsCount(data.count || 0);
      } catch (e) {
        // Fallback silently if offline or endpoint not yet configured
      }
    };
    fetchAlerts();
  }, []);

  const isEmployeeRole = user?.role?.toUpperCase() === 'EMPLOYEE';

  const { data: pendingApprovalsData } = useQuery({
    queryKey: ['pending-approvals-count'],
    queryFn: async () => {
      const res = await api.get('/approvals/pending');
      return Array.isArray(res.data?.data) ? res.data.data.length : 0;
    },
    enabled: Boolean(user && !isEmployeeRole),
    staleTime: 30 * 1000,
  });
  const pendingApprovalsCount = pendingApprovalsData || 0;

  const { data: searchResults = [], isFetching: isSearching } = useQuery({
    queryKey: ['global-employee-search', globalSearch.trim()],
    queryFn: async () => {
      const res = await api.get('/employees', { params: { search: globalSearch.trim(), limit: 6 } });
      return res.data?.data || [];
    },
    enabled: globalSearch.trim().length >= 2 && !isEmployeeRole,
    staleTime: 10 * 1000,
  });

  const { data: subResponse } = useQuery({
    queryKey: ['saas-subscription'],
    queryFn: async () => {
      const res = await api.get('/saas/subscription');
      return res.data?.data || res.data;
    },
    staleTime: 30 * 1000,
    retry: false,
  });

  // Extract subscription data safely
  const subscription = subResponse?.plan ? subResponse : subResponse?.data;
  const currentPlan = subscription?.plan;
  const activePlanName = currentPlan?.nameEn || (user?.isSuperAdmin ? 'Enterprise' : 'Corporate');

  const isPlatformDev = Boolean(
    user?.isSuperAdmin ||
    user?.role === 'SUPER_ADMIN' ||
    user?.companyId === 'PLATFORM_SUPER_ADMIN' ||
    user?.email === 'admin@webbea.qa'
  );

  const [devDiagnosticsOpen, setDevDiagnosticsOpen] = useState(false);
  const [selectedDevCompany, setSelectedDevCompany] = useState<string>(() => {
    return localStorage.getItem('dev_selected_company_id') || 'ALL';
  });

  const { data: devCompanies } = useQuery({
    queryKey: ['dev-companies-list'],
    queryFn: async () => {
      const res = await api.get('/dev/companies');
      return res.data.data;
    },
    enabled: isPlatformDev
  });

  const handleDevCompanyChange = (companyId: string) => {
    setSelectedDevCompany(companyId);
    if (companyId === 'ALL') {
      localStorage.removeItem('dev_selected_company_id');
    } else {
      localStorage.setItem('dev_selected_company_id', companyId);
    }
    window.location.reload();
  };

  const isSuperUser = Boolean(
    isPlatformDev ||
    currentPlan?.code === 'ENTERPRISE'
  );

  // Parse allowed modules (case-insensitive Set)
  const allowedModulesList: string[] = isSuperUser
    ? [
        'CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS',
        'PAYROLL', 'WPS', 'LOANS', 'EXPENSES', 'LETTERS', 'SETTLEMENTS',
        'DEVICES', 'RECRUITMENT', 'PERFORMANCE', 'AI', 'REPORTS'
      ]
    : (currentPlan?.allowedModules || ['CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS']);

  const allowedModulesSet = new Set(allowedModulesList.map((m: string) => m.toUpperCase()));

  const isModuleLocked = (mod?: string) => {
    if (!mod) return false;
    if (isSuperUser) return false;
    return !allowedModulesSet.has(mod.toUpperCase());
  };

  const navGroups = [
    {
      title: 'Core',
      icon: LayoutDashboard,
      items: [
        { name: 'Dashboard', path: '/' },
        { name: 'Approvals Inbox', path: '/approvals', requiredModule: 'approvals' },
        { name: 'Employees', path: '/employees', requiredModule: 'employees', planModule: 'CORE' },
        { name: 'Recruitment', path: '/recruitment', requiredModule: 'recruitment', planModule: 'RECRUITMENT' },
      ]
    },
    {
      title: 'Time & Attendance',
      icon: CalendarDays,
      items: [
        { name: 'Daily Attendance', path: '/attendance', requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Timesheets', path: '/attendance/timesheets', requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Duty Scheduler', path: '/attendance/scheduler', requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Overtime Requests', path: '/attendance/overtime', requiredModule: 'overtime', planModule: 'ATTENDANCE' },
        { name: 'Leaves & Vacations', path: '/leaves', requiredModule: 'leaves', planModule: 'LEAVES' },
      ]
    },
    {
      title: 'Performance',
      icon: Star,
      items: [
        { name: 'Appraisals', path: '/performance/appraisals', requiredModule: 'performance', planModule: 'PERFORMANCE' },
        { name: 'Disciplinary', path: '/performance/disciplinary', requiredModule: 'performance', planModule: 'PERFORMANCE' },
      ]
    },
    {
      title: 'Offboarding & Travel',
      icon: UserMinus,
      items: [
        { name: 'Offboarding Hub', path: '/offboarding/hub', requiredModule: 'offboarding', planModule: 'SETTLEMENTS' },
        { name: 'Flight Tickets', path: '/offboarding/tickets', requiredModule: 'offboarding', planModule: 'SETTLEMENTS' },
      ]
    },
    {
      title: 'Finance & Claims',
      icon: Banknote,
      items: [
        { name: 'Payroll & WPS', path: '/payroll', requiredModule: 'payroll', planModule: 'PAYROLL' },
        { name: 'Loans & Advances', path: '/loans', requiredModule: 'loans', planModule: 'LOANS' },
        { name: 'Expenses & Claims', path: '/expenses', requiredModule: 'expenses', planModule: 'EXPENSES' },
        { name: 'Final Settlements', path: '/settlements', requiredModule: 'settlements', planModule: 'SETTLEMENTS' },
      ]
    },
    {
      title: 'Reports & Analytics',
      icon: BarChart3,
      items: [
        { name: 'Reports Hub', path: '/reports', planModule: 'REPORTS' },
        { name: 'Head Count Report', path: '/reports/headcount' },
        { name: 'Leave Report', path: '/reports/leaves', planModule: 'LEAVES' },
        { name: 'Attendance Report', path: '/reports/attendance', planModule: 'ATTENDANCE' },
        { name: 'Salary Report', path: '/reports/salary', planModule: 'PAYROLL' },
        { name: 'Employee Report', path: '/reports/employees', planModule: 'CORE' },
      ]
    },
    {
      title: 'Administration',
      icon: FileText,
      items: [
        { name: 'Company Documents', path: '/documents', requiredModule: 'documents', planModule: 'DOCUMENTS' },
        { name: 'Letters & NOCs', path: '/letters', planModule: 'LETTERS' },
        { name: 'Compliance & Expiry', path: '/compliance/expiry', requiredModule: 'compliance', planModule: 'DOCUMENTS' },
      ]
    },
    {
      title: 'Configuration',
      icon: Settings,
      items: [
        { name: 'Settings', path: '/settings', requiredModule: 'settings' },
      ]
    }
  ];

  const essNavGroup = [
    {
      title: 'Self Service',
      icon: Users,
      items: [
        { name: 'My Dashboard', path: '/ess/dashboard' },
        { name: 'My Profile', path: '/ess/profile' },
        { name: 'My Payslips', path: '/ess/payslips' },
        { name: 'My Leaves', path: '/ess/leaves' },
        { name: 'My Appraisals', path: '/ess/appraisals' },
      ]
    }
  ];

  const isEmployee = user?.role?.toUpperCase() === 'EMPLOYEE';
  const { hasPermission } = useAuth();
  
  const filterGroupItems = (groups: typeof navGroups) => {
    return groups.map(group => ({
      ...group,
      items: group.items.filter(item => {
        if (!('requiredModule' in item) || !item.requiredModule) return true;
        return hasPermission(item.requiredModule as string);
      })
    })).filter(group => group.items.length > 0);
  };

  const activeNavGroups = isEmployee ? filterGroupItems(essNavGroup) : filterGroupItems(navGroups);

  const displayName = user?.email ? user.email.split('@')[0].replace(/[._]/g, ' ') : 'Admin';
  const todayLabel = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="h-screen overflow-hidden bg-surface flex flex-col md:flex-row antialiased print:h-auto print:overflow-visible print:bg-white">
      {/* Light Grey Sidebar */}
      <aside className={`bg-sidebar text-foreground border-r border-border flex flex-col relative z-30 transition-all duration-200 ease-in-out hidden md:flex ${isMinimized ? 'w-[72px]' : 'w-[248px]'} print:hidden`}>
        
        {/* Brand / Logo + Collapse Button */}
        <div className={`h-16 flex items-center shrink-0 transition-all duration-200 ${isMinimized ? 'px-3 justify-center' : 'px-4 justify-between'}`}>
          <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
            <div className="h-8 w-8 rounded-lg bg-[#F7931E]/12 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path d="M4 17L9.5 7H12.5L7 17H4Z" fill="#F7931E" />
                <path d="M9.5 17L15 7H18L12.5 17H9.5Z" fill="#F7931E" fillOpacity="0.75" />
                <path d="M15 17L18.5 10.5H21L17.5 17H15Z" fill="#F7931E" fillOpacity="0.45" />
              </svg>
            </div>
            {!isMinimized && (
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-bold tracking-tight text-foreground truncate">Alfa HRMS</span>
                <span className="text-[10px] text-muted-foreground font-medium truncate">{activePlanName} Workspace</span>
              </div>
            )}
          </Link>
          {!isMinimized && (
            <button
              onClick={() => setIsMinimized(true)}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {isMinimized && (
          <div className="px-2 pb-2 flex justify-center">
            <button
              onClick={() => setIsMinimized(false)}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Navigation list */}
        <nav className={`flex-1 py-2 overflow-y-auto overflow-x-hidden scrollbar-custom space-y-1 ${isMinimized ? 'px-2' : 'px-3'}`}>
          {activeNavGroups.map((group) => {
            const hasActiveChild = group.items.some(item => location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path)));
            const isExpanded = expandedGroups.includes(group.title);
            const Icon = group.icon;
            
            return (
              <div key={group.title} className="mb-0.5">
                <button 
                  onClick={() => {
                    if (isMinimized) {
                      setIsMinimized(false);
                      if (!isExpanded) setExpandedGroups([...expandedGroups, group.title]);
                    } else {
                      if (isExpanded) setExpandedGroups(expandedGroups.filter(g => g !== group.title));
                      else setExpandedGroups([...expandedGroups, group.title]);
                    }
                  }}
                  className={`flex items-center w-full py-2 rounded-xl transition-all text-[13px] ${
                    isMinimized ? 'justify-center px-0 h-10' : 'justify-between px-3'
                  } ${
                    hasActiveChild && !isExpanded
                      ? 'bg-card text-foreground font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-border'
                      : hasActiveChild
                        ? 'text-foreground font-semibold'
                        : 'text-muted-foreground font-medium hover:text-foreground hover:bg-card/60'
                  }`}
                  title={isMinimized ? group.title : undefined}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${hasActiveChild ? 'text-foreground' : 'text-muted-foreground'}`} strokeWidth={1.75} />
                    {!isMinimized && (
                      <span className="truncate">{group.title}</span>
                    )}
                  </div>
                  
                  {!isMinimized && (
                    <div className="flex items-center gap-1.5">
                      {group.title === 'Core' && pendingApprovalsCount > 0 && !isExpanded && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] leading-none bg-rose-500 text-white font-semibold">
                          {pendingApprovalsCount}
                        </span>
                      )}
                      {group.title === 'Administration' && alertsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] leading-none bg-rose-500 text-white font-semibold">
                          {alertsCount}
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </div>
                  )}
                </button>

                {isExpanded && !isMinimized && (
                  <div className="mt-1 ml-[19px] pl-3 border-l border-border space-y-0.5 pr-1">
                    {group.items.map((item) => {
                      const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                      const isLocked = 'planModule' in item && isModuleLocked((item as any).planModule);
                      const isApprovals = item.path === '/approvals';

                      if (isLocked) {
                        return (
                          <button
                            key={item.path}
                            type="button"
                            onClick={() => {
                              window.dispatchEvent(new CustomEvent('plan:upgrade_required', {
                                detail: {
                                  requiredModule: (item as any).planModule,
                                  currentPlan: activePlanName,
                                }
                              }));
                            }}
                            className="relative flex items-center justify-between w-full px-2.5 py-1.5 text-[13px] rounded-lg transition-colors text-muted-foreground/60 hover:text-[#F7931E] hover:bg-[#F7931E]/10 cursor-pointer text-left before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-border"
                            title={`Upgrade to unlock ${item.name}`}
                          >
                            <span className="truncate">{item.name}</span>
                            <Lock className="h-3 w-3 shrink-0 ml-1.5 opacity-70" />
                          </button>
                        );
                      }

                      return (
                        <Link 
                          key={item.path}
                          to={item.path} 
                          className={`relative flex items-center justify-between px-2.5 py-1.5 text-[13px] rounded-xl transition-all before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-border ${
                            isActive 
                              ? 'bg-card text-foreground font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-border' 
                              : 'text-muted-foreground hover:text-foreground hover:bg-card/60'
                          }`}
                        >
                          <span className="truncate">{item.name}</span>
                          {isApprovals && pendingApprovalsCount > 0 && (
                            <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] leading-none bg-rose-500 text-white font-semibold shrink-0">
                              {pendingApprovalsCount > 99 ? '99+' : pendingApprovalsCount}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Sidebar Footer: Dark Mode, Settings, Logout, User Card */}
        <div className={`border-t border-border p-3 space-y-1.5 shrink-0 ${isMinimized ? 'px-2' : ''}`}>
          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`flex items-center w-full py-1.5 rounded-lg text-[13px] text-muted-foreground hover:text-foreground hover:bg-card/60 transition-colors ${isMinimized ? 'justify-center px-0' : 'justify-between px-2.5'}`}
            title="Toggle Dark Mode"
          >
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#F7931E]" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
              {!isMinimized && <span>Dark Mode</span>}
            </div>
            {!isMinimized && (
              <span className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${theme === 'dark' ? 'bg-[#F7931E] justify-end' : 'bg-border justify-start'}`}>
                <span className="h-3.5 w-3.5 rounded-full bg-white shadow-xs" />
              </span>
            )}
          </button>

          {/* Settings */}
          <Link
            to="/settings"
            className={`flex items-center w-full py-1.5 rounded-lg text-[13px] transition-colors ${
              location.pathname.startsWith('/settings')
                ? 'bg-card text-foreground font-semibold shadow-xs border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-card/60'
            } ${isMinimized ? 'justify-center px-0' : 'gap-2.5 px-2.5'}`}
            title="Settings"
          >
            <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!isMinimized && <span>Settings</span>}
          </Link>

          {/* User Card with Signout Icon */}
          <div
            className={`mt-2 flex items-center rounded-xl bg-card border border-border p-2 transition-colors ${isMinimized ? 'flex-col gap-2 justify-center' : 'justify-between gap-2'}`}
          >
            <Link
              to="/ess/profile"
              className={`flex items-center min-w-0 hover:opacity-85 transition-opacity ${isMinimized ? 'justify-center' : 'gap-2.5 flex-1'}`}
              title={user?.email || 'Profile'}
            >
              <div className="h-8 w-8 rounded-full bg-[#F7931E]/15 text-[#C26D08] dark:text-[#F7931E] flex items-center justify-center text-xs font-bold shrink-0">
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              {!isMinimized && (
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-foreground truncate capitalize">{displayName}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{user?.role?.replace('_', ' ')}</div>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Container */}
          <div className="relative w-[85%] max-w-[320px] bg-card text-card-foreground shadow-2xl flex flex-col h-full z-50 animate-in slide-in-from-left duration-300 ease-out border-r border-border">
            {/* Drawer Header */}
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 bg-foreground text-background rounded-lg flex items-center justify-center font-bold text-xs tracking-wider shadow-sm">
                  QA
                </div>
                <Link to="/settings/subscription" onClick={() => setMobileMenuOpen(false)} className="hover:opacity-85 transition-opacity">
                  <span className="text-sm font-semibold tracking-tight block">HRMS Qatar</span>
                  <span className="text-[10px] text-primary uppercase tracking-wider font-bold flex items-center gap-1">
                    <Sparkles className="h-2.5 w-2.5" />
                    {activePlanName} Plan
                  </span>
                </Link>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* User Info Bar in Drawer */}
            <div className="p-3.5 mx-3 my-2 rounded-2xl bg-muted/40 border border-border/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center text-sm font-bold shadow-sm">
                  {user?.email?.[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-foreground truncate">{user?.email?.split('@')[0]}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{user?.email}</div>
                  <div className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 bg-background border border-border rounded text-[9px] font-medium uppercase text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {user?.role?.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Corporate One-Tap Actions */}
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-border/50">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIdCardModalOpen(true);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-card hover:bg-muted border border-border text-[11px] font-semibold text-foreground flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <CreditCard className="h-3.5 w-3.5 text-indigo-500" />
                  <span>ID Badge</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setActionHubOpen(true);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-opacity shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Action Hub</span>
                </button>
              </div>
            </div>

            {/* Scrollable Navigation in Drawer */}
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-custom">
              {activeNavGroups.map((group) => {
                const hasActiveChild = group.items.some(item => location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path)));
                const isExpanded = expandedGroups.includes(group.title);
                const Icon = group.icon;

                return (
                  <div key={group.title} className="mb-1">
                    <button
                      onClick={() => {
                        if (isExpanded) setExpandedGroups(expandedGroups.filter(g => g !== group.title));
                        else setExpandedGroups([...expandedGroups, group.title]);
                      }}
                      className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                        hasActiveChild
                          ? 'bg-muted/70 text-foreground font-semibold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <span>{group.title}</span>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-1 space-y-1 pl-6 pr-1">
                        {group.items.map((item) => {
                          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                          const isLocked = 'planModule' in item && isModuleLocked((item as any).planModule);

                          if (isLocked) {
                            return (
                              <button
                                key={item.path}
                                type="button"
                                onClick={() => {
                                  setMobileMenuOpen(false);
                                  window.dispatchEvent(new CustomEvent('plan:upgrade_required', {
                                    detail: {
                                      requiredModule: (item as any).planModule,
                                      currentPlan: activePlanName,
                                    }
                                  }));
                                }}
                                className="flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg transition-colors text-muted-foreground/60 hover:text-amber-500 hover:bg-amber-500/10 cursor-pointer text-left"
                              >
                                <span className="truncate">{item.name}</span>
                                <span className="flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                                  <Lock className="h-2.5 w-2.5" /> Upgrade
                                </span>
                              </button>
                            );
                          }

                          return (
                            <Link
                              key={item.path}
                              to={item.path}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors ${
                                isActive
                                  ? 'bg-foreground text-background font-medium shadow-sm'
                                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                              }`}
                            >
                              <span className="truncate">{item.name}</span>
                              {isActive && <span className="h-1.5 w-1.5 rounded-full bg-background shrink-0" />}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-3 border-t border-border bg-muted/20 space-y-1.5 shrink-0">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs text-muted-foreground font-medium">Appearance</span>
                <button
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-card border border-border text-foreground hover:bg-muted transition-colors shadow-sm"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
                  <span className="capitalize">{theme}</span>
                </button>
              </div>

              {/* Install PWA Button */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  window.dispatchEvent(new CustomEvent('pwa:open_install'));
                }}
                className="flex items-center w-full px-3 py-2 text-xs rounded-lg text-primary bg-primary/10 hover:bg-primary/20 transition-colors font-bold"
              >
                <Smartphone className="h-4 w-4 mr-2.5" />
                Install Mobile App (PWA)
              </button>

              <Link
                to="/ess/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center w-full px-3 py-2 text-xs rounded-lg text-foreground hover:bg-muted transition-colors font-medium"
              >
                <User className="h-4 w-4 mr-2.5 text-primary" />
                My Profile
              </Link>

              <Link
                to="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center w-full px-3 py-2 text-xs rounded-lg text-foreground hover:bg-muted transition-colors font-medium"
              >
                <Settings className="h-4 w-4 mr-2.5 text-muted-foreground" />
                Settings & Policy
              </Link>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex items-center w-full px-3 py-2 text-xs rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors font-medium"
              >
                <LogOut className="h-4 w-4 mr-2.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible print:m-0 print:p-0 print:w-full">
        {/* Offline Network Notification */}
        <OfflineBanner />

        {/* Developer / Super Admin Context Bar */}
        {isPlatformDev && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-between text-xs font-mono text-amber-700 dark:text-amber-400 shrink-0 z-20 gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
              <span className="font-bold">DEV: {user?.email}</span>
              <span className="hidden sm:inline text-muted-foreground/50">|</span>
              <span className="text-[11px] text-muted-foreground font-sans">Scope:</span>
              <select
                value={selectedDevCompany}
                onChange={(e) => handleDevCompanyChange(e.target.value)}
                className="px-2 py-0.5 rounded bg-background text-foreground border border-amber-500/30 text-xs font-sans focus:outline-none cursor-pointer"
              >
                <option value="ALL">🌐 All Companies (Global View)</option>
                {devCompanies?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    🏢 {c.nameEn} ({c._count?.employees || 0} emps)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 font-sans">
              <button
                onClick={() => setDevDiagnosticsOpen(true)}
                className="px-2.5 py-1 rounded bg-amber-500 text-black hover:bg-amber-400 font-semibold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Error Logs & System Health</span>
              </button>
              <Link
                to="/super-admin"
                className="px-2 py-1 rounded bg-background hover:bg-muted text-foreground border border-border text-[11px] font-medium flex items-center gap-1 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>Platform Admin</span>
              </Link>
            </div>
          </div>
        )}

        {/* Top Header */}
        <header className="min-h-[68px] bg-surface border-b border-border flex items-center justify-between px-4 sm:px-6 py-2.5 shrink-0 z-20 gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="h-9 w-9 rounded-xl flex md:hidden items-center justify-center text-foreground hover:bg-muted transition-colors border border-border shrink-0"
              aria-label="Open mobile menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              {location.pathname === '/' || location.pathname === '/ess/dashboard' ? (
                <>
                  <h2 className="text-[16px] sm:text-[18px] font-semibold text-foreground tracking-tight truncate capitalize">
                    Welcome back, {displayName}!
                  </h2>
                  <p className="text-[12px] text-muted-foreground truncate hidden sm:block">
                    {todayLabel} — Alfa HRMS Operations
                  </p>
                </>
              ) : (
                <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <Link to="/" className="hover:text-foreground transition-colors font-medium">Alfa HRMS</Link>
                  <span>/</span>
                  <span className="font-semibold text-foreground capitalize truncate max-w-[180px] sm:max-w-none">
                    {location.pathname.split('/').filter(Boolean).slice(0, 2).join(' / ').replace(/-/g, ' ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search (Name, QID, Employee Code) */}
            {!isEmployee && (
              <div className="relative hidden lg:block w-64 xl:w-72">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search name, QID, emp code..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-muted/50 border border-border text-[13px] text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] transition-colors"
                />
                {searchFocused && globalSearch.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                    {isSearching ? (
                      <div className="p-3 text-xs text-muted-foreground">Searching...</div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-3 text-xs text-muted-foreground">No employees matching "{globalSearch}"</div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto divide-y divide-border">
                        {searchResults.map((emp: any) => (
                          <button
                            key={emp.id}
                            type="button"
                            onMouseDown={() => {
                              setGlobalSearch('');
                              navigate(`/employees/${emp.id}`);
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-muted/60 transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground truncate">{emp.firstName} {emp.lastName}</div>
                              <div className="text-[11px] text-muted-foreground truncate">{emp.empCode} • QID {emp.qidNumber || '-'}</div>
                            </div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">{emp.department || 'General'}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Notifications / Compliance Alerts */}
            <Link
              to="/compliance/expiry"
              className="relative h-9 w-9 rounded-xl border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              title="Expiring Documents & Alerts"
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} />
              {(alertsCount > 0 || pendingApprovalsCount > 0) && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {alertsCount + pendingApprovalsCount}
                </span>
              )}
            </Link>

            {/* Corporate Digital ID Badge */}
            <button
              onClick={() => setIdCardModalOpen(true)}
              className="h-9 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium text-foreground bg-card hover:bg-muted/50 border border-border transition-colors"
              title="View Digital Corporate ID Badge"
            >
              <CreditCard className="h-4 w-4 text-[#F7931E]" strokeWidth={1.75} />
              <span className="hidden sm:inline">Corporate ID</span>
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 p-1 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <div className="h-8 w-8 rounded-full bg-[#F7931E]/15 text-[#C26D08] dark:text-[#F7931E] flex items-center justify-center text-xs font-bold border border-[#F7931E]/25">
                  {user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
              </button>

              {showProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowProfileMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-52 bg-card rounded-xl shadow-lg border border-border z-50 overflow-hidden animate-in fade-in slide-in-from-top-1">
                    <div className="p-3 border-b border-border bg-muted/20">
                      <p className="text-xs font-medium text-foreground truncate">
                        {user?.email}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">
                        {user?.role?.replace("_", " ").toLowerCase()}
                      </p>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <Link
                        to="/ess/profile"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center w-full px-2.5 py-1.5 text-xs text-foreground rounded-md hover:bg-muted transition-colors font-medium"
                      >
                        <User className="h-3.5 w-3.5 mr-2 text-primary" />
                        My Profile
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center w-full px-2.5 py-1.5 text-xs text-foreground rounded-md hover:bg-muted transition-colors"
                      >
                        <Settings className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                        Account Settings
                      </Link>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          logout();
                        }}
                        className="flex items-center w-full px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5 mr-2" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-auto bg-surface p-4 sm:p-6 pb-24 md:pb-6 print:p-0 print:m-0 print:bg-white print:overflow-visible">
          <div className="w-full print:max-w-none print:p-0 print:m-0">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Standard Corporate Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-card/95 backdrop-blur-md border-t border-border flex items-center justify-around h-16 px-1 md:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.06)] print:hidden">
        {isEmployee ? (
          <>
            <Link
              to="/ess/dashboard"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname === '/ess/dashboard' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutDashboard className="h-5 w-5 mb-0.5" />
              <span>Dashboard</span>
              {location.pathname === '/ess/dashboard' && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>
            <Link
              to="/ess/payslips"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname.startsWith('/ess/payslips') ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FileText className="h-5 w-5 mb-0.5" />
              <span>Payslips</span>
              {location.pathname.startsWith('/ess/payslips') && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>

            {/* Elevated Center Corporate Action Hub Button */}
            <div className="flex flex-col items-center justify-center flex-1 h-full relative">
              <button
                onClick={() => setActionHubOpen(true)}
                className="-mt-5 h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center shadow-lg ring-4 ring-card hover:scale-105 active:scale-95 transition-all"
                title="Corporate Action Hub"
                aria-label="Corporate Action Hub"
              >
                <Fingerprint className="h-6 w-6" />
              </button>
              <span className="text-[9px] font-bold text-foreground mt-0.5">Punch/Hub</span>
            </div>

            <Link
              to="/ess/leaves"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname.startsWith('/ess/leaves') ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarDays className="h-5 w-5 mb-0.5" />
              <span>Leaves</span>
              {location.pathname.startsWith('/ess/leaves') && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Menu className="h-5 w-5 mb-0.5" />
              <span>Menu</span>
            </button>
          </>
        ) : (
          <>
            <Link
              to="/"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname === '/' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutDashboard className="h-5 w-5 mb-0.5" />
              <span>Home</span>
              {location.pathname === '/' && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>
            <Link
              to="/employees"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname.startsWith('/employees') ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Users className="h-5 w-5 mb-0.5" />
              <span>Staff</span>
              {location.pathname.startsWith('/employees') && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>

            {/* Elevated Center Corporate Action Hub Button */}
            <div className="flex flex-col items-center justify-center flex-1 h-full relative">
              <button
                onClick={() => setActionHubOpen(true)}
                className="-mt-5 h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center shadow-lg ring-4 ring-card hover:scale-105 active:scale-95 transition-all"
                title="Corporate Action Hub"
                aria-label="Corporate Action Hub"
              >
                <Fingerprint className="h-6 w-6" />
              </button>
              <span className="text-[9px] font-bold text-foreground mt-0.5">Punch/Hub</span>
            </div>

            <Link
              to="/attendance"
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] transition-colors ${
                location.pathname.startsWith('/attendance') || location.pathname.startsWith('/leaves') ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarDays className="h-5 w-5 mb-0.5" />
              <span>Time</span>
              {(location.pathname.startsWith('/attendance') || location.pathname.startsWith('/leaves')) && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
            </Link>
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Menu className="h-5 w-5 mb-0.5" />
              <span>More</span>
            </button>
          </>
        )}
      </nav>

      {/* AI Chat Assistant */}
      <div className="print:hidden">
        <AIChatWidget />
      </div>

      {/* Digital Corporate ID Badge Modal */}
      <DigitalIdCardModal
        isOpen={idCardModalOpen}
        onClose={() => setIdCardModalOpen(false)}
      />

      {/* Corporate Executive Mobile Action Hub Bottom Sheet */}
      <CorporateMobileActionHub
        isOpen={actionHubOpen}
        onClose={() => setActionHubOpen(false)}
        onOpenIdCard={() => setIdCardModalOpen(true)}
      />

      {/* SaaS Feature Gating Plan Upgrade Modal */}
      <PlanUpgradeModal />

      {/* Real-Time SaaS Suspension Lockdown Modal */}
      <SuspendedWorkspaceModal />

      {/* Developer Diagnostics & Error Inspector Modal */}
      <DeveloperDiagnosticsModal
        isOpen={devDiagnosticsOpen}
        onClose={() => setDevDiagnosticsOpen(false)}
      />

      {/* Progressive Web App (PWA) Install Prompt */}
      <PwaInstallPrompt />
    </div>
  );
}
