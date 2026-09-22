import React from 'react';
import { X, Printer } from 'lucide-react';

interface PayslipProps {
  isOpen: boolean;
  onClose: () => void;
  record: any; // The payroll record for a specific employee
  company: any; // Company details for header
}

export default function PayslipModal({ isOpen, onClose, record, company }: PayslipProps) {
  if (!isOpen || !record) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm print:bg-white print:fixed print:inset-0 print:p-0">
      <div className="bg-card w-full max-w-3xl rounded-xl border border-border shadow-lg flex flex-col max-h-[90vh] print:border-none print:shadow-none print:w-full print:max-w-none print:max-h-none print:h-screen">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border print:hidden">
          <h2 className="text-xl font-semibold">Salary Voucher / قسيمة الراتب</h2>
          <div className="flex space-x-2">
            <button onClick={handlePrint} className="p-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 flex items-center">
              <Printer className="h-4 w-4 mr-2" /> Print
            </button>
            <button onClick={onClose} className="p-2 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-8 overflow-y-auto print:overflow-visible print:p-12 text-black bg-white flex-1" id="payslip-content">
          {/* Company Header */}
          <div className="text-center border-b-2 border-gray-800 pb-4 mb-6">
            <h1 className="text-2xl font-bold uppercase">{company?.nameEn || 'Company Name'}</h1>
            <p className="text-sm">{company?.address || 'Doha, Qatar'} | CR: {company?.crNumber || 'N/A'}</p>
            <h2 className="text-xl font-semibold mt-4">Payslip / قسيمة الراتب</h2>
            <p className="text-sm font-medium">For the month of: {record.salaryMonth}</p>
          </div>

          {/* Employee Details */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-8 text-sm">
            <div>
              <span className="font-semibold text-gray-600">Employee Name:</span> {record.employee?.firstName} {record.employee?.lastName}
            </div>
            <div>
              <span className="font-semibold text-gray-600">Employee Code:</span> {record.employee?.empCode}
            </div>
            <div>
              <span className="font-semibold text-gray-600">Qatar ID:</span> {record.employee?.qidNumber}
            </div>
            <div>
              <span className="font-semibold text-gray-600">Department:</span> {record.employee?.department || 'N/A'}
            </div>
            <div>
              <span className="font-semibold text-gray-600">Bank Name:</span> {record.employee?.bankName || 'N/A'}
            </div>
            <div>
              <span className="font-semibold text-gray-600">IBAN:</span> {record.employee?.bankIban || 'N/A'}
            </div>
          </div>

          {/* Salary Breakdown Table */}
          <table className="w-full text-sm border-collapse border border-gray-300 mb-8">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 p-2 text-left w-1/2">Earnings (QAR) / الإيرادات</th>
                <th className="border border-gray-300 p-2 text-left w-1/2">Deductions (QAR) / الاستقطاعات</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-0 align-top">
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Basic Salary / الراتب الأساسي</span>
                    <span className="font-medium">{Number(record.basicSalary).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Housing / السكن</span>
                    <span className="font-medium">{Number(record.housingAllowance).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Transport / المواصلات</span>
                    <span className="font-medium">{Number(record.transportAllowance).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Other Allowances / بدلات أخرى</span>
                    <span className="font-medium">{Number(record.otherAllowances).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2">
                    <span>Overtime Pay / العمل الإضافي</span>
                    <span className="font-medium">{Number(record.extraHoursPay).toFixed(2)}</span>
                  </div>
                </td>
                <td className="border border-gray-300 p-0 align-top">
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Absence / الغياب</span>
                    <span className="font-medium">{Number(record.absenceDeduction).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-gray-200">
                    <span>Sick Leave / إجازة مرضية</span>
                    <span className="font-medium">{Number(record.sickLeaveDeduction).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2">
                    <span>Unpaid Leave / إجازة غير مدفوعة</span>
                    <span className="font-medium">{Number(record.otherDeductions).toFixed(2)}</span>
                  </div>
                </td>
              </tr>
              <tr className="bg-gray-50 font-bold">
                <td className="border border-gray-300 p-2">
                  <div className="flex justify-between">
                    <span>Total Earnings</span>
                    <span>{Number(Number(record.basicSalary) + Number(record.housingAllowance) + Number(record.transportAllowance) + Number(record.otherAllowances) + Number(record.extraHoursPay)).toFixed(2)}</span>
                  </div>
                </td>
                <td className="border border-gray-300 p-2">
                  <div className="flex justify-between">
                    <span>Total Deductions</span>
                    <span>{Number(Number(record.sickLeaveDeduction) + Number(record.absenceDeduction) + Number(record.otherDeductions)).toFixed(2)}</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Net Pay */}
          <div className="flex justify-between items-center bg-gray-100 p-4 rounded border border-gray-300 mb-12">
            <span className="text-lg font-bold">Net Salary / صافي الراتب</span>
            <span className="text-2xl font-bold">QAR {Number(record.netSalary).toFixed(2)}</span>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-16 pt-8 text-center text-sm border-t border-gray-300">
            <div>
              <div className="border-b border-gray-400 w-48 mx-auto mb-2"></div>
              <p>Employer Signature / توقيع صاحب العمل</p>
            </div>
            <div>
              <div className="border-b border-gray-400 w-48 mx-auto mb-2"></div>
              <p>Employee Signature / توقيع الموظف</p>
            </div>
          </div>
          
          <div className="text-center text-xs text-gray-500 mt-8 print:block hidden">
            Generated by HRMS System on {new Date().toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
}
