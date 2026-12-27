import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, Note, PasswordInput, inputClass, textAction } from '@/components/ui';

const registerSchema = z.object({
  companyNameEn: z.string().min(2, 'Type the company name'),
  companyNameAr: z.string().optional().or(z.literal('')),
  crNumber: z.string().regex(/^\d{5,10}$/, 'A CR number has 5 to 10 digits').or(z.literal('')),
  molId: z.string().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  adminName: z.string().min(2, 'Type your name'),
  adminEmail: z.string().email('Type your full email address'),
  adminPassword: z.string().min(6, 'Use at least 6 characters'),
  selectedPlanCode: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE'])
});

type RegisterFormValues = z.infer<typeof registerSchema>;

type PlanCode = RegisterFormValues['selectedPlanCode'];

const PLANS: { code: PlanCode; name: string; price: number; text: string }[] = [
  { code: 'STARTER', name: 'Starter', price: 199, text: 'Up to 20 people. Records, attendance, leave and paper reminders.' },
  { code: 'GROWTH', name: 'Growth', price: 499, text: 'Up to 100 people. Adds payroll, WPS file, loans, claims and settlements.' },
  { code: 'ENTERPRISE', name: 'Enterprise', price: 999, text: 'For big teams. Adds punch devices, hiring and the assistant.' }
];

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>('GROWTH');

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

  const handlePlanSelect = (code: PlanCode) => {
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
      const msg = err.response?.data?.message || 'Your company was not set up. Check the details and try again.';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      wide
      headline="Try it free for 14 days"
      text="No payment now. Everything is open, so you can test payroll with real numbers."
      title="Set up your company"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>
        {serverError && <div role="alert"><Note tone="bad">{serverError}</Note></div>}

        <fieldset>
          <legend className="sr-only">Choose a plan</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {PLANS.map((plan) => (
              <label
                key={plan.code}
                className={`flex cursor-pointer flex-col rounded-xl border-2 p-4 focus-within:ring-2 focus-within:ring-ring ${
                  selectedPlan === plan.code ? 'border-primary bg-soft text-soft-foreground' : 'border-border bg-card hover:bg-muted'
                }`}
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <input type="radio" name="plan" className="h-5 w-5 accent-primary" checked={selectedPlan === plan.code} onChange={() => handlePlanSelect(plan.code)} />
                  {plan.name}
                </span>
                <span className="mt-2 text-sm"><b className="font-medium">{plan.price}</b> QAR a month</span>
                <span className="mt-1 text-sm">{plan.text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section>
          <h2 className="mb-4 text-xl font-medium">Your company</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company name in English" error={errors.companyNameEn?.message}>
              <input className={inputClass} placeholder="Al Rayyan Trading W.L.L" {...register('companyNameEn')} />
            </Field>
            <Field label="Company name in Arabic" hint="Optional">
              <input dir="rtl" className={inputClass} placeholder="شركة الريان للتجارة" {...register('companyNameAr')} />
            </Field>
            <Field label="CR number" hint="Optional" error={errors.crNumber?.message}>
              <input inputMode="numeric" className={inputClass} {...register('crNumber')} />
            </Field>
            <Field label="Ministry of Labour ID" hint="Optional">
              <input className={inputClass} {...register('molId')} />
            </Field>
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-medium">You</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your name" error={errors.adminName?.message}>
              <input autoComplete="name" className={inputClass} {...register('adminName')} />
            </Field>
            <Field label="Phone or WhatsApp" hint="Optional">
              <input type="tel" autoComplete="tel" placeholder="+974" className={inputClass} {...register('phone')} />
            </Field>
            <Field label="Work email" hint="You sign in with this" error={errors.adminEmail?.message}>
              <input type="email" autoComplete="email" className={inputClass} {...register('adminEmail')} />
            </Field>
            <Field label="Password" hint="At least 6 characters" error={errors.adminPassword?.message}>
              <PasswordInput autoComplete="new-password" {...register('adminPassword')} />
            </Field>
          </div>
        </section>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Start free trial</Button>
        <p className="text-sm text-muted-foreground">Already have an account? <Link to="/login" className={textAction}>Sign in</Link></p>
      </form>
    </AuthLayout>
  );
}
