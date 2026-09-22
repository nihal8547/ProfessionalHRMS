import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, ChevronRight, ChevronLeft, Save, Plus, Trash2, User } from 'lucide-react';
import api from '@/lib/api';

const employeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email format'),
  phone: z.string().min(8, 'Phone number is required'),
  designation: z.string().min(1, 'Designation is required'),
  department: z.string().min(1, 'Department is required'),
  nationality: z.string().min(1, 'Nationality is required').default('Unknown'),
  joinDate: z.string().min(1, 'Join date is required'),
  probationPeriod: z.coerce.number().min(0).max(180),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'PROBATION', 'TERMINATED', 'RESIGNED']).default('ACTIVE').optional(),
  
  qidNumber: z.string().regex(/^\d{11}$/, 'QID must be exactly 11 digits'),
  qidExpiry: z.string().min(1, 'QID Expiry is required'),
  passportNumber: z.string().min(5, 'Passport is required'),
  passportExpiry: z.string().min(1, 'Passport Expiry is required'),
  
  basicSalary: z.coerce.number().min(1000, 'Basic Salary must be at least QAR 1000 (Qatar Labor Law)'),
  housingAllowance: z.coerce.number().min(0).default(0),
  transportAllowance: z.coerce.number().min(0).default(0),
  otherAllowances: z.coerce.number().min(0).default(0),
  bankName: z.string().min(2, 'Bank name is required'),
  bankIban: z.string().regex(/^QA[a-zA-Z0-9]{27}$/, 'IBAN must start with QA and be exactly 29 chars').optional().or(z.literal('')),

  createLogin: z.boolean().default(false).optional(),
  password: z.string().optional(),
  roleId: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.createLogin) {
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

  useEffect(() => {
    if (isOpen) {
      api.get('/roles').then(res => setRoles(res.data)).catch(console.error);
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

  const { register, handleSubmit, trigger, watch, reset, formState: { errors } } = useForm({
    resolver: zodResolver(employeeSchema),
    mode: 'onTouched',
    defaultValues: resolvedData ? {
      ...resolvedData,
      qidNumber: resolvedData.qidNumber || resolvedData.qid || '',
      passportNumber: resolvedData.passportNumber || resolvedData.passportNo || '',
      bankIban: resolvedData.iban || resolvedData.bankIban || '',
      joinDate: resolvedData.joinDate ? resolvedData.joinDate.split('T')[0] : '',
      createLogin: !!resolvedData.user,
      roleId: resolvedData.user?.roleId || '',
    } : {}
  });

  // Reset form when opened or initialData changes
  useEffect(() => {
    if (isOpen) {
      if (resolvedData) {
        reset({
          ...resolvedData,
          qidNumber: resolvedData.qidNumber || resolvedData.qid || '',
          passportNumber: resolvedData.passportNumber || resolvedData.passportNo || '',
          bankIban: resolvedData.iban || resolvedData.bankIban || '',
          joinDate: resolvedData.joinDate ? new Date(resolvedData.joinDate).toISOString().split('T')[0] : '',
          qidExpiry: resolvedData.documents?.find((d: any) => d.docType === 'QID')?.expiryDate ? new Date(resolvedData.documents.find((d: any) => d.docType === 'QID').expiryDate).toISOString().split('T')[0] : '',
          passportExpiry: resolvedData.documents?.find((d: any) => d.docType === 'PASSPORT')?.expiryDate ? new Date(resolvedData.documents.find((d: any) => d.docType === 'PASSPORT').expiryDate).toISOString().split('T')[0] : '',
          status: resolvedData.status || 'ACTIVE',
          createLogin: !!resolvedData.user,
          roleId: resolvedData.user?.roleId || '',
        });
      } else {
        reset({});
      }
      setStep(1);
    }
  }, [isOpen, resolvedData, reset]);

  if (!isOpen) return null;

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ['firstName', 'lastName', 'email', 'phone', 'designation', 'department', 'nationality', 'joinDate'];
    if (step === 2) fieldsToValidate = ['qidNumber', 'qidExpiry', 'passportNumber', 'passportExpiry'];
    if (step === 3) fieldsToValidate = ['basicSalary', 'housingAllowance', 'transportAllowance', 'otherAllowances', 'bankName', 'bankIban'];
    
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
        await api.put(`/employees/${resolvedData.id}`, {
          ...data,
          profileImageUrl: profileImageBase64 || resolvedData.profileImageUrl || undefined,
          documents: docsPayload
        });
      } else {
        await api.post('/employees', {
          ...data,
          profileImageUrl: profileImageBase64 || undefined,
          documents: docsPayload
        });
      }
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to create employee', error);
      alert('Failed to save employee. Check console.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-2xl rounded-xl border border-border shadow-lg flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold">{resolvedData ? 'Edit Employee' : 'Add New Employee'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-border flex items-center justify-between bg-muted/30 overflow-x-auto whitespace-nowrap">
          <div className="flex items-center space-x-2 text-sm font-medium">
            <span className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>1</span>
            <span className={step >= 1 ? 'text-foreground' : 'text-muted-foreground'}>Personal</span>
          </div>
          <div className="h-px bg-border w-4 md:flex-1 mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-2 text-sm font-medium">
            <span className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>2</span>
            <span className={step >= 2 ? 'text-foreground' : 'text-muted-foreground'}>Compliance</span>
          </div>
          <div className="h-px bg-border w-4 md:flex-1 mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-2 text-sm font-medium">
            <span className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full ${step >= 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>3</span>
            <span className={step >= 3 ? 'text-foreground' : 'text-muted-foreground'}>Salary</span>
          </div>
          <div className="h-px bg-border w-4 md:flex-1 mx-2 md:mx-4"></div>
          <div className="flex items-center space-x-2 text-sm font-medium">
            <span className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full ${step >= 4 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>4</span>
            <span className={step >= 4 ? 'text-foreground' : 'text-muted-foreground'}>Documents</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto p-6 space-y-6 flex-1">
          {step === 1 && (
            <div className="grid grid-cols-2 gap-4">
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
                {qidImageBase64 && <div className="mt-2 text-xs text-green-600">QID Image attached</div>}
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
                {passportImageBase64 && <div className="mt-2 text-xs text-green-600">Passport Image attached</div>}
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
