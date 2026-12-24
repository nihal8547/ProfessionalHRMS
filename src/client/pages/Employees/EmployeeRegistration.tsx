import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  CheckCircle2, User, ChevronRight, ChevronLeft, Save, 
  Upload, Shield, FileText, CreditCard, Camera, Lock, Mail, Phone, Calendar, Building
} from 'lucide-react';
import { Button } from '@/components/ui';
import axios from 'axios';

const employeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().min(8, 'Phone number is required').optional().or(z.literal('')),
  designation: z.string().optional().or(z.literal('')),
  department: z.string().optional().or(z.literal('')),
  nationality: z.string().min(1, 'Nationality is required').default('Unknown'),
  joinDate: z.string().min(1, 'Join date is required'),
  
  qidNumber: z.string().regex(/^\d{11}$/, 'QID must be exactly 11 digits'),
  qidExpiry: z.string().min(1, 'QID Expiry is required'),
  passportNumber: z.string().min(5, 'Passport is required'),
  passportExpiry: z.string().min(1, 'Passport Expiry is required'),
  
  profileImageUrl: z.string().min(1, 'Profile Image is required'),
  
  bankName: z.string().optional().or(z.literal('')),
  bankIban: z.string()
    .optional()
    .or(z.literal(''))
    .refine((val) => !val || !val.trim() || /^QA[a-zA-Z0-9]{27}$/i.test(val.trim()), {
      message: 'IBAN must start with QA and be exactly 29 characters long',
    }),
  
  createLogin: z.boolean().default(true).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Please confirm your password'),
}).superRefine((data, ctx) => {
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Passwords do not match', path: ['confirmPassword'] });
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

const STEP_TITLES = [
  { step: 1, title: 'Account', full: 'Account Credentials', icon: Lock },
  { step: 2, title: 'Profile', full: 'Personal Details', icon: User },
  { step: 3, title: 'Documents', full: 'QID & Passport', icon: Shield },
  { step: 4, title: 'Banking', full: 'Banking Info (Optional)', icon: CreditCard },
];

export default function EmployeeRegistration() {
  const { companyId } = useParams();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [qidImageBase64, setQidImageBase64] = useState<string>('');
  const [passportImageBase64, setPassportImageBase64] = useState<string>('');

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
      setErrorMsg(error.response?.data?.message || error.message || 'Failed to submit registration. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-6 sm:p-8 text-center border border-primary/20 animate-in fade-in zoom-in duration-300">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-5 sm:mb-6">
            <CheckCircle2 className="w-9 h-9 sm:w-10 sm:h-10 text-primary" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">Registration Successful!</h2>
          <p className="text-sm sm:text-base text-slate-600 mb-6">
            Thank you for registering. Your profile has been submitted and your Employee account is now active.
          </p>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-600 text-left space-y-2">
            <div className="flex justify-between">
              <span className="font-medium text-slate-500">Login Email:</span>
              <span className="font-semibold text-slate-800 break-all">{watch('email')}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-slate-500">Access Level:</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                Employee (Self-Service)
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentStepInfo = STEP_TITLES[step - 1];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-50 py-3 sm:py-8 px-2.5 sm:px-6 lg:px-8 flex flex-col items-center justify-start sm:justify-center">
      <div className="w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-xl overflow-hidden border border-slate-200">
        
        {/* Header Banner */}
        <div className="bg-primary px-4 sm:px-8 py-5 sm:py-8 text-primary-foreground relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-2 sm:mb-3">
              <div className="p-1.5 bg-white/10 rounded-lg backdrop-blur-sm">
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold tracking-wider text-primary-foreground/90 text-xs uppercase">
                Employee Onboarding
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight mb-1 sm:mb-2">
              Employee Registration
            </h1>
            <p className="text-xs sm:text-sm text-primary-foreground/80 max-w-md">
              Complete your profile and credentials for Qatar compliance.
            </p>
          </div>
          {/* Subtle background decoration */}
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
        </div>

        {/* Responsive Step Progress Bar */}
        <div className="bg-muted/40 border-b border-border px-3 sm:px-8 py-3">
          {/* Mobile Step Header */}
          <div className="flex sm:hidden items-center justify-between mb-2">
            <span className="text-xs font-bold text-primary flex items-center gap-1.5">
              <currentStepInfo.icon className="w-3.5 h-3.5" />
              Step {step} of 4: {currentStepInfo.full}
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {Math.round((step / 4) * 100)}%
            </span>
          </div>

          {/* Progress Track */}
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mb-2 sm:hidden">
            <div 
              className="bg-primary h-full transition-all duration-300 rounded-full"
              style={{ width: `${(step / 4) * 100}%` }}
            ></div>
          </div>

          {/* Step Pills / Breadcrumbs */}
          <div className="grid grid-cols-4 gap-1 sm:gap-2">
            {STEP_TITLES.map((s) => {
              const isActive = step === s.step;
              const isPassed = step > s.step;
              return (
                <div 
                  key={s.step} 
                  className={`flex items-center justify-center sm:justify-start gap-1.5 py-1.5 px-2 rounded-xl text-xs font-medium transition-all ${
                    isActive 
                      ? 'bg-primary/10 text-primary font-bold' 
                      : isPassed 
                        ? 'text-slate-700 bg-slate-100' 
                        : 'text-slate-400 opacity-60'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 font-bold ${
                    isActive 
                      ? 'bg-primary text-white shadow-sm' 
                      : isPassed 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-slate-200 text-slate-600'
                  }`}>
                    {isPassed ? '✓' : s.step}
                  </span>
                  <span className="hidden sm:inline truncate">{s.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Container */}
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
              if (step < 4) {
                nextStep();
              }
            }
          }}
          className="p-4 sm:p-8 space-y-5 sm:space-y-6"
        >
          {errorMsg && (
            <div className="p-3.5 sm:p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs sm:text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: Account Information */}
          {step === 1 && (
            <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
              <div className="space-y-1">
                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input 
                  {...register('firstName')} 
                  placeholder="e.g. John"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                />
                {errors.firstName && <p className="text-xs text-rose-500 mt-1">{errors.firstName.message}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input 
                  type="email" 
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="name@example.com"
                  {...register('email')} 
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                />
                {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="password" 
                    {...register('password')} 
                    placeholder="Min 6 characters" 
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="password" 
                    {...register('confirmPassword')} 
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.confirmPassword && <p className="text-xs text-rose-500 mt-1">{errors.confirmPassword.message}</p>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Profile Details */}
          {step === 2 && (
            <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
              {/* Profile Image Picker */}
              <div className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <label className="text-xs sm:text-sm font-semibold text-slate-700 block mb-2">
                  Profile Photo <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-col sm:flex-row items-center sm:items-center gap-3 sm:gap-4">
                  <div className="relative group shrink-0">
                    {watch('profileImageUrl') ? (
                      <img 
                        src={watch('profileImageUrl')} 
                        alt="Profile Preview" 
                        className="w-20 h-20 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-primary shadow-sm" 
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center border-2 border-dashed border-slate-300 text-slate-400">
                        <Camera className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                  <div className="w-full flex-1">
                    <label className="flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] border border-slate-300 rounded-xl bg-white hover:bg-slate-50 cursor-pointer text-xs sm:text-sm font-medium text-slate-700 shadow-sm transition-all">
                      <Camera className="w-4 h-4 text-primary" />
                      <span>{watch('profileImageUrl') ? 'Change Photo' : 'Upload / Snap Photo'}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={async (e) => {
                          if (e.target.files && e.target.files[0]) {
                            setValue('profileImageUrl', await fileToBase64(e.target.files[0]), { shouldValidate: true });
                          }
                        }} 
                      />
                    </label>
                    {errors.profileImageUrl && (
                      <p className="text-xs text-rose-500 mt-1 text-center sm:text-left">{errors.profileImageUrl.message}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    {...register('lastName')} 
                    placeholder="e.g. Doe"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.lastName && <p className="text-xs text-rose-500 mt-1">{errors.lastName.message}</p>}
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Mobile Phone Number
                  </label>
                  <input 
                    type="tel"
                    placeholder="+974 XXXXXXXX"
                    {...register('phone')} 
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.phone && <p className="text-xs text-rose-500 mt-1">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Nationality <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    {...register('nationality')} 
                    placeholder="e.g. Indian, Qatari, Filipino"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.nationality && <p className="text-xs text-rose-500 mt-1">{errors.nationality.message}</p>}
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Joining Date <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="date" 
                    {...register('joinDate')} 
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                  {errors.joinDate && <p className="text-xs text-rose-500 mt-1">{errors.joinDate.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">Department</label>
                  <input 
                    {...register('department')} 
                    placeholder="e.g. Operations, IT, Sales"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">Designation</label>
                  <input 
                    {...register('designation')} 
                    placeholder="e.g. Staff, Driver, Specialist"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Compliance & Documents */}
          {step === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* QID Section */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 border-b border-slate-200 pb-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <span>Qatar ID (QID) Details</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-semibold text-slate-700">
                      11-Digit QID Number <span className="text-rose-500">*</span>
                    </label>
                    <input 
                      type="tel"
                      maxLength={11} 
                      placeholder="e.g. 29012345678"
                      {...register('qidNumber')} 
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                    />
                    {errors.qidNumber && <p className="text-xs text-rose-500 mt-1">{errors.qidNumber.message}</p>}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-semibold text-slate-700">
                      QID Expiry Date <span className="text-rose-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      {...register('qidExpiry')} 
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                    />
                    {errors.qidExpiry && <p className="text-xs text-rose-500 mt-1">{errors.qidExpiry.message}</p>}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 block">QID Copy (Photo / PDF)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] border border-dashed border-slate-300 rounded-xl bg-white hover:bg-slate-50 cursor-pointer text-xs sm:text-sm text-slate-600 font-medium transition-all">
                    <Upload className="w-4 h-4 text-primary" />
                    <span>{qidImageBase64 ? '✓ QID Document Attached' : 'Tap to Upload QID Document'}</span>
                    <input 
                      type="file" 
                      accept="image/*,application/pdf" 
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          setQidImageBase64(await fileToBase64(e.target.files[0]));
                        }
                      }} 
                    />
                  </label>
                </div>
              </div>

              {/* Passport Section */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 border-b border-slate-200 pb-2">
                  <FileText className="w-4 h-4 text-primary" />
                  <span>Passport Details</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-semibold text-slate-700">
                      Passport Number <span className="text-rose-500">*</span>
                    </label>
                    <input 
                      {...register('passportNumber')} 
                      placeholder="e.g. A1234567"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all uppercase" 
                    />
                    {errors.passportNumber && <p className="text-xs text-rose-500 mt-1">{errors.passportNumber.message}</p>}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-semibold text-slate-700">
                      Passport Expiry Date <span className="text-rose-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      {...register('passportExpiry')} 
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                    />
                    {errors.passportExpiry && <p className="text-xs text-rose-500 mt-1">{errors.passportExpiry.message}</p>}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 block">Passport Copy (Photo / PDF)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] border border-dashed border-slate-300 rounded-xl bg-white hover:bg-slate-50 cursor-pointer text-xs sm:text-sm text-slate-600 font-medium transition-all">
                    <Upload className="w-4 h-4 text-primary" />
                    <span>{passportImageBase64 ? '✓ Passport Document Attached' : 'Tap to Upload Passport Copy'}</span>
                    <input 
                      type="file" 
                      accept="image/*,application/pdf" 
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          setPassportImageBase64(await fileToBase64(e.target.files[0]));
                        }
                      }} 
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Banking Information (Optional) */}
          {step === 4 && (
            <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 border-b border-slate-200 pb-2">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span>WPS & Salary Bank Account (Qatar)</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Bank Name <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input 
                    {...register('bankName')} 
                    placeholder="e.g. Qatar National Bank (QNB), CBQ, Dukhan"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700">
                    Qatar IBAN Number <span className="text-slate-400 font-normal">(29 Characters)</span>
                  </label>
                  <input 
                    {...register('bankIban')} 
                    maxLength={29} 
                    placeholder="QA..." 
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all uppercase tracking-wider" 
                  />
                  {errors.bankIban && <p className="text-xs text-rose-500 mt-1">{errors.bankIban.message}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Responsive Action Buttons */}
          <div className="flex items-center justify-between pt-5 border-t border-slate-200 mt-6 gap-3">
            {step > 1 ? (
              <button
                key="btn-step-back"
                type="button"
                onClick={() => {
                  setStep(s => s - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center justify-center px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl transition-all"
              >
                <ChevronLeft className="h-4 w-4 mr-1 sm:mr-1.5" /> Back
              </button>
            ) : <div key="btn-placeholder"></div>}
            
            {step < 4 && (
              <Button
                key="btn-step-next"
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  nextStep();
                }}
                className="flex items-center justify-center px-6 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all shadow-md"
              >
                Continue <ChevronRight className="h-4 w-4 ml-1 sm:ml-1.5" />
              </Button>
            )}

            {step === 4 && (
              <Button
                key="btn-step-submit"
                type="submit"
                disabled={isSubmitting}
                className="flex items-center justify-center px-6 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all shadow-md bg-emerald-600 hover:bg-emerald-700"
              >
                <Save className="h-4 w-4 mr-1.5" /> 
                {isSubmitting ? 'Submitting...' : 'Complete Registration'}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
