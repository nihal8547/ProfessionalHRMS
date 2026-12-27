import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, CheckRow, EmptyState, Field, LoadingState, Note, PageHeader, Panel, Section, inputClass, textAction } from '@/components/ui';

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
  documentHeader: z.string().optional().nullable(),
  documentFooter: z.string().optional().nullable(),
  logoUrl: z.string().optional().or(z.literal('')),
});

type SettingsFormValues = z.infer<typeof companySettingsSchema>;

export default function CompanySettings() {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: settings, isLoading, isError } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      const res = await api.get('/company/settings');
      return res.data.data;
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
      toast({ title: 'Company details saved', type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Not saved', description: err.response?.data?.message || 'Check the boxes and try again.', type: 'error' });
    }
  });

  const onSubmit = async (data: SettingsFormValues) => {
    setIsSubmitting(true);
    await updateMutation.mutateAsync(data).catch(() => {});
    setIsSubmitting(false);
  };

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

  if (isLoading) return <LoadingState />;
  if (isError) {
    return <Panel><EmptyState title="The company details did not load">Check your connection and open this page again.</EmptyState></Panel>;
  }

  const currentPlan = subData?.plan;
  const isSuspended = subData?.status === 'SUSPENDED' || subData?.isSuspended;
  const isExpired = subData?.status === 'EXPIRED' || subData?.isExpired;
  const isTrial = subData?.status === 'TRIALING' || subData?.isTrial;
  const activeEmp = subData?.activeEmployeesCount ?? 0;
  const quotaEmp = subData?.employeeQuota ?? currentPlan?.maxEmployees ?? 20;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <PageHeader
        title="Company settings"
        description="These details go on letters, payslips and the WPS file."
        actions={<Button type="submit" isLoading={isSubmitting}>Save changes</Button>}
      />

      <Note
        tone={isSuspended ? 'bad' : isExpired ? 'wait' : 'neutral'}
        action={<Link to="/settings/billing" className={textAction}>Plan and billing</Link>}
      >
        {isSuspended ? (
          <><b className="font-medium">This workspace is stopped.</b> Call <a className="underline" href="tel:+97430954643">+974 30954643</a> or write to info@webbea.qa to open it again.</>
        ) : (
          <><b className="font-medium">{currentPlan?.nameEn || 'Your plan'}</b>{isTrial && subData?.daysRemaining ? `, ${subData.daysRemaining} days of trial left` : isExpired ? ', run out' : ''}. {activeEmp} of {quotaEmp.toLocaleString()} people used{subData?.currentPeriodEnd ? `, until ${format(new Date(subData.currentPeriodEnd), 'd MMMM yyyy')}` : ''}.</>
        )}
      </Note>

      <Section title="Company" description="Your logo and names as they appear on papers.">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-muted text-xs text-muted-foreground">
            {logoUrl ? <img src={logoUrl} alt="Company logo" className="h-full w-full object-contain" /> : 'No logo'}
          </span>
          <ImagePick label={logoUrl ? 'Change logo' : 'Add a logo'} onChange={(e) => handleFileUpload(e, 'logoUrl')} />
          {logoUrl && <button type="button" className={textAction} onClick={() => setValue('logoUrl', '', { shouldDirty: true })}>Remove</button>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Legal name in English" error={errors.companyNameEn?.message}><input className={inputClass} {...register('companyNameEn')} /></Field>
          <Field label="Legal name in Arabic" error={errors.companyNameAr?.message}><input dir="rtl" className={inputClass} {...register('companyNameAr')} /></Field>
        </div>
      </Section>

      <Section title="Registration" description="You get a reminder before any of these run out.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="CR number" error={errors.crNumber?.message}><input className={inputClass} {...register('crNumber')} /></Field>
          <Field label="CR runs out" error={errors.crExpiry?.message}><input type="date" className={inputClass} {...register('crExpiry')} /></Field>
          <Field label="Establishment card number" error={errors.computerCardNumber?.message}><input className={inputClass} {...register('computerCardNumber')} /></Field>
          <Field label="Establishment card runs out" error={errors.computerCardExpiry?.message}><input type="date" className={inputClass} {...register('computerCardExpiry')} /></Field>
          <Field label="Baladiya licence number" error={errors.baladiyaLicenseNumber?.message}><input className={inputClass} {...register('baladiyaLicenseNumber')} /></Field>
          <Field label="Baladiya runs out" error={errors.baladiyaExpiry?.message}><input type="date" className={inputClass} {...register('baladiyaExpiry')} /></Field>
          <Field label="Ministry of Labour ID" error={errors.molEmployerId?.message}><input className={inputClass} {...register('molEmployerId')} /></Field>
        </div>
      </Section>

      <Section title="Salary account" description="The bank account that pays salaries through WPS.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Bank" error={errors.corporateBankName?.message}><input className={inputClass} {...register('corporateBankName')} /></Field>
          <Field label="SWIFT or short code" error={errors.bankSwiftCode?.message}><input className={inputClass} {...register('bankSwiftCode')} /></Field>
          <Field label="Company IBAN" error={errors.corporateIban?.message}><input className={inputClass} {...register('corporateIban')} /></Field>
        </div>
      </Section>

      <Section title="Working time" description="The roster and payroll follow these rules.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Hours in a normal day" error={errors.standardWorkingHours?.message}><input type="number" className={inputClass} {...register('standardWorkingHours')} /></Field>
          <Field label="Day overtime" hint="Times the hourly rate. 1.25 is the legal minimum." error={errors.standardOtMultiplier?.message}><input type="number" step="0.01" className={inputClass} {...register('standardOtMultiplier')} /></Field>
          <Field label="Night and holiday overtime" hint="Times the hourly rate. 1.5 is the legal minimum." error={errors.holidayOtMultiplier?.message}><input type="number" step="0.01" className={inputClass} {...register('holidayOtMultiplier')} /></Field>
        </div>
        <div>
          <CheckRow label="Ramadan mode" hint="A normal day is 6 hours. More than that counts as overtime." {...register('ramadanModeActive')} />
          <CheckRow label="Summer midday work ban" hint="No outdoor work from 10:00 to 15:30, 1 June to 15 September." {...register('summerBanActive')} />
        </div>
      </Section>

      <Section title="Letter paper" description="The top and bottom of every letter you print.">
        {([['documentHeader', 'Header image', documentHeader], ['documentFooter', 'Footer image', documentFooter]] as const).map(([field, label, image]) => (
          <div key={field} className="rounded-xl border-2 border-dashed border-input p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="mr-auto text-sm"><p className="font-medium">{label}</p><p className="text-xs text-muted-foreground">PNG or JPG</p></div>
              <ImagePick label={image ? 'Change image' : 'Choose image'} onChange={(e) => handleFileUpload(e, field)} />
              {image && <button type="button" className={textAction} onClick={() => setValue(field, '', { shouldDirty: true })}>Remove</button>}
            </div>
            {image && <img src={image} alt="" className="mt-4 max-h-32 w-full rounded-lg bg-white object-contain" />}
          </div>
        ))}
      </Section>
      <div className="flex justify-end"><Button type="submit" isLoading={isSubmitting}>Save changes</Button></div>
    </form>
  );
}

function ImagePick({ label, onChange }: { label: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className="inline-flex min-h-[2.75rem] cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-primary hover:bg-muted focus-within:ring-2 focus-within:ring-primary">
      <Upload className="h-4 w-4" />{label}
      <input type="file" accept="image/*" className="sr-only" onChange={onChange} />
    </label>
  );
}
