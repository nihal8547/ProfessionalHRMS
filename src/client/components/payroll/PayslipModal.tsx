import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button, IconAction } from '@/components/ui';
import { PaperFoot, PaperHead, SignatureLine } from '@/components/PaperHead';

interface PayslipProps {
  isOpen: boolean;
  onClose: () => void;
  record: any; // The payroll record for a specific employee
  company?: any; // Company details for header (optional fallback)
}

export default function PayslipModal({ isOpen, onClose, record, company }: PayslipProps) {
  const { data: serverSettings } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      try {
        const res = await api.get('/company/settings');
        return res.data?.data;
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
    enabled: isOpen
  });

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('print-payslip-active');
    } else {
      document.body.classList.remove('print-payslip-active');
    }
    return () => {
      document.body.classList.remove('print-payslip-active');
    };
  }, [isOpen]);

  if (!isOpen || !record) return null;

  const activeCompany = serverSettings || company || {};

  const handlePrint = () => {
    window.print();
  };

  // Resolve employee info from various record formats
  const emp = record.employee || {
    firstName: record.employeeName?.split(' ')[0] || 'Employee',
    lastName: record.employeeName?.split(' ').slice(1).join(' ') || '',
    empCode: record.empCode || record.employeeCode || 'N/A',
    qidNumber: record.qidNumber || record.qid || 'N/A',
    department: record.department || 'General',
    bankName: record.bankName || 'N/A',
    bankIban: record.bankIban || record.iban || 'N/A'
  };

  // Resolve month
  const monthLabel = record.salaryMonth 
    || (record.batch ? `${new Date(record.batch.year, record.batch.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}` : '')
    || (record.payroll ? `${new Date(record.payroll.year, record.payroll.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}` : '')
    || `${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`;

  const basic = Number(record.basicSalary || 0);
  const housing = Number(record.housingAllowance || 0);
  const transport = Number(record.transportAllowance || 0);
  const otherAllow = Number(record.otherAllowances || record.allowances || 0);
  const extraHours = Number(record.extraHoursPay || record.overtimePay || 0);

  const absence = Number(record.absenceDeduction || 0);
  const sick = Number(record.sickLeaveDeduction || 0);
  const otherDeduct = Number(record.otherDeductions || record.deductions || 0);

  const totalEarnings = basic + housing + transport + otherAllow + extraHours;
  const totalDeductions = absence + sick + otherDeduct;
  const netPay = record.netSalary !== undefined ? Number(record.netSalary) : (totalEarnings - totalDeductions);

  const earned: [string, string, number][] = [
    ['Basic salary', 'الراتب الأساسي', basic],
    ['Housing', 'بدل السكن', housing],
    ['Transport', 'بدل المواصلات', transport],
    ['Other allowances', 'بدلات أخرى', otherAllow],
    ['Overtime', 'ساعات إضافية', extraHours],
  ];
  const takenOff: [string, string, number][] = [
    ['Absence', 'غياب', absence],
    ['Sick leave', 'خصم مرضي', sick],
    ['Loans and other', 'استقطاعات أخرى', otherDeduct],
  ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-sidebar/60 sm:items-center sm:p-4 print:static print:z-auto print:m-0 print:bg-white print:p-0 print-modal-active">
      <div role="dialog" aria-modal="true" aria-label={`Payslip for ${emp.firstName} ${emp.lastName}`} className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-card shadow-2xl sm:rounded-2xl print:m-0 print:h-auto print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 print:hidden">
          <div>
            <h2 className="text-xl font-medium text-foreground">Payslip for {emp.firstName} {emp.lastName}</h2>
            <p className="text-sm text-muted-foreground">This is how it prints, in English and Arabic.</p>
          </div>
          <div className="flex items-center gap-1">
            <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" />Print or save PDF</Button>
            <IconAction label="Close" onClick={onClose}><X /></IconAction>
          </div>
        </div>

        <div id="payslip-content" className="print-document-sheet flex-1 overflow-auto bg-white p-5 text-sm text-[#12282B] sm:p-8 print:overflow-visible print:p-0">
          <PaperHead company={activeCompany} />

          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-lg font-medium">Payslip, {monthLabel}</div>
            <div dir="rtl" className="text-base">قسيمة الراتب</div>
          </div>

          <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl bg-[#EEF3F1] p-4 sm:grid-cols-3 print:grid-cols-3">
            {[
              ['Name', 'الاسم', `${emp.firstName} ${emp.lastName}`],
              ['Code', 'الرقم الوظيفي', emp.empCode],
              ['Department', 'القسم', emp.department || 'N/A'],
              ['Qatar ID', 'الرقم الشخصي', emp.qidNumber || 'N/A'],
              ['Bank', 'البنك', emp.bankName || 'N/A'],
              ['IBAN', 'الحساب البنكي', emp.bankIban || 'N/A'],
            ].map(([en, ar, value]) => (
              <div key={en} className="min-w-0">
                <dt className="text-xs text-gray-600">{en} / <span dir="rtl">{ar}</span></dt>
                <dd className="break-words font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mb-6 grid gap-8 sm:grid-cols-2 print:grid-cols-2">
            <PayLines title="Earned" titleAr="الإيرادات" lines={earned} total={totalEarnings} />
            <PayLines title="Taken off" titleAr="الاستقطاعات" lines={takenOff} total={totalDeductions} />
          </div>

          <div className="mb-10 flex items-center justify-between gap-4 rounded-xl bg-[#0B3B3F] px-5 py-4 text-white">
            <div>
              <div>{emp.firstName} gets</div>
              <div dir="rtl" className="text-left text-xs">صافي الراتب المستحق</div>
            </div>
            <div className="text-2xl font-medium tabular-nums">{netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} QAR</div>
          </div>

          <PaperFoot company={activeCompany}>
            <div className="mt-16 grid grid-cols-2 gap-8">
              <SignatureLine en="Employer signature" ar="توقيع صاحب العمل" note={activeCompany.companyNameEn} />
              <SignatureLine en="Employee signature" ar="توقيع الموظف" note="I received my full salary." />
            </div>
          </PaperFoot>

          <div className="mt-6 hidden text-center text-xs text-gray-500 print:block">
            Under Qatar Labour Law No. 14 of 2004. Printed on {new Date().toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

function PayLines({ title, titleAr, lines, total }: { title: string; titleAr: string; lines: [string, string, number][]; total: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between font-medium"><span>{title}</span><span dir="rtl">{titleAr}</span></div>
      {lines.map(([en, ar, amount]) => (
        <div key={en} className="flex items-baseline justify-between gap-3 border-b border-gray-200 py-2">
          <span>{en}<span dir="rtl" className="ml-2 text-xs text-gray-600">{ar}</span></span>
          <span className="tabular-nums">{amount.toFixed(2)}</span>
        </div>
      ))}
      <div className="flex justify-between py-2 font-medium"><span>Total</span><span className="tabular-nums">{total.toFixed(2)}</span></div>
    </div>
  );
}
