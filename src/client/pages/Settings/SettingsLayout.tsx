import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Building2, Cpu, FileText, Mail, Users, CreditCard } from 'lucide-react';

export default function SettingsLayout() {
  const location = useLocation();
  const settingsLinks = [
    { name: 'General Settings', path: '/settings', icon: Building2, exact: true },
    { name: 'Subscription & Billing', path: '/settings/billing', icon: CreditCard, exact: false },
    { name: 'Roles & Permissions', path: '/settings/roles', icon: FileText, exact: false },
    { name: 'Users', path: '/settings/users', icon: Users, exact: false },
    { name: 'Email & SMTP', path: '/settings/email', icon: Mail, exact: false },
    { name: 'Biometric Devices', path: '/settings/devices', icon: Cpu, exact: false },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-6 max-w-7xl mx-auto h-full">
      {/* Settings Sidebar */}
      <aside className="w-full md:w-64 shrink-0">
        <h2 className="text-xl font-bold tracking-tight mb-4 px-2">Settings</h2>
        <nav className="flex flex-col space-y-1">
          {settingsLinks.map((link) => {
            const Icon = link.icon;
            const isActive = link.exact 
              ? location.pathname === link.path 
              : location.pathname.startsWith(link.path);

            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className={`mr-3 h-4 w-4 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                {link.name}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Settings Content Area */}
      <main className="flex-1 h-full overflow-y-auto custom-scrollbar">
        <Outlet />
      </main>
    </div>
  );
}
