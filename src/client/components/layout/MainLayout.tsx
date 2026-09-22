import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AIChatWidget } from "@/components/ai/AIChatWidget";
import {
  Bell,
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
  UserMinus
} from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/lib/api";

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const [alertsCount, setAlertsCount] = useState(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Core', 'Time & Attendance', 'Performance', 'Offboarding & Travel', 'Finance & Claims', 'Administration', 'Configuration']);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    // Fetch unread expiry alerts
    const fetchAlerts = async () => {
      try {
        const { data } = await api.get("/alerts/unread-count");
        setAlertsCount(data.count || 0);
      } catch (e) {
        console.error("Failed to fetch alerts count");
      }
    };
    fetchAlerts();
  }, []);

  const navGroups = [
    {
      title: 'Core',
      icon: LayoutDashboard,
      items: [
        { name: 'Dashboard', path: '/' },
        { name: 'Approvals Inbox', path: '/approvals', requiredModule: 'approvals' },
        { name: 'Employees', path: '/employees', requiredModule: 'employees' },
        { name: 'Recruitment', path: '/recruitment', requiredModule: 'recruitment' },
      ]
    },
    {
      title: 'Time & Attendance',
      icon: CalendarDays,
      items: [
        { name: 'Daily Attendance', path: '/attendance', requiredModule: 'attendance' },
        { name: 'Timesheets', path: '/attendance/timesheets', requiredModule: 'attendance' },
        { name: 'Duty Scheduler', path: '/attendance/scheduler', requiredModule: 'attendance' },
        { name: 'Overtime Requests', path: '/attendance/overtime', requiredModule: 'overtime' },
        { name: 'Leaves & Vacations', path: '/leaves', requiredModule: 'leaves' },
      ]
    },
    {
      title: 'Performance',
      icon: Star,
      items: [
        { name: 'Appraisals', path: '/performance/appraisals', requiredModule: 'performance' },
        { name: 'Disciplinary', path: '/performance/disciplinary', requiredModule: 'performance' },
      ]
    },
    {
      title: 'Offboarding & Travel',
      icon: UserMinus,
      items: [
        { name: 'Offboarding Hub', path: '/offboarding/hub', requiredModule: 'offboarding' },
        { name: 'Flight Tickets', path: '/offboarding/tickets', requiredModule: 'offboarding' },
      ]
    },
    {
      title: 'Finance & Claims',
      icon: Banknote,
      items: [
        { name: 'Payroll & WPS', path: '/payroll', requiredModule: 'payroll' },
        { name: 'Loans & Advances', path: '/loans', requiredModule: 'loans' },
        { name: 'Expenses & Claims', path: '/expenses', requiredModule: 'expenses' },
        { name: 'Final Settlements', path: '/settlements', requiredModule: 'settlements' },
      ]
    },
    {
      title: 'Administration',
      icon: FileText,
      items: [
        { name: 'Company Documents', path: '/documents', requiredModule: 'documents' },
        { name: 'Letters & NOCs', path: '/letters' },
        { name: 'Compliance & Expiry', path: '/compliance/expiry', requiredModule: 'compliance' },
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
        { name: 'My Payslips', path: '/ess/payslips' },
        { name: 'My Leaves', path: '/ess/leaves' },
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

  return (
    <div className="h-screen overflow-hidden bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className={`bg-card text-foreground border-r border-border flex flex-col relative z-30 transition-all duration-300 ease-in-out hidden md:flex ${isMinimized ? 'w-[84px]' : 'w-[280px]'}`}>
        
        {/* Toggle Button */}
        <button 
          onClick={() => setIsMinimized(!isMinimized)}
          className="absolute -right-3 top-8 h-6 w-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white shadow-sm z-50 transition-colors"
        >
          {isMinimized ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>

        <div className={`h-20 flex items-center mt-2 relative transition-all duration-300 ${isMinimized ? 'px-4 justify-center' : 'px-6'}`}>
          <div className="h-12 w-12 bg-slate-900 dark:bg-white rounded-2xl flex items-center justify-center shadow-md shrink-0">
            <CircleDot className="h-5 w-5 text-white dark:text-slate-900" strokeWidth={3} />
          </div>
          {!isMinimized && (
            <span className="ml-4 text-lg font-bold tracking-tight whitespace-nowrap animate-in fade-in duration-300">HRMS Qatar</span>
          )}
        </div>

        <nav className={`flex-1 py-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-custom transition-all duration-300 ${isMinimized ? 'px-3' : 'px-4'}`}>
          {activeNavGroups.map((group) => {
            const hasActiveChild = group.items.some(item => location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path)));
            const isExpanded = expandedGroups.includes(group.title);
            const Icon = group.icon;
            
            return (
              <div key={group.title} className="flex flex-col mb-1.5 relative group">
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
                  className={`flex items-center w-full py-3 rounded-2xl transition-all duration-200 ${isMinimized ? 'justify-center px-0' : 'justify-between px-4'} ${
                    hasActiveChild || isExpanded 
                      ? 'bg-slate-100 dark:bg-slate-800/50' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }`}
                  title={isMinimized ? group.title : undefined}
                >
                  <div className={`flex items-center ${isMinimized ? 'justify-center w-full relative' : ''}`}>
                    <Icon className={`h-5 w-5 transition-colors ${isMinimized ? '' : 'mr-3'} ${hasActiveChild || isExpanded ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`} strokeWidth={hasActiveChild || isExpanded ? 2.5 : 2} />
                    
                    {/* Badge for minimized state */}
                    {isMinimized && group.title === 'Administration' && alertsCount > 0 && (
                       <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-emerald-400 rounded-full border-2 border-card"></span>
                    )}

                    {!isMinimized && (
                      <span className={`text-sm whitespace-nowrap ${hasActiveChild || isExpanded ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-500 dark:text-slate-400'}`}>
                        {group.title}
                      </span>
                    )}
                  </div>
                  {!isMinimized && (
                    <div className="flex items-center">
                      {group.title === 'Administration' && alertsCount > 0 && (
                        <span className="mr-2 px-2 py-0.5 rounded-md bg-emerald-200 text-emerald-900 text-xs font-bold">
                          {alertsCount}
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className={`h-4 w-4 ${hasActiveChild || isExpanded ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`} />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  )}
                </button>

                {isExpanded && !isMinimized && (
                  <div className="ml-[26px] mt-1 space-y-1 animate-in slide-in-from-top-2 fade-in duration-200">
                    {group.items.map((item, index) => {
                      const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                      const isLast = index === group.items.length - 1;
                      return (
                        <div key={item.path} className="relative flex items-center">
                          {/* Vertical tree line */}
                          <div className={`absolute left-0 top-0 w-px bg-slate-200 dark:bg-slate-700 ${isLast ? 'h-1/2' : 'h-full'}`}></div>
                          {/* Curved tree line */}
                          <div className="absolute left-0 top-0 h-1/2 w-4 border-l border-b border-slate-200 dark:border-slate-700 rounded-bl-xl"></div>
                          
                          <Link 
                            to={item.path} 
                            className={`ml-4 flex-1 flex items-center justify-between px-3 py-2.5 text-sm rounded-xl transition-colors whitespace-nowrap ${
                              isActive 
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold' 
                                : 'text-slate-500 dark:bg-slate-400 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/30'
                            }`}
                          >
                            <span>{item.name}</span>
                            {isActive && <ChevronRight className="h-4 w-4 text-slate-900 dark:text-white shrink-0" />}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center text-sm text-muted-foreground">
            {/* Breadcrumb simplified */}
            <span className="capitalize">
              {location.pathname === "/"
                ? "Dashboard"
                : location.pathname.split("/")[1]}
            </span>
          </div>
          <div className="flex items-center space-x-4">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-full hover:bg-muted"
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            {/* Notifications */}
            <button className="relative p-2 text-muted-foreground hover:text-foreground transition-colors">
              <Bell className="h-5 w-5" />
              {alertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
                </span>
              )}
            </button>
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 p-1 pl-2 pr-3 rounded-full hover:bg-muted transition-colors border border-transparent hover:border-border"
              >
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {user?.email?.[0].toUpperCase()}
                </div>
                <div className="hidden md:flex flex-col items-start mr-1">
                  <span className="text-sm font-semibold text-foreground leading-none">
                    {user?.email?.split("@")[0]}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-1 capitalize">
                    {user?.role?.replace("_", " ").toLowerCase()}
                  </span>
                </div>
              </button>

              {/* Profile Dropdown */}
              {showProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowProfileMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-card rounded-xl shadow-lg border border-border z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-border bg-muted/30">
                      <p className="text-sm font-medium text-foreground truncate">
                        {user?.email}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 capitalize">
                        {user?.role?.replace("_", " ").toLowerCase()}
                      </p>
                    </div>
                    <div className="p-2">
                      <Link
                        to="/settings"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center w-full px-3 py-2 text-sm text-foreground rounded-lg hover:bg-muted transition-colors"
                      >
                        <Settings className="h-4 w-4 mr-2 text-muted-foreground" />
                        Account Settings
                      </Link>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          logout();
                        }}
                        className="flex items-center w-full px-3 py-2 text-sm text-destructive rounded-lg hover:bg-destructive/10 transition-colors mt-1"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-muted/30 p-6">
          <Outlet />
        </div>
      </main>

      {/* AI Chat Assistant */}
      <AIChatWidget />
    </div>
  );
}
