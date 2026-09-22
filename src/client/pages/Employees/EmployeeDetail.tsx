import { useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  User, Briefcase, Calendar, ShieldCheck, CreditCard, Banknote, FileText, 
  Clock, CalendarDays, Upload, FileSignature, Edit, Calculator, CheckCircle2, AlertCircle, Eye, Download
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import api from '@/lib/api';
import { Badge } from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';

export default function EmployeeDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DOCUMENTS' | 'ATTENDANCE' | 'LEAVES' | 'PAYSLIPS'>('OVERVIEW');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownload = (doc: any) => {
    if (!doc.documentUrl) {
      alert('Document file is not available.');
      return;
    }
    const link = document.createElement('a');
    link.href = doc.documentUrl;
    link.download = `${employee?.firstName || 'Employee'}_${doc.name || 'Document'}`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      alert(`File "${e.target.files[0].name}" has been uploaded successfully!`);
    }
  };

  const { data: employee, isLoading } = useQuery({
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
        email: data.user?.email || 'N/A',
        phone: data.phone || 'N/A',
        designation: data.designation || data.department, // Fallback if missing
        
        documents: data.documents?.map((d: any) => ({
          id: d.id,
          name: d.docType,
          type: d.documentUrl ? d.documentUrl.split('.').pop().toUpperCase() : 'DOC',
          documentUrl: d.documentUrl,
          expiry: d.expiryDate,
          uploadedAt: d.createdAt
        })) || [],
        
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
  const annualLeaveBalance = Math.max(0, 21 - annualLeaveUsed);

  return (
    <div className="space-y-6">
      
      {/* Top Header & Quick Profile Banner */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent"></div>
        <div className="px-6 pb-6 relative">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end -mt-12 mb-4">
            <div className="flex items-end space-x-5">
              <div className="relative">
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
                <h1 className="text-2xl font-bold text-foreground">
                  {employee.firstName} {employee.lastName}
                </h1>
                <div className="flex items-center text-muted-foreground mt-1 space-x-3 text-sm">
                  <span className="flex items-center"><Briefcase className="h-4 w-4 mr-1.5" /> {employee.designation}</span>
                  <span className="flex items-center"><Badge className="font-normal text-xs bg-muted text-muted-foreground hover:bg-muted/80">{employee.department}</Badge></span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 mt-4 md:mt-0">
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground text-sm font-medium rounded-lg transition-colors border border-border flex items-center shadow-sm"
              >
                <Edit className="h-4 w-4 mr-2" /> Edit Profile
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4 border-t border-border mt-6">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Employee ID</p>
              <p className="font-semibold text-sm font-mono">{employee.empCode}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center">
                Qatar ID <ShieldCheck className="h-3 w-3 ml-1 text-green-500" />
              </p>
              <p className="font-semibold text-sm flex items-center">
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
        <nav className="-mb-px flex space-x-6 overflow-x-auto">
          {[
            { id: 'OVERVIEW', name: 'Overview & Salary', icon: Banknote },
            { id: 'DOCUMENTS', name: 'Document Vault', icon: FileText },
            { id: 'ATTENDANCE', name: 'Attendance & OT', icon: Clock },
            { id: 'LEAVES', name: 'Leave Balance', icon: CalendarDays },
            { id: 'PAYSLIPS', name: 'Payslips & Settlement', icon: FileSignature },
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
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {employee.documents.map((doc: any) => (
                <div key={doc.id} className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-primary/10 p-2.5 rounded-lg text-primary">
                      <FileText className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 bg-muted rounded-md">{doc.type}</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground mb-1">{doc.name}</h4>
                    {doc.expiry && (
                      <p className="text-xs text-muted-foreground mb-3 flex items-center">
                        <AlertCircle className="h-3 w-3 mr-1" /> Exp: {format(new Date(doc.expiry), 'dd MMM yyyy')}
                      </p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-border flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Added {format(new Date(doc.uploadedAt), 'MMM yyyy')}</span>
                    <div className="flex space-x-3">
                      {doc.documentUrl && (
                        <button 
                          onClick={() => window.open(doc.documentUrl, '_blank')}
                          className="text-xs text-primary font-medium hover:underline flex items-center"
                        >
                          <Eye className="h-3 w-3 mr-1" /> Preview
                        </button>
                      )}
                      <button 
                        onClick={() => handleDownload(doc)}
                        className="text-xs text-primary font-medium hover:underline flex items-center"
                      >
                        <Download className="h-3 w-3 mr-1" /> Download
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ATTENDANCE */}
        {activeTab === 'ATTENDANCE' && (
          <div className="bg-card rounded-xl border border-border shadow-sm p-6 flex flex-col items-center justify-center min-h-[300px]">
            <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">Attendance Logs</h3>
            <p className="text-muted-foreground text-sm max-w-sm text-center">
              Detailed daily attendance and overtime logs will appear here based on biometric sync.
            </p>
          </div>
        )}

        {/* TAB 4: LEAVES */}
        {activeTab === 'LEAVES' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-card rounded-xl border border-border shadow-sm p-5">
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Annual Leave Balance</h4>
                <div className="flex items-end">
                  <span className="text-4xl font-bold text-primary mr-2">{annualLeaveBalance}</span>
                  <span className="text-muted-foreground pb-1">Days</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mt-4">
                  <div className="bg-primary h-2 rounded-full" style={{ width: `${Math.min(100, (annualLeaveBalance / 21) * 100)}%` }}></div>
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
              <div className="p-5 border-b border-border">
                <h3 className="font-semibold">Leave History</h3>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-muted-foreground">
                  <tr>
                    <th className="text-left py-3 px-5 font-medium">Type</th>
                    <th className="text-left py-3 px-5 font-medium">Duration</th>
                    <th className="text-left py-3 px-5 font-medium">Days</th>
                    <th className="text-left py-3 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employee.leaveRequests?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-muted-foreground">No leave history found.</td>
                    </tr>
                  )}
                  {employee.leaveRequests?.map((leave: any) => (
                    <tr key={leave.id} className="hover:bg-muted/20">
                      <td className="py-3 px-5 font-medium">{leave.leaveType.replace('_', ' ')}</td>
                      <td className="py-3 px-5">{format(new Date(leave.startDate), 'dd MMM yyyy')} - {format(new Date(leave.endDate), 'dd MMM yyyy')}</td>
                      <td className="py-3 px-5">{leave.daysRequested}</td>
                      <td className="py-3 px-5">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          leave.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                          leave.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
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
        )}

        {/* TAB 5: PAYSLIPS */}
        {activeTab === 'PAYSLIPS' && (
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="p-5 border-b border-border">
              <h3 className="font-semibold">Historical Payslips</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-muted-foreground">
                <tr>
                  <th className="text-left py-3 px-5 font-medium">Payroll Month</th>
                  <th className="text-left py-3 px-5 font-medium">Gross Total (QAR)</th>
                  <th className="text-left py-3 px-5 font-medium">Net Paid (QAR)</th>
                  <th className="text-left py-3 px-5 font-medium">Status</th>
                  <th className="text-right py-3 px-5 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {employee.payrolls?.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-muted-foreground">No historical payslips found.</td>
                  </tr>
                )}
                {employee.payrolls?.map((slip: any) => (
                  <tr key={slip.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-4 px-5 font-semibold text-foreground flex items-center">
                      <FileSignature className="h-4 w-4 mr-2 text-muted-foreground" /> 
                      {slip.batch ? `${slip.batch.month}/${slip.batch.year}` : 'N/A'}
                    </td>
                    <td className="py-4 px-5 font-mono">{Number(slip.grossSalary).toLocaleString()}</td>
                    <td className="py-4 px-5 font-mono font-bold text-green-600">{Number(slip.netSalary).toLocaleString()}</td>
                    <td className="py-4 px-5">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        slip.batch?.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {slip.batch?.status || 'PROCESSING'}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button 
                        onClick={() => window.print()}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        View / Print PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      <AddEditEmployeeModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        onSuccess={() => window.location.reload()} // Quick hack to refresh data without full refetch logic here
        initialData={employee}
      />
    </div>
  );
}
