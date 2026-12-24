import React, { useState, useEffect } from 'react';
import { ShieldAlert, Phone, Mail, LogOut, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const SuspendedWorkspaceModal: React.FC = () => {
  const { logout, user } = useAuth();
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspendedDetails, setSuspendedDetails] = useState<any>(null);

  useEffect(() => {
    const handleSuspended = (e: any) => {
      setSuspendedDetails(e.detail);
      setIsSuspended(true);
    };

    window.addEventListener('workspace:suspended', handleSuspended);
    return () => window.removeEventListener('workspace:suspended', handleSuspended);
  }, []);

  if (!isSuspended) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-card border-2 border-rose-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden text-foreground">
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-rose-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-2xl bg-rose-500/20 text-rose-500 flex items-center justify-center mb-5 ring-8 ring-rose-500/10">
            <ShieldAlert className="h-8 w-8 animate-pulse" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase bg-rose-500 text-white tracking-wider mb-2">
            WORKSPACE SUSPENDED / വാർക്ക്സ്പേസ് സസ്പെൻഡ് ചെയ്തു
          </div>

          <h2 className="text-xl font-extrabold text-foreground tracking-tight">
            Account Access Restricted
          </h2>

          <p className="text-xs text-muted-foreground mt-2 max-w-md leading-relaxed">
            Your company's cloud HRMS workspace has been suspended by SaaS Platform Administration. All corporate records and employee documents remain secure.
          </p>

          <div className="w-full bg-muted/50 border border-border rounded-2xl p-4 my-6 text-left">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
              For Immediate Reactivation Assistance:
            </div>
            <div className="space-y-2 text-xs">
              <a
                href="tel:+97430954643"
                className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border hover:border-primary/50 text-foreground font-semibold transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-emerald-500" />
                  <span>Qatar Hotline: +974 30954643</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
              </a>

              <a
                href="mailto:info@webbea.qa?subject=Urgent%20Reactivation%20Request"
                className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border hover:border-primary/50 text-foreground font-semibold transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-blue-500" />
                  <span>Support Email: info@webbea.qa</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-2.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Sync</span>
            </button>
            <button
              onClick={logout}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/20 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
