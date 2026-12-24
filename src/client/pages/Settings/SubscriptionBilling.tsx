import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  CreditCard, CheckCircle2, ShieldCheck, Zap, AlertCircle, 
  ArrowUpRight, Check, Sparkles, Building, Users,
  Lock, ChevronDown, ChevronUp,
  Layers, Phone, Mail, CheckCircle, X
} from 'lucide-react';
import { toast } from '@/hooks/useToast';

interface FeatureRow {
  category: string;
  name: string;
  path?: string;
  description: string;
  starter: boolean | string;
  growth: boolean | string;
  enterprise: boolean | string;
}

const FEATURE_MATRIX: FeatureRow[] = [
  // 1. Core HR & Identity
  {
    category: 'Core HR & Identity',
    name: 'Employee Directory & Profiles',
    path: '/employees',
    description: 'Centralized directory, employee code, profile management, and contact records.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Core HR & Identity',
    name: 'QID, Passport & Commercial Expiry Tracker',
    path: '/compliance/expiry',
    description: 'Automated 30/15-day alerts for QID, Passport, Baladiya, and Establishment Cards.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Core HR & Identity',
    name: 'Digital Corporate ID Card & Badge (ISO 7810)',
    description: 'Official corporate credential with QR code verification and printable PVC badges.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Core HR & Identity',
    name: 'Document Management & Vault',
    path: '/documents',
    description: 'Upload and organize official company policies, trade licenses, and employee files.',
    starter: true,
    growth: true,
    enterprise: true,
  },

  // 2. Attendance, Shifts & ESS
  {
    category: 'Time & Attendance',
    name: 'Employee Self-Service (ESS Portal)',
    path: '/ess/dashboard',
    description: '1-tap punch in/out, view leaves, digital ID card, and payslips.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Time & Attendance',
    name: 'Daily Attendance & Timesheets',
    path: '/attendance',
    description: 'Track daily clock-in, check-out, working hours, and late check-in records.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Time & Attendance',
    name: 'Duty Scheduler & Shift Rosters',
    path: '/attendance/scheduler',
    description: 'Create multi-shift duty rosters, morning/evening shifts, and weekly rotas.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Time & Attendance',
    name: 'Leave Management & Qatar Law Article 82',
    path: '/leaves',
    description: 'Full pay (14d), half pay (28d), and unpaid sick leave calculations.',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Time & Attendance',
    name: 'Overtime Requests & Approvals',
    path: '/attendance/overtime',
    description: 'Submit, calculate, and approve 1.25x daytime and 1.5x nighttime overtime.',
    starter: false,
    growth: true,
    enterprise: true,
  },

  // 3. Qatar Payroll, WPS & Finance
  {
    category: 'Qatar Payroll & WPS',
    name: 'Qatar Central Bank WPS SIF Automation',
    path: '/payroll',
    description: 'Generate Ministry of Labour-compliant .SIF payroll files for QNB, CBQ, Doha Bank, etc.',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Qatar Payroll & WPS',
    name: 'Monthly Payroll Engine & Payslips',
    path: '/payroll',
    description: 'Automated salary breakdown with basic pay, allowances, overtime, and deductions.',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Qatar Payroll & WPS',
    name: 'Employee Loans & Salary Advances',
    path: '/loans',
    description: 'Issue company loans and automatically deduct monthly installments from payroll.',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Qatar Payroll & WPS',
    name: 'Expenses & Corporate Claims Hub',
    path: '/expenses',
    description: 'Submit receipts, track multi-level approvals, and reimburse company expenses.',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Qatar Payroll & WPS',
    name: 'End of Service Gratuity & Settlements',
    path: '/settlements',
    description: 'Qatar Labor Law Article 54 gratuity calculation based on tenure and severance reasons.',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    category: 'Qatar Payroll & WPS',
    name: 'Official Letter & Embassy NOC Generator',
    path: '/letters',
    description: 'Generate salary certificates, bank opening letters, and embassy travel NOCs.',
    starter: false,
    growth: true,
    enterprise: true,
  },

  // 4. Advanced Operations & AI
  {
    category: 'Advanced Operations & AI',
    name: 'Biometric Devices Cloud Push (ZKTeco ADMS)',
    path: '/settings/devices',
    description: 'Real-time hardware clock synchronization via ADMS HTTP push & TCP/IP protocols.',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    category: 'Advanced Operations & AI',
    name: 'Recruitment ATS & Public Job Board',
    path: '/recruitment',
    description: 'Post job vacancies, public application link (/apply/:id), and candidate Kanban pipeline.',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    category: 'Advanced Operations & AI',
    name: 'Performance 360 Appraisals & Disciplinary',
    path: '/performance/appraisals',
    description: 'KPI evaluation templates, review periods, and formal disciplinary incident logs.',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    category: 'Advanced Operations & AI',
    name: 'AI HR Copilot Assistant (Gemini / OpenAI)',
    description: 'Natural language queries to ask policy questions and retrieve database analytics.',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    category: 'Advanced Operations & AI',
    name: 'Custom Ag-Grid Advanced Report Builder',
    path: '/reports',
    description: 'Build, schedule, and export custom Excel & PDF reports with complex filtering.',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    category: 'Advanced Operations & AI',
    name: 'Travel & Flight Tickets Offboarding Hub',
    path: '/offboarding/tickets',
    description: 'Manage annual leave and repatriation flight bookings and travel allowances.',
    starter: false,
    growth: false,
    enterprise: true,
  },

  // 5. Quotas & Limits
  {
    category: 'Quotas & Storage',
    name: 'Active Employee Seats',
    description: 'Maximum number of active employee records allowed in your workspace.',
    starter: 'Up to 20',
    growth: 'Up to 100',
    enterprise: 'Up to 5,000',
  },
  {
    category: 'Quotas & Storage',
    name: 'Encrypted Cloud Storage',
    description: 'Secure cloud storage for passports, contracts, and company documents.',
    starter: '1 GB',
    growth: '5 GB',
    enterprise: '20 GB',
  },
  {
    category: 'Quotas & Storage',
    name: 'Technical Support Level',
    description: 'Qatar customer support and dedicated account management.',
    starter: 'Standard Email',
    growth: 'Priority Email & Chat',
    enterprise: '24/7 Phone & On-Site',
  },
];

export default function SubscriptionBilling() {
  const queryClient = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<any>(null);
  const [showMatrix, setShowMatrix] = useState(true);

  // Fetch current company subscription & quota
  const { data: subData, isLoading: isLoadingSub, isError: isSubError, error: subError, refetch: refetchSub } = useQuery({
    queryKey: ['saas-subscription'],
    queryFn: async () => {
      const res = await api.get('/saas/subscription');
      return res.data?.data;
    },
    refetchInterval: 10000
  });

  // Fetch public plans
  const { data: plans = [], isLoading: isLoadingPlans, isError: isPlansError, refetch: refetchPlans } = useQuery({
    queryKey: ['saas-plans'],
    queryFn: async () => {
      const res = await api.get('/saas/plans');
      return res.data?.data;
    }
  });

  // Mutation to switch plan
  const switchPlanMutation = useMutation({
    mutationFn: async (payload: { planCode: string; billingCycle: string }) => {
      const res = await api.post('/saas/subscription/switch-plan', payload);
      return res.data;
    },
    onSuccess: (res) => {
      toast({
        title: 'Subscription Plan Updated!',
        description: res.message || 'Your workspace plan has been upgraded successfully.',
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['saas-subscription'] });
      queryClient.refetchQueries({ queryKey: ['saas-subscription'] });
      setSelectedPlanForModal(null);
    },
    onError: (err: any) => {
      toast({
        title: 'Upgrade Request Failed',
        description: err.response?.data?.message || 'Failed to switch plan. Please contact Webbea Support.',
        type: 'error',
      });
    }
  });

  if (isLoadingSub || isLoadingPlans) {
    return (
      <div className="p-12 text-center flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
        <p className="text-sm text-muted-foreground">Loading subscription details...</p>
      </div>
    );
  }

  if (isSubError || isPlansError) {
    const errorMsg = (subError as any)?.response?.data?.message || (subError as any)?.message || 'Failed to load subscription status.';
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 bg-card border rounded-2xl text-center space-y-4 shadow-sm">
        <div className="h-12 w-12 rounded-full bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">Unable to Load Subscription</h3>
          <p className="text-xs text-muted-foreground mt-1">{errorMsg}</p>
        </div>
        <button
          onClick={() => { refetchSub(); refetchPlans(); }}
          className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
        >
          Retry Connection / വീണ്ടും ശ്രമിക്കുക
        </button>
      </div>
    );
  }

  const currentPlan = subData?.plan;
  const currentPlanCode = currentPlan?.code || 'STARTER';
  const isSuspended = subData?.status === 'SUSPENDED' || subData?.isSuspended;
  const isExpired = subData?.status === 'EXPIRED' || subData?.isExpired;
  const isTrial = subData?.status === 'TRIALING' || subData?.isTrial;
  const daysLeft = subData?.daysRemaining ?? 14;
  const activeEmp = subData?.activeEmployeesCount ?? 0;
  const quotaEmp = subData?.employeeQuota ?? currentPlan?.maxEmployees ?? 100;
  const percentUsed = Math.min(100, Math.round((activeEmp / quotaEmp) * 100));

  // Determine unlocked and locked features for current workspace
  const unlockedFeatures = FEATURE_MATRIX.filter(f => {
    if (currentPlanCode === 'ENTERPRISE') return true;
    if (currentPlanCode === 'GROWTH') return f.growth === true;
    return f.starter === true;
  });

  const lockedFeatures = FEATURE_MATRIX.filter(f => {
    if (typeof f.enterprise === 'string') return false; // Skip string quotas
    if (currentPlanCode === 'ENTERPRISE') return false;
    if (currentPlanCode === 'GROWTH') return f.growth === false;
    return f.starter === false;
  });

  return (
    <div className="space-y-8 max-w-6xl pb-12">
      {/* Top Title & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center">
            <CreditCard className="mr-2.5 h-6 w-6 text-primary" />
            Subscription & Cloud Licensing
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Planes anusarich pagukalum featuresum manage cheyyuka. Qatar compliance & WPS automation.
          </p>
        </div>

        {/* WhatsApp & Phone Direct Support Pill */}
        <div className="flex items-center gap-2 bg-card border rounded-2xl px-3.5 py-2 shadow-xs shrink-0">
          <Phone className="h-4 w-4 text-emerald-600" />
          <div className="text-xs">
            <span className="text-muted-foreground block text-[10px]">Qatar Enterprise Support</span>
            <a href="tel:+97430954643" className="font-bold text-foreground hover:text-primary transition-colors">
              +974 30954643
            </a>
          </div>
        </div>
      </div>

      {/* SUSPENDED STATUS BANNER */}
      {isSuspended && (
        <div className="bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl p-6 shadow-lg shadow-rose-500/5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/30">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-rose-600 dark:text-rose-400 text-base">
                    Workspace Access Suspended / വാർക്ക്സ്പേസ് സസ്പെൻഡ് ചെയ്തിരിക്കുന്നു
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-extrabold uppercase tracking-wider animate-pulse">
                    SUSPENDED
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
                  Your organization&apos;s access has been temporarily locked by Platform Administration. To reactivate your workspace, please reach out directly to Webbea Cloud Operations.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full md:w-auto">
              <a
                href="tel:+97430954643"
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-rose-600/20 transition-all"
              >
                Call: +974 30954643
              </a>
              <a
                href="mailto:info@webbea.qa?subject=Reactivation%20Request%20for%20Workspace"
                className="px-4 py-2.5 bg-card hover:bg-muted text-foreground border border-border rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
              >
                info@webbea.qa
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE SUBSCRIPTION BANNER */}
      {!isSuspended && !isExpired && (
        <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 shadow-xs">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-foreground text-base sm:text-lg">
                    {currentPlan?.nameEn || 'Active Workspace Plan'}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black uppercase">
                    {isTrial ? `${daysLeft} Days Trial Left` : (subData?.cycle || 'MONTHLY')}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  License Status: <strong className="text-emerald-600 dark:text-emerald-400">Verified Active</strong> &bull; Valid through:{' '}
                  <strong>{subData?.currentPeriodEnd ? new Date(subData.currentPeriodEnd).toLocaleDateString() : 'Active'}</strong>
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                const matrixElem = document.getElementById('feature-matrix-section');
                matrixElem?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-foreground text-background hover:opacity-90 flex items-center gap-1.5 transition shadow-xs shrink-0"
            >
              <Layers className="h-3.5 w-3.5" />
              Compare All Tiers & Pages
            </button>
          </div>
        </div>
      )}

      {/* Resource Quota Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
        {/* Active Seats */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Employee Quota</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl font-black font-mono text-foreground">{activeEmp}</span>
              <span className="text-xs text-muted-foreground">/ {quotaEmp} seats</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden mb-1.5">
              <div 
                className={`h-2 rounded-full transition-all duration-500 ${percentUsed > 80 ? 'bg-amber-500' : 'bg-primary'}`} 
                style={{ width: `${percentUsed}%` }}
              />
            </div>
          </div>
          <span className="text-[11px] text-muted-foreground font-medium">{percentUsed}% seat allocation utilized</span>
        </div>

        {/* Current Tier */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Current Tier</span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-lg font-black text-foreground mb-1">
              {currentPlan?.nameEn || 'Starter Tier'}
            </div>
            <p className="text-xs text-muted-foreground">
              QAR {Number(billingCycle === 'ANNUAL' ? currentPlan?.priceAnnual || 1990 : currentPlan?.priceMonthly || 199).toLocaleString()} / {billingCycle === 'ANNUAL' ? 'year' : 'month'}
            </p>
          </div>
          <span className="inline-flex items-center text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Full Qatar Labor Law Compliant
          </span>
        </div>

        {/* Cloud Document Storage */}
        <div className="bg-card p-5 rounded-2xl border border-border shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Cloud Storage</span>
              <Zap className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black font-mono text-foreground mb-1">
              {((currentPlan?.maxStorageMb || 1024) / 1024).toFixed(0)} GB
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Encrypted cloud vault for employee QID, passport scans, and contracts.
            </p>
          </div>
          <span className="text-[11px] text-muted-foreground font-medium mt-2">256-bit SSL encrypted storage</span>
        </div>
      </div>

      {/* SECTION: YOUR WORKSPACE UNLOCKED PAGES & LOCKED MODULES */}
      <div className="bg-card rounded-3xl border border-border p-6 shadow-xs space-y-6">
        <div>
          <h2 className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Your Workspace: Pages & Features in {currentPlan?.nameEn || 'Active Plan'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ee plan anusarich ningalude company-il unlocked aayi nilkkunna pagukalum featuresum:
          </p>
        </div>

        {/* Unlocked Badges */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3 flex items-center gap-1.5">
            <CheckCircle className="h-4 w-4" /> Unlocked Pages ({unlockedFeatures.length} Modules Active)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {unlockedFeatures.map((f, i) => (
              <div key={i} className="p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground truncate">{f.name}</div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">{f.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Locked Badges if any */}
        {lockedFeatures.length > 0 && (
          <div className="pt-4 border-t border-border/60">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-amber-600" /> Locked in Your Current Tier ({lockedFeatures.length} Premium Features)
              </div>
              <span className="text-[11px] text-muted-foreground">Upgrade to Growth or Enterprise to unlock</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {lockedFeatures.map((f, i) => (
                <div 
                  key={i} 
                  onClick={() => {
                    const growthPlan = plans.find((p: any) => p.code === 'GROWTH') || plans[1];
                    setSelectedPlanForModal(growthPlan);
                  }}
                  className="p-3 rounded-2xl bg-muted/40 border border-border/80 flex items-start gap-2.5 cursor-pointer hover:border-primary/50 transition-colors group"
                >
                  <Lock className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-0.5 transition-colors" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-foreground truncate flex items-center justify-between">
                      {f.name}
                      <span className="text-[9px] text-primary font-bold group-hover:underline">Unlock &rarr;</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">{f.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION: AVAILABLE PLANS PRICING CARDS */}
      <div className="space-y-6 pt-2">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-lg font-black text-foreground">Available Workspace Plans & Included Pages</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select or upgrade your corporate workspace to immediately enable automated Qatar WPS, biometric sync, or AI.
            </p>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="flex items-center bg-muted p-1 rounded-xl border border-border text-xs shrink-0">
            <button
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                billingCycle === 'MONTHLY' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('ANNUAL')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                billingCycle === 'ANNUAL' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              Annual Billing
              <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 px-1.5 py-0.2 rounded font-extrabold">
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan: any) => {
            const isCurrent = currentPlanCode === plan.code;
            const price = billingCycle === 'ANNUAL' ? plan.priceAnnual : plan.priceMonthly;
            const isGrowth = plan.code === 'GROWTH';
            const isEnterprise = plan.code === 'ENTERPRISE';

            return (
              <div 
                key={plan.id}
                className={`rounded-3xl border p-6 flex flex-col justify-between transition-all relative ${
                  isGrowth
                    ? 'border-primary shadow-xl bg-card ring-2 ring-primary/40'
                    : isEnterprise 
                      ? 'border-indigo-500/50 bg-card shadow-md'
                      : 'border-border bg-card shadow-xs hover:border-border/80'
                }`}
              >
                {isGrowth && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-wider rounded-full shadow-sm">
                    Most Popular in Qatar
                  </div>
                )}

                {isEnterprise && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider rounded-full shadow-sm">
                    Full ERP & Biometrics
                  </div>
                )}

                <div>
                  <h3 className="font-black text-xl text-foreground">{plan.nameEn}</h3>
                  <p className="text-xs text-muted-foreground mt-1 min-h-[32px] leading-relaxed">
                    {plan.nameAr || 'Comprehensive HR & workforce compliance for Qatar businesses'}
                  </p>

                  <div className="my-5 flex items-baseline">
                    <span className="text-3xl font-black text-foreground font-mono">QAR {Number(price).toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground ml-1.5 font-medium">
                      / {billingCycle === 'ANNUAL' ? 'year' : 'month'}
                    </span>
                  </div>

                  {/* Included Pages & Features List */}
                  <div className="border-t border-border/60 pt-4 space-y-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Included Pages & Modules:
                    </div>

                    <ul className="space-y-2 text-xs text-muted-foreground">
                      <li className="flex items-center text-foreground font-semibold">
                        <Check className="h-4 w-4 mr-2 text-primary shrink-0" />
                        Up to {plan.maxEmployees} Active Employees
                      </li>
                      <li className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-primary shrink-0" />
                        Directory, Profiles & Digital ID Badges
                      </li>
                      <li className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-primary shrink-0" />
                        Daily Attendance & Shift Scheduler
                      </li>
                      <li className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-primary shrink-0" />
                        Leave Requests & QID Expiry Tracker
                      </li>
                      <li className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-primary shrink-0" />
                        Employee Self Service (ESS) Mobile PWA
                      </li>

                      {/* Growth additions */}
                      {(isGrowth || isEnterprise) ? (
                        <>
                          <li className="flex items-center text-foreground font-bold">
                            <Check className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            Qatar Central Bank WPS SIF Automation
                          </li>
                          <li className="flex items-center text-foreground font-bold">
                            <Check className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            Monthly Payroll Engine & Overtime
                          </li>
                          <li className="flex items-center">
                            <Check className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            Loans, Advances & Expense Claims
                          </li>
                          <li className="flex items-center">
                            <Check className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            End of Service Gratuity Settlements
                          </li>
                        </>
                      ) : (
                        <li className="flex items-center text-muted-foreground/60 italic">
                          <Lock className="h-3.5 w-3.5 mr-2 shrink-0 text-muted-foreground/50" />
                          WPS SIF & Payroll Engine (Growth only)
                        </li>
                      )}

                      {/* Enterprise additions */}
                      {isEnterprise ? (
                        <>
                          <li className="flex items-center text-foreground font-bold">
                            <Check className="h-4 w-4 mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            ZKTeco Biometrics Cloud ADMS Push
                          </li>
                          <li className="flex items-center text-foreground font-bold">
                            <Check className="h-4 w-4 mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            Recruitment ATS & Public Job Board
                          </li>
                          <li className="flex items-center text-foreground font-bold">
                            <Check className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400 shrink-0" />
                            AI HR Copilot Assistant & Ag-Grid Reports
                          </li>
                        </>
                      ) : (
                        <li className="flex items-center text-muted-foreground/60 italic">
                          <Lock className="h-3.5 w-3.5 mr-2 shrink-0 text-muted-foreground/50" />
                          Biometric Sync & AI Assistant (Enterprise only)
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-border/60">
                  {isCurrent ? (
                    <div className="w-full py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Current Active Plan
                    </div>
                  ) : (
                    <button 
                      onClick={() => setSelectedPlanForModal(plan)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm ${
                        isGrowth
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                          : isEnterprise
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                            : 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border'
                      }`}
                    >
                      <span>Switch to {plan.nameEn}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION: FULL FEATURE MATRIX COMPARISON TABLE */}
      <div id="feature-matrix-section" className="bg-card rounded-3xl border border-border overflow-hidden shadow-xs">
        <div 
          onClick={() => setShowMatrix(!showMatrix)}
          className="p-5 sm:p-6 bg-muted/30 border-b border-border flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors select-none"
        >
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-foreground flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Complete Page & Feature Comparison Matrix
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ella plansilum labhikkunna pagukalum sahookaryangalum side-by-side aayi kaanuka.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-primary">
            <span>{showMatrix ? 'Hide Matrix' : 'View Full Matrix'}</span>
            {showMatrix ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </div>

        {showMatrix && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-muted/60 text-muted-foreground border-b border-border text-[11px] font-black uppercase tracking-wider">
                  <th className="py-3.5 px-5 font-bold min-w-[240px]">Page / Feature Module</th>
                  <th className="py-3.5 px-4 font-bold text-center min-w-[130px]">
                    Starter Tier
                    <span className="block text-[9px] font-mono font-normal text-muted-foreground mt-0.5">QAR 199/mo</span>
                  </th>
                  <th className="py-3.5 px-4 font-bold text-center min-w-[150px] bg-primary/5 text-primary border-x border-primary/20">
                    Growth (WPS & Payroll)
                    <span className="block text-[9px] font-mono font-normal text-primary/80 mt-0.5">QAR 499/mo (Popular)</span>
                  </th>
                  <th className="py-3.5 px-4 font-bold text-center min-w-[140px]">
                    Enterprise Suite
                    <span className="block text-[9px] font-mono font-normal text-muted-foreground mt-0.5">QAR 999/mo</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {FEATURE_MATRIX.map((row, idx) => {
                  return (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-bold text-foreground text-xs">{row.name}</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{row.description}</div>
                      </td>

                      {/* Starter Column */}
                      <td className="py-3 px-4 text-center">
                        {typeof row.starter === 'boolean' ? (
                          row.starter ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mx-auto" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-muted-foreground/40 mx-auto" />
                          )
                        ) : (
                          <span className="font-mono font-bold text-foreground">{row.starter}</span>
                        )}
                      </td>

                      {/* Growth Column */}
                      <td className="py-3 px-4 text-center bg-primary/5 border-x border-primary/20">
                        {typeof row.growth === 'boolean' ? (
                          row.growth ? (
                            <CheckCircle2 className="h-4 w-4 text-primary mx-auto" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-muted-foreground/40 mx-auto" />
                          )
                        ) : (
                          <span className="font-mono font-bold text-primary">{row.growth}</span>
                        )}
                      </td>

                      {/* Enterprise Column */}
                      <td className="py-3 px-4 text-center">
                        {typeof row.enterprise === 'boolean' ? (
                          row.enterprise ? (
                            <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 mx-auto" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-muted-foreground/40 mx-auto" />
                          )
                        ) : (
                          <span className="font-mono font-bold text-foreground">{row.enterprise}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PLAN SWITCH / UPGRADE CONFIRMATION MODAL */}
      {selectedPlanForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col relative">
            {/* Modal Top Bar */}
            <div className="p-5 border-b border-border flex items-center justify-between bg-muted/40">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Switch to {selectedPlanForModal.nameEn}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Corporate Workspace Subscription Update
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedPlanForModal(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5">
              <div className="bg-muted/40 border border-border rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground font-medium">Selected Tier & Price</div>
                  <div className="text-base font-extrabold text-foreground mt-0.5">{selectedPlanForModal.nameEn}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black font-mono text-primary">
                    QAR {Number(billingCycle === 'ANNUAL' ? selectedPlanForModal.priceAnnual : selectedPlanForModal.priceMonthly).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    per {billingCycle === 'ANNUAL' ? 'year' : 'month'}
                  </span>
                </div>
              </div>

              {/* Instant Action */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    switchPlanMutation.mutate({
                      planCode: selectedPlanForModal.code,
                      billingCycle
                    });
                  }}
                  disabled={switchPlanMutation.isPending}
                  className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  {switchPlanMutation.isPending ? 'Activating Selected Plan...' : `Activate ${selectedPlanForModal.nameEn} Instantly`}
                </button>

                <p className="text-[11px] text-center text-muted-foreground leading-relaxed">
                  Upon activation, all corresponding pages (WPS SIF, Payroll, Loans, Biometrics) are immediately unlocked for your workspace.
                </p>
              </div>

              {/* Qatar Local Invoicing / Payment Options */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-border text-xs space-y-2">
                <div className="font-bold text-foreground text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Building className="h-3.5 w-3.5 text-primary" /> Qatar Corporate Payment Options
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  We accept official Qatar corporate cheques, QNB / CBQ direct IBAN transfer, and online credit card payments via SkipCash / QPay. Tax invoices with Commercial Registration (CR) will be issued instantly.
                </p>
                <div className="pt-2 flex flex-wrap gap-2 text-[10px]">
                  <a href="tel:+97430954643" className="text-primary font-bold hover:underline flex items-center gap-1">
                    <Phone className="h-3 w-3" /> Call: +974 30954643
                  </a>
                  <span className="text-muted-foreground">&bull;</span>
                  <a href="mailto:info@webbea.qa" className="text-primary font-bold hover:underline flex items-center gap-1">
                    <Mail className="h-3 w-3" /> info@webbea.qa
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
