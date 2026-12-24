import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Lock,
  User,
  Phone,
  FileText,
  ArrowRight,
  Loader2,
  Sparkles,
  Zap,
  Globe2,
  Check,
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';

const registerSchema = z.object({
  companyNameEn: z.string().min(2, 'Company Name (English) must be at least 2 characters'),
  companyNameAr: z.string().optional().or(z.literal('')),
  crNumber: z.string().regex(/^\d{5,10}$/, 'Qatar CR Number must be between 5 and 10 digits').or(z.literal('')),
  molId: z.string().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  adminName: z.string().min(2, 'Admin full name must be at least 2 characters'),
  adminEmail: z.string().email('Please enter a valid business email address'),
  adminPassword: z.string().min(6, 'Password must be at least 6 characters'),
  selectedPlanCode: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).default('GROWTH')
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'STARTER' | 'GROWTH' | 'ENTERPRISE'>('GROWTH');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      selectedPlanCode: 'GROWTH',
      companyNameAr: '',
      crNumber: '',
      molId: '',
      phone: ''
    }
  });

  const handlePlanSelect = (code: 'STARTER' | 'GROWTH' | 'ENTERPRISE') => {
    setSelectedPlan(code);
    setValue('selectedPlanCode', code);
  };

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      setIsSubmitting(true);
      setServerError(null);

      const payload = {
        ...data,
        selectedPlanCode: selectedPlan
      };

      const res = await api.post('/saas/register', payload);

      if (res.data?.data?.accessToken && res.data?.data?.user) {
        // Automatically sign in the new admin user
        login(res.data.data.accessToken, res.data.data.user);
        navigate('/', { replace: true });
      } else {
        // Redirect to login if tokens are not returned
        navigate('/login', { replace: true });
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your information and try again.';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between text-foreground">
      {/* Top Header */}
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/login" className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary text-white shadow-md shadow-primary/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">
                Alfa HRMS
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold border border-primary/20">
                Qatar SaaS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground hidden sm:inline">Already registered?</span>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted font-semibold text-xs sm:text-sm transition-colors shadow-xs"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Registration Body */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            <span>14-Day Free Trial • Instant Corporate Setup</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Register Your Qatar Company
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Compliant with Qatar Ministry of Labour regulations and Qatar Central Bank Wage Protection System (WPS).
          </p>
        </div>

        {/* Plan Selector Grid */}
        <div className="mb-10">
          <label className="block text-center text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
            Choose Your Tier (Includes 14-Day Full-Featured Free Trial)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Starter Plan */}
            <div
              onClick={() => handlePlanSelect('STARTER')}
              className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                selectedPlan === 'STARTER'
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/40 shadow-lg'
                  : 'border-border bg-card/60 hover:border-border/80'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-sm text-foreground">Starter Tier</span>
                {selectedPlan === 'STARTER' && (
                  <span className="p-1 rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div className="text-2xl font-extrabold text-foreground mb-1">
                QAR 199<span className="text-xs text-muted-foreground font-normal">/mo</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">Up to 20 employees. Core HR & Attendance.</p>
              <ul className="text-xs space-y-1.5 text-muted-foreground border-t border-border/50 pt-3">
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Employee Records</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Mobile Attendance & Leaves</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Document Expiry Alerts</li>
              </ul>
            </div>

            {/* Growth Plan (Popular) */}
            <div
              onClick={() => handlePlanSelect('GROWTH')}
              className={`p-5 rounded-2xl border cursor-pointer transition-all relative ${
                selectedPlan === 'GROWTH'
                  ? 'border-primary bg-primary/10 ring-2 ring-primary shadow-xl scale-[1.02]'
                  : 'border-primary/40 bg-card/80 hover:border-primary/70'
              }`}
            >
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary text-white text-[10px] font-extrabold tracking-wide uppercase shadow-sm">
                Most Popular
              </div>
              <div className="flex justify-between items-start mb-2 mt-1">
                <span className="font-bold text-sm text-foreground">Growth (WPS & Payroll)</span>
                {selectedPlan === 'GROWTH' && (
                  <span className="p-1 rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div className="text-2xl font-extrabold text-primary mb-1">
                QAR 499<span className="text-xs text-muted-foreground font-normal">/mo</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">Up to 100 employees. Qatar WPS & Payroll.</p>
              <ul className="text-xs space-y-1.5 text-foreground/80 border-t border-border/50 pt-3">
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Automated SIF File Generator</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Full Payroll & Payslip Delivery</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Loans, Claims & Gratuity Calculator</li>
              </ul>
            </div>

            {/* Enterprise Plan */}
            <div
              onClick={() => handlePlanSelect('ENTERPRISE')}
              className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                selectedPlan === 'ENTERPRISE'
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/40 shadow-lg'
                  : 'border-border bg-card/60 hover:border-border/80'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-sm text-foreground">Enterprise Suite</span>
                {selectedPlan === 'ENTERPRISE' && (
                  <span className="p-1 rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div className="text-2xl font-extrabold text-foreground mb-1">
                QAR 999<span className="text-xs text-muted-foreground font-normal">/mo</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">Unlimited capacity, Biometrics & AI tools.</p>
              <ul className="text-xs space-y-1.5 text-muted-foreground border-t border-border/50 pt-3">
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> ZKTeco Biometrics & Cloud Push</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> AI Labor Law Rag Assistant</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> ATS Recruitment & Onboarding Hub</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-10 shadow-xl backdrop-blur-xl">
          {serverError && (
            <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium flex items-start gap-2.5">
              <span className="font-bold">Error:</span>
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* SECTION 1: Company Credentials */}
            <div>
              <div className="flex items-center gap-2 border-b border-border/60 pb-3 mb-5">
                <Building2 className="h-5 w-5 text-primary" />
                <h2 className="text-base font-bold text-foreground">Company Credentials (Qatar)</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Company Name (English) <span className="text-destructive">*</span>
                  </label>
                  <input
                    {...register('companyNameEn')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="e.g. Al Rayyan Trading W.L.L"
                  />
                  {errors.companyNameEn && (
                    <p className="text-xs text-destructive mt-1">{errors.companyNameEn.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Company Name (Arabic) <span className="text-muted-foreground text-[10px]">(Optional)</span>
                  </label>
                  <input
                    {...register('companyNameAr')}
                    dir="rtl"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="مثال: شركة الريان للتجارة ذ.م.م"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Commercial Registration (CR No.) <span className="text-muted-foreground text-[10px]">(Optional)</span>
                  </label>
                  <input
                    {...register('crNumber')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="e.g. 123456"
                  />
                  {errors.crNumber && (
                    <p className="text-xs text-destructive mt-1">{errors.crNumber.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Ministry of Labour (MOL ID) <span className="text-muted-foreground text-[10px]">(Optional)</span>
                  </label>
                  <input
                    {...register('molId')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="e.g. 789012"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 2: Platform Administrator Account */}
            <div>
              <div className="flex items-center gap-2 border-b border-border/60 pb-3 mb-5">
                <User className="h-5 w-5 text-primary" />
                <h2 className="text-base font-bold text-foreground">Workspace Super Administrator</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Admin Full Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    {...register('adminName')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="e.g. Ahmed Al-Kuwari"
                  />
                  {errors.adminName && (
                    <p className="text-xs text-destructive mt-1">{errors.adminName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Contact Phone / WhatsApp <span className="text-muted-foreground text-[10px]">(Optional)</span>
                  </label>
                  <input
                    {...register('phone')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="+974 3300 0000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Business Email (Will be your login) <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="email"
                    {...register('adminEmail')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                    placeholder="admin@yourcompany.qa"
                  />
                  {errors.adminEmail && (
                    <p className="text-xs text-destructive mt-1">{errors.adminEmail.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Password <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('adminPassword')}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/40 focus:outline-none text-sm"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.adminPassword && (
                    <p className="text-xs text-destructive mt-1">{errors.adminPassword.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Terms and Submit */}
            <div className="pt-4 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-muted-foreground flex items-center gap-2 text-center sm:text-left">
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Protected by ISO 27001 data isolation & Qatar regulatory standards</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4" />
                    <span>Provisioning Workspace...</span>
                  </>
                ) : (
                  <>
                    <span>Start 14-Day Free Trial</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-background/50 py-6 text-center text-xs text-muted-foreground">
        <p>© 2026 Alfa HRMS Platform • Doha, State of Qatar • +974 30954643 • info@webbea.qa</p>
      </footer>
    </div>
  );
}
