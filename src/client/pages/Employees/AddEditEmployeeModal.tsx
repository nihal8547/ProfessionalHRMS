import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, ChevronRight, ChevronLeft, Save, Plus, Trash2, User } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';

const employeeSchema = z.object({
  empCode: z.string().optional(),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email format').or(z.literal('')).optional(),
  phone: z.string().optional().or(z.literal('')),
  designation: z.string().min(1, 'Designation is required'),
  department: z.string().min(1, 'Department is required'),
  employeeCategory: z.string().default('Office'),
  nationality: z.string().min(1, 'Nationality is required').default('Unknown'),
  joinDate: z.string().min(1, 'Join date is required'),
  probationPeriod: z.coerce.number().min(0).max(180),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'PROBATION', 'TERMINATED', 'RESIGNED']).default('ACTIVE').optional(),
  
  qidNumber: z.string().regex(/^\d{11}$/, 'QID must be exactly 11 digits'),
  qidExpiry: z.string().optional().or(z.literal('')),
  passportNumber: z.string().min(5, 'Passport is required'),
  passportExpiry: z.string().optional().or(z.literal('')),
  
  basicSalary: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0, 'Basic Salary cannot be negative')).default(0),
  housingAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  transportAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  otherAllowances: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().min(0)).default(0),
  bankName: z.string().optional().or(z.literal('')),
  bankIban: z.string().regex(/^QA[a-zA-Z0-9]{27}$/i, 'IBAN must start with QA and be exactly 29 chars').optional().or(z.literal('')),
  annualLeaveDays: z.preprocess((val) => (val === '' || val === undefined || val === null ? 30 : Number(val)), z.number().min(0).max(365)).default(30).optional(),
  customLeaveBalance: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().min(0)).optional().nullable(),

  createLogin: z.boolean().default(false).optional(),
  password: z.string().optional(),
  roleId: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.createLogin) {
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A valid email is required to create a login account',
        path: ['email']
      });
    }
    if (!data.password || data.password.length < 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Password must be at least 6 characters',
        path: ['password']
      });
    }
  }
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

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
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileImageBase64, setProfileImageBase64] = useState<string>('');
  const [qidImageBase64, setQidImageBase64] = useState<string>('');
  const [passportImageBase64, setPassportImageBase64] = useState<string>('');
  const [customDocs, setCustomDocs] = useState<{title: string, base64: string}[]>([]);
  const [roles, setRoles] = useState<any[]>([]);

  const { register, handleSubmit, trigger, watch, setValue, reset, formState: { errors } } = useForm({
    resolver: zodResolver(employeeSchema),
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
    const updated = [...customDocs];
    updated.splice(index, 1);
    setCustomDocs(updated);
  };

  // Reset form and populate all fields when opened or data changes
  useEffect(() => {
    if (isOpen) {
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
            customLeaveBalance: (data.customLeaveBalance !== undefined && data.customLeaveBalance !== null && data.customLeaveBalance !== '') ? Number(data.customLeaveBalance) : undefined,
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
          customLeaveBalance: undefined,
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
  }, [isOpen, resolvedData, reset]);

  if (!isOpen) return null;

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ['firstName', 'lastName', 'designation', 'department', 'nationality', 'joinDate'];
    if (step === 2) fieldsToValidate = ['qidNumber', 'passportNumber'];
    if (step === 3) fieldsToValidate = ['basicSalary', 'housingAllowance', 'transportAllowance', 'otherAllowances', 'bankName', 'bankIban'];
    
    if (step === 1 && watch('createLogin')) {
      fieldsToValidate.push('email', 'password');
    } else if (step === 1 && watch('email')) {
      fieldsToValidate.push('email');
    }
    
    const isValid = await trigger(fieldsToValidate);
    if (isValid) setStep(s => s + 1);
  };

  const onSubmit = async (data: EmployeeFormValues) => {
    setIsSubmitting(true);
    try {
      const docsPayload = [];
      if (data.qidExpiry) {
        docsPayload.push({ docType: 'QID', documentUrl: qidImageBase64 || 'pending', expiryDate: new Date(data.qidExpiry).toISOString() });
      }
      if (data.passportExpiry) {
        docsPayload.push({ docType: 'PASSPORT', documentUrl: passportImageBase64 || 'pending', expiryDate: new Date(data.passportExpiry).toISOString() });
      }
      
      customDocs.forEach(doc => {
        if (doc.title && doc.base64) {
          docsPayload.push({ docType: 'OTHER', title: doc.title, documentUrl: doc.base64 });
        }
      });

      if (resolvedData?.id) {
        const updatePayload: any = {
          ...data,
          profileImageUrl: profileImageBase64 || resolvedData.profileImageUrl || undefined,
          documents: docsPayload
        };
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
        title: 'Success',
        description: resolvedData?.id ? 'Employee details updated successfully.' : 'New employee registered successfully.',
        type: 'success'
      });
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to create/update employee', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save employee. Please verify required fields.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-2xl rounded-t-2xl sm:rounded-2xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border shrink-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">{resolvedData ? 'Edit Employee' : 'Add New Employee'}</h2>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 sm:px-6 py-2.5 sm:py-3 border-b border-border flex items-center justify-between bg-muted/30 overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-xs sm:text-sm font-medium">
            <span className={`flex-shrink-0 w-5 sm:w-6 h-5 sm:h-6 flex items-center justify-center rounded-full text-[11px] sm:text-xs ${step >= 1 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>1</span>
            <span className={step >= 1 ? 'text-foreground' : 'text-muted-foreground'}>Personal</span>
          </div>
          <div className="h-px bg-border w-3 sm:w-4 md:flex-1 mx-1 sm:mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-xs sm:text-sm font-medium">
            <span className={`flex-shrink-0 w-5 sm:w-6 h-5 sm:h-6 flex items-center justify-center rounded-full text-[11px] sm:text-xs ${step >= 2 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>2</span>
            <span className={step >= 2 ? 'text-foreground' : 'text-muted-foreground'}>Compliance</span>
          </div>
          <div className="h-px bg-border w-3 sm:w-4 md:flex-1 mx-1 sm:mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-xs sm:text-sm font-medium">
            <span className={`flex-shrink-0 w-5 sm:w-6 h-5 sm:h-6 flex items-center justify-center rounded-full text-[11px] sm:text-xs ${step >= 3 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>3</span>
            <span className={step >= 3 ? 'text-foreground' : 'text-muted-foreground'}>Salary</span>
          </div>
          <div className="h-px bg-border w-3 sm:w-4 md:flex-1 mx-1 sm:mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-xs sm:text-sm font-medium">
            <span className={`flex-shrink-0 w-5 sm:w-6 h-5 sm:h-6 flex items-center justify-center rounded-full text-[11px] sm:text-xs ${step >= 4 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>4</span>
            <span className={step >= 4 ? 'text-foreground' : 'text-muted-foreground'}>Documents</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 flex-1">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="space-y-1 col-span-2">
                <label className="text-sm font-medium">Profile Image</label>
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border">
                    {profileImageBase64 || resolvedData?.profileImageUrl ? (
                      <img src={profileImageBase64 || resolvedData?.profileImageUrl} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <input type="file" accept="image/*" onChange={async (e) => {
                    if (e.target.files && e.target.files[0]) {
                      setProfileImageBase64(await fileToBase64(e.target.files[0]));
                    }
                  }} className="text-sm" />
                </div>
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-sm font-medium">Employee ID (Emp Code)</label>
                <input {...register('empCode')} placeholder="e.g. EMP-10025" className="w-full px-3 py-2 border rounded-md font-mono" />
                {errors.empCode && <p className="text-xs text-destructive">{errors.empCode.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">First Name</label>
                <input {...register('firstName')} className="w-full px-3 py-2 border rounded-md" />
                {errors.firstName && <p className="text-xs text-destructive">{errors.firstName.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Last Name</label>
                <input {...register('lastName')} className="w-full px-3 py-2 border rounded-md" />
                {errors.lastName && <p className="text-xs text-destructive">{errors.lastName.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Email</label>
                <input type="email" {...register('email')} className="w-full px-3 py-2 border rounded-md" />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Phone</label>
                <input {...register('phone')} className="w-full px-3 py-2 border rounded-md" />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Department</label>
                <input {...register('department')} className="w-full px-3 py-2 border rounded-md" />
                {errors.department && <p className="text-xs text-destructive">{errors.department.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Designation</label>
                <input {...register('designation')} className="w-full px-3 py-2 border rounded-md" />
                {errors.designation && <p className="text-xs text-destructive">{errors.designation.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Employee Category</label>
                <select {...register('employeeCategory')} className="w-full px-3 py-2 border rounded-md bg-background">
                  <option value="Office">Office</option>
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
                {errors.employeeCategory && <p className="text-xs text-destructive">{errors.employeeCategory.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Nationality</label>
                <input {...register('nationality')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Qatari" />
                {errors.nationality && <p className="text-xs text-destructive">{errors.nationality.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Join Date</label>
                <input type="date" {...register('joinDate')} className="w-full px-3 py-2 border rounded-md" />
                {errors.joinDate && <p className="text-xs text-destructive">{errors.joinDate.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Probation (Days)</label>
                <input type="number" {...register('probationPeriod')} defaultValue={180} className="w-full px-3 py-2 border rounded-md" />
                {errors.probationPeriod && <p className="text-xs text-destructive">{errors.probationPeriod.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Employee Status</label>
                <select {...register('status')} className="w-full px-3 py-2 border rounded-md bg-background">
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="PROBATION">Probation</option>
                  <option value="TERMINATED">Terminated</option>
                  <option value="RESIGNED">Resigned</option>
                </select>
                {errors.status && <p className="text-xs text-destructive">{errors.status.message as string}</p>}
              </div>

              <div className="space-y-1 col-span-2 mt-4 pt-4 border-t border-border">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="checkbox" {...register('createLogin')} className="rounded border-input text-primary focus:ring-primary h-4 w-4" />
                  <span className="text-sm font-medium text-foreground">Create Login Account for this Employee (RBAC)</span>
                </label>
              </div>

              {watch('createLogin') && (
                <>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Password</label>
                    <input type="password" {...register('password')} className="w-full px-3 py-2 border rounded-md" placeholder="Minimum 6 characters" />
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message as string}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Role</label>
                    <select {...register('roleId')} className="w-full px-3 py-2 border rounded-md bg-background">
                      <option value="">Select a role...</option>
                      {roles.map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                    {errors.roleId && <p className="text-xs text-destructive">{errors.roleId.message as string}</p>}
                  </div>
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Qatar ID Number</label>
                <input {...register('qidNumber')} maxLength={11} className="w-full px-3 py-2 border rounded-md" placeholder="11 digits" />
                {errors.qidNumber && <p className="text-xs text-destructive">{errors.qidNumber.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">QID Expiry Date</label>
                <input type="date" {...register('qidExpiry')} className="w-full px-3 py-2 border rounded-md" />
                {errors.qidExpiry && <p className="text-xs text-destructive">{errors.qidExpiry.message as string}</p>}
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-sm font-medium">QID Document Image</label>
                <input type="file" accept="image/*" onChange={async (e) => {
                  if (e.target.files && e.target.files[0]) {
                    setQidImageBase64(await fileToBase64(e.target.files[0]));
                  }
                }} className="w-full px-3 py-2 border rounded-md text-sm" />
                {qidImageBase64 && (
                  <div className="mt-2 flex items-center gap-2">
                    {qidImageBase64.startsWith('data:image/') && (
                      <img src={qidImageBase64} alt="QID Preview" className="h-10 w-16 object-cover rounded border border-border" />
                    )}
                    <span className="text-xs text-emerald-600 font-medium">✓ QID Document attached</span>
                  </div>
                )}
              </div>

              <div className="space-y-1 mt-4">
                <label className="text-sm font-medium">Passport Number</label>
                <input {...register('passportNumber')} className="w-full px-3 py-2 border rounded-md" />
                {errors.passportNumber && <p className="text-xs text-destructive">{errors.passportNumber.message as string}</p>}
              </div>
              <div className="space-y-1 mt-4">
                <label className="text-sm font-medium">Passport Expiry Date</label>
                <input type="date" {...register('passportExpiry')} className="w-full px-3 py-2 border rounded-md" />
                {errors.passportExpiry && <p className="text-xs text-destructive">{errors.passportExpiry.message as string}</p>}
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-sm font-medium">Passport Document Image</label>
                <input type="file" accept="image/*" onChange={async (e) => {
                  if (e.target.files && e.target.files[0]) {
                    setPassportImageBase64(await fileToBase64(e.target.files[0]));
                  }
                }} className="w-full px-3 py-2 border rounded-md text-sm" />
                {passportImageBase64 && (
                  <div className="mt-2 flex items-center gap-2">
                    {passportImageBase64.startsWith('data:image/') && (
                      <img src={passportImageBase64} alt="Passport Preview" className="h-10 w-16 object-cover rounded border border-border" />
                    )}
                    <span className="text-xs text-emerald-600 font-medium">✓ Passport Document attached</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Basic Salary (QAR)</label>
                <input type="number" {...register('basicSalary')} className="w-full px-3 py-2 border rounded-md" />
                {errors.basicSalary && <p className="text-xs text-destructive">{errors.basicSalary.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Housing Allowance (QAR)</label>
                <input type="number" {...register('housingAllowance')} className="w-full px-3 py-2 border rounded-md" />
                {errors.housingAllowance && <p className="text-xs text-destructive">{errors.housingAllowance.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Transport Allowance (QAR)</label>
                <input type="number" {...register('transportAllowance')} className="w-full px-3 py-2 border rounded-md" />
                {errors.transportAllowance && <p className="text-xs text-destructive">{errors.transportAllowance.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Other Allowances (QAR)</label>
                <input type="number" {...register('otherAllowances')} className="w-full px-3 py-2 border rounded-md" />
                {errors.otherAllowances && <p className="text-xs text-destructive">{errors.otherAllowances.message as string}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Bank Name</label>
                <input {...register('bankName')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. QNB" />
                {errors.bankName && <p className="text-xs text-destructive">{errors.bankName.message as string}</p>}
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-sm font-medium">Bank IBAN</label>
                <input {...register('bankIban')} maxLength={29} className="w-full px-3 py-2 border rounded-md" placeholder="QA..." />
                {errors.bankIban && <p className="text-xs text-destructive">{errors.bankIban.message as string}</p>}
              </div>

              {/* Leave Settings */}
              <div className="col-span-2 pt-2 border-t border-border mt-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Leave Entitlement & Initial Balance
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Annual Leave Entitlement (Days/Year)</label>
                    <input 
                      type="number" 
                      step="1"
                      min="0"
                      max="365"
                      {...register('annualLeaveDays')} 
                      className="w-full px-3 py-2 border rounded-md" 
                      placeholder="30"
                    />
                    <p className="text-[11px] text-muted-foreground">Standard Qatar Law rate is 30 days per year.</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Initial / Custom Leave Balance (Days)</label>
                    <input 
                      type="number" 
                      step="0.5"
                      min="0"
                      max="365"
                      {...register('customLeaveBalance')} 
                      className="w-full px-3 py-2 border rounded-md" 
                      placeholder="Leave blank for automatic tenure accrual"
                    />
                    <p className="text-[11px] text-muted-foreground">Optional. Set if onboarding with an existing balance.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-medium">Additional Custom Documents (Optional)</h3>
                <button type="button" onClick={handleCustomDocAdd} className="flex items-center text-sm text-primary hover:underline">
                  <Plus className="h-4 w-4 mr-1" /> Add Document
                </button>
              </div>
              
              {customDocs.length === 0 ? (
                <div className="text-center p-6 border-2 border-dashed border-border rounded-lg text-muted-foreground text-sm">
                  No additional documents. Click "Add Document" to upload custom images.
                </div>
              ) : (
                customDocs.map((doc, idx) => (
                  <div key={idx} className="flex items-start space-x-4 p-4 border border-border rounded-lg bg-muted/10">
                    <div className="flex-1 space-y-3">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Document Name / Title</label>
                        <input 
                          type="text" 
                          value={doc.title}
                          onChange={(e) => {
                            const updated = [...customDocs];
                            updated[idx].title = e.target.value;
                            setCustomDocs(updated);
                          }}
                          className="w-full px-3 py-1.5 mt-1 border rounded-md text-sm"
                          placeholder="e.g. Experience Certificate"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Upload Image</label>
                        <div className="flex items-center space-x-2 mt-1">
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={async (e) => {
                              if (e.target.files && e.target.files[0]) {
                                const base64 = await fileToBase64(e.target.files[0]);
                                const updated = [...customDocs];
                                updated[idx].base64 = base64;
                                setCustomDocs(updated);
                              }
                            }}
                            className="w-full px-3 py-1.5 border rounded-md text-sm bg-background"
                          />
                          {doc.base64 && <span className="text-green-600 text-xs font-medium whitespace-nowrap">Attached</span>}
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => handleCustomDocRemove(idx)} className="p-2 text-destructive hover:bg-destructive/10 rounded-md">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-border mt-6">
            {step > 1 ? (
              <button type="button" onClick={() => setStep(s => s - 1)} className="flex items-center px-4 py-2 border border-input rounded-md hover:bg-muted transition-colors">
                <ChevronLeft className="h-4 w-4 mr-2" /> Back
              </button>
            ) : <div></div>}
            
            {step < 4 ? (
              <button type="button" onClick={nextStep} className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors">
                Next <ChevronRight className="h-4 w-4 ml-2" />
              </button>
            ) : (
              <button type="submit" disabled={isSubmitting} className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50">
                <Save className="h-4 w-4 mr-2" /> {isSubmitting ? 'Saving...' : 'Save Employee'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
