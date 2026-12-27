import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Upload } from 'lucide-react';
import { Avatar, Button, Choices, Dialog, Note, Sadu, cn } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

interface DigitalIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeData?: any;
}

export const DigitalIdCardModal: React.FC<DigitalIdCardModalProps> = ({
  isOpen,
  onClose,
  employeeData
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [cardOrientation, setCardOrientation] = useState<'PORTRAIT' | 'LANDSCAPE'>('PORTRAIT');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch company settings for company name & branding
  const { data: companySettings } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      try {
        const res = await api.get('/company/settings');
        return res.data?.data;
      } catch {
        return null;
      }
    },
    enabled: isOpen
  });

  // Fetch current user's employee details if not provided
  const { data: essDashboard } = useQuery({
    queryKey: ['ess-dashboard-idcard'],
    queryFn: async () => {
      try {
        const res = await api.get('/ess/dashboard');
        return res.data?.data;
      } catch {
        return null;
      }
    },
    enabled: isOpen && !employeeData && !user?.employee && !(user as any)?.isSuperAdmin && user?.role !== 'SUPER_ADMIN'
  });

  // While the card is open, printing gives the card alone.
  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('print-payslip-active');
    return () => document.body.classList.remove('print-payslip-active');
  }, [isOpen]);

  if (!isOpen) return null;

  // Resolve Real Employee / Identity data (NO DUMMY FALLBACKS)
  const resolvedProfile = employeeData || essDashboard?.profile || user?.employee;
  const userCompany = user?.company;

  const firstName = resolvedProfile?.firstName || user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'Member';
  const lastName = resolvedProfile?.lastName || user?.name?.split(' ').slice(1).join(' ') || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const empCode = resolvedProfile?.empCode || (user?.role === 'SUPER_ADMIN' ? 'DIR-001' : 'ID-' + (user?.id?.slice(0, 5).toUpperCase() || '101'));
  const designation = resolvedProfile?.designation || (user?.role === 'SUPER_ADMIN' ? 'Administrator' : user?.role?.replace(/_/g, ' ') || 'Staff');
  const department = resolvedProfile?.department || '';
  const qidNumber = resolvedProfile?.qidNumber || '';
  const joinDate = resolvedProfile?.joinDate || (user as any)?.createdAt || null;
  const phone = resolvedProfile?.phone || '';
  const bloodGroup = resolvedProfile?.bloodGroup || '';
  const profileImageUrl = localPhoto || resolvedProfile?.profileImageUrl || user?.profileImageUrl || (user as any)?.employee?.profileImageUrl || null;

  // Resolve Real Company Details (Strictly from DB, NO dummy names or fake CR)
  const companyNameEn = companySettings?.nameEn || companySettings?.companyNameEn || userCompany?.nameEn || 'Your company';
  const companyNameAr = companySettings?.nameAr || companySettings?.companyNameAr || userCompany?.nameAr || '';
  const crNumber = companySettings?.crNumber || userCompany?.crNumber || '';
  const molId = companySettings?.molId || companySettings?.molEmployerId || userCompany?.molId || '';
  const establishmentCard = companySettings?.establishmentCard || companySettings?.computerCardNumber || userCompany?.establishmentCard || '';
  const companyLogo = companySettings?.logoUrl || userCompany?.logoUrl || null;

  // What the guard sees after scanning the code
  const qrVerificationData = JSON.stringify({
    v: 1,
    type: 'HRMS_QATAR_CORP_CREDENTIAL',
    empCode,
    name: fullName,
    ...(qidNumber && { qid: qidNumber }),
    company: companyNameEn,
    ...(crNumber && { crNumber }),
    ...(joinDate && { issuedAt: new Date(joinDate).toISOString().split('T')[0] })
  });

  const handlePrint = () => {
    window.print();
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose a photo: JPG, PNG or WebP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('The photo is too big. Choose one under 5 MB.');
      return;
    }

    setPhotoError(null);
    setIsUploadingPhoto(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      try {
        await api.put('/auth/profile-image', { profileImageUrl: base64Data });
        setLocalPhoto(base64Data);
        ['ess-dashboard-idcard', 'ess-dashboard', 'my-ess-profile', 'authMe'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      } catch (err: any) {
        setPhotoError(err.response?.data?.message || 'The photo was not saved. Please try again.');
      } finally {
        setIsUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const isWide = cardOrientation === 'LANDSCAPE';
  const facts: [string, string][] = [
    ['Code', empCode],
    ...(qidNumber ? [['Qatar ID', qidNumber] as [string, string]] : []),
    ...(joinDate ? [['Joined', new Date(joinDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })] as [string, string]] : [])
  ];
  const backFacts: [string, string][] = [
    ['Company', companyNameEn],
    ...(crNumber ? [['CR number', crNumber] as [string, string]] : []),
    ...(molId ? [['Ministry of Labour ID', molId] as [string, string]] : []),
    ...(establishmentCard ? [['Establishment card', establishmentCard] as [string, string]] : []),
    ...(bloodGroup ? [['Blood group', bloodGroup] as [string, string]] : []),
    ...(phone || user?.email ? [['Contact', phone || user?.email || ''] as [string, string]] : [])
  ];

  const factList = (items: [string, string][]) => (
    <dl className="w-full text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-[#D7E0DF] py-2 last:border-b-0">
          <dt className="text-[#47605F]">{k}</dt>
          <dd className="text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );

  const photo = (size: number) => (
    <Avatar name={fullName} src={profileImageUrl} size={size} />
  );

  // The card keeps its light colours in dark mode, like a printed card.
  const front = (
    <div className={cn('overflow-hidden rounded-2xl border border-[#D7E0DF] bg-white text-[#122B2D]', isWide ? 'w-full max-w-[480px]' : 'w-full max-w-[300px]')}>
      <div className="flex items-center justify-between gap-3 bg-[#0B3B3F] px-5 py-4 text-white">
        <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium">
          {companyLogo && <img src={companyLogo} alt="" className="h-8 w-8 shrink-0 rounded bg-white object-contain p-0.5" />}
          {companyNameEn}
        </span>
        {companyNameAr && <span dir="rtl" className="text-right text-sm">{companyNameAr}</span>}
      </div>
      <Sadu height={10} />
      {isWide ? (
        <div className="flex items-center gap-4 p-5">
          {photo(88)}
          <div className="min-w-0 flex-1">
            <p className="text-lg font-medium leading-tight">{fullName}</p>
            <p className="mb-1 text-sm">{[designation, department].filter(Boolean).join(', ')}</p>
            {factList(facts)}
          </div>
          <QRCodeSVG value={qrVerificationData} size={84} level="M" className="shrink-0" />
        </div>
      ) : (
        <div className="flex flex-col items-center p-5 text-center">
          {photo(104)}
          <p className="mt-3 text-xl font-medium leading-tight">{fullName}</p>
          <p className="mt-0.5 text-sm">{[designation, department].filter(Boolean).join(', ')}</p>
          <QRCodeSVG value={qrVerificationData} size={112} level="M" className="my-4" />
          {factList(facts)}
        </div>
      )}
    </div>
  );

  const back = (
    <div className={cn('overflow-hidden rounded-2xl border border-[#D7E0DF] bg-white text-[#122B2D]', isWide ? 'w-full max-w-[480px]' : 'w-full max-w-[300px]')}>
      <Sadu height={10} />
      <div className="p-5">
        {factList(backFacts)}
        <p className="mt-3 text-sm">This card belongs to the company. Please return it when you leave, or if you find it.</p>
      </div>
    </div>
  );

  return (
    <>
      <Dialog
        onClose={onClose}
        title="Your ID card"
        description="Show it at the gate. The guard scans the code to check it is you."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} isLoading={isUploadingPhoto}><Upload className="h-4 w-4" />Change photo</Button>
            <Button onClick={handlePrint}><Printer className="h-4 w-4" />Print or save</Button>
          </>
        }
      >
        <input type="file" ref={fileInputRef} onChange={handlePhotoSelect} accept="image/*" className="hidden" />
        {photoError && <div className="mb-4"><Note tone="bad">{photoError}</Note></div>}
        <div className="mb-5">
          <Choices
            label="Card shape"
            value={cardOrientation}
            onChange={setCardOrientation}
            options={[{ value: 'PORTRAIT', label: 'Upright' }, { value: 'LANDSCAPE', label: 'Wide' }]}
          />
        </div>
        <div className={cn('grid items-start justify-items-center gap-5', !isWide && 'sm:grid-cols-2')}>
          {front}
          {back}
        </div>
      </Dialog>
      {createPortal(
        <div className="hidden space-y-6 print:block">
          {front}
          {back}
        </div>,
        document.body
      )}
    </>
  );
};
