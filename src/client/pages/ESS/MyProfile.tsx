import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  User, Mail, Phone, MapPin, Building2, Calendar, CreditCard, 
  ShieldCheck, FileText, Download, Edit3, Camera, Check, X, 
  AlertCircle, Briefcase, Award, Clock, DollarSign, Landmark, 
  ExternalLink, Sparkles, CheckCircle2, ChevronRight, Info, Eye
} from 'lucide-react';
import { format, differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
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

export default function MyProfile() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'compensation' | 'compliance' | 'documents'>('overview');
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<any>(null);

  const handleDownload = (doc: any) => {
    if (!doc.documentUrl || doc.documentUrl === 'pending') {
      alert('Document file is not available.');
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
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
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
    setEditSuccess(null);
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
      setEditSuccess('Profile details updated successfully!');
      setTimeout(() => {
        setEditModalOpen(false);
        setEditSuccess(null);
      }, 1500);
    },
    onError: (err: any) => {
      setEditError(err.response?.data?.message || 'Failed to update profile details.');
    }
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    const cleanIban = editBankIban.replace(/\s+/g, '').toUpperCase();
    if (cleanIban && !cleanIban.startsWith('QA')) {
      setEditError('Qatar IBAN must start with "QA" (e.g. QA58QNBA...)');
      return;
    }
    if (cleanIban && cleanIban.length !== 29) {
      setEditError(`Standard Qatar IBAN must be 29 characters long (currently ${cleanIban.length}).`);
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
      setEditError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setEditError('Image size must be less than 4MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setPhotoPreview(base64);
    };
    reader.readAsDataURL(file);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-muted-foreground">Loading employee profile...</p>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-6 rounded-2xl border border-destructive/20 bg-destructive/5 text-center">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
        <h3 className="text-lg font-bold text-foreground">Unable to Load Profile</h3>
        <p className="text-sm text-muted-foreground mt-1 mb-4">
          We could not load your employee profile records. Please check your connection or contact HR.
        </p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Calculate salary components safely
  const basic = Number(profile.basicSalary) || 0;
  const housing = Number(profile.housingAllowance) || 0;
  const transport = Number(profile.transportAllowance) || 0;
  const other = Number(profile.otherAllowances) || 0;
  const grossSalary = basic + housing + transport + other;

  // Tenure calculation
  const joinDateObj = new Date(profile.joinDate);
  const now = new Date();
  const tenureYears = differenceInYears(now, joinDateObj);
  const tenureMonths = differenceInMonths(now, joinDateObj) % 12;
  const tenureDisplay = `${tenureYears > 0 ? `${tenureYears} yr ` : ''}${tenureMonths} mo`;

  // QID Expiry checks (if document available)
  const qidDoc = profile.documents?.find(d => d.docType === 'QID');
  let qidDaysLeft: number | null = null;
  if (qidDoc?.expiryDate) {
    qidDaysLeft = differenceInDays(new Date(qidDoc.expiryDate), now);
  }

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      {/* Page Title & Navigation Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <span>Employee Self Service</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium">My Profile</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Employee Profile
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            View your official corporate records, Qatar labor law compliance, and manage contact info.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIdCardModalOpen(true)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold shadow-sm transition-all active:scale-95"
          >
            <CreditCard className="w-4 h-4 text-primary" />
            <span>Digital ID Card</span>
          </button>
          <button
            onClick={handleOpenEdit}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md hover:bg-primary/90 transition-all active:scale-95"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Contact Info</span>
          </button>
        </div>
      </div>

      {/* Hero Profile Card */}
      <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-sm overflow-hidden">
        {/* Background Accent Gradient */}
        <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-r from-primary/15 via-indigo-500/10 to-teal-500/10 pointer-events-none" />

        <div className="relative pt-6 sm:pt-4 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 text-center sm:text-left">
          {/* Avatar with status indicator */}
          <div className="relative shrink-0">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-card bg-muted text-foreground flex items-center justify-center shadow-lg overflow-hidden">
              {profile.profileImageUrl ? (
                <img
                  src={profile.profileImageUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-muted-foreground">
                  {profile.firstName?.[0]?.toUpperCase()}{profile.lastName?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <span
              className={`absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-card flex items-center justify-center ${
                profile.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              title={`Status: ${profile.status}`}
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            </span>
          </div>

          {/* Core Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground truncate">
                {fullName}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                {profile.empCode}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {profile.status}
              </span>
            </div>

            <p className="text-sm font-medium text-foreground/80 flex items-center justify-center sm:justify-start gap-1.5">
              <Briefcase className="w-4 h-4 text-muted-foreground" />
              <span>{profile.designation}</span>
              <span className="text-muted-foreground/40">•</span>
              <span className="text-muted-foreground">{profile.department}</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-y-1.5 gap-x-4 text-xs text-muted-foreground">
              {profile.user?.email && (
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-foreground/90">{profile.user.email}</span>
                </span>
              )}
              {profile.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-foreground/90">{profile.phone}</span>
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{profile.nationality}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Tenure: {tenureDisplay}</span>
              </span>
            </div>

            {profile.company?.nameEn && (
              <div className="mt-3.5 pt-3 border-t border-border/60 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                  {profile.company.nameEn}
                </span>
                {profile.company.crNumber && (
                  <span>CR No: <strong className="text-foreground font-mono">{profile.company.crNumber}</strong></span>
                )}
                {profile.employeeCategory && (
                  <span className="px-2 py-0.5 rounded bg-muted text-foreground/80 font-mono text-[10px]">
                    {profile.employeeCategory}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-1 sm:gap-2 p-1 bg-muted/50 rounded-xl border border-border overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 min-w-[110px] py-2 px-3 text-xs font-semibold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
            activeTab === 'overview'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Personal Info</span>
        </button>
        <button
          onClick={() => setActiveTab('compliance')}
          className={`flex-1 min-w-[120px] py-2 px-3 text-xs font-semibold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
            activeTab === 'compliance'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>QID & Compliance</span>
        </button>
        <button
          onClick={() => setActiveTab('compensation')}
          className={`flex-1 min-w-[130px] py-2 px-3 text-xs font-semibold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
            activeTab === 'compensation'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Salary & Bank</span>
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`flex-1 min-w-[110px] py-2 px-3 text-xs font-semibold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
            activeTab === 'documents'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Documents ({profile.documents?.length || 0})</span>
        </button>
      </div>

      {/* Tab 1: Personal & Employment Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                <span>Identity Details</span>
              </h3>
              <span className="text-[11px] text-muted-foreground font-mono">Code: {profile.empCode}</span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-muted-foreground">First Name</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.firstName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Name</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.lastName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Corporate Email</p>
                <p className="font-semibold text-foreground mt-0.5 truncate">{profile.user?.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone Number</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Nationality</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.nationality}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Account Role</p>
                <p className="font-semibold text-foreground mt-0.5 capitalize">
                  {profile.user?.role?.name || 'Employee'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" />
                <span>Employment & Tenure</span>
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                {profile.employeeCategory || 'Office'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-muted-foreground">Designation</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.designation}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Department</p>
                <p className="font-semibold text-foreground mt-0.5">{profile.department}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Date of Joining</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {format(joinDateObj, 'dd MMM yyyy')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Service Duration</p>
                <p className="font-semibold text-foreground mt-0.5">{tenureDisplay}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Probation Period</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {profile.probationPeriod} Days ({Math.round(profile.probationPeriod / 30)} mo)
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Employment Status</p>
                <p className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {profile.status}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: QID & Qatar Compliance */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Qatar ID Card */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 font-bold text-xs flex items-center justify-center">
                    QA
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Qatar ID (QID)</h3>
                    <p className="text-[10px] text-muted-foreground">State of Qatar Ministry of Interior</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  Verified
                </span>
              </div>

              <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-2">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">QID Card Number</p>
                <p className="text-xl sm:text-2xl font-mono font-extrabold text-foreground tracking-widest">
                  {profile.qidNumber || 'Not Registered'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Document Expiry</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {qidDoc?.expiryDate ? format(new Date(qidDoc.expiryDate), 'dd MMM yyyy') : 'No Expiry Recorded'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Expiry Status</p>
                  {qidDaysLeft !== null ? (
                    <span className={`inline-flex items-center gap-1 font-semibold mt-0.5 ${
                      qidDaysLeft > 60 ? 'text-emerald-600 dark:text-emerald-400' :
                      qidDaysLeft > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600'
                    }`}>
                      <Clock className="w-3 h-3" />
                      {qidDaysLeft > 0 ? `${qidDaysLeft} days left` : 'Expired'}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Active</span>
                  )}
                </div>
              </div>
            </div>

            {/* Passport Card */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center">
                    PAS
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">International Passport</h3>
                    <p className="text-[10px] text-muted-foreground">Nationality: {profile.nationality}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-2">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Passport Number</p>
                <p className="text-xl sm:text-2xl font-mono font-extrabold text-foreground tracking-wider">
                  {profile.passportNumber || 'Not Registered'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Issuing Country</p>
                  <p className="font-semibold text-foreground mt-0.5">{profile.nationality}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Compliance Protection</p>
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Qatar Labor Law
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Official Qatar Compliance Note:</strong> Your Qatar ID and Passport records are monitored under Ministry of Labor standards. If you have renewed your QID or Passport, please notify your HR Department to upload the updated physical card copy.
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Salary & WPS Banking */}
      {activeTab === 'compensation' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Compensation Card */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" />
                  <span>Monthly Compensation Package</span>
                </h3>
                <span className="text-[11px] font-mono text-muted-foreground">Currency: QAR</span>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Total Monthly Gross Package</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono">
                  {grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-bold text-primary">QAR</span>
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">Basic Salary</span>
                  <span className="font-bold text-foreground font-mono">{basic.toFixed(2)} QAR</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">Housing Allowance</span>
                  <span className="font-semibold text-foreground font-mono">{housing.toFixed(2)} QAR</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">Transport Allowance</span>
                  <span className="font-semibold text-foreground font-mono">{transport.toFixed(2)} QAR</span>
                </div>
                {other > 0 && (
                  <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                    <span className="text-muted-foreground">Other Allowances</span>
                    <span className="font-semibold text-foreground font-mono">{other.toFixed(2)} QAR</span>
                  </div>
                )}
              </div>
            </div>

            {/* Banking & WPS Card */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-primary" />
                  <span>WPS Salary Disbursal Account</span>
                </h3>
                <button
                  onClick={handleOpenEdit}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" />
                  Edit Bank
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Salary Credit Bank</p>
                  <p className="text-sm font-bold text-foreground mt-1">
                    {profile.bankName || 'No Bank Assigned'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Qatar WPS IBAN</p>
                  <p className="text-xs sm:text-sm font-mono font-bold text-foreground mt-1 break-all">
                    {profile.bankIban || 'No IBAN Registered'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>Qatar Central Bank WPS (Wage Protection System) ready.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Official Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  <span>My Corporate Documents</span>
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Official employee identity documents, contract agreements, and certificates.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {profile.documents?.length || 0} Total
              </span>
            </div>

            {profile.documents && profile.documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.documents.map((doc) => {
                  const hasFile = Boolean(doc.documentUrl && doc.documentUrl !== 'pending');
                  const isImage = hasFile && (
                    doc.documentUrl.startsWith('data:image/') || 
                    /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(doc.documentUrl)
                  );
                  const isPdf = hasFile && (
                    doc.documentUrl.startsWith('data:application/pdf') || 
                    /\.pdf(\?.*)?$/i.test(doc.documentUrl)
                  );
                  const isInvalidTitle = !doc.title || doc.title.startsWith('data:') || doc.title.length > 40;
                  const docLabel = (!isInvalidTitle && doc.title) || (
                    doc.docType === 'QID' ? 'Qatar ID (QID)' :
                    doc.docType === 'PASSPORT' ? 'Passport' :
                    doc.docType === 'HEALTH_CARD' ? 'Health Card' :
                    doc.docType === 'DRIVING_LICENSE' ? 'Driving License' :
                    doc.docType === 'VISA' ? 'Visa Copy' :
                    typeof doc.docType === 'string' ? doc.docType.replace('_', ' ') : 'Document'
                  );

                  return (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-border/80 bg-card overflow-hidden hover:shadow-md transition-all flex flex-col group"
                    >
                      {/* Document Preview / Thumbnail Area */}
                      {isImage ? (
                        <div 
                          onClick={() => setPreviewDoc({ ...doc, name: docLabel })} 
                          className="relative w-full h-44 bg-muted/30 cursor-pointer overflow-hidden border-b border-border/60 flex items-center justify-center group/img"
                        >
                          <img 
                            src={doc.documentUrl} 
                            alt={docLabel} 
                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300" 
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/35 transition-all flex items-center justify-center opacity-0 group-hover/img:opacity-100">
                            <span className="px-3 py-1.5 bg-black/75 text-white text-xs font-semibold rounded-full flex items-center gap-1.5 shadow-lg backdrop-blur-sm">
                              <Eye className="h-3.5 w-3.5" /> View Large
                            </span>
                          </div>
                        </div>
                      ) : isPdf ? (
                        <div 
                          onClick={() => setPreviewDoc({ ...doc, name: docLabel })} 
                          className="w-full h-44 bg-rose-500/5 cursor-pointer flex flex-col items-center justify-center border-b border-border/60 hover:bg-rose-500/10 transition-colors"
                        >
                          <FileText className="h-10 w-10 text-rose-500 mb-2 group-hover:scale-110 transition-transform" />
                          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">PDF Document</span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">Click to view document</span>
                        </div>
                      ) : (
                        <div className="w-full h-32 bg-muted/20 flex flex-col items-center justify-center text-muted-foreground border-b border-border/60">
                          <FileText className="h-8 w-8 text-muted-foreground/40 mb-1" />
                          <span className="text-xs font-medium">No preview available</span>
                        </div>
                      )}

                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <p className="text-xs font-bold text-foreground line-clamp-1">{docLabel}</p>
                            {hasFile ? (
                              <span className="inline-flex items-center text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200/60 shrink-0">
                                <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> Attached
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-md border border-amber-500/20 shrink-0">
                                Pending
                              </span>
                            )}
                          </div>
                          {doc.expiryDate && (
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 text-muted-foreground/70 shrink-0" />
                              <span>Expires: {format(new Date(doc.expiryDate), 'dd MMM yyyy')}</span>
                            </p>
                          )}
                        </div>

                        <div className="pt-2.5 mt-2 border-t border-border flex items-center justify-end gap-2 text-xs">
                          {hasFile ? (
                            <>
                              <button 
                                onClick={() => setPreviewDoc({ ...doc, name: docLabel })}
                                className="px-2.5 py-1 text-xs text-primary font-medium hover:bg-primary/10 rounded-md flex items-center transition-colors cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" /> Preview
                              </button>
                              <button 
                                onClick={() => handleDownload({ ...doc, name: docLabel })}
                                className="px-2.5 py-1 text-xs text-foreground font-medium hover:bg-muted rounded-md flex items-center transition-colors cursor-pointer border border-border"
                              >
                                <Download className="h-3.5 w-3.5 mr-1" /> Download
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] text-muted-foreground italic">No file</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 px-4 border border-dashed border-border rounded-xl">
                <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-xs font-semibold text-foreground">No documents uploaded yet</p>
                <p className="text-[11px] text-muted-foreground mt-1 max-w-sm mx-auto">
                  Your official documents (Qatar ID, Passport copy, employment contract) will be uploaded by your HR manager.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 overflow-hidden">
            <button
              onClick={() => setEditModalOpen(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-foreground flex items-center gap-2 mb-1">
              <Edit3 className="w-5 h-5 text-primary" />
              <span>Update Profile Contact</span>
            </h3>
            <p className="text-xs text-muted-foreground mb-5">
              Update your personal phone number, WPS salary bank details, and profile photo.
            </p>

            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            {editSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{editSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Photo Upload Section */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-muted/40 border border-border/60">
                <div className="w-14 h-14 rounded-xl border border-border bg-card flex items-center justify-center overflow-hidden shrink-0">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">Profile Avatar</p>
                  <p className="text-[10px] text-muted-foreground mb-2">Max 4MB (JPG, PNG)</p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card text-[11px] font-medium text-foreground hover:bg-muted"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload New Photo</span>
                  </button>
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+974 5555 1234"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Bank Name */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Bank Name (Qatar WPS)
                </label>
                <div className="relative">
                  <Landmark className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="text"
                    value={editBankName}
                    onChange={(e) => setEditBankName(e.target.value)}
                    placeholder="e.g. Qatar National Bank (QNB), CBQ, Dukhan"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* IBAN */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Qatar IBAN (29 characters)
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="text"
                    value={editBankIban}
                    onChange={(e) => setEditBankIban(e.target.value.toUpperCase())}
                    placeholder="QA58QNBA000000000000000000000"
                    maxLength={35}
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-mono uppercase rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">Must start with QA and match your QID name.</p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Corporate ID Badge Modal */}
      <DigitalIdCardModal
        isOpen={idCardModalOpen}
        onClose={() => setIdCardModalOpen(false)}
        employeeData={profile}
      />

      {/* Lightbox Document Viewer Modal */}
      {previewDoc && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setPreviewDoc(null)}
        >
          <div 
            className="bg-card border border-border rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-border bg-muted/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-primary/10 rounded-xl text-primary shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-base text-foreground truncate">{previewDoc.name || previewDoc.title}</h3>
                  {previewDoc.expiryDate && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Expires: {format(new Date(previewDoc.expiryDate), 'dd MMM yyyy')}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDownload(previewDoc)}
                  className="px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold rounded-xl flex items-center shadow-sm transition-colors"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Download
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
                  title="Close preview"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-3 sm:p-6 overflow-auto flex items-center justify-center bg-slate-950/20 min-h-[300px] max-h-[75vh]">
              {previewDoc.documentUrl.startsWith('data:image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(previewDoc.documentUrl) ? (
                <img 
                  src={previewDoc.documentUrl} 
                  alt={previewDoc.name || previewDoc.title} 
                  className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-lg border border-border/80 bg-white"
                />
              ) : previewDoc.documentUrl.startsWith('data:application/pdf') || /\.pdf$/i.test(previewDoc.documentUrl) ? (
                <iframe 
                  src={previewDoc.documentUrl} 
                  title={previewDoc.name || previewDoc.title}
                  className="w-full h-[70vh] rounded-xl border border-border bg-white"
                />
              ) : (
                <div className="text-center py-12 px-4">
                  <FileText className="h-14 w-14 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-foreground">File preview not available directly</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                    Click the download button above to save and view this document on your device.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

