import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Upload, User } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, Chip, Dialog, Field, IconAction, Steps, inputClass, money } from '@/components/ui';

// hasLogin: the person can already sign in, so an empty password keeps the one they have
const employeeSchema = (hasLogin: boolean) => z.object({
  empCode: z.string().optional(),
  firstName: z.string().min(1, 'Write the first name'),
  lastName: z.string().min(1, 'Write the last name'),
  email: z.string().email('That email does not look right').or(z.literal('')).optional(),
  phone: z.string().optional().or(z.literal('')),
  designation: z.string().min(1, 'Write the job'),
  department: z.string().min(1, 'Write the department'),
  employeeCategory: z.string().default('Office'),
  nationality: z.string().min(1, 'Write the nationality').default('Unknown'),
  joinDate: z.string().min(1, 'Choose the joining date'),
  probationPeriod: z.coerce.number().min(0).max(180),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'PROBATION', 'TERMINATED', 'RESIGNED']).default('ACTIVE').optional(),
  
  qidNumber: z.string().regex(/^\d{11}$/, 'A Qatar ID has 11 digits'),
  qidExpiry: z.string().optional().or(z.literal('')),
  passportNumber: z.string().min(5, 'Write the passport number'),
  passportExpiry: z.string().optional().or(z.literal('')),
  
  basicSalary: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0, 'The salary cannot be below zero')).default(0),
  housingAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  transportAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  otherAllowances: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  bankName: z.string().optional().or(z.literal('')),
  bankIban: z.string().regex(/^QA[a-zA-Z0-9]{27}$/i, 'An IBAN starts with QA and has 29 characters').optional().or(z.literal('')),
  annualLeaveDays: z.preprocess((val) => (val === '' || val === undefined || val === null ? 30 : Number(val)), z.number().min(0).max(365)).default(30).optional(),
  customLeaveBalance: z.preprocess((val) => (val === '' || val === undefined || val === null ? null : Number(val)), z.number().min(0).nullable()),

  createLogin: z.boolean().default(false).optional(),
  password: z.string().optional(),
  roleId: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.createLogin) {
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'They need an email to sign in',
        path: ['email']
      });
    }
    if (data.password ? data.password.length < 6 : !hasLogin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Password must be at least 6 characters',
        path: ['password']
      });
    }
  }
});

type EmployeeFormValues = z.infer<ReturnType<typeof employeeSchema>>;

// The boxes on each step, so a problem can be shown where it is
const STEP_FIELDS: (keyof EmployeeFormValues)[][] = [
  ['empCode', 'firstName', 'lastName', 'designation', 'department', 'nationality', 'phone', 'email', 'joinDate', 'probationPeriod', 'employeeCategory', 'status', 'createLogin', 'password', 'roleId'],
  ['qidNumber', 'qidExpiry', 'passportNumber', 'passportExpiry'],
  ['basicSalary', 'housingAllowance', 'transportAllowance', 'otherAllowances', 'bankName', 'bankIban', 'annualLeaveDays', 'customLeaveBalance'],
];

interface CustomDoc {
  id?: string; // set when the paper is already saved
  title: string;
  base64: string;
  changed?: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
  employee?: any; // Alias for initialData when passed from EmployeeList
}

const toDateInputString = (dateVal: any): string => {
  if (!dateVal) return '';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
};

export default function AddEditEmployeeModal({ isOpen, onClose, onSuccess, initialData, employee }: Props) {
  const resolvedData = initialData ?? employee;
  const hasLogin = Boolean(resolvedData?.user || resolvedData?.userId);
  const hasLoginRef = React.useRef(hasLogin);
  hasLoginRef.current = hasLogin;
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileImageBase64, setProfileImageBase64] = useState<string>('');
  const [qidImageBase64, setQidImageBase64] = useState<string>('');
  const [passportImageBase64, setPassportImageBase64] = useState<string>('');
  const [customDocs, setCustomDocs] = useState<CustomDoc[]>([]);
  const [removedDocIds, setRemovedDocIds] = useState<string[]>([]);
  const [roles, setRoles] = useState<any[]>([]);

  const { register, handleSubmit, trigger, watch, setValue, reset, formState: { errors, dirtyFields } } = useForm({
    resolver: (values, context, options) => zodResolver(employeeSchema(hasLoginRef.current))(values, context, options),
    mode: 'onTouched',
    defaultValues: {
      empCode: '',
      firstName: '',
      lastName: '',
      department: 'General',
      designation: 'Employee',
      employeeCategory: 'Office',
      nationality: 'Unknown',
      joinDate: toDateInputString(new Date()),
      probationPeriod: 180,
      status: 'ACTIVE',
      email: '',
      phone: '',
      qidNumber: '',
      qidExpiry: '',
      passportNumber: '',
      passportExpiry: '',
      basicSalary: 0,
      housingAllowance: 0,
      transportAllowance: 0,
      otherAllowances: 0,
      bankName: '',
      bankIban: '',
      createLogin: false,
      roleId: '',
    }
  });

  useEffect(() => {
    if (isOpen) {
      api.get('/roles').then(res => {
        const fetchedRoles = res.data || [];
        setRoles(fetchedRoles);
        if (!initialData && !resolvedData) {
          const empRole = fetchedRoles.find((r: any) => r.name.toLowerCase() === 'employee');
          if (empRole) {
            setValue('roleId', empRole.id);
          }
        }
      }).catch(console.error);
    }
  }, [isOpen]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleCustomDocAdd = () => {
    setCustomDocs([...customDocs, { title: '', base64: '' }]);
  };

  const handleCustomDocRemove = (index: number) => {
    const { id } = customDocs[index];
    if (id) setRemovedDocIds([...removedDocIds, id]);
    setCustomDocs(customDocs.filter((_, i) => i !== index));
  };

  // Reset form and populate all fields when opened or data changes
  useEffect(() => {
    if (isOpen) {
      setRemovedDocIds([]);
      if (resolvedData) {
        const populateForm = (data: any) => {
          if (!data) return;

          const rawDocs = Array.isArray(data.documents) ? data.documents : [];
          const qidDoc = rawDocs.find((d: any) => 
            d.docType === 'QID' || 
            d.title?.toLowerCase().includes('qid') || 
            d.name?.toLowerCase().includes('qid')
          );
          const passportDoc = rawDocs.find((d: any) => 
            d.docType === 'PASSPORT' || 
            d.title?.toLowerCase().includes('passport') || 
            d.name?.toLowerCase().includes('passport')
          );

          const qidExpiryVal = toDateInputString(data.qidExpiry) || 
                               toDateInputString(qidDoc?.expiryDate) || 
                               toDateInputString(qidDoc?.expiry) || 
                               '';

          const passportExpiryVal = toDateInputString(data.passportExpiry) || 
                                   toDateInputString(passportDoc?.expiryDate) || 
                                   toDateInputString(passportDoc?.expiry) || 
                                   '';

          const joinDateVal = toDateInputString(data.joinDate) || toDateInputString(new Date());

          const cleanEmail = (
            data.user?.email || 
            data.rawEmail || 
            (data.email && data.email !== 'N/A' ? data.email : '') || 
            ''
          ).trim();

          const cleanPhone = (
            (data.phone && data.phone !== 'N/A' ? data.phone : '') || 
            data.rawPhone || 
            ''
          ).trim();

          // Set existing document images into state for previews
          if (data.profileImageUrl && typeof data.profileImageUrl === 'string') {
            setProfileImageBase64(data.profileImageUrl);
          } else {
            setProfileImageBase64('');
          }

          if (qidDoc?.documentUrl && qidDoc.documentUrl !== 'pending') {
            setQidImageBase64(qidDoc.documentUrl);
          } else {
            setQidImageBase64('');
          }

          if (passportDoc?.documentUrl && passportDoc.documentUrl !== 'pending') {
            setPassportImageBase64(passportDoc.documentUrl);
          } else {
            setPassportImageBase64('');
          }

          // Custom documents
          const otherDocs = rawDocs
            .filter((d: any) => d !== qidDoc && d !== passportDoc && (d.docType === 'OTHER' || (d.docType !== 'QID' && d.docType !== 'PASSPORT')))
            .map((d: any) => ({
              id: d.id,
              title: d.title || d.name || 'Document',
              base64: d.documentUrl && d.documentUrl !== 'pending' ? d.documentUrl : ''
            }))
            .filter((d: any) => d.base64);
          setCustomDocs(otherDocs);

          reset({
            empCode: data.empCode || '',
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            department: (data.department && data.department !== 'undefined') ? data.department : 'General',
            designation: (data.designation && data.designation !== 'undefined') ? data.designation : 'Employee',
            employeeCategory: data.employeeCategory || 'Office',
            nationality: data.nationality || 'Unknown',
            joinDate: joinDateVal,
            probationPeriod: Number(data.probationPeriod) || 180,
            status: data.status || 'ACTIVE',
            email: cleanEmail,
            phone: cleanPhone,
            qidNumber: data.qidNumber || data.qid || '',
            qidExpiry: qidExpiryVal,
            passportNumber: data.passportNumber || data.passportNo || '',
            passportExpiry: passportExpiryVal,
            basicSalary: Number(data.basicSalary) || 0,
            housingAllowance: Number(data.housingAllowance) || 0,
            transportAllowance: Number(data.transportAllowance) || 0,
            otherAllowances: Number(data.otherAllowances ?? data.otherAllowance) || 0,
            bankName: data.bankName || '',
            bankIban: data.bankIban || data.iban || '',
            annualLeaveDays: data.annualLeaveDays !== undefined && data.annualLeaveDays !== null ? Number(data.annualLeaveDays) : 30,
            customLeaveBalance: (data.customLeaveBalance !== undefined && data.customLeaveBalance !== null && data.customLeaveBalance !== '') ? Number(data.customLeaveBalance) : null,
            createLogin: Boolean(data.user || data.userId),
            roleId: data.user?.roleId || '',
          });
        };

        populateForm(resolvedData);

        if (resolvedData.id) {
          api.get(`/employees/${resolvedData.id}`).then(res => {
            const fetched = res.data?.data || res.data;
            if (fetched) {
              populateForm(fetched);
            }
          }).catch(console.error);
        }
      } else {
        setProfileImageBase64('');
        setQidImageBase64('');
        setPassportImageBase64('');
        setCustomDocs([]);
        reset({
          empCode: '',
          firstName: '',
          lastName: '',
          department: 'General',
          designation: 'Employee',
          employeeCategory: 'Office',
          nationality: 'Unknown',
          joinDate: toDateInputString(new Date()),
          probationPeriod: 180,
          basicSalary: 0,
          housingAllowance: 0,
          transportAllowance: 0,
          otherAllowances: 0,
          bankName: '',
          bankIban: '',
          annualLeaveDays: 30,
          customLeaveBalance: null,
          status: 'ACTIVE',
          email: '',
          phone: '',
          qidNumber: '',
          qidExpiry: '',
          passportNumber: '',
          passportExpiry: '',
          createLogin: false,
          roleId: '',
        });
      }
      setStep(1);
    }
  // Only the person matters here: a background refresh of the same person must not wipe what was typed
  }, [isOpen, resolvedData?.id, reset]);

  if (!isOpen) return null;

  const nextStep = async () => {
    if (await trigger(STEP_FIELDS[step - 1])) setStep(s => s + 1);
  };

  // Saving happens on the last step, so go back to the box that needs fixing
  const onInvalid = (problems: FieldErrors) => {
    const index = STEP_FIELDS.findIndex((fields) => fields.some((name) => problems[name]));
    const field = STEP_FIELDS[index]?.find((name) => problems[name]);
    if (index >= 0) setStep(index + 1);
    toast({
      title: 'Not saved',
      description: (field && (problems[field]?.message as string)) || 'Check the required boxes and try again.',
      type: 'error'
    });
  };

  const onSubmit = async (data: EmployeeFormValues) => {
    setIsSubmitting(true);
    try {
      const docsPayload: any[] = [];
      if (data.qidExpiry) {
        docsPayload.push({ docType: 'QID', documentUrl: qidImageBase64 || 'pending', expiryDate: new Date(data.qidExpiry).toISOString() });
      }
      if (data.passportExpiry) {
        docsPayload.push({ docType: 'PASSPORT', documentUrl: passportImageBase64 || 'pending', expiryDate: new Date(data.passportExpiry).toISOString() });
      }
      
      customDocs.forEach(doc => {
        if (!doc.title || !doc.base64) return;
        if (!doc.id) docsPayload.push({ docType: 'OTHER', title: doc.title, documentUrl: doc.base64 });
        else if (doc.changed) docsPayload.push({ id: doc.id, title: doc.title, documentUrl: doc.base64 });
      });

      if (resolvedData?.id) {
        const updatePayload: any = {
          ...data,
          profileImageUrl: profileImageBase64 || resolvedData.profileImageUrl || undefined,
          documents: docsPayload,
          removedDocumentIds: removedDocIds
        };
        // Sending the leave balance restarts it from today, so send it only when it was changed
        if (!dirtyFields.customLeaveBalance) delete updatePayload.customLeaveBalance;
        if (!updatePayload.email) delete updatePayload.email;
        if (!updatePayload.createLogin) {
          delete updatePayload.password;
          delete updatePayload.roleId;
        }
        await api.put(`/employees/${resolvedData.id}`, updatePayload);
      } else {
        await api.post('/employees', {
          ...data,
          profileImageUrl: profileImageBase64 || undefined,
          documents: docsPayload
        });
      }
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
      queryClient.invalidateQueries({ queryKey: ["employee"] });
      toast({
        title: resolvedData?.id ? 'Details saved' : 'Person added',
        type: 'success'
      });
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to create/update employee', error);
      toast({
        title: 'Not saved',
        description: error.response?.data?.message || 'Check the required boxes and try again.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const photo = profileImageBase64 || resolvedData?.profileImageUrl;

  return (
    <Dialog
      wide
      onClose={onClose}
      title={resolvedData ? `Change ${resolvedData.firstName || 'employee'}'s details` : 'Add a person'}
      footer={
        <>
          {step > 1 ? <Button type="button" variant="outline" className="mr-auto" onClick={() => setStep((s) => s - 1)}>Back</Button> : <Button type="button" variant="outline" className="mr-auto" onClick={onClose}>Cancel</Button>}
          {step < 4
            ? <Button key="next" type="button" onClick={nextStep}>Next</Button>
            : <Button key="save" type="button" onClick={handleSubmit(onSubmit, onInvalid)} isLoading={isSubmitting}>{resolvedData ? 'Save changes' : 'Add person'}</Button>}
        </>
      }
    >
      <div className="mb-6 rounded-xl bg-muted px-4 py-3"><Steps current={step - 1} items={['About', 'Papers', 'Pay and leave', 'More papers']} /></div>
      <form id="employee-form" noValidate onSubmit={handleSubmit(onSubmit, onInvalid)}>
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <User className="h-7 w-7 text-muted-foreground" />}
              </span>
              <FilePick label={photo ? 'Change photo' : 'Add a photo'} onPick={async (file) => setProfileImageBase64(await fileToBase64(file))} />
            </div>
            <Field label="First name" error={errors.firstName?.message as string}><input className={inputClass} {...register('firstName')} /></Field>
            <Field label="Last name" error={errors.lastName?.message as string}><input className={inputClass} {...register('lastName')} /></Field>
            <Field label="Job" error={errors.designation?.message as string}><input className={inputClass} {...register('designation')} /></Field>
            <Field label="Department" error={errors.department?.message as string}><input className={inputClass} {...register('department')} /></Field>
            <Field label="Employee code" hint="Leave it empty and one is made for you." error={errors.empCode?.message as string}><input className={inputClass} placeholder="EMP-10025" {...register('empCode')} /></Field>
            <Field label="Nationality" error={errors.nationality?.message as string}><input className={inputClass} placeholder="Qatari" {...register('nationality')} /></Field>
            <Field label="Phone" error={errors.phone?.message as string}><input className={inputClass} type="tel" {...register('phone')} /></Field>
            <Field label="Email" error={errors.email?.message as string}><input className={inputClass} type="email" {...register('email')} /></Field>
            <Field label="Joined on" error={errors.joinDate?.message as string}><input className={inputClass} type="date" {...register('joinDate')} /></Field>
            <Field label="Trial period (days)" error={errors.probationPeriod?.message as string}><input className={inputClass} type="number" {...register('probationPeriod')} /></Field>
            <Field label="Works from" error={errors.employeeCategory?.message as string}><select className={inputClass} {...register('employeeCategory')}><option value="Office">Office</option><option value="On-site">On site</option><option value="Remote">Remote</option><option value="Hybrid">Hybrid</option></select></Field>
            <Field label="Status" error={errors.status?.message as string}><select className={inputClass} {...register('status')}><option value="ACTIVE">Working</option><option value="ON_LEAVE">On leave</option><option value="PROBATION">On trial</option><option value="TERMINATED">Ended by company</option><option value="RESIGNED">Resigned</option></select></Field>

            <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-3 border-t border-border pt-4 text-sm sm:col-span-2">
              <input type="checkbox" {...register('createLogin')} className="h-5 w-5 rounded border-input accent-primary" />
              Let this person sign in to the app
            </label>
            {watch('createLogin') && (
              <>
                <Field label="Password" hint={hasLogin ? 'Leave it empty to keep the current password.' : 'At least 6 characters.'} error={errors.password?.message as string}><input className={inputClass} type="password" autoComplete="new-password" {...register('password')} /></Field>
                <Field label="What can they do?" error={errors.roleId?.message as string}><select className={inputClass} {...register('roleId')}><option value="">Choose a role</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <PaperBox title="Qatar ID" image={qidImageBase64} onPick={async (file) => setQidImageBase64(await fileToBase64(file))}>
              <Field label="Number" error={errors.qidNumber?.message as string}><input className={inputClass} maxLength={11} inputMode="numeric" placeholder="11 digits" {...register('qidNumber')} /></Field>
              <Field label="Runs out on" error={errors.qidExpiry?.message as string}><input className={inputClass} type="date" {...register('qidExpiry')} /></Field>
            </PaperBox>
            <PaperBox title="Passport" image={passportImageBase64} onPick={async (file) => setPassportImageBase64(await fileToBase64(file))}>
              <Field label="Number" error={errors.passportNumber?.message as string}><input className={inputClass} {...register('passportNumber')} /></Field>
              <Field label="Runs out on" error={errors.passportExpiry?.message as string}><input className={inputClass} type="date" {...register('passportExpiry')} /></Field>
            </PaperBox>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Basic salary (QAR)" error={errors.basicSalary?.message as string}><input className={inputClass} type="number" {...register('basicSalary')} /></Field>
            <Field label="Housing (QAR)" error={errors.housingAllowance?.message as string}><input className={inputClass} type="number" {...register('housingAllowance')} /></Field>
            <Field label="Transport (QAR)" error={errors.transportAllowance?.message as string}><input className={inputClass} type="number" {...register('transportAllowance')} /></Field>
            <Field label="Other allowances (QAR)" error={errors.otherAllowances?.message as string}><input className={inputClass} type="number" {...register('otherAllowances')} /></Field>
            <p className="rounded-xl bg-soft px-4 py-3 text-sm text-soft-foreground sm:col-span-2">Every month: <b className="font-medium">{money(['basicSalary', 'housingAllowance', 'transportAllowance', 'otherAllowances'].reduce((sum, k) => sum + Number(watch(k as 'basicSalary') || 0), 0))} QAR</b></p>
            <Field label="Bank" error={errors.bankName?.message as string}><input className={inputClass} placeholder="QNB" {...register('bankName')} /></Field>
            <Field label="IBAN" hint="29 characters. The WPS file needs it." error={errors.bankIban?.message as string}><input className={inputClass} maxLength={29} placeholder="QA..." {...register('bankIban')} /></Field>
            <Field label="Annual leave (days a year)" hint="Qatar law gives 3 weeks, or 4 weeks after five years." error={errors.annualLeaveDays?.message as string}><input className={inputClass} type="number" step="1" min="0" max="365" placeholder="30" {...register('annualLeaveDays')} /></Field>
            <Field label="Leave left today (days)" hint="Leave it empty to work it out from the joining date." error={errors.customLeaveBalance?.message as string}><input className={inputClass} type="number" step="0.5" min="0" max="365" {...register('customLeaveBalance')} /></Field>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Certificates, contracts or anything else to keep with this person. You can skip this.</p>
            {customDocs.map((doc, idx) => (
              <div key={idx} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4">
                <Field label="Name of the paper" className="flex-[1_1_220px]">
                  <input type="text" className={inputClass} value={doc.title} placeholder="Experience certificate" onChange={(e) => setCustomDocs(customDocs.map((d, i) => (i === idx ? { ...d, title: e.target.value, changed: true } : d)))} />
                </Field>
                <FilePick label={doc.base64 ? 'Change picture' : 'Choose a picture'} onPick={async (file) => { const base64 = await fileToBase64(file); setCustomDocs((docs) => docs.map((d, i) => (i === idx ? { ...d, base64, changed: true } : d))); }} />
                {doc.base64 && <Chip tone="ok" className="mb-2.5">Added</Chip>}
                <IconAction danger label="Remove this paper" onClick={() => handleCustomDocRemove(idx)}><Trash2 /></IconAction>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={handleCustomDocAdd}><Plus className="mr-2 h-4 w-4" />Add a paper</Button>
          </div>
        )}
      </form>
    </Dialog>
  );
}

function FilePick({ label, onPick }: { label: string; onPick: (file: File) => void }) {
  return (
    <label className="inline-flex min-h-[2.875rem] cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-primary hover:bg-muted focus-within:ring-2 focus-within:ring-primary">
      <Upload className="h-4 w-4" />{label}
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) onPick(file); }} />
    </label>
  );
}

function PaperBox({ title, image, onPick, children }: { title: string; image: string; onPick: (file: File) => void; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-border p-4">
      <legend className="px-1 font-medium">{title}</legend>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <FilePick label={image ? 'Change picture' : 'Add a picture'} onPick={onPick} />
        {image.startsWith('data:image/') && <img src={image} alt="" className="h-12 w-20 rounded-lg border border-border object-cover" />}
        {image && <Chip tone="ok">Added</Chip>}
      </div>
    </fieldset>
  );
}
