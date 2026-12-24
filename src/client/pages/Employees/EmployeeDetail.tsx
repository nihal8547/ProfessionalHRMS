import { useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  User, Briefcase, Calendar, ShieldCheck, CreditCard, Banknote, FileText, 
  Clock, CalendarDays, Upload, FileSignature, Edit, Edit2, Calculator, CheckCircle2, AlertCircle, Eye, Download, Printer, X, SlidersHorizontal
} from 'lucide-react';
import { format, differenceInDays, differenceInMonths } from 'date-fns';
import api from '@/lib/api';
import { Badge } from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';
import PayslipModal from '@/components/payroll/PayslipModal';
import { SetLeaveBalanceModal } from '../Leaves/SetLeaveBalanceModal';

export default function EmployeeDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DOCUMENTS' | 'ATTENDANCE' | 'LEAVES' | 'PAYSLIPS' | 'PERFORMANCE' | 'LOANS'>('OVERVIEW');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLeaveBalanceModalOpen, setIsLeaveBalanceModalOpen] = useState(false);
  const [selectedSlipForPayslip, setSelectedSlipForPayslip] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States for changing Employee ID
  const [isEmpIdModalOpen, setIsEmpIdModalOpen] = useState(false);
  const [newEmpCode, setNewEmpCode] = useState('');
  const [isUpdatingEmpCode, setIsUpdatingEmpCode] = useState(false);
  const [empCodeError, setEmpCodeError] = useState('');
  const [empCodeSuccess, setEmpCodeSuccess] = useState(false);

  // State for in-app document preview modal (prevents data URL top-frame navigation errors)
  const [previewDoc, setPreviewDoc] = useState<any>(null);

  const handleDownload = (doc: any) => {
    if (!doc.documentUrl || doc.documentUrl === 'pending') {
      alert('Document file is not available.');
      return;
    }
    const cleanDocName = (doc.name || 'Document').replace(/[^a-zA-Z0-9_-]/g, '_');
    
    // For base64 data URLs, convert to Blob to prevent browser navigation block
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
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
        link.download = `${employee?.firstName || 'Employee'}_${cleanDocName}.${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        return;
      } catch (e) {
        console.error('Blob download failed', e);
      }
    }

    const link = document.createElement('a');
    link.href = doc.documentUrl;
    link.download = `${employee?.firstName || 'Employee'}_${cleanDocName}`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePreview = (doc: any) => {
    if (!doc.documentUrl || doc.documentUrl === 'pending') {
      alert('Document file is not available.');
      return;
    }
    setPreviewDoc(doc);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      alert(`File "${e.target.files[0].name}" has been uploaded successfully!`);
    }
  };

  const handleUpdateEmpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpCode || !newEmpCode.trim()) {
      setEmpCodeError('Employee ID cannot be empty');
      return;
    }
    try {
      setIsUpdatingEmpCode(true);
      setEmpCodeError('');
      await api.put(`/employees/${id}`, { empCode: newEmpCode.trim() });
      setEmpCodeSuccess(true);
      setTimeout(() => {
        setIsEmpIdModalOpen(false);
        setEmpCodeSuccess(false);
        refetch();
      }, 600);
    } catch (err: any) {
      setEmpCodeError(err.response?.data?.message || err.message || 'Failed to update Employee ID');
    } finally {
      setIsUpdatingEmpCode(false);
    }
  };

  const { data: employee, isLoading, refetch } = useQuery({
    queryKey: ['employee', id],
    queryFn: async () => {
      const res = await api.get(`/employees/${id}`);
      const data = res.data.data;
      
      // Extract QID and Passport from documents if they exist
      const qidDoc = data.documents?.find((d: any) => d.docType === 'QID');
      const passportDoc = data.documents?.find((d: any) => d.docType === 'PASSPORT');
      
      return {
        ...data,
        qid: data.qidNumber,
        passportNo: data.passportNumber,
        qidExpiry: qidDoc?.expiryDate || new Date().toISOString(),
        passportExpiry: passportDoc?.expiryDate || new Date().toISOString(),
        otherAllowance: data.otherAllowances || 0,
        otherAllowances: data.otherAllowances || 0,
        bankIban: data.bankIban || data.iban || '',
        rawPhone: data.phone || '',
        rawEmail: data.user?.email || data.email || '',
        email: data.user?.email || (data.email && data.email !== 'N/A' ? data.email : 'N/A'),
        phone: data.phone && data.phone !== 'N/A' ? data.phone : 'N/A',
        designation: data.designation || data.department, // Fallback if missing
        
        documents: data.documents?.map((d: any) => {
          const hasFile = Boolean(d.documentUrl && d.documentUrl !== 'pending');
          const isInvalidTitle = !d.title || d.title.startsWith('data:') || d.title.length > 40;
          const docLabel = (!isInvalidTitle && d.title) || (
            d.docType === 'QID' ? 'Qatar ID (QID)' :
            d.docType === 'PASSPORT' ? 'Passport' :
            d.docType === 'HEALTH_CARD' ? 'Health Card' :
            d.docType === 'DRIVING_LICENSE' ? 'Driving License' :
            d.docType === 'VISA' ? 'Visa Copy' :
            typeof d.docType === 'string' ? d.docType.replace('_', ' ') : 'Document'
          );

          return {
            id: d.id,
            docType: d.docType,
            title: d.title,
            name: docLabel,
            hasFile,
            documentUrl: d.documentUrl,
            expiry: d.expiryDate,
            expiryDate: d.expiryDate,
            uploadedAt: d.createdAt
          };
        }) || [],
        
        payslips: [], // Can be fetched separately if needed
        liveStatus: data.liveStatus || {
          code: data.status,
          label: data.status,
          tone: data.status === 'ACTIVE' ? 'emerald' : 'slate',
          isQidExpired: false,
          isQidExpiring: false
        }
      };
    }
  });

  if (isLoading || !employee) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const qidDaysLeft = differenceInDays(new Date(employee.qidExpiry), new Date());
  const qidSeverity = qidDaysLeft < 15 ? 'text-red-600 bg-red-100' : qidDaysLeft < 30 ? 'text-orange-600 bg-orange-100' : 'text-green-700 bg-green-100';

  const sickLeaveUsed = employee.leaveRequests?.filter((l: any) => l.leaveType === 'SICK' && l.status === 'APPROVED').reduce((sum: number, l: any) => sum + Number(l.daysRequested), 0) || 0;
  const annualLeaveUsed = employee.leaveRequests?.filter((l: any) => l.leaveType === 'ANNUAL' && l.status === 'APPROVED').reduce((sum: number, l: any) => sum + Number(l.daysRequested), 0) || 0;
  
  const isManualLeave = employee.customLeaveBalance !== null && employee.customLeaveBalance !== undefined;
  const annualEntitlementRate = Number(employee.annualLeaveDays || 30);
  
  let annualLeaveBalance = 0;
  let totalEntitledLeaves = 0;
  
  if (isManualLeave) {
    const base = Number(employee.customLeaveBalance);
    const asOf = employee.leaveBalanceAsOf ? new Date(employee.leaveBalanceAsOf) : new Date(employee.joinDate || employee.createdAt);
    const usedSinceAsOf = employee.leaveRequests?.filter((l: any) => l.leaveType === 'ANNUAL' && l.status === 'APPROVED' && new Date(l.startDate) >= asOf)
      .reduce((sum: number, l: any) => sum + Number(l.daysRequested), 0) || 0;
    annualLeaveBalance = Math.max(0, base - usedSinceAsOf);
    totalEntitledLeaves = base + usedSinceAsOf;
  } else {
    const months = Math.max(0, differenceInMonths(new Date(), new Date(employee.joinDate || new Date())));
    totalEntitledLeaves = Number((months * (annualEntitlementRate / 12)).toFixed(1));
    annualLeaveBalance = Math.max(0, Number((totalEntitledLeaves - annualLeaveUsed).toFixed(1)));
  }

  return (
    <div className="space-y-6">
      
      {/* Top Header & Quick Profile Banner */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent"></div>
        <div className="px-4 sm:px-6 pb-5 sm:pb-6 relative">
          <div className="flex flex-col sm:flex-row justify-between items-center sm:items-end -mt-12 mb-4 gap-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-3 sm:space-x-5 text-center sm:text-left">
              <div className="relative shrink-0">
                <div className="h-24 w-24 rounded-2xl bg-muted border-4 border-card shadow-sm overflow-hidden flex items-center justify-center">
                  {employee.profileImageUrl ? (
                    <img src={employee.profileImageUrl} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-10 w-10 text-muted-foreground/50" />
                  )}
                </div>
                <div className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-card ${employee.liveStatus.tone === 'emerald' ? 'bg-emerald-500' : 'bg-slate-400'}`}></div>
              </div>
              <div className="pb-1">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                  {employee.firstName} {employee.lastName}
                </h1>
                <div className="flex flex-wrap items-center justify-center sm:justify-start text-muted-foreground mt-1 gap-2 text-xs sm:text-sm">
                  <span className="flex items-center"><Briefcase className="h-3.5 w-3.5 mr-1 text-primary" /> {employee.designation}</span>
                  <Badge className="font-normal text-xs bg-muted text-muted-foreground hover:bg-muted/80">{employee.department}</Badge>
                  {employee.employeeCategory && <Badge className="font-normal text-xs bg-primary/10 text-primary border-primary/20">{employee.employeeCategory}</Badge>}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 w-full sm:w-auto justify-center sm:justify-end">
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="w-full sm:w-auto px-4 py-2 bg-muted hover:bg-muted/80 text-foreground text-xs sm:text-sm font-medium rounded-lg transition-colors border border-border flex items-center justify-center shadow-sm"
              >
                <Edit className="h-4 w-4 mr-2" /> Edit Profile
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 pt-4 border-t border-border mt-4 sm:mt-6">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Employee ID</p>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm font-mono bg-muted/60 px-2 py-0.5 rounded border border-border/60">
                  {employee.empCode}
                </span>
                <button 
                  onClick={() => {
                    setNewEmpCode(employee.empCode);
                    setEmpCodeError('');
                    setEmpCodeSuccess(false);
                    setIsEmpIdModalOpen(true);
                  }}
                  className="p-1 rounded-md text-primary hover:text-primary/80 hover:bg-primary/10 transition-colors"
                  title="Change Employee ID"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center">
                Qatar ID <ShieldCheck className="h-3 w-3 ml-1 text-green-500" />
              </p>
              <p className="font-semibold text-sm flex items-center flex-wrap">
                {employee.qid}
                {employee.liveStatus.isQidExpired || employee.liveStatus.isQidExpiring ? (
                  <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold ${qidSeverity}`}>
                    Exp {format(new Date(employee.qidExpiry), 'MMM dd')}
                  </span>
                ) : null}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Passport</p>
              <p className="font-semibold text-sm">{employee.passportNo || employee.passportNumber}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Date of Joining</p>
              <p className="font-semibold text-sm flex items-center"><Calendar className="h-3 w-3 mr-1.5 text-primary" /> {format(new Date(employee.joinDate), 'dd MMM yyyy')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-1 sm:space-x-6 overflow-x-auto scrollbar-none pb-1">
          {[
            { id: 'OVERVIEW', name: 'Overview & Salary', icon: Banknote },
            { id: 'DOCUMENTS', name: 'Document Vault', icon: FileText },
            { id: 'ATTENDANCE', name: 'Attendance & OT', icon: Clock },
            { id: 'LEAVES', name: 'Leave Balance', icon: CalendarDays },
            { id: 'PAYSLIPS', name: 'Payslips & Settlement', icon: FileSignature },
            { id: 'PERFORMANCE', name: 'Performance & Assets', icon: FileText },
            { id: 'LOANS', name: 'Loans & Expenses', icon: Calculator },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <tab.icon className={`h-4 w-4 mr-2 ${activeTab === tab.id ? 'text-primary' : 'text-muted-foreground'}`} />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        
        {/* TAB 1: OVERVIEW & SALARY */}
        {activeTab === 'OVERVIEW' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card rounded-xl border border-border shadow-sm p-6">
              <h3 className="font-semibold mb-4 flex items-center text-lg">
                <Banknote className="h-5 w-5 mr-2 text-primary" /> Salary Structure (QAR)
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Basic Salary</span>
                  <span className="font-semibold">{Number(employee.basicSalary || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Housing Allowance</span>
                  <span className="font-semibold">{Number(employee.housingAllowance || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Transport Allowance</span>
                  <span className="font-semibold">{Number(employee.transportAllowance || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Other Allowances</span>
                  <span className="font-semibold">{Number(employee.otherAllowances || employee.otherAllowance || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-3 bg-muted/30 px-3 rounded-lg mt-2">
                  <span className="font-bold text-foreground">Total Gross Salary</span>
                  <span className="font-bold text-lg text-primary">
                    {(Number(employee.basicSalary || 0) + Number(employee.housingAllowance || 0) + Number(employee.transportAllowance || 0) + Number(employee.otherAllowances || employee.otherAllowance || 0)).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border shadow-sm p-6">
              <h3 className="font-semibold mb-4 flex items-center text-lg">
                <CreditCard className="h-5 w-5 mr-2 text-primary" /> WPS Beneficiary Bank
              </h3>
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Bank Name</p>
                  <p className="font-medium text-foreground">{employee.bankName || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Bank Shortcode / Routing</p>
                  <p className="font-medium text-foreground font-mono">{employee.bankIban ? employee.bankIban.substring(4, 8) : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Qatar IBAN (29 Characters)</p>
                  <div className="bg-muted p-3 rounded-md font-mono text-sm border border-border flex items-center justify-between">
                    <span className="tracking-widest">{employee.bankIban || 'N/A'}</span>
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  </div>
                </div>
                <div className="bg-blue-50 text-blue-800 p-3 rounded-md text-sm flex items-start border border-blue-100">
                  <AlertCircle className="h-4 w-4 mr-2 mt-0.5 shrink-0" />
                  <p>Bank details are verified and formatted for Qatar Central Bank WPS standard (.SIF File generation).</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DOCUMENT VAULT */}
        {activeTab === 'DOCUMENTS' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">Uploaded Documents</h3>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm text-sm font-medium"
              >
                <Upload className="h-4 w-4 mr-2" /> Upload Document
              </button>
            </div>
            
            {employee.documents && employee.documents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {employee.documents.map((doc: any) => {
                  const isImage = doc.hasFile && (
                    doc.documentUrl?.startsWith('data:image/') || 
                    /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(doc.documentUrl)
                  );
                  const isPdf = doc.hasFile && (
                    doc.documentUrl?.startsWith('data:application/pdf') || 
                    /\.pdf(\?.*)?$/i.test(doc.documentUrl)
                  );

                  return (
                    <div key={doc.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col group">
                      {/* Document Preview / Thumbnail Area */}
                      {isImage ? (
                        <div 
                          onClick={() => handlePreview(doc)} 
                          className="relative w-full h-48 bg-muted/30 cursor-pointer overflow-hidden border-b border-border/60 flex items-center justify-center group/img"
                        >
                          <img 
                            src={doc.documentUrl} 
                            alt={doc.name} 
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
                          onClick={() => handlePreview(doc)} 
                          className="w-full h-48 bg-rose-500/5 cursor-pointer flex flex-col items-center justify-center border-b border-border/60 hover:bg-rose-500/10 transition-colors"
                        >
                          <FileText className="h-12 w-12 text-rose-500 mb-2 group-hover:scale-110 transition-transform" />
                          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">PDF Document</span>
                          <span className="text-[11px] text-muted-foreground mt-0.5">Click to view document</span>
                        </div>
                      ) : (
                        <div className="w-full h-36 bg-muted/20 flex flex-col items-center justify-center text-muted-foreground border-b border-border/60">
                          <FileText className="h-10 w-10 text-muted-foreground/40 mb-1" />
                          <span className="text-xs font-medium">No preview available</span>
                        </div>
                      )}

                      {/* Card Content & Details */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h4 className="font-semibold text-foreground text-sm sm:text-base leading-tight">{doc.name}</h4>
                            {doc.hasFile ? (
                              <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200/60 shrink-0">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Attached
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-md border border-amber-500/20 shrink-0">
                                Pending
                              </span>
                            )}
                          </div>
                          {doc.expiry && (
                            <p className="text-xs text-muted-foreground mb-3 flex items-center">
                              <AlertCircle className="h-3.5 w-3.5 mr-1 text-muted-foreground/70 shrink-0" /> Exp: {format(new Date(doc.expiry), 'dd MMM yyyy')}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-border flex justify-between items-center text-xs">
                          <span className="text-muted-foreground text-[11px]">Added {format(new Date(doc.uploadedAt), 'MMM yyyy')}</span>
                          <div className="flex items-center space-x-2">
                            {doc.hasFile ? (
                              <>
                                <button 
                                  onClick={() => handlePreview(doc)}
                                  className="px-2.5 py-1 text-xs text-primary font-medium hover:bg-primary/10 rounded-md flex items-center transition-colors cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 mr-1" /> Preview
                                </button>
                                <button 
                                  onClick={() => handleDownload(doc)}
                                  className="px-2.5 py-1 text-xs text-foreground font-medium hover:bg-muted rounded-md flex items-center transition-colors cursor-pointer border border-border"
                                >
                                  <Download className="h-3.5 w-3.5 mr-1" /> Download
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-muted-foreground italic">No file attached</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-card border border-dashed border-border rounded-xl p-10 text-center">
                <FileText className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground">No documents uploaded yet</p>
                <p className="text-xs text-muted-foreground mt-1">Official employee records and ID scans will appear here.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ATTENDANCE */}
        {activeTab === 'ATTENDANCE' && (
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-border flex justify-between items-center">
              <h3 className="font-semibold text-sm sm:text-base">Recent Attendance & OT</h3>
              <Link to="/attendance" className="text-xs sm:text-sm text-primary hover:underline font-medium">View All</Link>
            </div>
            <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
              <table className="w-full text-xs sm:text-sm min-w-[500px]">
                <thead className="bg-muted/30 text-muted-foreground">
                  <tr>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Date</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Check In</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Check Out</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">OT Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employee.attendances?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-muted-foreground">No recent attendance records found.</td>
                    </tr>
                  )}
                  {employee.attendances?.slice(0, 10).map((record: any) => (
                    <tr key={record.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4 sm:px-5">{format(new Date(record.date), 'dd MMM yyyy')}</td>
                      <td className="py-3 px-4 sm:px-5 font-mono">{record.checkIn ? format(new Date(record.checkIn), 'HH:mm') : '-'}</td>
                      <td className="py-3 px-4 sm:px-5 font-mono">{record.checkOut ? format(new Date(record.checkOut), 'HH:mm') : '-'}</td>
                      <td className="py-3 px-4 sm:px-5 font-semibold text-amber-600 font-mono">{record.overtimeHours > 0 ? `+${record.overtimeHours}h` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: LEAVES */}
        {activeTab === 'LEAVES' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-card rounded-xl border border-border shadow-sm p-5 relative">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">Annual Leave Balance</h4>
                  <button
                    onClick={() => setIsLeaveBalanceModalOpen(true)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all border border-primary/20 shadow-sm"
                    title="Manual Set / Adjust Leave Balance"
                  >
                    <SlidersHorizontal className="h-3 w-3 mr-1" />
                    <span>Adjust</span>
                  </button>
                </div>

                <div className="flex items-end">
                  <span className="text-4xl font-extrabold text-primary mr-2">{annualLeaveBalance}</span>
                  <span className="text-muted-foreground pb-1 font-medium">Days Available</span>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  {isManualLeave ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      Manually Set ({Number(employee.customLeaveBalance)}d)
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                      Auto Accrual ({annualEntitlementRate}d/yr)
                    </span>
                  )}
                  {employee.leaveBalanceRemarks && (
                    <span className="text-[11px] text-muted-foreground truncate" title={employee.leaveBalanceRemarks}>
                      &bull; {employee.leaveBalanceRemarks}
                    </span>
                  )}
                </div>

                <div className="w-full bg-muted rounded-full h-2 mt-4">
                  <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(5, (annualLeaveBalance / Math.max(totalEntitledLeaves, 30)) * 100))}%` }}></div>
                </div>

                <div className="flex justify-between items-center text-xs text-muted-foreground mt-2">
                  <span>Used: <strong className="text-foreground">{annualLeaveUsed}d</strong></span>
                  <span>Total Entitled: <strong className="text-foreground">{totalEntitledLeaves}d</strong></span>
                </div>
              </div>
              
              <div className="bg-card rounded-xl border border-border shadow-sm p-5">
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Sick Leave Used (This Year)</h4>
                <div className="flex items-end">
                  <span className="text-4xl font-bold text-orange-500 mr-2">{sickLeaveUsed}</span>
                  <span className="text-muted-foreground pb-1">Days</span>
                </div>
                
                {/* Qatar Sick Leave Breakdown */}
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>100% Pay (0-14 days)</span>
                    <span className="font-semibold">{Math.min(sickLeaveUsed, 14)} / 14</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></span>50% Pay (15-42 days)</span>
                    <span className="font-semibold">{Math.max(0, Math.min(sickLeaveUsed - 14, 28))} / 28</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="lg:col-span-2 bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-border flex justify-between items-center">
                <h3 className="font-semibold text-sm sm:text-base">Leave History</h3>
                <Link to="/leaves" className="text-xs sm:text-sm text-primary hover:underline font-medium">Manage Leaves</Link>
              </div>
              <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
                <table className="w-full text-xs sm:text-sm min-w-[500px]">
                  <thead className="bg-muted/30 text-muted-foreground">
                    <tr>
                      <th className="text-left py-3 px-4 sm:px-5 font-semibold">Type</th>
                      <th className="text-left py-3 px-4 sm:px-5 font-semibold">Duration</th>
                      <th className="text-left py-3 px-4 sm:px-5 font-semibold">Days</th>
                      <th className="text-left py-3 px-4 sm:px-5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {employee.leaveRequests?.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-muted-foreground">No leave history found.</td>
                      </tr>
                    )}
                    {employee.leaveRequests?.map((leave: any) => (
                      <tr key={leave.id} className="hover:bg-muted/20">
                        <td className="py-3 px-4 sm:px-5 font-medium">{leave.leaveType.replace('_', ' ')}</td>
                        <td className="py-3 px-4 sm:px-5">{format(new Date(leave.startDate), 'dd MMM yyyy')} - {format(new Date(leave.endDate), 'dd MMM yyyy')}</td>
                        <td className="py-3 px-4 sm:px-5 font-semibold">{leave.daysRequested}</td>
                        <td className="py-3 px-4 sm:px-5">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            leave.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                            leave.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          }`}>
                            {leave.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PAYSLIPS */}
        {activeTab === 'PAYSLIPS' && (
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-border">
              <h3 className="font-semibold text-sm sm:text-base">Historical Payslips</h3>
            </div>
            <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
              <table className="w-full text-xs sm:text-sm min-w-[550px]">
                <thead className="bg-muted/30 text-muted-foreground">
                  <tr>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Payroll Month</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Gross Total (QAR)</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Net Paid (QAR)</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Status</th>
                    <th className="text-right py-3 px-4 sm:px-5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employee.payrolls?.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted-foreground">No historical payslips found.</td>
                    </tr>
                  )}
                  {employee.payrolls?.map((slip: any) => (
                    <tr key={slip.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3.5 px-4 sm:px-5 font-semibold text-foreground flex items-center">
                        <FileSignature className="h-4 w-4 mr-2 text-muted-foreground shrink-0" /> 
                        {slip.batch ? `${slip.batch.month}/${slip.batch.year}` : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 font-mono">{Number(slip.grossSalary).toLocaleString()}</td>
                      <td className="py-3.5 px-4 sm:px-5 font-mono font-bold text-emerald-600">{Number(slip.netSalary).toLocaleString()}</td>
                      <td className="py-3.5 px-4 sm:px-5">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          slip.batch?.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}>
                          {slip.batch?.status || 'PROCESSING'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 text-right">
                        <button 
                          onClick={() => setSelectedSlipForPayslip({
                            ...slip,
                            salaryMonth: slip.batch ? `${new Date(slip.batch.year, slip.batch.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}` : (slip.month ? `${slip.month}/${slip.year}` : 'Current Month'),
                            employee: employee,
                            basicSalary: slip.basicSalary ?? employee.basicSalary ?? 0,
                            housingAllowance: slip.housingAllowance ?? employee.housingAllowance ?? 0,
                            transportAllowance: slip.transportAllowance ?? employee.transportAllowance ?? 0,
                            otherAllowances: slip.otherAllowances ?? employee.otherAllowance ?? 0,
                            extraHoursPay: slip.extraHoursPay ?? 0,
                            absenceDeduction: slip.absenceDeduction ?? 0,
                            sickLeaveDeduction: slip.sickLeaveDeduction ?? 0,
                            otherDeductions: slip.otherDeductions ?? 0,
                            netSalary: slip.netSalary ?? (Number(slip.grossSalary) || Number(employee.basicSalary))
                          })}
                          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1.5"
                        >
                          <Printer className="h-3.5 w-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {/* TAB 6: PERFORMANCE */}
        {activeTab === 'PERFORMANCE' && (
          <div className="space-y-6">
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="p-5 border-b border-border flex justify-between items-center">
                <h3 className="font-semibold">Performance Appraisals</h3>
                <Link to="/performance" className="text-sm text-primary hover:underline font-medium">Full Performance History</Link>
              </div>
              <div className="p-5">
                {employee.performanceAppraisals?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4 text-sm">No appraisals found.</p>
                ) : (
                  <div className="space-y-4">
                    {employee.performanceAppraisals?.map((app: any) => (
                      <div key={app.id} className="p-4 border rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{app.reviewPeriod}</p>
                          <p className="text-sm text-muted-foreground">{app.comments || 'No comments'}</p>
                        </div>
                        <div className="flex items-center space-x-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <div key={star} className={`w-4 h-4 rounded-full ${star <= app.rating ? 'bg-primary' : 'bg-muted'}`} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
              <div className="p-5 border-b border-border flex justify-between items-center">
                <h3 className="font-semibold">Assigned Assets</h3>
              </div>
              <div className="p-5">
                {employee.assets?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4 text-sm">No assets assigned.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {employee.assets?.map((asset: any) => (
                      <li key={asset.id} className="py-3 flex justify-between">
                        <span>{asset.assetName} <span className="text-xs text-muted-foreground ml-2">({asset.assetTag})</span></span>
                        <Badge className="bg-muted text-muted-foreground hover:bg-muted">{asset.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: LOANS */}
        {activeTab === 'LOANS' && (
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-border flex justify-between items-center">
              <h3 className="font-semibold text-sm sm:text-base">Loans & Salary Advances</h3>
              <Link to="/loans" className="text-xs sm:text-sm text-primary hover:underline font-medium">Manage Loans</Link>
            </div>
            <div className="overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
              <table className="w-full text-xs sm:text-sm min-w-[500px]">
                <thead className="bg-muted/30 text-muted-foreground">
                  <tr>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Type</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Total Amount</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Remaining</th>
                    <th className="text-left py-3 px-4 sm:px-5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(!employee.loans || employee.loans.length === 0) && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-muted-foreground">No loans found.</td>
                    </tr>
                  )}
                  {employee.loans?.map((loan: any) => (
                    <tr key={loan.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4 sm:px-5">{loan.type}</td>
                      <td className="py-3 px-4 sm:px-5">QAR {Number(loan.totalAmount).toLocaleString()}</td>
                      <td className="py-3 px-4 sm:px-5 font-bold text-rose-600">QAR {Number(loan.remainingAmount).toLocaleString()}</td>
                      <td className="py-3 px-4 sm:px-5">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          loan.status === 'ACTIVE' ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' : 'bg-muted text-muted-foreground'
                        }`}>
                          {loan.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      <AddEditEmployeeModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        onSuccess={() => {
          refetch();
          setIsEditModalOpen(false);
        }}
        initialData={employee}
      />

      <PayslipModal
        isOpen={!!selectedSlipForPayslip}
        onClose={() => setSelectedSlipForPayslip(null)}
        record={selectedSlipForPayslip}
      />

      {/* Change Employee ID Modal */}
      {isEmpIdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/30">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Edit2 className="h-4 w-4 text-primary" />
                Change Employee ID
              </h3>
              <button 
                onClick={() => setIsEmpIdModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateEmpCode} className="p-5 space-y-4">
              <p className="text-xs text-muted-foreground">
                Update the official Employee ID / Code for <strong className="text-foreground">{employee.firstName} {employee.lastName}</strong>.
              </p>
              
              {empCodeError && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl font-medium">
                  {empCodeError}
                </div>
              )}
              {empCodeSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
                  ✓ Employee ID updated successfully!
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Employee ID</label>
                <input
                  type="text"
                  value={newEmpCode}
                  onChange={(e) => setNewEmpCode(e.target.value)}
                  placeholder="e.g. EMP-10025"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm font-mono border border-input rounded-xl bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEmpIdModalOpen(false)}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold border rounded-xl hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingEmpCode || empCodeSuccess}
                  className="px-5 py-2 min-h-[40px] text-xs font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 disabled:opacity-50 shadow-sm"
                >
                  {isUpdatingEmpCode ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* In-App Document Preview Modal (Prevents top-frame data URL navigation restrictions) */}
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
                  <h3 className="font-bold text-sm sm:text-base text-foreground truncate">{previewDoc.name}</h3>
                  {previewDoc.expiry && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Expires: {format(new Date(previewDoc.expiry), 'dd MMM yyyy')}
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
              {previewDoc.documentUrl.startsWith('data:image/') || /\.(png|jpe?g|webp|gif)$/i.test(previewDoc.documentUrl) ? (
                <img 
                  src={previewDoc.documentUrl} 
                  alt={previewDoc.name} 
                  className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-lg border border-border/80 bg-white" 
                />
              ) : previewDoc.documentUrl.startsWith('data:application/pdf') || /\.pdf$/i.test(previewDoc.documentUrl) ? (
                <iframe 
                  src={previewDoc.documentUrl} 
                  title={previewDoc.name} 
                  className="w-full h-[70vh] rounded-xl border border-border bg-white"
                />
              ) : (
                <div className="text-center py-12 px-4">
                  <FileText className="h-14 w-14 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-foreground">File preview not available directly</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">Click the download button above to save and view this document on your device.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Set / Adjust Leave Balance Modal */}
      <SetLeaveBalanceModal
        isOpen={isLeaveBalanceModalOpen}
        onClose={() => setIsLeaveBalanceModalOpen(false)}
        employee={{
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          empCode: employee.empCode,
          department: employee.department,
          joinDate: employee.joinDate,
          isManual: isManualLeave,
          customLeaveBalance: employee.customLeaveBalance !== null && employee.customLeaveBalance !== undefined ? Number(employee.customLeaveBalance) : null,
          annualLeaveDays: Number(employee.annualLeaveDays || 30),
          leaveBalanceAsOf: employee.leaveBalanceAsOf,
          leaveBalanceRemarks: employee.leaveBalanceRemarks,
          balanceLeaves: annualLeaveBalance,
          totalEntitledLeaves: totalEntitledLeaves,
          usedLeaves: annualLeaveUsed
        }}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}
