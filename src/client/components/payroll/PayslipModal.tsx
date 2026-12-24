import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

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

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm print:static print:bg-white print:p-0 print:m-0 print:z-auto print-modal-active">
      <div className="bg-card w-full max-w-3xl rounded-xl border border-border shadow-2xl flex flex-col max-h-[92vh] print:border-none print:shadow-none print:w-full print:max-w-none print:max-h-none print:h-auto print:rounded-none print:m-0 print:p-0">
        
        {/* Modal Controls - Hidden when Printing */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border print:hidden bg-card">
          <h2 className="text-lg font-semibold text-foreground">Salary Voucher / قسيمة الراتب</h2>
          <div className="flex items-center space-x-2">
            <button 
              type="button"
              onClick={handlePrint} 
              className="px-3.5 py-1.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 flex items-center shadow-sm transition-colors"
            >
              <Printer className="h-4 w-4 mr-2" /> Print / Export PDF
            </button>
            <button 
              type="button"
              onClick={onClose} 
              className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Payslip Body - Exact A4 Sheet */}
        <div className="p-3 sm:p-8 overflow-y-auto overflow-x-auto print:overflow-visible print:p-0 text-black bg-white flex-1 print-document-sheet" id="payslip-content">
          
          {/* Company Header (from Company Settings) */}
          {activeCompany.documentHeader ? (
            <div className="mb-5 w-full flex justify-center border-b border-gray-200 pb-3">
              <img 
                src={activeCompany.documentHeader} 
                alt="Company Header" 
                className="w-full max-h-32 object-contain object-top" 
              />
            </div>
          ) : (
            <div className="flex justify-between items-center border-b-2 border-gray-800 pb-4 mb-5 gap-4">
              <div className="flex items-center gap-3.5">
                {activeCompany.logoUrl && (
                  <div className="h-14 w-14 rounded-xl border border-gray-200 p-1 flex items-center justify-center shrink-0 bg-white shadow-xs">
                    <img src={activeCompany.logoUrl} alt="Company Logo" className="h-full w-full object-contain" />
                  </div>
                )}
                <div className="text-left">
                  <h1 className="text-xl font-black uppercase text-blue-950 tracking-tight">
                    {activeCompany.companyNameEn || activeCompany.nameEn || 'ALFA HOLDING W.L.L.'}
                  </h1>
                  <p className="text-xs text-gray-600 mt-0.5">
                    CR No: <span className="font-semibold text-gray-900">{activeCompany.crNumber || '12345'}</span> | Est. ID: <span className="font-semibold text-gray-900">{activeCompany.computerCardNumber || activeCompany.establishmentCard || '67890'}</span>
                  </p>
                  {activeCompany.molEmployerId && (
                    <p className="text-xs text-gray-600">
                      MOL ID: <span className="font-semibold text-gray-900">{activeCompany.molEmployerId}</span>
                    </p>
                  )}
                  <p className="text-xs text-gray-500">State of Qatar</p>
                </div>
              </div>

              <div className="text-right" dir="rtl">
                <h1 className="text-xl font-black text-blue-950 font-arabic">
                  {activeCompany.companyNameAr || activeCompany.nameAr || 'شركة ألفا القابضة ذ.م.م'}
                </h1>
                <p className="text-xs text-gray-600 mt-0.5 font-arabic">
                  س.ت: <span className="font-semibold text-gray-900">{activeCompany.crNumber || '١٢٣٤٥'}</span> | قيد منشأة: <span className="font-semibold text-gray-900">{activeCompany.computerCardNumber || activeCompany.establishmentCard || '٦٧٨٩٠'}</span>
                </p>
                <p className="text-xs text-gray-500 font-arabic">دولة قطر</p>
              </div>
            </div>
          )}

          {/* Document Title & Period */}
          <div className="text-center bg-gray-50 border border-gray-200 rounded-lg py-2 px-4 mb-5">
            <h2 className="text-base font-bold uppercase tracking-wider text-gray-900">
              Salary Voucher / قسيمة الراتب
            </h2>
            <p className="text-xs font-semibold text-gray-600 mt-0.5">
              Salary Period: <span className="text-blue-950 font-bold">{monthLabel}</span>
            </p>
          </div>

          {/* Employee Information */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 mb-5 p-3.5 rounded-lg bg-gray-50/70 border border-gray-200 text-xs">
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-semibold text-gray-600">Employee Name / الاسم:</span> 
              <span className="font-bold text-gray-900">{emp.firstName} {emp.lastName}</span>
            </div>
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-semibold text-gray-600">Employee Code / الرقم الوظيفي:</span> 
              <span className="font-bold text-gray-900">{emp.empCode}</span>
            </div>
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-semibold text-gray-600">Qatar ID (QID) / الرقم الشخصي:</span> 
              <span className="font-mono font-bold text-gray-900">{emp.qidNumber}</span>
            </div>
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-semibold text-gray-600">Department / القسم:</span> 
              <span className="font-medium text-gray-900">{emp.department || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">Bank Name / اسم البنك:</span> 
              <span className="font-medium text-gray-900">{emp.bankName || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">IBAN / الحساب البنكي:</span> 
              <span className="font-mono text-gray-900">{emp.bankIban || 'N/A'}</span>
            </div>
          </div>

          {/* Salary Breakdown Table */}
          <table className="w-full text-xs border-collapse border border-gray-300 mb-5">
            <thead>
              <tr className="bg-gray-100 text-gray-900">
                <th className="border border-gray-300 p-2 text-left w-1/2 font-bold uppercase tracking-wide">
                  Earnings (QAR) / الإيرادات والبدلات
                </th>
                <th className="border border-gray-300 p-2 text-left w-1/2 font-bold uppercase tracking-wide">
                  Deductions (QAR) / الاستقطاعات والخصومات
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-0 align-top">
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Basic Salary / الراتب الأساسي</span>
                    <span className="font-mono font-medium">{basic.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Housing Allowance / بدل السكن</span>
                    <span className="font-mono font-medium">{housing.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Transport Allowance / بدل المواصلات</span>
                    <span className="font-mono font-medium">{transport.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Other Allowances / بدلات أخرى</span>
                    <span className="font-mono font-medium">{otherAllow.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2">
                    <span>Overtime Pay / ساعات إضافية</span>
                    <span className="font-mono font-medium">{extraHours.toFixed(2)}</span>
                  </div>
                </td>
                <td className="border border-gray-300 p-0 align-top">
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Absence Deduction / غياب</span>
                    <span className="font-mono font-medium text-red-600">{absence.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Sick Leave Deduction / خصم مرضي</span>
                    <span className="font-mono font-medium text-red-600">{sick.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2">
                    <span>Other Deductions / استقطاعات أخرى</span>
                    <span className="font-mono font-medium text-red-600">{otherDeduct.toFixed(2)}</span>
                  </div>
                </td>
              </tr>
              <tr className="bg-gray-100/80 font-bold">
                <td className="border border-gray-300 p-2">
                  <div className="flex justify-between">
                    <span>Total Earnings / إجمالي الاستحقاق</span>
                    <span className="font-mono text-blue-900">{totalEarnings.toFixed(2)}</span>
                  </div>
                </td>
                <td className="border border-gray-300 p-2">
                  <div className="flex justify-between">
                    <span>Total Deductions / إجمالي الاستقطاع</span>
                    <span className="font-mono text-red-700">{totalDeductions.toFixed(2)}</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Net Salary Payable */}
          <div className="flex justify-between items-center bg-gray-900 text-white px-4 py-2.5 rounded-lg mb-6">
            <div>
              <span className="text-xs font-bold tracking-wide uppercase">Net Payable Salary / صافي الراتب المستحق</span>
              <p className="text-[10px] text-gray-300">Credited to employee bank account / مسير لحساب الموظف</p>
            </div>
            <span className="text-lg font-mono font-black tracking-tight">
              QAR {netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* Document Footer / Signatures (from Company Settings) */}
          {activeCompany.documentFooter ? (
            <div className="mt-6 w-full flex justify-center">
              <img 
                src={activeCompany.documentFooter} 
                alt="Company Footer" 
                className="w-full max-h-32 object-contain object-bottom" 
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-8 mt-8 pt-4 text-center text-xs border-t border-gray-300">
              <div>
                <div className="border-b border-gray-400 w-44 mx-auto mb-2"></div>
                <p className="font-semibold text-gray-800">Employer Signature / توقيع صاحب العمل</p>
                <p className="text-[10px] text-gray-500 mt-0.5">{activeCompany.companyNameEn || 'Authorized Signatory'}</p>
              </div>
              <div>
                <div className="border-b border-gray-400 w-44 mx-auto mb-2"></div>
                <p className="font-semibold text-gray-800">Employee Signature / توقيع الموظف</p>
                <p className="text-[10px] text-gray-500 mt-0.5">I acknowledge receipt of full salary dues without reservation</p>
              </div>
            </div>
          )}

          {/* Compliance Stamp */}
          <div className="text-center text-[10px] text-gray-400 mt-6 print:block hidden">
            Official Payslip generated via HRMS Platform &bull; Compliant with Qatar Labor Law No. 14 of 2004 &bull; Printed on {new Date().toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
