import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useQuery } from "@tanstack/react-query";
import { AIChatWidget, openAssistant } from "@/components/ai/AIChatWidget";
import {
  BarChart3,
  Banknote,
  CalendarDays,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  Fingerprint,
  FolderClosed,
  Home,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
  Sun,
  Terminal,
  User,
  Users,
  X
} from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { Avatar, Logo, Sadu, plain } from "@/components/ui/page";
import { DigitalIdCardModal } from "@/components/corporate/DigitalIdCardModal";
import { CorporateMobileActionHub } from "@/components/corporate/CorporateMobileActionHub";
import PlanUpgradeModal from "@/components/saas/PlanUpgradeModal";
import { SuspendedWorkspaceModal } from "@/components/saas/SuspendedWorkspaceModal";
import PwaInstallPrompt from "@/components/pwa/PwaInstallPrompt";
import OfflineBanner from "@/components/pwa/OfflineBanner";
import { DeveloperDiagnosticsModal } from "@/components/dev/DeveloperDiagnosticsModal";

type NavItem = {
  name: string;
  path?: string;
  /** Items that open something on top of the page instead of going to a page. */
  action?: 'assistant' | 'id-card';
  icon?: typeof Home;
  exact?: boolean;
  requiredModule?: string;
  planModule?: string;
  count?: number;
};

type NavGroup = { title: string; icon: typeof Home; items: NavItem[] };

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [alertsCount, setAlertsCount] = useState(0);
  const [toggledGroups, setToggledGroups] = useState<Record<string, boolean>>({});
  const [isMinimized, setIsMinimized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [actionHubOpen, setActionHubOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Close the phone menu and forget manual open/close choices whenever the page changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setToggledGroups({});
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

  const navGroups: NavGroup[] = [
    {
      title: 'Home',
      icon: Home,
      items: [
        { name: 'Today', path: '/', exact: true },
        { name: 'Approvals', path: '/approvals', requiredModule: 'approvals', count: pendingApprovalsCount },
        { name: 'Ask HR assistant', action: 'assistant' },
      ]
    },
    {
      title: 'People',
      icon: Users,
      items: [
        { name: 'Everyone', path: '/employees', requiredModule: 'employees', planModule: 'CORE' },
        { name: 'Candidates', path: '/recruitment', exact: true, requiredModule: 'recruitment', planModule: 'RECRUITMENT' },
        { name: 'Vacancies', path: '/recruitment/vacancies', requiredModule: 'recruitment', planModule: 'RECRUITMENT' },
        { name: 'Reviews', path: '/performance/appraisals', requiredModule: 'performance', planModule: 'PERFORMANCE' },
        { name: 'Review templates', path: '/performance/templates', requiredModule: 'performance', planModule: 'PERFORMANCE' },
        { name: 'Warnings', path: '/performance/disciplinary', requiredModule: 'performance', planModule: 'PERFORMANCE' },
        { name: 'Leaving', path: '/offboarding/hub', requiredModule: 'offboarding', planModule: 'SETTLEMENTS' },
        { name: 'Flight tickets', path: '/offboarding/tickets', requiredModule: 'offboarding', planModule: 'SETTLEMENTS' },
      ]
    },
    {
      title: 'Time',
      icon: Clock,
      items: [
        { name: 'Attendance today', path: '/attendance', exact: true, requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Timesheets', path: '/attendance/timesheets', requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Roster', path: '/attendance/scheduler', requiredModule: 'attendance', planModule: 'ATTENDANCE' },
        { name: 'Overtime', path: '/attendance/overtime', requiredModule: 'overtime', planModule: 'ATTENDANCE' },
        { name: 'Leave', path: '/leaves', requiredModule: 'leaves', planModule: 'LEAVES' },
      ]
    },
    {
      title: 'Pay',
      icon: Banknote,
      items: [
        { name: 'Monthly payroll', path: '/payroll', requiredModule: 'payroll', planModule: 'PAYROLL' },
        { name: 'Loans', path: '/loans', requiredModule: 'loans', planModule: 'LOANS' },
        { name: 'Expenses', path: '/expenses', requiredModule: 'expenses', planModule: 'EXPENSES' },
        { name: 'Final settlement', path: '/settlements', requiredModule: 'settlements', planModule: 'SETTLEMENTS' },
      ]
    },
    {
      title: 'Papers',
      icon: FolderClosed,
      items: [
        { name: 'Expiring soon', path: '/compliance/expiry', requiredModule: 'compliance', planModule: 'DOCUMENTS', count: alertsCount },
        { name: 'Company papers', path: '/documents', requiredModule: 'documents', planModule: 'DOCUMENTS' },
        { name: 'Letters', path: '/letters', planModule: 'LETTERS' },
      ]
    },
    {
      title: 'Reports',
      icon: BarChart3,
      items: [
        { name: 'All reports', path: '/reports', exact: true, planModule: 'REPORTS' },
        { name: 'Head count', path: '/reports/headcount' },
        { name: 'Leave', path: '/reports/leaves', planModule: 'LEAVES' },
        { name: 'Attendance', path: '/reports/attendance', planModule: 'ATTENDANCE' },
        { name: 'Salary', path: '/reports/salary', planModule: 'PAYROLL' },
        { name: 'Employees', path: '/reports/employees', planModule: 'CORE' },
        { name: 'Build your own', path: '/reports/advanced', planModule: 'REPORTS' },
      ]
    },
    {
      title: 'Settings',
      icon: Settings,
      items: [
        { name: 'Company', path: '/settings', exact: true, requiredModule: 'settings' },
        { name: 'Plan and billing', path: '/settings/billing', requiredModule: 'settings' },
        { name: 'Roles', path: '/settings/roles', requiredModule: 'settings' },
        { name: 'Users', path: '/settings/users', requiredModule: 'settings' },
        { name: 'Email', path: '/settings/email', requiredModule: 'settings' },
        { name: 'Work places', path: '/settings/work-places', requiredModule: 'settings' },
        { name: 'Punch devices', path: '/settings/devices', requiredModule: 'settings' },
      ]
    }
  ];

  const essItems: NavItem[] = [
    { name: 'Home', path: '/ess/dashboard', icon: Home },
    { name: 'My profile', path: '/ess/profile', icon: User },
    { name: 'Payslips', path: '/ess/payslips', icon: Banknote },
    { name: 'Leave', path: '/ess/leaves', icon: CalendarDays },
    { name: 'Reviews', path: '/ess/appraisals', icon: Star },
    { name: 'ID card', action: 'id-card', icon: CreditCard },
    { name: 'Claim money', path: '/expenses', icon: Receipt, requiredModule: 'expenses' },
    { name: 'Ask for a letter', path: '/letters', icon: FileText, requiredModule: 'letters' },
    { name: 'Ask HR assistant', action: 'assistant', icon: MessageCircle },
  ];

  const isEmployee = isEmployeeRole;
  const { hasPermission } = useAuth();
  const allowed = (item: NavItem) => !item.requiredModule || hasPermission(item.requiredModule);

  const visibleGroups = navGroups
    .map((group) => ({ ...group, items: group.items.filter(allowed) }))
    .filter((group) => group.items.length > 0);
  const visibleEssItems = essItems.filter(allowed);

  const isActive = (item: NavItem) =>
    Boolean(item.path) && (location.pathname === item.path || (!item.exact && location.pathname.startsWith(`${item.path}/`)));

  const displayName = user?.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user?.name || (user?.email ? user.email.split('@')[0].replace(/[._]/g, ' ') : 'Admin');

  const runAction = (item: NavItem) => {
    setMobileMenuOpen(false);
    if (item.action === 'assistant') openAssistant();
    if (item.action === 'id-card') setIdCardModalOpen(true);
  };

  const renderItem = (item: NavItem, nested: boolean) => {
    const active = isActive(item);
    const locked = isModuleLocked(item.planModule);
    const Icon = item.icon;
    const className = cn(
      'flex min-h-[2.75rem] w-full items-center gap-3 rounded-lg pr-3 text-left text-sm transition-colors md:min-h-[2.5rem]',
      nested ? 'pl-[2.625rem]' : 'pl-3',
      active ? 'bg-white font-medium text-[#0B3B3F]' : 'text-sidebar-text hover:bg-sidebar-tile',
      locked && 'text-sidebar-muted'
    );
    const body = (
      <>
        {Icon && <Icon className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={1.9} />}
        <span className="truncate">{item.name}</span>
        {locked && <Lock className="ml-auto h-4 w-4 shrink-0" aria-label="Not in your plan" />}
        {!locked && Boolean(item.count) && (
          <span className="ml-auto shrink-0 rounded-md bg-cream px-2 py-px text-xs font-medium text-[#4A3200]">
            {item.count! > 99 ? '99+' : item.count}
          </span>
        )}
      </>
    );

    if (locked) {
      return (
        <button
          type="button"
          className={className}
          title={`Upgrade to unlock ${item.name}`}
          onClick={() => {
            setMobileMenuOpen(false);
            window.dispatchEvent(new CustomEvent('plan:upgrade_required', {
              detail: { requiredModule: item.planModule, currentPlan: activePlanName }
            }));
          }}
        >
          {body}
        </button>
      );
    }
    if (!item.path) {
      return <button type="button" className={className} onClick={() => runAction(item)}>{body}</button>;
    }
    return <Link to={item.path} className={className} aria-current={active ? 'page' : undefined}>{body}</Link>;
  };

  const footerButton = 'flex min-h-[2.5rem] w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-sidebar-text hover:bg-sidebar-tile transition-colors';

  /** Everything below the logo. The same menu is used on computers and in the phone menu. */
  const menu = (
    <>
      <div className="scrollbar-custom flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {!isEmployee && (
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-sidebar-muted" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              aria-label="Find a person by name, QID or staff number"
              placeholder="Find a person"
              className="h-11 w-full rounded-lg border-0 bg-sidebar-tile pl-10 pr-3 text-sm text-white placeholder:text-sidebar-text"
            />
            {searchFocused && globalSearch.trim().length >= 2 && (
              <div className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-72 overflow-y-auto rounded-xl bg-popover p-1.5 text-popover-foreground shadow-xl">
                {isSearching ? (
                  <div className="p-3 text-sm text-muted-foreground">Looking…</div>
                ) : searchResults.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">No one found for "{globalSearch}"</div>
                ) : (
                  searchResults.map((emp: any) => (
                    <button
                      key={emp.id}
                      type="button"
                      onMouseDown={() => {
                        setGlobalSearch('');
                        navigate(`/employees/${emp.id}`);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left hover:bg-muted"
                    >
                      <span className="block truncate text-sm font-medium">{emp.firstName} {emp.lastName}</span>
                      <span className="block truncate text-xs text-muted-foreground">{emp.empCode}, QID {emp.qidNumber || '-'}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        <nav aria-label="Main menu" className="block">
          {isEmployee ? (
            <ul className="space-y-1">
              {visibleEssItems.map((item) => <li key={item.name}>{renderItem(item, false)}</li>)}
            </ul>
          ) : (
            visibleGroups.map((group) => {
              const current = group.items.some(isActive);
              const open = toggledGroups[group.title] ?? current;
              const waiting = group.items.reduce((sum, item) => sum + (item.count || 0), 0);
              const Icon = group.icon;
              return (
                <div key={group.title}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setToggledGroups({ ...toggledGroups, [group.title]: !open })}
                    className="flex min-h-[2.75rem] w-full items-center gap-3 rounded-lg px-3 text-left text-base font-medium text-white transition-colors hover:bg-sidebar-tile"
                  >
                    <Icon className="h-[1.1875rem] w-[1.1875rem] shrink-0" strokeWidth={1.9} />
                    {group.title}
                    {!open && waiting > 0 ? (
                      <span className="ml-auto rounded-md bg-cream px-2 py-px text-xs font-medium text-[#4A3200]">{waiting > 99 ? '99+' : waiting}</span>
                    ) : (
                      <span className="ml-auto text-xs font-normal text-sidebar-muted">{group.items.length} {group.items.length === 1 ? 'page' : 'pages'}</span>
                    )}
                    <ChevronDown className={cn('h-4 w-4 shrink-0 text-sidebar-muted transition-transform', open && 'rotate-180')} />
                  </button>
                  {open && (
                    <ul className="mb-2 mt-0.5 space-y-0.5">
                      {group.items.map((item) => <li key={item.name}>{renderItem(item, true)}</li>)}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </div>

      <div className="shrink-0 border-t border-sidebar-line px-3 py-3">
        <div className="mb-1 flex items-center gap-1">
          <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className={footerButton}>
            {theme === 'dark' ? <Sun className="h-[1.125rem] w-[1.125rem]" /> : <Moon className="h-[1.125rem] w-[1.125rem]" />}
            {theme === 'dark' ? 'Light colours' : 'Dark colours'}
          </button>
          {!isEmployee && (
            <button type="button" onClick={() => { setMobileMenuOpen(false); setIdCardModalOpen(true); }} title="My ID card" aria-label="My ID card" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-tile">
              <CreditCard className="h-[1.125rem] w-[1.125rem]" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            window.dispatchEvent(new CustomEvent('pwa:open_install'));
          }}
          className={cn(footerButton, 'md:hidden')}
        >
          <Smartphone className="h-[1.125rem] w-[1.125rem]" />
          Put the app on this phone
        </button>
        <div className="flex items-center gap-1">
          <Link to="/ess/profile" title="My profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 hover:bg-sidebar-tile">
            <Avatar name={displayName} src={user?.profileImageUrl || user?.employee?.profileImageUrl} size={38} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium capitalize text-white">{displayName}</span>
              <span className="block truncate text-xs text-sidebar-muted">{user?.employee?.designation || plain(user?.role)}</span>
            </span>
          </Link>
          <button type="button" onClick={logout} title="Sign out" aria-label="Sign out" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-tile">
            <LogOut className="h-[1.125rem] w-[1.125rem]" />
          </button>
        </div>
      </div>
    </>
  );

  const bottomLinks = isEmployee
    ? [
        { name: 'Home', path: '/ess/dashboard', icon: Home },
        { name: 'Payslips', path: '/ess/payslips', icon: Banknote },
        null,
        { name: 'Leave', path: '/ess/leaves', icon: CalendarDays },
      ]
    : [
        { name: 'Home', path: '/', icon: Home, exact: true },
        { name: 'People', path: '/employees', icon: Users },
        null,
        { name: 'Time', path: '/attendance', icon: Clock },
      ];
  const bottomClass = 'flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-xs';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background print:h-auto print:overflow-visible print:bg-white md:flex-row">
      {/* Sidebar on computers */}
      <aside className={cn('relative z-30 hidden shrink-0 flex-col bg-sidebar text-white print:hidden md:flex', isMinimized ? 'w-[4.5rem]' : 'w-[16.5rem]')}>
        <div className={cn('flex h-16 shrink-0 items-center', isMinimized ? 'justify-center' : 'justify-between pl-5 pr-3')}>
          <Link to="/" title={`${activePlanName} plan`} aria-label="Alfa HRMS home"><Logo compact={isMinimized} className="text-white" /></Link>
          {!isMinimized && (
            <button type="button" onClick={() => setIsMinimized(true)} title="Make the menu smaller" aria-label="Make the menu smaller" className="flex h-10 w-10 items-center justify-center rounded-lg text-sidebar-muted hover:bg-sidebar-tile hover:text-white">
              <PanelLeftClose className="h-[1.125rem] w-[1.125rem]" />
            </button>
          )}
        </div>
        <Sadu />
        {isMinimized ? (
          <div className="flex flex-1 flex-col items-center gap-1 overflow-y-auto py-3">
            <button type="button" onClick={() => setIsMinimized(false)} title="Show the full menu" aria-label="Show the full menu" className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-tile">
              <PanelLeftOpen className="h-5 w-5" />
            </button>
            {(isEmployee ? visibleEssItems.filter((i) => i.path) : visibleGroups).map((entry) => {
              const Icon = entry.icon!;
              const name = 'title' in entry ? entry.title : entry.name;
              const current = 'title' in entry ? entry.items.some(isActive) : isActive(entry);
              const className = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', current ? 'bg-white text-[#0B3B3F]' : 'text-sidebar-text hover:bg-sidebar-tile');
              return 'title' in entry ? (
                <button key={name} type="button" title={name} aria-label={name} className={className} onClick={() => { setIsMinimized(false); setToggledGroups({ ...toggledGroups, [name]: true }); }}>
                  <Icon className="h-5 w-5" />
                </button>
              ) : (
                <Link key={name} to={entry.path!} title={name} aria-label={name} className={className}><Icon className="h-5 w-5" /></Link>
              );
            })}
            <button type="button" onClick={logout} title="Sign out" aria-label="Sign out" className="mt-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-tile">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        ) : menu}
      </aside>

      {/* Phone: logo bar with the menu behind a button */}
      <header className="z-30 shrink-0 bg-sidebar text-white print:hidden md:hidden">
        <div className="flex h-[3.75rem] items-center justify-between px-4">
          <Link to="/" aria-label="Alfa HRMS home"><Logo className="text-white" /></Link>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex min-h-[2.75rem] items-center gap-2 rounded-lg bg-sidebar-tile px-3.5 text-sm font-medium"
          >
            {mobileMenuOpen ? <X className="h-[1.125rem] w-[1.125rem]" /> : <Menu className="h-[1.125rem] w-[1.125rem]" />}
            {mobileMenuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <Sadu />
      </header>
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 bottom-0 top-[4.25rem] z-40 flex flex-col bg-sidebar text-white md:hidden">{menu}</div>
      )}

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden print:m-0 print:w-full print:overflow-visible print:p-0">
        <OfflineBanner />

        {/* Platform admins choose which company they are looking at */}
        {isPlatformDev && (
          <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 bg-wait px-4 py-2 text-sm text-wait-foreground print:hidden sm:px-6">
            <label className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="font-medium">Platform admin, looking at</span>
              <select
                value={selectedDevCompany}
                onChange={(e) => handleDevCompanyChange(e.target.value)}
                className="max-w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="ALL">All companies</option>
                {devCompanies?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn} ({c._count?.employees || 0} people)
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setDevDiagnosticsOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-card px-3 text-sm font-medium text-foreground hover:bg-muted">
                <Terminal className="h-4 w-4" />
                System health
              </button>
              <Link to="/super-admin" className="inline-flex items-center gap-2 rounded-lg bg-card px-3 text-sm font-medium text-foreground hover:bg-muted">
                <ShieldCheck className="h-4 w-4" />
                All companies
              </Link>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-auto px-4 pb-28 pt-5 print:m-0 print:overflow-visible print:bg-white print:p-0 sm:px-6 md:pb-12 md:pt-8 lg:px-10">
          <div className="mx-auto w-full max-w-[1360px] print:m-0 print:max-w-none print:p-0">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Phone: the pages people open most, with punch in the middle */}
      <nav aria-label="Quick menu" className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex h-[4.25rem] items-center border-t border-border bg-card px-1 print:hidden md:hidden">
        {bottomLinks.map((link) => {
          if (!link) {
            return (
              <button key="punch" type="button" onClick={() => setActionHubOpen(true)} className={cn(bottomClass, 'font-medium text-foreground')}>
                <span className="flex h-9 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Fingerprint className="h-5 w-5" /></span>
                Punch
              </button>
            );
          }
          const active = isActive(link);
          const Icon = link.icon;
          return (
            <Link key={link.name} to={link.path} aria-current={active ? 'page' : undefined} className={cn(bottomClass, active ? 'font-medium text-primary' : 'text-muted-foreground')}>
              <Icon className="h-[1.375rem] w-[1.375rem]" />
              {link.name}
            </Link>
          );
        })}
        <button type="button" onClick={openAssistant} className={cn(bottomClass, 'text-muted-foreground')}>
          <MessageCircle className="h-[1.375rem] w-[1.375rem]" />
          Ask HR
        </button>
      </nav>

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
