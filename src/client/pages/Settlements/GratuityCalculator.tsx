import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calculator, Download, Calendar, User, Search, FileSignature } from 'lucide-react';
import { differenceInDays, differenceInYears, differenceInMonths } from 'date-fns';
import api from '@/lib/api';

export default function GratuityCalculator() {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  
  // Manual Overrides or Auto-fill
  const [joiningDate, setJoiningDate] = useState('');
  const [lastWorkingDate, setLastWorkingDate] = useState('');
  const [basicSalary, setBasicSalary] = useState<number>(0);
  
  // Additional Settlement Fields
  const [unutilizedLeaveDays, setUnutilizedLeaveDays] = useState<number>(0);
  const [noticePeriodPay, setNoticePeriodPay] = useState<number>(0);
  const [pendingDeductions, setPendingDeductions] = useState<number>(0);

  const { data: employees } = useQuery({
    queryKey: ['employees', 'active'],
    queryFn: async () => {
      const res = await api.get('/employees');
      return res.data.data;
    }
  });

  const { data: settings } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      try {
        const res = await api.get('/company/settings');
        return res.data.data;
      } catch {
        return null;
      }
    }
  });

  const handleEmployeeSelect = (id: string) => {
    setSelectedEmployeeId(id);
    const emp = employees?.find((e: any) => e.id === id);
    if (emp) {
      setJoiningDate(new Date(emp.joinDate).toISOString().slice(0, 10));
      setBasicSalary(Number(emp.basicSalary));
      setLastWorkingDate(new Date().toISOString().slice(0, 10));
      setUnutilizedLeaveDays(0);
      setNoticePeriodPay(0);
      setPendingDeductions(0); // In reality, fetch from /loans
    }
  };

  const settlement = useMemo(() => {
    if (!joiningDate || !lastWorkingDate || !basicSalary) return null;
    
    const start = new Date(joiningDate);
    const end = new Date(lastWorkingDate);
    if (end <= start) return null;

    const totalDays = differenceInDays(end, start);
    
    const years = differenceInYears(end, start);
    const months = differenceInMonths(end, start) % 12;
    const remainingDays = totalDays - Math.floor(years * 365.25) - Math.floor(months * 30.44);

    const dailyBasicWage = basicSalary / 30;

    // Gratuity Eligibility: Minimum 1 year (365 days)
    let gratuityAmount = 0;
    if (totalDays >= 365) {
      // 21 days basic wage per year, prorated to exact days
      gratuityAmount = (totalDays / 365.25) * 21 * dailyBasicWage;
    }

    const leaveEncashment = unutilizedLeaveDays * dailyBasicWage;
    
    const netSettlement = gratuityAmount + leaveEncashment + Number(noticePeriodPay) - Number(pendingDeductions);

    return {
      totalDays,
      durationText: `${years} Years, ${months} Months, ${remainingDays > 0 ? remainingDays : 0} Days`,
      isEligible: totalDays >= 365,
      dailyBasicWage,
      gratuityAmount,
      leaveEncashment,
      noticePeriodPay: Number(noticePeriodPay),
      pendingDeductions: Number(pendingDeductions),
      netSettlement
    };
  }, [joiningDate, lastWorkingDate, basicSalary, unutilizedLeaveDays, noticePeriodPay, pendingDeductions]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-24 print:m-0 print:p-0 print:pb-0">
      <div className="flex justify-between items-end print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Calculator className="h-6 w-6 mr-2 text-primary" />
            End of Service (EOSB) Calculator
          </h1>
          <p className="text-sm text-muted-foreground">Calculate final settlement and gratuity under Qatar Labor Law (Art 54).</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Input Form */}
        <div className="lg:col-span-5 space-y-6 print:hidden">
          <div className="bg-card p-6 rounded-xl border border-border shadow-sm space-y-5">
            <div>
              <label className="text-sm font-medium mb-1.5 flex items-center">
                <User className="h-4 w-4 mr-1.5 text-muted-foreground" /> Select Employee
              </label>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
                <select 
                  className="w-full pl-9 pr-3 py-2 border border-input rounded-md focus:ring-primary/50 text-sm"
                  value={selectedEmployeeId}
                  onChange={(e) => handleEmployeeSelect(e.target.value)}
                >
                  <option value="">-- Manual Calculation --</option>
                  {employees?.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empCode})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 flex items-center">
                  <Calendar className="h-4 w-4 mr-1.5 text-muted-foreground" /> Date of Joining
                </label>
                <input 
                  type="date" 
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md text-sm" 
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 flex items-center">
                  <Calendar className="h-4 w-4 mr-1.5 text-muted-foreground" /> Last Working Date
                </label>
                <input 
                  type="date" 
                  value={lastWorkingDate}
                  onChange={(e) => setLastWorkingDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md text-sm" 
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block">Basic Salary (QAR) <span className="text-xs text-muted-foreground font-normal ml-2">Used for Daily Wage calc.</span></label>
              <input 
                type="number" 
                value={basicSalary || ''}
                onChange={(e) => setBasicSalary(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-md text-sm" 
              />
            </div>
          </div>

          <div className="bg-card p-6 rounded-xl border border-border shadow-sm space-y-4">
            <h3 className="font-semibold text-sm mb-2 border-b pb-2">Additional Settlement Components</h3>
            
            <div>
              <label className="text-sm font-medium mb-1 block flex justify-between">
                Unutilized Annual Leave (Days)
              </label>
              <input 
                type="number" 
                value={unutilizedLeaveDays || ''}
                onChange={(e) => setUnutilizedLeaveDays(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-md text-sm" 
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-1 block text-green-600 dark:text-green-500">
                Notice Period Pay & Additions (QAR)
              </label>
              <input 
                type="number" 
                value={noticePeriodPay || ''}
                onChange={(e) => setNoticePeriodPay(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-md text-sm" 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block text-destructive">
                Pending Deductions / Loans (QAR)
              </label>
              <input 
                type="number" 
                value={pendingDeductions || ''}
                onChange={(e) => setPendingDeductions(Number(e.target.value))}
                className="w-full px-3 py-2 border border-red-200 rounded-md text-sm focus:border-red-500 focus:ring-red-500" 
              />
            </div>
          </div>
        </div>

        {/* Right Col: Live Preview & Document */}
        <div className="lg:col-span-7">
          {settlement ? (
            <div className="bg-white text-black p-8 rounded-xl border border-border shadow-lg print:border-none print:shadow-none print:p-0 print:w-full print:absolute print:left-0 print:top-0 h-full flex flex-col justify-between">
              
              <div>
                {/* Document Header (from Settings) */}
                {settings?.documentHeader ? (
                  <div className="mb-6 w-full flex justify-center">
                    <img 
                      src={settings.documentHeader} 
                      alt="Company Header" 
                      className="w-full max-h-36 object-contain object-top" 
                    />
                  </div>
                ) : (
                  <div className="flex justify-between items-center border-b-2 border-gray-800 pb-4 mb-6">
                    <div className="text-left">
                      <h2 className="text-2xl font-black text-blue-900 tracking-tight">
                        {settings?.companyNameEn || settings?.nameEn || 'ALFA HOLDING W.L.L.'}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        C.R. No: {settings?.crNumber || '12345'} | Est. ID: {settings?.computerCardNumber || settings?.establishmentCard || '67890'}
                      </p>
                      <p className="text-xs text-gray-500">State of Qatar</p>
                    </div>
                    <div className="text-right" dir="rtl">
                      <h2 className="text-2xl font-black text-blue-900">
                        {settings?.companyNameAr || settings?.nameAr || 'شركة ألفا القابضة ذ.م.م'}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        س.ت: {settings?.crNumber || '١٢٣٤٥'} | قيد منشأة: {settings?.computerCardNumber || settings?.establishmentCard || '٦٧٨٩٠'}
                      </p>
                      <p className="text-xs text-gray-500">دولة قطر</p>
                    </div>
                  </div>
                )}

                {/* Document Title */}
                <div className="text-center border-b border-gray-300 pb-4 mb-6">
                  <h1 className="text-2xl font-bold uppercase tracking-wide">Final Settlement Statement</h1>
                  <h2 className="text-lg font-semibold mt-1 font-arabic">مخالصة نهائية</h2>
                  <p className="text-xs text-gray-500 mt-1">Generated under Qatar Labor Law No. 14 of 2004</p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div><span className="font-semibold text-gray-600">Employee Name:</span> {selectedEmployeeId ? employees?.find((e: any) => e.id === selectedEmployeeId)?.firstName + ' ' + employees?.find((e: any) => e.id === selectedEmployeeId)?.lastName : 'N/A'}</div>
                  <div><span className="font-semibold text-gray-600">Date of Joining:</span> {joiningDate}</div>
                  <div><span className="font-semibold text-gray-600">Service Duration:</span> {settlement.durationText}</div>
                  <div><span className="font-semibold text-gray-600">Last Working Date:</span> {lastWorkingDate}</div>
                </div>

                <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg mb-6 flex justify-between items-center text-sm">
                  <div>
                    <span className="block text-gray-500">Basic Monthly Salary</span>
                    <span className="font-bold text-lg">QAR {basicSalary.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-gray-500">Calculated Daily Basic Wage</span>
                    <span className="font-bold text-lg text-blue-700">QAR {settlement.dailyBasicWage.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <table className="w-full text-sm border-collapse border border-gray-300 mb-6">
                  <thead className="bg-gray-100 text-left">
                    <tr>
                      <th className="border p-2 w-3/4">Description / البيان</th>
                      <th className="border p-2 w-1/4 text-right">Amount (QAR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border p-2">
                        <div className="font-semibold">End of Service Gratuity / مكافأة نهاية الخدمة</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {settlement.isEligible 
                            ? `(21 Days per year for ${settlement.totalDays} total service days)` 
                            : `Employee not eligible (Service less than 1 year - Article 54)`}
                        </div>
                      </td>
                      <td className="border p-2 text-right font-mono font-medium">
                        {settlement.gratuityAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr>
                      <td className="border p-2">
                        <div className="font-semibold">Leave Encashment / بدل إجازات</div>
                        <div className="text-xs text-gray-500 mt-0.5">({unutilizedLeaveDays} days unused)</div>
                      </td>
                      <td className="border p-2 text-right font-mono font-medium">
                        {settlement.leaveEncashment.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    {settlement.noticePeriodPay > 0 && (
                      <tr>
                        <td className="border p-2 font-semibold">Notice Period Pay & Additions / بدلات إضافية</td>
                        <td className="border p-2 text-right font-mono text-green-700 font-medium">
                          +{settlement.noticePeriodPay.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    {settlement.pendingDeductions > 0 && (
                      <tr>
                        <td className="border p-2 font-semibold text-red-700">Pending Deductions (Loans/Advances) / استقطاعات</td>
                        <td className="border p-2 text-right font-mono text-red-700 font-medium">
                          -{settlement.pendingDeductions.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-gray-800 text-white">
                    <tr>
                      <td className="border border-gray-800 p-3 text-right font-bold text-base">Net Payable Settlement / صافي المستحق</td>
                      <td className="border border-gray-800 p-3 text-right font-mono font-bold text-lg">
                        QAR {Math.max(0, settlement.netSettlement).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>

                {/* Declaration Statement */}
                <div className="text-xs text-gray-600 mb-12 text-justify">
                  <strong>Declaration:</strong> I acknowledge receipt of the Net Payable Settlement amount stated above. This payment represents full and final settlement of all my dues, claims, salaries, overtime, leave salary, end of service gratuity, and any other entitlements arising from my employment with the company up to my last working date. I hereby discharge the company from any further obligations or liabilities.
                </div>
              </div>

              {/* Document Footer / Signatures (from Settings) */}
              {settings?.documentFooter ? (
                <div className="mt-8 w-full flex justify-center">
                  <img 
                    src={settings.documentFooter} 
                    alt="Company Footer" 
                    className="w-full max-h-44 object-contain object-bottom" 
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-8 text-center text-sm mb-4">
                  <div>
                    <div className="border-b border-gray-400 w-48 mx-auto mb-2 h-10"></div>
                    <p className="font-medium text-gray-700">Authorized Signature (Company)</p>
                    <p className="text-xs text-gray-500 font-arabic">توقيع المفوض عن الشركة</p>
                  </div>
                  <div>
                    <div className="border-b border-gray-400 w-48 mx-auto mb-2 h-10"></div>
                    <p className="font-medium text-gray-700">Employee Signature & Date</p>
                    <p className="text-xs text-gray-500 font-arabic">توقيع الموظف والتاريخ</p>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-muted/30 border-2 border-dashed border-border rounded-xl h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 print:hidden">
              <FileSignature className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">Settlement Preview</h3>
              <p className="text-muted-foreground text-sm max-w-sm">
                Select an employee or manually enter the required dates and salary to generate the final settlement statement.
              </p>
            </div>
          )}
          
          {/* Action Bar */}
          {settlement && (
            <div className="mt-6 flex justify-end space-x-3 print:hidden">
              <button onClick={handlePrint} className="flex items-center px-4 py-2 bg-secondary text-secondary-foreground border border-border rounded-md hover:bg-secondary/80 transition-colors shadow-sm font-medium">
                <Download className="h-4 w-4 mr-2" /> Export PDF
              </button>
              <button className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm font-medium">
                <FileSignature className="h-4 w-4 mr-2" /> Save & Finalize
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
