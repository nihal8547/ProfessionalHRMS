import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Avatar, Button, Field, FileDrop, KeyValues, Note, PasswordInput, Steps, inputClass } from '@/components/ui';
import axios from 'axios';

const employeeSchema = z.object({
  firstName: z.string().min(1, 'Type your first name'),
  lastName: z.string().min(1, 'Type your last name'),
  email: z.string().email('Type your full email address').optional().or(z.literal('')),
  phone: z.string().min(8, 'Type your phone number').optional().or(z.literal('')),
  designation: z.string().optional().or(z.literal('')),
  department: z.string().optional().or(z.literal('')),
  nationality: z.string().min(1, 'Type your nationality').default('Unknown'),
  joinDate: z.string().min(1, 'Choose your first day'),
  
  qidNumber: z.string().regex(/^\d{11}$/, 'A QID has 11 digits'),
  qidExpiry: z.string().min(1, 'Choose the date on your QID'),
  passportNumber: z.string().min(5, 'Type your passport number'),
  passportExpiry: z.string().min(1, 'Choose the date in your passport'),
  
  profileImageUrl: z.string().min(1, 'Add a photo of yourself'),
  
  bankName: z.string().optional().or(z.literal('')),
  bankIban: z.string()
    .optional()
    .or(z.literal(''))
    .refine((val) => !val || !val.trim() || /^QA[a-zA-Z0-9]{27}$/i.test(val.trim()), {
      message: 'An IBAN starts with QA and has 29 letters and numbers',
    }),
  
  createLogin: z.boolean().default(true).optional(),
  password: z.string().min(6, 'Use at least 6 characters'),
  confirmPassword: z.string().min(6, 'Type the password again'),
}).superRefine((data, ctx) => {
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'The two passwords are not the same', path: ['confirmPassword'] });
  }
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

const STEPS = ['Login', 'About you', 'Papers', 'Bank'];
const TITLES = ['Your login', 'About you', 'Your papers', 'Your bank'];

export default function EmployeeRegistration() {
  const { companyId } = useParams();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [qidImageBase64, setQidImageBase64] = useState<string>('');
  const [passportImageBase64, setPassportImageBase64] = useState<string>('');
  const [qidFileName, setQidFileName] = useState('');
  const [passportFileName, setPassportFileName] = useState('');

  const { register, handleSubmit, trigger, watch, setValue, formState: { errors } } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    mode: 'onTouched',
  });

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ['firstName', 'email', 'password', 'confirmPassword'];
    if (step === 2) fieldsToValidate = ['lastName', 'phone', 'designation', 'department', 'nationality', 'joinDate', 'profileImageUrl'];
    if (step === 3) fieldsToValidate = ['qidNumber', 'qidExpiry', 'passportNumber', 'passportExpiry'];
    
    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setStep(s => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const onSubmit = async (data: EmployeeFormValues) => {
    if (step < 4) return;
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const docsPayload = [];
      if (data.qidExpiry) {
        docsPayload.push({ docType: 'QID', documentUrl: qidImageBase64 || 'pending', expiryDate: new Date(data.qidExpiry).toISOString() });
      }
      if (data.passportExpiry) {
        docsPayload.push({ docType: 'PASSPORT', documentUrl: passportImageBase64 || 'pending', expiryDate: new Date(data.passportExpiry).toISOString() });
      }

      const { confirmPassword, qidExpiry, passportExpiry, ...submitData } = data;

      // Public endpoint URL
      const apiUrl = import.meta.env.VITE_API_URL || '/api/v1';
      await axios.post(`${apiUrl}/employees/public-register/${companyId}`, {
        ...submitData,
        email: submitData.email ? submitData.email.toLowerCase().trim() : undefined,
        phone: submitData.phone?.trim() || undefined,
        designation: submitData.designation?.trim() || 'Employee',
        department: submitData.department?.trim() || 'General',
        bankName: submitData.bankName?.trim() || undefined,
        bankIban: submitData.bankIban?.trim() ? submitData.bankIban.trim().toUpperCase() : undefined,
        employeeCategory: 'Office',
        status: 'ACTIVE',
        documents: docsPayload,
        createLogin: true,
        password: data.password,
      });
      
      setIsSuccess(true);
    } catch (error: any) {
      console.error('Registration error', error);
      setErrorMsg(error.response?.data?.message || error.message || 'Your details were not sent. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <AuthLayout headline="Welcome to the team" text="HR can see your details now." title="You are registered" description="You can sign in with the email and password you chose.">
        <KeyValues items={[['Email', watch('email')]]} />
        <Link to="/login" className="mt-6 flex min-h-[3rem] items-center justify-center rounded-lg bg-primary font-medium text-primary-foreground hover:opacity-90">Sign in</Link>
      </AuthLayout>
    );
  }

  const photo = watch('profileImageUrl');
  const back = () => {
    setStep((s) => s - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AuthLayout wide headline="Welcome to the team" text="Have your Qatar ID, passport and bank card near you. You can take photos with your phone.">
      <Steps items={STEPS} current={step - 1} />
      <h1 className="mb-6 mt-7 text-3xl font-medium sm:text-4xl">{TITLES[step - 1]}</h1>

      <form
        onSubmit={(e) => {
          if (step < 4) {
            e.preventDefault();
            nextStep();
            return;
          }
          handleSubmit(onSubmit)(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
            e.preventDefault();
            if (step < 4) nextStep();
          }
        }}
        className="space-y-6"
      >
        {errorMsg && <div role="alert"><Note tone="bad">{errorMsg}</Note></div>}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First name" error={errors.firstName?.message}>
              <input autoComplete="given-name" className={inputClass} {...register('firstName')} />
            </Field>
            <Field label="Email" hint="You sign in with this" error={errors.email?.message}>
              <input type="email" autoCapitalize="none" autoCorrect="off" autoComplete="email" placeholder="name@example.com" className={inputClass} {...register('email')} />
            </Field>
            <Field label="Password" hint="At least 6 characters" error={errors.password?.message}>
              <PasswordInput autoComplete="new-password" {...register('password')} />
            </Field>
            <Field label="Type it again" error={errors.confirmPassword?.message}>
              <PasswordInput autoComplete="new-password" {...register('confirmPassword')} />
            </Field>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="flex items-center gap-4">
              <Avatar name={watch('firstName') || 'Photo'} src={photo} size={80} />
              <div>
                <label className="inline-flex min-h-[2.75rem] cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-primary focus-within:ring-2 focus-within:ring-ring hover:bg-muted">
                  <Camera className="h-4 w-4" />
                  {photo ? 'Change photo' : 'Add your photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={async (e) => {
                      if (e.target.files && e.target.files[0]) {
                        setValue('profileImageUrl', await fileToBase64(e.target.files[0]), { shouldValidate: true });
                      }
                    }}
                  />
                </label>
                {errors.profileImageUrl && <p role="alert" className="mt-1.5 text-xs text-bad-foreground">{errors.profileImageUrl.message}</p>}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Last name" error={errors.lastName?.message}>
                <input autoComplete="family-name" className={inputClass} {...register('lastName')} />
              </Field>
              <Field label="Phone" hint="Optional" error={errors.phone?.message}>
                <input type="tel" autoComplete="tel" placeholder="+974" className={inputClass} {...register('phone')} />
              </Field>
              <Field label="Nationality" error={errors.nationality?.message}>
                <input className={inputClass} {...register('nationality')} />
              </Field>
              <Field label="First day at work" error={errors.joinDate?.message}>
                <input type="date" className={inputClass} {...register('joinDate')} />
              </Field>
              <Field label="Department" hint="Optional">
                <input className={inputClass} {...register('department')} />
              </Field>
              <Field label="Job title" hint="Optional">
                <input className={inputClass} {...register('designation')} />
              </Field>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <section className="space-y-5">
              <h2 className="text-xl font-medium">Qatar ID</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="QID number" error={errors.qidNumber?.message}>
                  <input inputMode="numeric" maxLength={11} placeholder="11 digits" className={inputClass} {...register('qidNumber')} />
                </Field>
                <Field label="Runs out on" error={errors.qidExpiry?.message}>
                  <input type="date" className={inputClass} {...register('qidExpiry')} />
                </Field>
              </div>
              <FileDrop
                label="Photo of your QID"
                hint="PDF or photo. Optional"
                accept="image/*,application/pdf"
                fileName={qidFileName}
                onFile={async (file) => {
                  setQidImageBase64(await fileToBase64(file));
                  setQidFileName(file.name);
                }}
                onClear={() => { setQidImageBase64(''); setQidFileName(''); }}
              />
            </section>
            <section className="space-y-5">
              <h2 className="text-xl font-medium">Passport</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Passport number" error={errors.passportNumber?.message}>
                  <input className={`${inputClass} uppercase`} {...register('passportNumber')} />
                </Field>
                <Field label="Runs out on" error={errors.passportExpiry?.message}>
                  <input type="date" className={inputClass} {...register('passportExpiry')} />
                </Field>
              </div>
              <FileDrop
                label="Photo of your passport page"
                hint="PDF or photo. Optional"
                accept="image/*,application/pdf"
                fileName={passportFileName}
                onFile={async (file) => {
                  setPassportImageBase64(await fileToBase64(file));
                  setPassportFileName(file.name);
                }}
                onClear={() => { setPassportImageBase64(''); setPassportFileName(''); }}
              />
            </section>
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-muted-foreground">Your salary goes here. You can leave this empty and give it to HR later.</p>
            <Field label="Bank"><input placeholder="QNB" className={inputClass} {...register('bankName')} /></Field>
            <Field label="IBAN" hint="29 letters and numbers, starting with QA" error={errors.bankIban?.message}>
              <input maxLength={29} className={`${inputClass} uppercase`} {...register('bankIban')} />
            </Field>
          </>
        )}

        <div className="flex gap-3 pt-2">
          {step < 4 ? (
            <Button key="next" type="button" size="lg" className="flex-1" onClick={nextStep}>Next: {STEPS[step].toLowerCase()}</Button>
          ) : (
            <Button key="send" type="submit" size="lg" className="flex-1" isLoading={isSubmitting}>Send my details</Button>
          )}
          {step > 1 && <Button key="back" type="button" variant="outline" size="lg" onClick={back}>Back</Button>}
        </div>
      </form>
    </AuthLayout>
  );
}
