import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Settings, Building2, Landmark, Clock, Save, ShieldAlert, 
  Sun, Moon, Image as ImageIcon, Upload, CreditCard, 
  CheckCircle2, ArrowRight, Sparkles, Users, AlertCircle, Phone, Mail 
} from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';

const companySettingsSchema = z.object({
  // Company Profile
  companyNameEn: z.string().min(2, 'Company Name (English) is required'),
  companyNameAr: z.string().min(2, 'Company Name (Arabic) is required'),
  crNumber: z.string().optional().or(z.literal('')),
  crExpiry: z.string().optional().or(z.literal('')),
  computerCardNumber: z.string().optional().or(z.literal('')),
  computerCardExpiry: z.string().optional().or(z.literal('')),
  molEmployerId: z.string().optional().or(z.literal('')),
  baladiyaLicenseNumber: z.string().optional().or(z.literal('')),
  baladiyaExpiry: z.string().optional().or(z.literal('')),
  
  // WPS Bank Settings
  corporateBankName: z.string().optional().or(z.literal('')),
  bankSwiftCode: z.string().optional().or(z.literal('')),
  corporateIban: z.string().optional().or(z.literal('')),

  // Work Policy
  standardWorkingHours: z.coerce.number().min(4).max(12),
  ramadanModeActive: z.boolean(),
  summerBanActive: z.boolean(),
  standardOtMultiplier: z.coerce.number().min(1),
  holidayOtMultiplier: z.coerce.number().min(1),

  // Document Templates
  documentHeader: z.string().optional(),
  documentFooter: z.string().optional(),
  logoUrl: z.string().optional().or(z.literal('')),
});

type SettingsFormValues = z.infer<typeof companySettingsSchema>;

export default function CompanySettings() {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      try {
        const res = await api.get('/company/settings');
        return res.data.data;
      } catch (e) {
        // Mock fallback if endpoint doesn't exist yet
        return {
          companyNameEn: 'ALFA HOLDING W.L.L.',
          companyNameAr: 'شركة ألفا القابضة ذ.م.م',
          crNumber: '12345',
          crExpiry: '2026-12-31',
          computerCardNumber: '67890',
          computerCardExpiry: '2026-10-15',
          molEmployerId: 'MOL-99988',
          baladiyaLicenseNumber: 'BAL-112233',
          baladiyaExpiry: '2026-08-01',
          corporateBankName: 'Qatar National Bank (QNB)',
          bankSwiftCode: 'QNBAQAQA',
          corporateIban: 'QA12QNBA000000001234567890123',
          standardWorkingHours: 8,
          ramadanModeActive: false,
          summerBanActive: true,
          standardOtMultiplier: 1.25,
          holidayOtMultiplier: 1.50,
          documentHeader: '',
          documentFooter: '',
          logoUrl: ''
        };
      }
    }
  });

  const { data: subData } = useQuery({
    queryKey: ['saas-subscription'],
    queryFn: async () => {
      try {
        const res = await api.get('/saas/subscription');
        return res.data?.data;
      } catch (e) {
        return null;
      }
    },
    refetchInterval: 10000
  });

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<SettingsFormValues>({
    resolver: zodResolver(companySettingsSchema),
    defaultValues: settings
  });

  useEffect(() => {
    if (settings) {
      const formatDate = (val: any) => {
        if (!val) return '';
        try {
          return format(new Date(val), 'yyyy-MM-dd');
        } catch {
          return String(val).split('T')[0];
        }
      };

      reset({
        ...settings,
        crExpiry: formatDate(settings.crExpiry),
        computerCardExpiry: formatDate(settings.computerCardExpiry),
        baladiyaExpiry: formatDate(settings.baladiyaExpiry)
      });
    }
  }, [settings, reset]);

  const updateMutation = useMutation({
    mutationFn: async (data: SettingsFormValues) => {
      return api.put('/company/settings', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companySettings'] });
      queryClient.invalidateQueries({ queryKey: ['authMe'] });
      alert('Company Settings successfully updated!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Failed to update company settings. Please verify input data.');
    }
  });

  const onSubmit = async (data: SettingsFormValues) => {
    setIsSubmitting(true);
    await updateMutation.mutateAsync(data).catch(() => {});
    setIsSubmitting(false);
  };

  const ramadanMode = watch('ramadanModeActive');
  const summerBan = watch('summerBanActive');
  const documentHeader = watch('documentHeader');
  const documentFooter = watch('documentFooter');
  const logoUrl = watch('logoUrl');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'documentHeader' | 'documentFooter' | 'logoUrl') => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const formData = new FormData();
        formData.append('image', file);
        const res = await api.post('/upload/image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (res.data?.data?.url) {
          setValue(field, res.data.data.url, { shouldDirty: true });
          return;
        }
      } catch (err) {
        console.warn('Upload API failed, falling back to base64 DataURL:', err);
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setValue(field, reader.result as string, { shouldDirty: true });
      };
      reader.readAsDataURL(file);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentPlan = subData?.plan;
  const isSuspended = subData?.status === 'SUSPENDED' || subData?.isSuspended;
  const isExpired = subData?.status === 'EXPIRED' || subData?.isExpired;
  const isTrial = subData?.status === 'TRIALING' || subData?.isTrial;
  const activeEmp = subData?.activeEmployeesCount ?? 0;
  const quotaEmp = subData?.employeeQuota ?? currentPlan?.maxEmployees ?? 20;

  return (
    <div className="space-y-6 max-w-5xl p-6">
      <div className="mb-6 mt-4">
        <h1 className="text-2xl font-bold text-foreground flex items-center">
          <Settings className="h-6 w-6 mr-2 text-primary" />
          Company Settings & Configuration
        </h1>
        <p className="text-sm text-muted-foreground mt-1 ml-8 max-w-2xl">
          Manage Qatar government compliance credentials, WPS origin accounts, and labor law work policies.
        </p>
      </div>

      {/* SaaS Subscription & License Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 shadow-sm transition-all ${
        isSuspended 
          ? 'bg-rose-500/10 border-rose-500/40 ring-1 ring-rose-500/20' 
          : isExpired
          ? 'bg-amber-500/10 border-amber-500/30'
          : 'bg-card border-border'
      }`}>
        {isSuspended ? (
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/30">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-rose-600 dark:text-rose-400 text-sm">
                    Workspace Access Suspended by Platform Administration
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-extrabold uppercase animate-pulse">
                    SUSPENDED
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Your organization's subscription has been suspended. Please contact Webbea SaaS Operations (+974 30954643 / info@webbea.qa) to restore full platform functionality.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="tel:+97430954643"
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
              >
                <Phone className="h-3.5 w-3.5" /> Call +974 30954643
              </a>
              <Link
                to="/settings/billing"
                className="px-3.5 py-2 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-xl text-xs font-semibold transition-all"
              >
                Billing Details
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Subscription Tier:
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold border ${
                    currentPlan?.code === 'ENTERPRISE'
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                      : currentPlan?.code === 'GROWTH'
                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {currentPlan?.nameEn || 'Growth Plan'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    isTrial 
                      ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' 
                      : isExpired 
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' 
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  }`}>
                    {subData?.status || 'ACTIVE'}
                    {isTrial && subData?.daysRemaining ? ` (${subData.daysRemaining}d trial left)` : ''}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    <span>Seats: <strong>{activeEmp} / {quotaEmp}</strong> employees</span>
                  </div>
                  <span>•</span>
                  <div>
                    Valid Through: <strong>{subData?.currentPeriodEnd ? new Date(subData.currentPeriodEnd).toLocaleDateString() : 'Active'}</strong>
                  </div>
                  {currentPlan?.allowedModules && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        {currentPlan.allowedModules.map((m: string) => (
                          <span key={m} className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-medium text-foreground">
                            {m}
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <Link
              to="/settings/billing"
              className="px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Subscription & Billing</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        
        {/* SECTION 1: Company Profile & Registration */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-8 py-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center">
              <Building2 className="h-5 w-5 mr-2 text-primary" />
              <h2 className="font-semibold text-lg">Official Registration & Compliance (Qatar Gov)</h2>
            </div>
            {logoUrl && (
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Logo Configured:</span>
                <div className="h-7 w-7 rounded-lg bg-card border border-border p-0.5 flex items-center justify-center overflow-hidden">
                  <img src={logoUrl} alt="Logo" className="h-full w-full object-contain" />
                </div>
              </div>
            )}
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Company Logo Upload & Live Preview Card */}
            <div className="col-span-1 md:col-span-2 p-5 rounded-2xl bg-muted/20 border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="relative h-20 w-20 rounded-2xl bg-card border-2 border-border shadow-sm flex items-center justify-center overflow-hidden shrink-0 group">
                  {logoUrl ? (
                    <img 
                      src={logoUrl} 
                      alt="Company Logo" 
                      className="h-full w-full object-contain p-2" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-muted-foreground/60">
                      <Building2 className="h-8 w-8 mb-1 text-muted-foreground/50" />
                      <span className="text-[9px] font-bold uppercase tracking-wider">No Logo</span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-foreground">Official Company Logo</h3>
                    {logoUrl ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 max-w-lg leading-relaxed">
                    Displayed on Digital Corporate ID Cards, Official Letters & NOCs, Payslips, and System Brand Headers.
                  </p>
                  <p className="text-[11px] text-muted-foreground/75 font-mono mt-1">
                    PNG, SVG, or JPG (Square or Horizontal recommended, transparent background)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                <label className="flex-1 sm:flex-initial px-4 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1.5 text-center">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'logoUrl')}
                  />
                </label>

                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setValue('logoUrl', '', { shouldDirty: true })}
                    className="px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-xl text-xs font-bold transition-all"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Company Legal Name (English)</label>
              <input type="text" {...register('companyNameEn')} className="w-full px-3 py-2 border rounded-md" />
              {errors.companyNameEn && <p className="text-xs text-destructive">{errors.companyNameEn.message}</p>}
            </div>
            <div className="space-y-1" dir="rtl">
              <label className="text-sm font-medium">Company Legal Name (Arabic) / اسم الشركة</label>
              <input type="text" {...register('companyNameAr')} className="w-full px-3 py-2 border rounded-md" />
              {errors.companyNameAr && <p className="text-xs text-destructive">{errors.companyNameAr.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Commercial Registration (CR) Number</label>
              <input type="text" {...register('crNumber')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.crNumber && <p className="text-xs text-destructive">{errors.crNumber.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">CR Expiry Date</label>
              <input type="date" {...register('crExpiry')} className="w-full px-3 py-2 border rounded-md" />
              {errors.crExpiry && <p className="text-xs text-destructive">{errors.crExpiry.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Computer Card / Establishment ID</label>
              <input type="text" {...register('computerCardNumber')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.computerCardNumber && <p className="text-xs text-destructive">{errors.computerCardNumber.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Computer Card Expiry Date</label>
              <input type="date" {...register('computerCardExpiry')} className="w-full px-3 py-2 border rounded-md" />
              {errors.computerCardExpiry && <p className="text-xs text-destructive">{errors.computerCardExpiry.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Ministry of Labor (MOL/MADLSA) ID</label>
              <input type="text" {...register('molEmployerId')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.molEmployerId && <p className="text-xs text-destructive">{errors.molEmployerId.message}</p>}
            </div>
            <div className="hidden md:block"></div> {/* Spacing */}

            <div className="space-y-1">
              <label className="text-sm font-medium">Baladiya (Municipality) License Number</label>
              <input type="text" {...register('baladiyaLicenseNumber')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.baladiyaLicenseNumber && <p className="text-xs text-destructive">{errors.baladiyaLicenseNumber.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Baladiya Expiry Date</label>
              <input type="date" {...register('baladiyaExpiry')} className="w-full px-3 py-2 border rounded-md" />
              {errors.baladiyaExpiry && <p className="text-xs text-destructive">{errors.baladiyaExpiry.message}</p>}
            </div>

          </div>
        </div>

        {/* SECTION 2: WPS Bank Settings */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-8 py-5 border-b border-border flex items-center">
            <Landmark className="h-5 w-5 mr-2 text-primary" />
            <h2 className="font-semibold text-lg">WPS Originator Bank Account</h2>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="col-span-1 md:col-span-2">
              <p className="text-sm text-muted-foreground mb-4">
                This account will be registered as the Payer in the generated SIF files for Qatar Central Bank.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Corporate Bank Name</label>
              <input type="text" {...register('corporateBankName')} className="w-full px-3 py-2 border rounded-md" />
              {errors.corporateBankName && <p className="text-xs text-destructive">{errors.corporateBankName.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Bank SWIFT / Short Code</label>
              <input type="text" {...register('bankSwiftCode')} className="w-full px-3 py-2 border rounded-md font-mono uppercase" />
              {errors.bankSwiftCode && <p className="text-xs text-destructive">{errors.bankSwiftCode.message}</p>}
            </div>
            <div className="space-y-1 col-span-1 md:col-span-2">
              <label className="text-sm font-medium">Corporate IBAN</label>
              <input type="text" {...register('corporateIban')} className="w-full px-3 py-2 border rounded-md font-mono uppercase tracking-widest" />
              {errors.corporateIban && <p className="text-xs text-destructive">{errors.corporateIban.message}</p>}
            </div>
          </div>
        </div>

        {/* SECTION 3: Work Policy */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-8 py-5 border-b border-border flex items-center">
            <Clock className="h-5 w-5 mr-2 text-primary" />
            <h2 className="font-semibold text-lg">Labor Law & Shift Policy</h2>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            
            <div className="space-y-1">
              <label className="text-sm font-medium">Standard Daily Working Hours</label>
              <input type="number" {...register('standardWorkingHours')} className="w-full px-3 py-2 border rounded-md" />
              {errors.standardWorkingHours && <p className="text-xs text-destructive">{errors.standardWorkingHours.message}</p>}
            </div>
            <div className="hidden md:block"></div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-400">Standard Overtime Multiplier (125%)</label>
              <input type="number" step="0.01" {...register('standardOtMultiplier')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.standardOtMultiplier && <p className="text-xs text-destructive">{errors.standardOtMultiplier.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-purple-700 dark:text-purple-400">Weekend/Holiday Overtime (150%)</label>
              <input type="number" step="0.01" {...register('holidayOtMultiplier')} className="w-full px-3 py-2 border rounded-md font-mono" />
              {errors.holidayOtMultiplier && <p className="text-xs text-destructive">{errors.holidayOtMultiplier.message}</p>}
            </div>

            {/* Special Qatar Toggles */}
            <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
              
              <div className={`p-4 rounded-xl border transition-colors flex items-start space-x-3 cursor-pointer ${ramadanMode ? 'bg-indigo-50 border-indigo-200' : 'bg-muted/30 border-border'}`}>
                <div className="pt-0.5">
                  <input type="checkbox" {...register('ramadanModeActive')} className="h-5 w-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer" />
                </div>
                <div>
                  <h4 className={`font-semibold flex items-center ${ramadanMode ? 'text-indigo-900' : 'text-foreground'}`}>
                    <Moon className={`h-4 w-4 mr-2 ${ramadanMode ? 'text-indigo-600' : 'text-muted-foreground'}`} />
                    Ramadan Mode Active
                  </h4>
                  <p className={`text-xs mt-1 leading-relaxed ${ramadanMode ? 'text-indigo-700' : 'text-muted-foreground'}`}>
                    Automatically reduces maximum regular working hours to 6 hours per day. Any hours beyond 6 will calculate as Overtime.
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-xl border transition-colors flex items-start space-x-3 cursor-pointer ${summerBan ? 'bg-orange-50 border-orange-200' : 'bg-muted/30 border-border'}`}>
                <div className="pt-0.5">
                  <input type="checkbox" {...register('summerBanActive')} className="h-5 w-5 rounded text-orange-600 focus:ring-orange-500 cursor-pointer" />
                </div>
                <div>
                  <h4 className={`font-semibold flex items-center ${summerBan ? 'text-orange-900' : 'text-foreground'}`}>
                    <Sun className={`h-4 w-4 mr-2 ${summerBan ? 'text-orange-600' : 'text-muted-foreground'}`} />
                    Summer Midday Work Ban
                  </h4>
                  <p className={`text-xs mt-1 leading-relaxed ${summerBan ? 'text-orange-700' : 'text-muted-foreground'}`}>
                    Enforces strict outdoor working hours ban from 10:00 AM to 3:30 PM (Mandatory from June 1 to Sept 15).
                  </p>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* SECTION 4: Document Templates */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center">
            <ImageIcon className="h-5 w-5 mr-2 text-primary" />
            <h2 className="font-semibold text-lg">Document Templates (Header & Footer)</h2>
          </div>
          <div className="p-6 grid grid-cols-1 gap-6">
            <div className="space-y-3">
              <label className="text-sm font-medium">Letter Header Image</label>
              <p className="text-xs text-muted-foreground">Upload a wide image (e.g. 1920x300) to be used as the header for all official letters and documents.</p>
              
              <div className="flex items-start space-x-6">
                <div className="flex-1">
                  <label className="flex items-center justify-center w-full px-4 py-3 bg-muted/30 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="h-5 w-5 mr-2 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Choose Header Image (PNG/JPG)</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'documentHeader')} />
                  </label>
                </div>
                {documentHeader && (
                  <div className="w-1/3 bg-white border border-border rounded-xl p-2 shrink-0">
                    <img src={documentHeader} alt="Header Preview" className="w-full h-auto object-contain max-h-24" />
                    <button type="button" onClick={() => setValue('documentHeader', '')} className="text-xs text-destructive mt-2 hover:underline w-full text-center block">Remove</button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-6">
              <label className="text-sm font-medium">Letter Footer Image</label>
              <p className="text-xs text-muted-foreground">Upload an image containing company signatures, stamps, or footer details to be printed at the bottom of letters.</p>
              
              <div className="flex items-start space-x-6">
                <div className="flex-1">
                  <label className="flex items-center justify-center w-full px-4 py-3 bg-muted/30 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="h-5 w-5 mr-2 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Choose Footer Image (PNG/JPG)</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'documentFooter')} />
                  </label>
                </div>
                {documentFooter && (
                  <div className="w-1/3 bg-white border border-border rounded-xl p-2 shrink-0">
                    <img src={documentFooter} alt="Footer Preview" className="w-full h-auto object-contain max-h-24" />
                    <button type="button" onClick={() => setValue('documentFooter', '')} className="text-xs text-destructive mt-2 hover:underline w-full text-center block">Remove</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 pb-12">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="flex items-center px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-semibold shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : <><Save className="h-5 w-5 mr-2" /> Save Configurations</>}
          </button>
        </div>

      </form>
    </div>
  );
}
