import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  X,
  Phone,
  Mail,
  Zap,
  Building2,
  CreditCard
} from 'lucide-react';

interface UpgradeDetails {
  message?: string;
  requiredModule?: string;
  currentPlan?: string;
  upgradeUrl?: string;
}

export default function PlanUpgradeModal() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [details, setDetails] = useState<UpgradeDetails>({});

  useEffect(() => {
    const handleUpgradeRequired = (e: CustomEvent<UpgradeDetails>) => {
      setDetails(e.detail || {});
      setIsOpen(true);
    };

    window.addEventListener('plan:upgrade_required' as any, handleUpgradeRequired);
    return () => {
      window.removeEventListener('plan:upgrade_required' as any, handleUpgradeRequired);
    };
  }, []);

  if (!isOpen) return null;

  const moduleName = details.requiredModule || 'Feature';
  const isWps = moduleName.toUpperCase().includes('WPS');
  const isDevices = moduleName.toUpperCase().includes('DEVICES');

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-primary/30 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden relative">
        {/* Glow accent */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Header */}
        <div className="p-6 border-b border-border/60 bg-gradient-to-r from-primary/10 via-background to-background flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-primary text-white shadow-lg shadow-primary/25">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-primary/15 text-primary border border-primary/20 mb-1">
                <Sparkles className="h-3 w-3" /> Plan Upgrade Required
              </div>
              <h3 className="text-lg font-extrabold text-foreground tracking-tight">
                Unlock {moduleName}
              </h3>
            </div>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
            <p className="font-semibold mb-1">
              {details.message || `The ${moduleName} module is a premium feature not included in your current Starter tier.`}
            </p>
            <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-1">
              Upgrade your subscription to instantly unlock Qatar regulatory compliance tools, automated payroll SIF files, and biometric sync.
            </p>
          </div>

          {/* Value Prop comparison */}
          <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              What you get with Growth & Enterprise:
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>Qatar Central Bank WPS:</strong> Generate Ministry of Labour-compliant .SIF payroll files with 1 click.</span>
              </div>
              <div className="flex items-start gap-2 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>Biometrics Hardware Integration:</strong> Direct TCP/IP and ADMS Cloud Push with ZKTeco & Hikvision devices.</span>
              </div>
              <div className="flex items-start gap-2 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>Advanced HR Compliance:</strong> Automatic Gratuity End-of-Service calculations and Ministry NOC letter generation.</span>
              </div>
            </div>
          </div>

          {/* Quick Qatar Support hotline */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Questions or custom enterprise setup?</span>
            <a
              href="https://wa.me/97430954643?text=Hi%2C%20I%20would%20like%20to%20upgrade%20my%20Alfa%20HRMS%20subscription"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:underline flex items-center gap-1"
            >
              <Phone className="h-3 w-3" /> +974 30954643
            </a>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-border/60 bg-muted/20 flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border hover:bg-muted font-semibold text-xs transition-colors"
          >
            Maybe Later
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              navigate('/settings/subscription');
            }}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
          >
            <CreditCard className="h-4 w-4" />
            <span>Manage & Upgrade Plan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
