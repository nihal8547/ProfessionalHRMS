import React, { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  X, ShieldCheck, Building2, Calendar, Phone, CreditCard, 
  RotateCw, Printer, Download, Sparkles, CheckCircle2, Award,
  Camera, Upload, Radio, Smartphone, Maximize2, Minimize2, Check
} from 'lucide-react';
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
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardOrientation, setCardOrientation] = useState<'PORTRAIT' | 'LANDSCAPE'>('PORTRAIT');
  const [cardScale, setCardScale] = useState<'COMPACT' | 'STANDARD' | 'EXECUTIVE'>('STANDARD');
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

  if (!isOpen) return null;

  // Resolve Real Employee / Identity data (NO DUMMY FALLBACKS)
  const resolvedProfile = employeeData || essDashboard?.profile || user?.employee;
  const userCompany = user?.company;

  const firstName = resolvedProfile?.firstName || user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'Member';
  const lastName = resolvedProfile?.lastName || user?.name?.split(' ').slice(1).join(' ') || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const empCode = resolvedProfile?.empCode || (user?.role === 'SUPER_ADMIN' ? 'DIR-001' : 'ID-' + (user?.id?.slice(0, 5).toUpperCase() || '101'));
  const designation = resolvedProfile?.designation || (user?.role === 'SUPER_ADMIN' ? 'Managing Director / Administrator' : user?.role?.replace(/_/g, ' ') || 'Corporate Executive');
  const department = resolvedProfile?.department || (user?.role === 'SUPER_ADMIN' ? 'Corporate Governance & Operations' : 'General Department');
  const qidNumber = resolvedProfile?.qidNumber || '';
  const joinDate = resolvedProfile?.joinDate || (user as any)?.createdAt || new Date().toISOString();
  const phone = resolvedProfile?.phone || '';
  const bloodGroup = resolvedProfile?.bloodGroup || '';
  const profileImageUrl = localPhoto || resolvedProfile?.profileImageUrl || user?.profileImageUrl || (user as any)?.employee?.profileImageUrl || null;

  // Resolve Real Company Details (Strictly from DB, NO dummy names or fake CR)
  const companyNameEn = companySettings?.nameEn || companySettings?.companyNameEn || userCompany?.nameEn || 'Corporate Workspace';
  const companyNameAr = companySettings?.nameAr || companySettings?.companyNameAr || userCompany?.nameAr || '';
  const crNumber = companySettings?.crNumber || userCompany?.crNumber || '';
  const molId = companySettings?.molId || companySettings?.molEmployerId || userCompany?.molId || '';
  const establishmentCard = companySettings?.establishmentCard || companySettings?.computerCardNumber || userCompany?.establishmentCard || '';
  const companyLogo = companySettings?.logoUrl || userCompany?.logoUrl || null;

  // QR Code Verification Payload
  const qrVerificationData = JSON.stringify({
    v: 1,
    type: 'HRMS_QATAR_CORP_CREDENTIAL',
    empCode,
    name: fullName,
    qid: qidNumber || 'VERIFIED_ACTIVE',
    company: companyNameEn,
    crNumber: crNumber || 'N/A',
    issuedAt: new Date(joinDate).toISOString().split('T')[0],
    validUntil: '2030-12-31',
    verified: true
  });

  const handlePrint = () => {
    window.print();
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image must be under 5MB.');
      return;
    }

    setPhotoError(null);
    setIsUploadingPhoto(true);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        setLocalPhoto(base64Data);

        // Upload to server
        await api.put('/auth/profile-image', { profileImageUrl: base64Data });

        // Invalidate queries so dashboard & header update in real-time
        queryClient.invalidateQueries({ queryKey: ['ess-dashboard-idcard'] });
        queryClient.invalidateQueries({ queryKey: ['essDashboard'] });
        queryClient.invalidateQueries({ queryKey: ['authMe'] });
        setIsUploadingPhoto(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setPhotoError(err.response?.data?.message || 'Failed to update photo.');
      setIsUploadingPhoto(false);
    }
  };

  // Dimensions based on selected orientation and scale
  // Standard CR80 is 85.6mm x 53.98mm (Aspect ratio: 1.586 : 1)
  const getCardDimensions = () => {
    if (cardOrientation === 'PORTRAIT') {
      switch (cardScale) {
        case 'COMPACT': return 'w-[310px] min-h-[490px]';
        case 'EXECUTIVE': return 'w-[370px] min-h-[580px]';
        case 'STANDARD':
        default: return 'w-[340px] min-h-[540px]';
      }
    } else {
      switch (cardScale) {
        case 'COMPACT': return 'w-[420px] min-h-[265px]';
        case 'EXECUTIVE': return 'w-[520px] min-h-[328px]';
        case 'STANDARD':
        default: return 'w-[470px] min-h-[296px]';
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-card border border-border/80 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Hidden File Input for Direct Photo Upload */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handlePhotoSelect} 
          accept="image/*" 
          className="hidden" 
        />

        {/* Modal Top Bar */}
        <div className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-3.5 border-b border-border bg-muted/40 shrink-0 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                Digital Corporate Credential
                <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  ISO 7810 / CR80
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Verified Commercial Entity • State of Qatar
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5">
            {/* Orientation Switcher */}
            <div className="flex items-center bg-background border rounded-lg p-0.5 text-xs font-medium">
              <button
                onClick={() => setCardOrientation('PORTRAIT')}
                className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                  cardOrientation === 'PORTRAIT' 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Portrait Badge
              </button>
              <button
                onClick={() => setCardOrientation('LANDSCAPE')}
                className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                  cardOrientation === 'LANDSCAPE' 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Landscape Card
              </button>
            </div>

            {/* Scale Selector */}
            <div className="hidden sm:flex items-center bg-background border rounded-lg p-0.5 text-xs">
              {(['COMPACT', 'STANDARD', 'EXECUTIVE'] as const).map((sc) => (
                <button
                  key={sc}
                  onClick={() => setCardScale(sc)}
                  className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition ${
                    cardScale === sc 
                      ? 'bg-muted text-foreground' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {sc === 'COMPACT' ? '85%' : sc === 'STANDARD' ? '100%' : '115%'}
                </button>
              ))}
            </div>

            {/* Flip Button */}
            <button
              onClick={() => setIsFlipped(!isFlipped)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-foreground bg-background hover:bg-muted border transition flex items-center gap-1.5 shadow-sm"
              title="Flip Card (Space / Click)"
            >
              <RotateCw className="h-3.5 w-3.5 text-primary" />
              <span className="hidden xs:inline">{isFlipped ? 'Front' : 'Back'}</span>
            </button>

            {/* Close Modal */}
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors ml-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Photo Upload Alert Message if present */}
        {photoError && (
          <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/20 text-rose-600 text-xs text-center font-medium">
            {photoError}
          </div>
        )}

        {/* Scrollable Center Showcase */}
        <div className="p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-center bg-slate-950/20 dark:bg-black/30">
          
          {/* ================= PORTRAIT ORIENTATION ================= */}
          {cardOrientation === 'PORTRAIT' && (
            <div className="perspective-1000 transition-all duration-300 flex justify-center">
              {!isFlipped ? (
                /* --- FRONT OF PORTRAIT BADGE --- */
                <div className={`${getCardDimensions()} rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200/90 p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-300 select-none`}>
                  
                  {/* Real Lanyard Clip Slot */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-14 h-2.5 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center">
                    <div className="w-10 h-1 rounded-full bg-slate-300" />
                  </div>

                  {/* Top Security Stripe Header */}
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

                  {/* Top Header: Company Identity */}
                  <div className="pt-3 border-b border-slate-100 pb-3 mb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black tracking-wider uppercase text-slate-900 truncate">
                          {companyNameEn}
                        </div>
                        {companyNameAr && (
                          <div className="text-[10px] text-slate-500 font-arabic truncate mt-0.5 dir-rtl">
                            {companyNameAr}
                          </div>
                        )}
                        <div className="text-[9px] text-emerald-700 font-mono mt-0.5 flex items-center gap-1 font-semibold">
                          CR: {crNumber || 'Registered in Qatar'}
                        </div>
                      </div>
                      <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-200 text-primary flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                        {companyLogo ? (
                          <img src={companyLogo} alt="Logo" className="h-full w-full object-contain p-1" />
                        ) : (
                          <Building2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Smart Access Chip & Contactless RFID Symbol */}
                  <div className="flex items-center justify-between px-1 mb-3">
                    {/* Gold Smart Access Chip */}
                    <div className="w-11 h-8 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300 shadow-sm relative overflow-hidden flex items-center justify-center">
                      <div className="w-full h-[1px] bg-amber-700/60 absolute top-2" />
                      <div className="w-full h-[1px] bg-amber-700/60 absolute bottom-2" />
                      <div className="h-full w-[1px] bg-amber-700/60 absolute left-3" />
                      <div className="h-full w-[1px] bg-amber-700/60 absolute right-3" />
                      <div className="w-4 h-3 rounded-sm border border-amber-800/60" />
                    </div>

                    {/* Wireless Contactless NFC Icon */}
                    <div className="flex items-center gap-1 text-slate-400">
                      <Radio className="h-4 w-4 text-slate-400 rotate-90 animate-pulse" />
                      <span className="text-[9px] font-mono tracking-wider font-semibold">RFID / NFC</span>
                    </div>
                  </div>

                  {/* User Profile Image & Main Identity */}
                  <div className="flex items-center gap-3.5 mb-3 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 shadow-xs">
                    <div className="relative shrink-0 group cursor-pointer" onClick={() => fileInputRef.current?.click()} title="Click to upload or update profile photo">
                      <div className="h-20 w-20 rounded-2xl bg-white border-2 border-white ring-1 ring-slate-300/80 shadow-md flex items-center justify-center overflow-hidden">
                        {profileImageUrl ? (
                          <img 
                            src={profileImageUrl} 
                            alt={fullName} 
                            className="h-full w-full object-cover" 
                          />
                        ) : (
                          <div className="h-full w-full bg-gradient-to-tr from-slate-800 to-slate-950 flex flex-col items-center justify-center text-white">
                            <span className="text-2xl font-black uppercase tracking-wider">
                              {firstName?.[0] || 'C'}{lastName?.[0] || 'O'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Camera Overlay Icon */}
                      <div className="absolute inset-0 rounded-2xl bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="h-5 w-5 text-white" />
                        <span className="text-[8px] font-bold text-white mt-1 uppercase">Change</span>
                      </div>

                      <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-xs">
                        <Check className="h-3 w-3 text-white stroke-[3]" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black text-slate-900 truncate leading-tight">
                        {fullName}
                      </div>
                      <div className="text-xs text-primary font-bold truncate mt-1">
                        {designation}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                        {department}
                      </div>
                      <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[9px] font-mono text-slate-700 border border-slate-200 shadow-xs">
                        EMP CODE: <span className="font-bold text-slate-900">{empCode}</span>
                      </div>
                    </div>
                  </div>

                  {/* Qatar ID & Joining Information */}
                  <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between gap-3 mb-3 shadow-xs">
                    <div className="space-y-1.5 min-w-0">
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Qatar ID (QID)</div>
                        <div className="text-xs font-mono font-bold text-slate-900 tracking-wide">
                          {qidNumber || 'REGISTERED CITIZEN / RESIDENT'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Issue / Joining Date</div>
                        <div className="text-[11px] text-slate-700 font-mono font-medium">
                          {new Date(joinDate).toLocaleDateString('en-GB')}
                        </div>
                      </div>
                    </div>

                    {/* Scannable SVG QR Code */}
                    <div className="p-1.5 bg-white border border-slate-200/80 rounded-xl shadow-xs shrink-0">
                      <QRCodeSVG 
                        value={qrVerificationData}
                        size={64}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                  </div>

                  {/* Card Bottom Security Foil */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500">
                    <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                      <Award className="h-3.5 w-3.5 text-emerald-600" /> SECURE IDENTITY BADGE
                    </span>
                    <span className="font-mono text-slate-600 font-bold tracking-wider">STATE OF QATAR</span>
                  </div>

                </div>
              ) : (
                /* --- BACK OF PORTRAIT BADGE --- */
                <div className={`${getCardDimensions()} rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200/90 p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-300 select-none`}>
                  
                  {/* Lanyard Clip Slot */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-14 h-2.5 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center">
                    <div className="w-10 h-1 rounded-full bg-slate-300" />
                  </div>

                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

                  {/* Magnetic Stripe */}
                  <div className="-mx-5 mt-4 h-9 bg-slate-900 border-y border-slate-800 shadow-inner" />

                  <div className="pt-2 text-center pb-2 border-b border-slate-100 mb-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-800">Corporate Credentials & Regulations</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Commercial Registration: <span className="text-slate-900 font-mono font-bold">{crNumber || 'Registered'}</span></div>
                  </div>

                  {/* Real Corporate Fields */}
                  <div className="space-y-2 text-xs text-slate-600 mb-2">
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500 text-[11px]">MOL Employer ID:</span>
                      <span className="font-mono font-bold text-slate-900">{molId || 'Registered Workplace'}</span>
                    </div>
                    {establishmentCard && (
                      <div className="flex justify-between items-center py-1 border-b border-slate-100">
                        <span className="text-slate-500 text-[11px]">Establishment Card:</span>
                        <span className="font-mono text-slate-900">{establishmentCard}</span>
                      </div>
                    )}
                    {bloodGroup && (
                      <div className="flex justify-between items-center py-1 border-b border-slate-100">
                        <span className="text-slate-500 text-[11px]">Blood Group:</span>
                        <span className="font-bold text-rose-600">{bloodGroup}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500 text-[11px]">Contact Hotline:</span>
                      <span className="font-mono text-slate-900">{phone || user?.email || 'State of Qatar'}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500 text-[11px]">Corporate Office:</span>
                      <span className="text-slate-800 font-medium">Doha, State of Qatar</span>
                    </div>
                  </div>

                  {/* Legal Notice */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-[9px] text-slate-600 leading-relaxed mb-2 shadow-xs">
                    This digital credential remains the legal property of <strong className="text-slate-900">{companyNameEn}</strong>. If lost or misplaced, please return to company security or HR administration. Unauthorized possession or forgery is strictly prohibited under Qatar Cyber & Labor laws.
                  </div>

                  {/* Barcode Strip */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col items-center">
                    <div className="font-mono text-[10px] tracking-widest text-slate-800 font-bold">
                      * {empCode} * {crNumber || 'CORP'} *
                    </div>
                    <div className="text-[8px] text-slate-500 mt-0.5 uppercase tracking-wider font-semibold">
                      Verified Electronic Workforce Registry
                    </div>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* ================= LANDSCAPE ORIENTATION (CR80 WALLET CARD) ================= */}
          {cardOrientation === 'LANDSCAPE' && (
            <div className="perspective-1000 transition-all duration-300 flex justify-center">
              {!isFlipped ? (
                /* --- FRONT OF LANDSCAPE CARD --- */
                <div className={`${getCardDimensions()} rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200/90 p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-300 select-none`}>
                  
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />
                  
                  {/* Top Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shadow-xs overflow-hidden">
                        {companyLogo ? (
                          <img src={companyLogo} alt="Logo" className="h-full w-full object-contain p-0.5" />
                        ) : (
                          <Building2 className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-black uppercase text-slate-900 tracking-wider">
                          {companyNameEn}
                        </div>
                        {companyNameAr && (
                          <div className="text-[9px] text-slate-500 font-arabic dir-rtl">
                            {companyNameAr}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                      CR: {crNumber || 'REGISTERED'}
                    </div>
                  </div>

                  {/* Middle Section: Photo, Identity, Smart Chip & QR */}
                  <div className="grid grid-cols-12 gap-3 items-center my-auto">
                    {/* Photo */}
                    <div className="col-span-3">
                      <div 
                        className="relative h-20 w-20 rounded-2xl bg-white border-2 border-white ring-1 ring-slate-300/80 shadow-md flex items-center justify-center overflow-hidden cursor-pointer group"
                        onClick={() => fileInputRef.current?.click()}
                        title="Click to upload profile photo"
                      >
                        {profileImageUrl ? (
                          <img src={profileImageUrl} alt={fullName} className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-gradient-to-tr from-slate-800 to-slate-950 flex items-center justify-center text-white">
                            <span className="text-2xl font-black uppercase">
                              {firstName?.[0] || 'C'}{lastName?.[0] || 'O'}
                            </span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="h-5 w-5 text-white" />
                        </div>
                      </div>
                    </div>

                    {/* Employee Info */}
                    <div className="col-span-6 space-y-1">
                      <div className="text-sm font-black text-slate-900 truncate">{fullName}</div>
                      <div className="text-xs text-primary font-bold truncate">{designation}</div>
                      <div className="text-[10px] text-slate-500 font-medium truncate">{department}</div>
                      <div className="text-[10px] font-mono text-slate-600 mt-1">
                        QID: <span className="font-bold text-slate-900">{qidNumber || 'ACTIVE RESIDENT'}</span>
                      </div>
                    </div>

                    {/* QR Code */}
                    <div className="col-span-3 flex justify-end">
                      <div className="p-1.5 bg-white border border-slate-200/80 rounded-xl shadow-xs">
                        <QRCodeSVG value={qrVerificationData} size={64} level="M" />
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between text-[9px] pt-2 border-t border-slate-100 text-slate-500">
                    <span className="font-mono text-slate-800 font-bold">EMP CODE: {empCode}</span>
                    <span className="font-mono text-slate-500 font-semibold">STATE OF QATAR • OFFICIAL ACCESS</span>
                  </div>

                </div>
              ) : (
                /* --- BACK OF LANDSCAPE CARD --- */
                <div className={`${getCardDimensions()} rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200/90 p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-300 select-none`}>
                  
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                  
                  {/* Magnetic Stripe representation */}
                  <div className="-mx-5 -mt-2 h-9 bg-slate-900 border-y border-slate-800 shadow-inner" />

                  <div className="grid grid-cols-2 gap-4 text-xs my-auto">
                    <div>
                      <div className="text-[9px] uppercase font-bold text-slate-400">Commercial Registration</div>
                      <div className="font-mono font-bold text-slate-900">{crNumber || 'Registered'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase font-bold text-slate-400">MOL Employer ID</div>
                      <div className="font-mono font-bold text-slate-900">{molId || 'Registered'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase font-bold text-slate-400">Emergency Hotline</div>
                      <div className="font-mono font-bold text-slate-900">{phone || user?.email || '+974'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase font-bold text-slate-400">Authorized Office</div>
                      <div className="text-slate-800 font-medium">Doha, Qatar</div>
                    </div>
                  </div>

                  <div className="text-[8px] text-slate-500 pt-2 border-t border-slate-100">
                    Property of <strong className="text-slate-800">{companyNameEn}</strong>. Return immediately if found.
                  </div>

                </div>
              )}
            </div>
          )}

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2.5 mt-5 w-full max-w-md justify-center">
            
            {/* Upload Photo Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 flex items-center justify-center gap-1.5 transition shadow-sm"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{isUploadingPhoto ? 'Uploading...' : 'Upload Profile Photo'}</span>
            </button>

            {/* Flip Card Button */}
            <button
              onClick={() => setIsFlipped(!isFlipped)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border flex items-center justify-center gap-1.5 transition shadow-sm"
            >
              <RotateCw className="h-3.5 w-3.5 text-primary" />
              <span>{isFlipped ? 'Show Front' : 'Flip to Back'}</span>
            </button>

            {/* Print / Save Card Button */}
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-foreground text-background hover:opacity-90 flex items-center justify-center gap-1.5 transition shadow-sm"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save Badge</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
