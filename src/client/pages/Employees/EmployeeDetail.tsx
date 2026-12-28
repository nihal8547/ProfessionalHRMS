import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Download, Eye, FileText, Pencil, Printer, Upload, X } from 'lucide-react';
import { format, differenceInDays, differenceInMonths } from 'date-fns';
import api from '@/lib/api';
import {
  Avatar, BarList, Button, Chip, Choices, Dialog, EmptyState, KeyValues, LoadingState, Note, Panel, Progress, Status, plain
} from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';
import PayslipModal from '@/components/payroll/PayslipModal';
import { SetLeaveBalanceModal } from '../Leaves/SetLeaveBalanceModal';

const TABS = [
  { value: 'OVERVIEW', label: 'Overview' },
  { value: 'DOCUMENTS', label: 'Papers' },
  { value: 'ATTENDANCE', label: 'Time' },
  { value: 'LEAVES', label: 'Leave' },
  { value: 'PAYSLIPS', label: 'Pay' },
  { value: 'PERFORMANCE', label: 'Reviews and items' },
  { value: 'LOANS', label: 'Loans' },
];

const day = (value?: string | null) => (value ? format(new Date(value), 'd MMM yyyy') : '-');
const time = (value?: string | null) => (value ? format(new Date(value), 'HH:mm') : '-');
const qar = (value: unknown) => `${Number(value || 0).toLocaleString()} QAR`;
const textLink = 'inline-flex min-h-[2.5rem] items-center text-sm font-medium text-primary hover:underline';
const th = 'whitespace-nowrap px-3 pb-2.5 text-left text-xs font-medium text-muted-foreground first:pl-0';
const td = 'px-3 py-3 first:pl-0';

function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[460px] text-sm">
        <thead><tr className="border-b border-border">{head.map((x) => <th key={x} className={th}>{x}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {empty ? <tr><td colSpan={head.length} className="py-8 text-center text-muted-foreground">{empty}</td></tr> : children}
        </tbody>
      </table>
    </div>
  );
}

export default function EmployeeDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DOCUMENTS' | 'ATTENDANCE' | 'LEAVES' | 'PAYSLIPS' | 'PERFORMANCE' | 'LOANS'>('OVERVIEW');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLeaveBalanceModalOpen, setIsLeaveBalanceModalOpen] = useState(false);
  const [selectedSlipForPayslip, setSelectedSlipForPayslip] = useState<any>(null);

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

  if (isLoading || !employee) return <LoadingState text="Opening the record…" />;

  const hasQidPaper = employee.documents.some((d: any) => d.docType === 'QID');
  const qidDaysLeft = differenceInDays(new Date(employee.qidExpiry), new Date());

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

  const fullName = `${employee.firstName} ${employee.lastName}`;
  const gross = Number(employee.basicSalary || 0) + Number(employee.housingAllowance || 0) + Number(employee.transportAllowance || 0) + Number(employee.otherAllowances || employee.otherAllowance || 0);
  const monthsHere = Math.max(0, differenceInMonths(new Date(), new Date(employee.joinDate || new Date())));
  const service = [
    Math.floor(monthsHere / 12) ? `${Math.floor(monthsHere / 12)} years` : '',
    monthsHere % 12 ? `${monthsHere % 12} months` : '',
  ].filter(Boolean).join(' and ') || 'less than a month';

  const attendanceTable = (rows: number) => (
    <Table head={['Day', 'In', 'Out', 'Overtime']} empty={employee.attendances?.length ? undefined : 'No punches yet.'}>
      {employee.attendances?.slice(0, rows).map((record: any) => (
        <tr key={record.id}>
          <td className={td}>{format(new Date(record.date), 'EEE d MMM')}</td>
          <td className={td}>{time(record.checkIn)}</td>
          <td className={td}>{time(record.checkOut)}</td>
          <td className={td}>{Number(record.overtimeHours) > 0 ? `${Number(record.overtimeHours)} h` : 'None'}</td>
        </tr>
      ))}
    </Table>
  );

  const leavePanel = (
    <Panel title="Leave" actions={<Button size="sm" variant="outline" onClick={() => setIsLeaveBalanceModalOpen(true)}>Change balance</Button>}>
      <div className="text-3xl font-medium">{annualLeaveBalance} days left</div>
      <Progress className="my-3" label="Leave left" value={(annualLeaveBalance / Math.max(totalEntitledLeaves, 1)) * 100} />
      <p className="text-sm text-muted-foreground">
        {annualLeaveUsed} of {totalEntitledLeaves} days used. {sickLeaveUsed} sick days this year.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {isManualLeave ? `Balance set by hand to ${Number(employee.customLeaveBalance)} days.` : `Grows by itself, ${annualEntitlementRate} days a year.`}
        {employee.leaveBalanceRemarks ? ` ${employee.leaveBalanceRemarks}` : ''}
      </p>
    </Panel>
  );

  const papersPanel = (
    <Panel
      title="Papers"
      actions={<Button size="sm" variant="outline" onClick={() => setIsEditModalOpen(true)}><Upload className="h-4 w-4" /> Add a paper</Button>}
    >
      {employee.documents.length === 0 ? (
        <EmptyState title="No papers yet">Add the Qatar ID and passport from “Edit details”.</EmptyState>
      ) : (
        <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr))]">
          {employee.documents.map((doc: any) => {
            const isImage = doc.hasFile && (doc.documentUrl?.startsWith('data:image/') || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(doc.documentUrl));
            const left = doc.expiry ? differenceInDays(new Date(doc.expiry), new Date()) : null;
            return (
              <div key={doc.id} className="min-w-0">
                <button
                  type="button"
                  disabled={!doc.hasFile}
                  onClick={() => handlePreview(doc)}
                  aria-label={`Open ${doc.name}`}
                  className="flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-background text-primary"
                >
                  {isImage ? <img src={doc.documentUrl} alt="" className="h-full w-full object-cover" /> : <FileText className="h-8 w-8" strokeWidth={1.6} />}
                </button>
                <div className="mt-2.5 truncate text-sm font-medium">{doc.name}</div>
                <div className="text-xs text-muted-foreground">{doc.expiry ? `Until ${day(doc.expiry)}` : `Added ${day(doc.uploadedAt)}`}</div>
                <div className="mt-1.5 flex items-center justify-between">
                  {!doc.hasFile ? <Chip tone="bad">File missing</Chip>
                    : left === null ? <Chip>Attached</Chip>
                    : left < 0 ? <Chip tone="bad">Run out</Chip>
                    : left <= 30 ? <Chip tone="wait">{left} days left</Chip>
                    : <Chip tone="ok">Valid</Chip>}
                  {doc.hasFile && (
                    <span className="flex">
                      <button type="button" onClick={() => handlePreview(doc)} aria-label={`Look at ${doc.name}`} title="Look at it" className="flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-muted"><Eye className="h-[1.125rem] w-[1.125rem]" /></button>
                      <button type="button" onClick={() => handleDownload(doc)} aria-label={`Download ${doc.name}`} title="Download" className="flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-muted"><Download className="h-[1.125rem] w-[1.125rem]" /></button>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );

  return (
    <div className="space-y-6">
      <div>
        <Link to="/employees" className={textLink}>← Everyone</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_420px] items-center gap-5">
            <Avatar name={fullName} src={employee.profileImageUrl} size={84} />
            <div className="min-w-0">
              <h1 className="text-[1.625rem] font-medium leading-tight sm:text-4xl">{fullName}</h1>
              <p className="mt-1.5 text-base text-muted-foreground">
                {employee.designation} in {employee.department}, {employee.empCode}. With you for {service}.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/letters" className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-primary hover:bg-muted"><FileText className="h-[1.125rem] w-[1.125rem]" /> Write a letter</Link>
            <Button onClick={() => setIsEditModalOpen(true)}><Pencil className="h-[1.125rem] w-[1.125rem]" /> Edit details</Button>
          </div>
        </div>
      </div>

      {hasQidPaper && (employee.liveStatus.isQidExpired || employee.liveStatus.isQidExpiring) && (
        <Note tone={qidDaysLeft < 15 ? 'bad' : 'wait'} icon={<AlertCircle className="h-5 w-5" />}>
          The Qatar ID {employee.liveStatus.isQidExpired ? 'ran out' : 'runs out'} on {day(employee.qidExpiry)}.
        </Note>
      )}

      <Choices label="Parts of the record" options={TABS} value={activeTab} onChange={(value) => setActiveTab(value as typeof activeTab)} />

      {activeTab === 'OVERVIEW' && (
        <>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <Panel title="Monthly pay" actions={<button type="button" onClick={() => setActiveTab('PAYSLIPS')} className={textLink}>Past payslips</button>}>
                <p className="mb-4 text-3xl font-medium">{gross.toLocaleString()} <span className="text-base font-normal text-muted-foreground">QAR a month</span></p>
                <BarList
                  format={(n) => `${n.toLocaleString()} QAR`}
                  items={[
                    { label: 'Basic', value: Number(employee.basicSalary || 0) },
                    { label: 'Housing', value: Number(employee.housingAllowance || 0) },
                    { label: 'Transport', value: Number(employee.transportAllowance || 0) },
                    { label: 'Other', value: Number(employee.otherAllowances || employee.otherAllowance || 0) },
                  ]}
                />
                <KeyValues
                  className="mt-4"
                  items={[
                    ['Bank', employee.bankName || 'Not added'],
                    ['Bank short code', employee.bankIban ? employee.bankIban.substring(4, 8) : '-'],
                    ['IBAN', employee.bankIban || <Chip tone="bad">Missing, cannot be paid by WPS</Chip>],
                  ]}
                />
              </Panel>
              <Panel title="Last days" actions={<button type="button" onClick={() => setActiveTab('ATTENDANCE')} className={textLink}>All days</button>}>
                {attendanceTable(4)}
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              {leavePanel}
              <Panel title="Personal">
                <KeyValues
                  items={[
                    ['Right now', employee.liveStatus.label],
                    ['Staff number', (
                      <button
                        type="button"
                        title="Change the staff number"
                        className="inline-flex items-center gap-1.5 text-primary hover:underline"
                        onClick={() => {
                          setNewEmpCode(employee.empCode);
                          setEmpCodeError('');
                          setEmpCodeSuccess(false);
                          setIsEmpIdModalOpen(true);
                        }}
                      >
                        {employee.empCode} <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )],
                    ['Qatar ID', employee.qid],
                    ['Passport', employee.passportNo || employee.passportNumber],
                    ['Nationality', employee.nationality || '-'],
                    ['Phone', employee.phone],
                    ['Email', employee.email],
                    ['Works', employee.employeeCategory || '-'],
                    ['Joined', day(employee.joinDate)],
                  ]}
                />
              </Panel>
            </div>
          </div>
          {papersPanel}
        </>
      )}

      {activeTab === 'DOCUMENTS' && papersPanel}

      {activeTab === 'ATTENDANCE' && (
        <Panel title="Last days" actions={<Link to="/attendance" className={textLink}>Open attendance</Link>}>{attendanceTable(10)}</Panel>
      )}

      {activeTab === 'LEAVES' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="space-y-6">
            {leavePanel}
            <Panel title="Sick leave pay">
              <KeyValues
                items={[
                  ['Full pay, first 14 days', `${Math.min(sickLeaveUsed, 14)} of 14 used`],
                  ['Half pay, next 28 days', `${Math.max(0, Math.min(sickLeaveUsed - 14, 28))} of 28 used`],
                ]}
              />
            </Panel>
          </div>
          <Panel title="Past leave" actions={<Link to="/leaves" className={textLink}>Open leave</Link>}>
            <Table head={['Kind', 'Dates', 'Days', 'Answer']} empty={employee.leaveRequests?.length ? undefined : 'No leave taken yet.'}>
              {employee.leaveRequests?.map((leave: any) => (
                <tr key={leave.id}>
                  <td className={`${td} font-medium`}>{plain(leave.leaveType)}</td>
                  <td className={td}>{day(leave.startDate)} to {day(leave.endDate)}</td>
                  <td className={td}>{Number(leave.daysRequested)}</td>
                  <td className={td}><Status value={leave.status} /></td>
                </tr>
              ))}
            </Table>
          </Panel>
        </div>
      )}

      {activeTab === 'PAYSLIPS' && (
        <Panel title="Payslips">
          <Table head={['Month', 'Before cuts', 'Paid', 'Status', '']} empty={employee.payrolls?.length ? undefined : 'No payslips yet.'}>
            {employee.payrolls?.map((slip: any) => (
              <tr key={slip.id}>
                <td className={`${td} font-medium`}>{slip.batch ? format(new Date(slip.batch.year, slip.batch.month - 1), 'MMMM yyyy') : '-'}</td>
                <td className={td}>{qar(slip.grossSalary ?? Number(slip.basicSalary || 0) + Number(slip.housingAllowance || 0) + Number(slip.transportAllowance || 0) + Number(slip.otherAllowances || 0) + Number(slip.extraHoursPay || 0))}</td>
                <td className={`${td} font-medium`}>{qar(slip.netSalary)}</td>
                <td className={td}><Status value={slip.batch?.status || 'CALCULATING'} /></td>
                <td className={`${td} text-right`}>
                  <Button
                    size="sm"
                    variant="outline"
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
                  >
                    <Printer className="h-4 w-4" /> Payslip
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}

      {activeTab === 'PERFORMANCE' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel title="Reviews" actions={<Link to="/performance/appraisals" className={textLink}>All reviews</Link>}>
            {!employee.performanceAppraisals?.length ? <p className="text-sm text-muted-foreground">No reviews yet.</p> : (
              <ul className="divide-y divide-border">
                {employee.performanceAppraisals.map((app: any) => (
                  <li key={app.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span>
                      <span className="block font-medium">{app.reviewPeriod}</span>
                      <span className="block text-xs text-muted-foreground">{app.comments || 'No comment'}</span>
                    </span>
                    {app.rating ? <span className="shrink-0 font-medium">{Number(app.rating)} out of 5</span> : <Status value={app.status} />}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Company items">
            {!employee.assets?.length ? <p className="text-sm text-muted-foreground">Nothing given to this person.</p> : (
              <ul className="divide-y divide-border">
                {employee.assets.map((asset: any) => (
                  <li key={asset.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span><span className="font-medium">{asset.assetName}</span> <span className="text-muted-foreground">{asset.assetTag}</span></span>
                    <Status value={asset.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      {activeTab === 'LOANS' && (
        <Panel title="Loans and advances" actions={<Link to="/loans" className={textLink}>Open loans</Link>}>
          <Table head={['Kind', 'Amount', 'Still to pay', 'Status']} empty={employee.loans?.length ? undefined : 'No loans.'}>
            {employee.loans?.map((loan: any) => (
              <tr key={loan.id}>
                <td className={`${td} font-medium`}>{loan.type}</td>
                <td className={td}>{qar(loan.totalAmount)}</td>
                <td className={td}>{qar(loan.remainingAmount)}</td>
                <td className={td}><Status value={loan.status} /></td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}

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

      {isEmpIdModalOpen && (
        <Dialog onClose={() => setIsEmpIdModalOpen(false)} title="Change the staff number" description={`For ${fullName}.`}>
          <form onSubmit={handleUpdateEmpCode} className="space-y-4">
            {empCodeError && <Note tone="bad">{empCodeError}</Note>}
            {empCodeSuccess && <Note tone="ok">The staff number is changed.</Note>}
            <label className="block text-sm font-medium">
              Staff number
              <input
                type="text"
                value={newEmpCode}
                onChange={(e) => setNewEmpCode(e.target.value)}
                placeholder="EMP-10025"
                className="mt-1.5 h-12 w-full rounded-lg border px-3.5 text-sm font-normal"
                autoFocus
              />
            </label>
            <div className="flex justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={() => setIsEmpIdModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isUpdatingEmpCode || empCodeSuccess}>{isUpdatingEmpCode ? 'Saving…' : 'Save'}</Button>
            </div>
          </form>
        </Dialog>
      )}
      {/* In-App Document Preview Modal (Prevents top-frame data URL navigation restrictions) */}
      {previewDoc && (
        <div 
          className="fixed inset-0 z-50 bg-sidebar/60 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setPreviewDoc(null)}
        >
          <div 
            className="bg-card rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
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
            <div className="p-3 sm:p-6 overflow-auto flex items-center justify-center bg-slate-950/20 min-h-[18.75rem] max-h-[75vh]">
              {previewDoc.documentUrl.startsWith('data:image/') || /\.(png|jpe?g|webp|gif)$/i.test(previewDoc.documentUrl) ? (
                <img 
                  src={previewDoc.documentUrl} 
                  alt={previewDoc.name} 
                  className="max-h-[70vh] max-w-full object-contain rounded-2xl shadow-lg bg-card" 
                />
              ) : previewDoc.documentUrl.startsWith('data:application/pdf') || /\.pdf$/i.test(previewDoc.documentUrl) ? (
                <iframe 
                  src={previewDoc.documentUrl} 
                  title={previewDoc.name} 
                  className="w-full h-[70vh] rounded-2xl bg-card"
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
