import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { CreditCard, Download, Eye, FileText, Pencil, Upload } from 'lucide-react';
import { Avatar, BarList, Button, Chip, Dialog, EmptyState, Field, IconAction, KeyValues, LoadingState, Note, PageHeader, Panel, Status, inputClass, money } from '@/components/ui';
import { addDays, format, differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
import { toast } from '@/hooks/useToast';
import { DigitalIdCardModal } from '@/components/corporate/DigitalIdCardModal';

interface EmployeeProfile {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  qidNumber: string;
  passportNumber: string;
  nationality: string;
  department: string;
  designation: string;
  phone: string | null;
  joinDate: string;
  probationPeriod: number;
  basicSalary: number | string;
  housingAllowance: number | string;
  transportAllowance: number | string;
  otherAllowances: number | string;
  bankName: string | null;
  bankIban: string | null;
  profileImageUrl: string | null;
  status: string;
  employeeCategory?: string;
  company?: {
    id: string;
    nameEn: string;
    nameAr?: string;
    crNumber?: string;
    email?: string;
    phone?: string;
    logoUrl?: string;
  };
  documents?: Array<{
    id: string;
    docType: string;
    title?: string;
    documentUrl: string;
    expiryDate: string;
  }>;
  user?: {
    id: string;
    email: string;
    role?: {
      id: string;
      name: string;
    };
  };
}

const DOC_NAMES: Record<string, string> = {
  QID: 'Qatar ID',
  PASSPORT: 'Passport',
  HEALTH_CARD: 'Health card',
  DRIVING_LICENSE: 'Driving licence',
  VISA: 'Visa'
};

const docName = (doc: { docType: string; title?: string }) => {
  const usable = doc.title && !doc.title.startsWith('data:') && doc.title.length <= 40;
  return (usable && doc.title) || DOC_NAMES[doc.docType] || String(doc.docType || 'Paper').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
};

const isImageUrl = (url: string) => url.startsWith('data:image/') || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url);
const isPdfUrl = (url: string) => url.startsWith('data:application/pdf') || /\.pdf(\?.*)?$/i.test(url);

const longDate = (value?: string | null) => (value ? format(new Date(value), 'd MMMM yyyy') : 'Not added');

/** A chip that says how long a paper is still valid. */
function Validity({ date }: { date?: string | null }) {
  if (!date) return null;
  const left = differenceInDays(new Date(date), new Date());
  if (left < 0) return <Chip tone="bad">Ran out {-left} days ago</Chip>;
  return <Chip tone={left <= 60 ? 'wait' : 'ok'}>{left <= 60 ? `Runs out in ${left} days` : `Valid, ${left} days left`}</Chip>;
}

export default function MyProfile() {
  const queryClient = useQueryClient();
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<any>(null);

  const handleDownload = (doc: any) => {
    if (!doc.documentUrl || doc.documentUrl === 'pending') {
      toast({ title: 'No file here', description: 'HR has not added this paper yet.', type: 'error' });
      return;
    }
    const cleanDocName = (doc.name || doc.title || 'Document').replace(/[^a-zA-Z0-9_-]/g, '_');
    
    if (doc.documentUrl.startsWith('data:')) {
      try {
        const arr = doc.documentUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
        a.download = `${profile?.firstName || 'My'}_${cleanDocName}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      } catch (e) {
        console.error('Blob download failed', e);
      }
    }

    const a = document.createElement('a');
    a.href = doc.documentUrl;
    a.download = `${profile?.firstName || 'My'}_${cleanDocName}`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Edit form state
  const [editPhone, setEditPhone] = useState('');
  const [editBankName, setEditBankName] = useState('');
  const [editBankIban, setEditBankIban] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch complete profile
  const { data: profile, isLoading, isError, refetch } = useQuery<EmployeeProfile>({
    queryKey: ['my-ess-profile'],
    queryFn: async () => {
      const res = await api.get('/ess/profile');
      return res.data.data;
    }
  });

  // Open edit modal and pre-fill form
  const handleOpenEdit = () => {
    if (!profile) return;
    setEditPhone(profile.phone || '');
    setEditBankName(profile.bankName || '');
    setEditBankIban(profile.bankIban || '');
    setPhotoPreview(profile.profileImageUrl || null);
    setEditError(null);
    setEditModalOpen(true);
  };

  // Mutation to update profile
  const updateMutation = useMutation({
    mutationFn: async (data: { phone: string; bankName: string; bankIban: string; profileImageUrl?: string | null }) => {
      const res = await api.put('/ess/profile', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ess-profile'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['authMe'] });
      setEditModalOpen(false);
      toast({ title: 'Your details are saved', type: 'success' });
    },
    onError: (err: any) => {
      setEditError(err.response?.data?.message || 'Your details were not saved. Please try again.');
    }
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    const cleanIban = editBankIban.replace(/\s+/g, '').toUpperCase();
    if (cleanIban && !cleanIban.startsWith('QA')) {
      setEditError('A Qatar IBAN starts with QA.');
      return;
    }
    if (cleanIban && cleanIban.length !== 29) {
      setEditError(`A Qatar IBAN has 29 letters and numbers. This one has ${cleanIban.length}.`);
      return;
    }

    updateMutation.mutate({
      phone: editPhone,
      bankName: editBankName,
      bankIban: cleanIban,
      profileImageUrl: photoPreview
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setEditError('Choose a photo: JPG, PNG or WebP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setEditError('The photo is too big. Choose one under 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setPhotoPreview(base64);
    };
    reader.readAsDataURL(file);
  };

  if (isLoading) return <LoadingState />;

  if (isError || !profile) {
    return (
      <EmptyState title="Your profile did not load" action={<Button onClick={() => refetch()}>Try again</Button>}>
        Check your connection. If it keeps happening, ask HR.
      </EmptyState>
    );
  }

  const parts = [
    { label: 'Basic', value: Number(profile.basicSalary) || 0 },
    { label: 'Housing', value: Number(profile.housingAllowance) || 0 },
    { label: 'Transport', value: Number(profile.transportAllowance) || 0 },
    { label: 'Other', value: Number(profile.otherAllowances) || 0 }
  ].filter((p) => p.value > 0);
  const grossSalary = parts.reduce((sum, p) => sum + p.value, 0);

  const joined = new Date(profile.joinDate);
  const now = new Date();
  const years = differenceInYears(now, joined);
  const months = differenceInMonths(now, joined) % 12;
  const tenure = [years ? `${years} ${years === 1 ? 'year' : 'years'}` : '', `${months} ${months === 1 ? 'month' : 'months'}`].filter(Boolean).join(', ');
  const trialEnds = addDays(joined, Number(profile.probationPeriod) || 0);

  const documents = profile.documents || [];
  const qidDoc = documents.find((d) => d.docType === 'QID');
  const passportDoc = documents.find((d) => d.docType === 'PASSPORT');
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const previewUrl: string = previewDoc?.documentUrl || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={fullName} src={profile.profileImageUrl} size={72} />
        <div className="min-w-[240px] flex-1">
          <PageHeader
            title={fullName}
            description={`${profile.designation} in ${profile.department}, ${profile.empCode}`}
            actions={
              <>
                <Button variant="outline" onClick={() => setIdCardModalOpen(true)}><CreditCard className="h-4 w-4" />Show ID card</Button>
                <Button onClick={handleOpenEdit}><Pencil className="h-4 w-4" />Edit my contact details</Button>
              </>
            }
          />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="About me">
          <KeyValues
            items={[
              ['First name', profile.firstName],
              ['Last name', profile.lastName],
              ['Work email', profile.user?.email || 'Not added'],
              ['Phone', profile.phone || 'Not added'],
              ['Nationality', profile.nationality],
              ['Sign-in role', profile.user?.role?.name || 'Employee']
            ]}
          />
        </Panel>

        <Panel title="My job">
          <KeyValues
            items={[
              ['Company', profile.company?.nameEn || 'Not added'],
              ...(profile.company?.crNumber ? [['CR number', profile.company.crNumber] as [string, string]] : []),
              ['Works', profile.employeeCategory || 'Office'],
              ['Joined', longDate(profile.joinDate)],
              ['With the company', tenure],
              ['Trial period', trialEnds <= now ? 'Completed' : `Until ${format(trialEnds, 'd MMMM yyyy')}`],
              ['Status', <Status key="s" value={profile.status} />]
            ]}
          />
        </Panel>

        <Panel title="Qatar ID">
          <KeyValues items={[['Number', profile.qidNumber || 'Not added'], ['Runs out', longDate(qidDoc?.expiryDate)]]} />
          <div className="mt-4 space-y-3">
            <Validity date={qidDoc?.expiryDate} />
            <p className="text-sm text-muted-foreground">Did you renew it? Give HR a copy of the new card.</p>
          </div>
        </Panel>

        <Panel title="Passport">
          <KeyValues items={[['Number', profile.passportNumber || 'Not added'], ['Runs out', longDate(passportDoc?.expiryDate)]]} />
          <div className="mt-4 space-y-3">
            <Validity date={passportDoc?.expiryDate} />
            <p className="text-sm text-muted-foreground">Your passport belongs to you. Your employer may not keep it.</p>
          </div>
        </Panel>

        <Panel title="My pay">
          <p className="mb-5 text-3xl font-medium tabular-nums">
            {money(grossSalary)} <span className="text-base font-normal text-muted-foreground">QAR a month</span>
          </p>
          <BarList items={parts} format={(n) => `${money(n)} QAR`} />
        </Panel>

        <Panel title="Where it is paid">
          <KeyValues
            items={[
              ['Bank', profile.bankName || 'Not added'],
              ['IBAN', profile.bankIban ? <span key="i" className="break-all">{profile.bankIban.replace(/(.{4})/g, '$1 ').trim()}</span> : 'Not added']
            ]}
          />
          <Button variant="outline" className="mt-5 w-full" onClick={handleOpenEdit}>Change bank</Button>
        </Panel>
      </div>

      <Panel title="My papers">
        {documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">HR adds your Qatar ID, passport and contract here.</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
            {documents.map((doc) => {
              const hasFile = Boolean(doc.documentUrl && doc.documentUrl !== 'pending');
              const label = docName(doc);
              return (
                <li key={doc.id} className="flex items-center gap-3">
                  {hasFile && isImageUrl(doc.documentUrl) ? (
                    <img src={doc.documentUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><FileText className="h-5 w-5" /></span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.expiryDate ? `Runs out ${format(new Date(doc.expiryDate), 'd MMM yyyy')}` : hasFile ? 'Attached' : ''}
                      {!hasFile && (doc.expiryDate ? ', no file yet' : 'No file yet')}
                    </p>
                  </div>
                  {hasFile && (
                    <div className="flex shrink-0">
                      <IconAction label={`Look at ${label}`} onClick={() => setPreviewDoc({ ...doc, name: label })}><Eye className="h-5 w-5" /></IconAction>
                      <IconAction label={`Save ${label}`} onClick={() => handleDownload({ ...doc, name: label })}><Download className="h-5 w-5" /></IconAction>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Dialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="My contact details"
        description="Your phone, photo and the bank account for your salary."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="my-details" isLoading={updateMutation.isPending}>Save</Button>
          </>
        }
      >
        <form id="my-details" onSubmit={handleSaveProfile} className="space-y-5">
          {editError && <Note tone="bad">{editError}</Note>}
          <div className="flex items-center gap-4">
            <Avatar name={fullName} src={photoPreview} size={64} />
            <div>
              <input type="file" ref={fileInputRef} accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}><Upload className="h-4 w-4" />Change photo</Button>
              <p className="mt-1.5 text-sm text-muted-foreground">JPG or PNG, up to 4 MB</p>
            </div>
          </div>
          <Field label="Phone">
            <input type="tel" className={inputClass} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+974" />
          </Field>
          <Field label="Bank">
            <input type="text" className={inputClass} value={editBankName} onChange={(e) => setEditBankName(e.target.value)} placeholder="QNB" />
          </Field>
          <Field label="IBAN" hint="29 letters and numbers, starting with QA. The account must be in your name.">
            <input type="text" className={`${inputClass} uppercase`} value={editBankIban} onChange={(e) => setEditBankIban(e.target.value.toUpperCase())} maxLength={36} />
          </Field>
        </form>
      </Dialog>

      <DigitalIdCardModal isOpen={idCardModalOpen} onClose={() => setIdCardModalOpen(false)} employeeData={profile} />

      <Dialog
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name || ''}
        description={previewDoc?.expiryDate ? `Runs out ${longDate(previewDoc.expiryDate)}` : undefined}
        wide
        footer={<Button onClick={() => handleDownload(previewDoc)}><Download className="h-4 w-4" />Save</Button>}
      >
        {isImageUrl(previewUrl) ? (
          <img src={previewUrl} alt={previewDoc?.name} className="mx-auto max-h-[65vh] max-w-full rounded-lg object-contain" />
        ) : isPdfUrl(previewUrl) ? (
          <iframe src={previewUrl} title={previewDoc?.name} className="h-[65vh] w-full rounded-lg bg-card" />
        ) : (
          <EmptyState title="This file cannot be shown here">Save it to open it on your device.</EmptyState>
        )}
      </Dialog>
    </div>
  );
}
