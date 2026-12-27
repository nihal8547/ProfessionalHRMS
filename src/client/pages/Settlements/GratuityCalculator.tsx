import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileSignature, Printer } from 'lucide-react';
import { differenceInDays, differenceInYears, differenceInMonths } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, Choices, EmptyState, Field, PageHeader, Panel, inputClass } from '@/components/ui';
import { PaperFoot, PaperHead, SignatureLine } from '@/components/PaperHead';

const two = (n: unknown) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function GratuityCalculator() {
  const queryClient = useQueryClient();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [settlementType, setSettlementType] = useState<'RESIGNED' | 'TERMINATED'>('RESIGNED');
  const [isFinalizing, setIsFinalizing] = useState(false);
  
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
      const res = await api.get('/employees?limit=1000');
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

  const { data: previewData } = useQuery({
    queryKey: ['settlementPreview', selectedEmployeeId, lastWorkingDate, unutilizedLeaveDays, noticePeriodPay, pendingDeductions],
    queryFn: async () => {
      if (!selectedEmployeeId || !lastWorkingDate) return null;
      try {
        const res = await api.post('/settlements/calculate-preview', {
          employeeId: selectedEmployeeId,
          lastWorkingDate,
          unusedLeaveDays: Number(unutilizedLeaveDays) || 0,
          noticePeriodPay: Number(noticePeriodPay) || 0,
          deductions: Number(pendingDeductions) || 0
        });
        return res.data.data;
      } catch {
        return null;
      }
    },
    enabled: !!selectedEmployeeId && !!lastWorkingDate
  });

  const settlement = useMemo(() => {
    if (previewData) {
      return previewData;
    }
    if (!joiningDate || !lastWorkingDate || !basicSalary) return null;
    
    const start = new Date(joiningDate);
    const end = new Date(lastWorkingDate);
    if (end <= start) return null;

    const totalDays = differenceInDays(end, start);
    const years = differenceInYears(end, start);
    const months = differenceInMonths(end, start) % 12;
    const remainingDays = totalDays - Math.floor(years * 365.25) - Math.floor(months * 30.44);
    const dailyBasicWage = basicSalary / 30;

    let gratuityAmount = 0;
    if (totalDays >= 365) {
      gratuityAmount = (totalDays / 365.25) * 21 * dailyBasicWage;
    }

    const leaveEncashment = unutilizedLeaveDays * dailyBasicWage;
    const netSettlement = gratuityAmount + leaveEncashment + Number(noticePeriodPay) - Number(pendingDeductions);

    return {
      totalDays,
      durationText: `${years} years, ${months} months, ${remainingDays > 0 ? remainingDays : 0} days`,
      isEligible: totalDays >= 365,
      dailyBasicWage,
      gratuityAmount,
      leaveEncashment,
      noticePeriodPay: Number(noticePeriodPay),
      pendingDeductions: Number(pendingDeductions),
      netSettlement
    };
  }, [previewData, joiningDate, lastWorkingDate, basicSalary, unutilizedLeaveDays, noticePeriodPay, pendingDeductions]);

  const employee = employees?.find((e: any) => e.id === selectedEmployeeId);

  const handlePrint = () => {
    window.print();
  };

  const handleFinalize = async () => {
    if (!selectedEmployeeId) {
      toast({
        title: 'Choose who is leaving first',
        type: 'info'
      });
      return;
    }

    if (!lastWorkingDate || !joiningDate) {
      toast({
        title: 'Add both dates first',
        type: 'info'
      });
      return;
    }

    setIsFinalizing(true);
    try {
      await api.post('/settlements/finalize', {
        employeeId: selectedEmployeeId,
        lastWorkingDate,
        unusedLeaveDays: unutilizedLeaveDays,
        noticePeriodPay,
        otherAdditions: 0,
        deductions: pendingDeductions,
        type: settlementType
      });

      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast({
        title: 'Settlement saved',
        type: 'success'
      });
    } catch (err: any) {
      console.error('Failed to finalize settlement', err);
      toast({
        title: 'The settlement was not saved',
        description: err.response?.data?.message ,
        type: 'error'
      });
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <div className="space-y-6 print:m-0 print:p-0">
      <div className="print:hidden">
        <PageHeader title="Work out a final settlement" description="Change any number and the total updates at once. Uses Qatar labour law, Article 54." />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)] print:m-0 print:block print:p-0">
        <Panel className="print:hidden">
          <div className="space-y-5">
            <Field label="Who is leaving?" hint={selectedEmployeeId ? undefined : 'Or leave this empty and type the numbers yourself.'}>
              <select className={inputClass} value={selectedEmployeeId} onChange={(e) => handleEmployeeSelect(e.target.value)}>
                <option value="">Nobody chosen</option>
                {employees?.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}, {emp.empCode}</option>)}
              </select>
            </Field>
            <Choices label="Why they leave" value={settlementType} onChange={setSettlementType} options={[{ value: 'RESIGNED', label: 'Resigned' }, { value: 'TERMINATED', label: 'Ended by company' }]} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Joined"><input type="date" className={inputClass} value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} /></Field>
              <Field label="Last working day"><input type="date" className={inputClass} value={lastWorkingDate} onChange={(e) => setLastWorkingDate(e.target.value)} /></Field>
            </div>
            <Field label="Basic salary (QAR a month)" hint="Allowances do not count for gratuity."><input type="number" className={inputClass} value={basicSalary || ''} onChange={(e) => setBasicSalary(Number(e.target.value))} /></Field>
            <Field label="Unused leave (days)"><input type="number" className={inputClass} value={unutilizedLeaveDays || ''} placeholder="0" onChange={(e) => setUnutilizedLeaveDays(Number(e.target.value))} /></Field>
            <Field label="Notice pay and additions (QAR)"><input type="number" className={inputClass} value={noticePeriodPay || ''} placeholder="0" onChange={(e) => setNoticePeriodPay(Number(e.target.value))} /></Field>
            <Field label="Loans and deductions (QAR)"><input type="number" className={inputClass} value={pendingDeductions || ''} placeholder="0" onChange={(e) => setPendingDeductions(Number(e.target.value))} /></Field>
          </div>
        </Panel>

        <div className="min-w-0 print:m-0 print:block print:w-full print:p-0">
          {settlement ? (
            <>
              <div id="printable-settlement" className="print-document-sheet overflow-x-auto rounded-2xl bg-white p-5 text-sm text-[#12282B] sm:p-8 print:static print:block print:h-auto print:w-full print:max-w-none print:p-0">
                <PaperHead company={settings} />
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-xl font-medium">Final settlement</h2>
                  <span dir="rtl" className="text-lg">مخالصة نهائية</span>
                </div>
                <div className="mb-6">
                  <div className="text-base font-medium">{employee ? `${employee.firstName} ${employee.lastName}` : 'No person chosen'}</div>
                  <div className="text-gray-600">{employee ? `${employee.designation}, ${employee.empCode}. ` : ''}{settlement.durationText} of service.</div>
                  <div className="text-gray-600">Joined {joiningDate}, last working day {lastWorkingDate}. Basic salary {two(basicSalary)} QAR, {two(settlement.dailyBasicWage)} a day.</div>
                </div>

                <Line en="Gratuity" ar="مكافأة نهاية الخدمة" note={settlement.isEligible ? `21 days of basic pay for each year, ${settlement.totalDays} days of service` : 'Not due. Service is under one year (Article 54).'} amount={two(settlement.gratuityAmount)} />
                <Line en="Unused leave" ar="بدل إجازات" note={`${unutilizedLeaveDays} days`} amount={two(settlement.leaveEncashment)} />
                <Line en="Notice pay and additions" ar="بدلات إضافية" amount={two(settlement.noticePeriodPay)} />
                <Line en="Loans and deductions" ar="استقطاعات" amount={`− ${two(settlement.pendingDeductions)}`} />

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0B3B3F] px-5 py-4 text-white">
                  <div>
                    <div>{employee ? `${employee.firstName} gets` : 'To pay'}</div>
                    <div dir="rtl" className="text-left text-xs">صافي المستحق</div>
                  </div>
                  <div className="text-3xl font-medium tabular-nums">{two(Math.max(0, settlement.netSettlement))} QAR</div>
                </div>

                <p className="mb-12 mt-6 text-xs text-gray-600">
                  I acknowledge receipt of the amount stated above. This payment represents full and final settlement of all my dues, claims, salaries, overtime, leave salary, end of service gratuity, and any other entitlements arising from my employment with the company up to my last working date. I hereby discharge the company from any further obligations or liabilities.
                </p>
                <PaperFoot company={settings}>
                  <div className="mt-16 grid grid-cols-2 gap-8">
                    <SignatureLine en="For the company" ar="توقيع المفوض عن الشركة" />
                    <SignatureLine en="Employee signature and date" ar="توقيع الموظف والتاريخ" />
                  </div>
                </PaperFoot>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 print:hidden">
                <Button onClick={handleFinalize} isLoading={isFinalizing}><FileSignature className="mr-2 h-4 w-4" />Save and finish</Button>
                <Button variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" />Print or save PDF</Button>
              </div>
            </>
          ) : (
            <Panel className="print:hidden"><EmptyState title="The statement shows here">Choose a person, or type the dates and the basic salary.</EmptyState></Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Line({ en, ar, note, amount }: { en: string; ar: string; note?: string; amount: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-gray-200 py-3">
      <div>
        <div className="font-medium">{en} / <span dir="rtl">{ar}</span></div>
        {note && <div className="text-xs text-gray-600">{note}</div>}
      </div>
      <div className="whitespace-nowrap font-medium tabular-nums">{amount}</div>
    </div>
  );
}
