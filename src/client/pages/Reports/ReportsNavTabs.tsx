import { NavLink, useLocation, Link } from 'react-router-dom';
import { 
  LayoutDashboard, Users, CalendarDays, Clock, 
  Banknote, FileSpreadsheet, ChevronRight, ArrowLeft 
} from 'lucide-react';

interface ReportsNavTabsProps {
  currentTitle?: string;
  showBackToHub?: boolean;
}

export default function ReportsNavTabs({ currentTitle, showBackToHub = false }: ReportsNavTabsProps) {
  const location = useLocation();

  const navLinks = [
    {
      name: 'Hub Overview',
      path: '/reports',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: 'Head Count',
      path: '/reports/headcount',
      icon: Users,
    },
    {
      name: 'Leaves & Vacations',
      path: '/reports/leaves',
      icon: CalendarDays,
    },
    {
      name: 'Attendance & Shifts',
      path: '/reports/attendance',
      icon: Clock,
    },
    {
      name: 'Salary & Payroll',
      path: '/reports/salary',
      icon: Banknote,
    },
    {
      name: 'Employee Directory',
      path: '/reports/employees',
      icon: FileSpreadsheet,
    },
  ];

  return (
    <div className="space-y-3 mb-6">
      {/* Breadcrumb & Quick Back Link */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Link 
            to="/reports" 
            className="hover:text-primary font-medium transition-colors flex items-center gap-1"
          >
            Reports & Analytics Hub
          </Link>
          {location.pathname !== '/reports' && (
            <>
              <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
              <span className="font-semibold text-foreground">
                {currentTitle || 'Report View'}
              </span>
            </>
          )}
        </div>

        {showBackToHub && location.pathname !== '/reports' && (
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted/60 hover:bg-muted text-foreground text-xs font-medium rounded-lg border border-border transition-colors shadow-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Reports Hub
          </Link>
        )}
      </div>

      {/* Navigation Tab Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-border">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact 
            ? location.pathname === item.path 
            : location.pathname === item.path;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/80 hover:border-border/80'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>
    </div>
  );
}
