import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { toast } from '@/hooks/useToast';
import WPSGeneratorModal from "./WPSGeneratorModal";
import PayslipModal from "@/components/payroll/PayslipModal";
import { AlertTriangle, ChevronLeft, ChevronRight, FileText, Lock, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, subMonths } from "date-fns";
import { Button, EmptyState, LoadingState, Note, PageHeader, Panel, Person, SearchBox, Split, Steps, KeyValues, Table, money, textAction } from '@/components/ui';

const fixedPay = (r: any) => Number(r.basicSalary) + Number(r.housingAllowance) + Number(r.transportAllowance) + Number(r.otherAllowances);
const takenOff = (r: any) => Number(r.sickLeaveDeduction) + Number(r.absenceDeduction) + Number(r.otherDeductions);
const num = (text: string) => <span className="block text-right">{text}</span>;

export default function MonthlyPayroll() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [isWpsModalOpen, setIsWpsModalOpen] = useState(false);
  const [selectedRecordForPayslip, setSelectedRecordForPayslip] = useState<any>(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["payroll", selectedMonth],
    queryFn: async () => {
      const res = await api.get("/payroll/monthly", {
        params: { month: selectedMonth },
      });
      return res.data.data;
    },
    refetchOnWindowFocus: true,
    staleTime: 5000,
  });

  const payrollBatch = (data && data.length > 0) ? data[0] : null;
  const payrollData = payrollBatch ? payrollBatch.items : [];
  const isLocked = payrollBatch?.status === 'APPROVED' || payrollBatch?.status === 'PAID';

  const lockPayrollMutation = useMutation({
    mutationFn: async () => {
      if (!confirm("Lock this month? The amounts will stop changing and you can make the bank file.")) {
        throw new Error("Cancelled by user");
      }
      const res = await api.post("/payroll/lock", {
        month: selectedMonth,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", selectedMonth] });
      toast({ title: 'Month locked', description: 'You can make the WPS file now.', type: 'success' });
    },
    onError: (error: any) => {
      if (error.message !== "Cancelled by user") {
        toast({ title: 'Failed to lock payroll', description: error.response?.data?.message, type: 'error' });
      }
    },
  });

  const unlockPayrollMutation = useMutation({
    mutationFn: async () => {
      if (!confirm("Unlock this month? The amounts will follow hours, leave and loans again.")) {
        throw new Error("Cancelled by user");
      }
      const res = await api.post("/payroll/unlock", {
        month: selectedMonth,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", selectedMonth] });
      toast({ title: 'Month unlocked', type: 'success' });
    },
    onError: (error: any) => {
      if (error.message !== "Cancelled by user") {
        toast({ title: 'Failed to unlock payroll', description: error.response?.data?.message, type: 'error' });
      }
    },
  });

  const summary = useMemo(() => {
    const total = (pick: (r: any) => number) => payrollData.reduce((sum: number, r: any) => sum + pick(r), 0);
    const fixed = total(fixedPay);
    return {
      fixed,
      gross: fixed + total((r) => Number(r.extraHoursPay)),
      deductions: total(takenOff),
      net: total((r) => Number(r.netSalary)),
      count: payrollData.length,
    };
  }, [payrollData]);

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const d = subMonths(new Date(), i);
    return format(d, "yyyy-MM");
  });

  const monthDate = new Date(`${selectedMonth}-01T00:00:00`);
  const monthIndex = monthOptions.indexOf(selectedMonth);
  const [search, setSearch] = useState('');
  const rows = payrollData.filter((r: any) =>
    `${r.employee?.firstName} ${r.employee?.lastName} ${r.employee?.empCode} ${r.employee?.qidNumber}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const noIban = payrollData.filter((r: any) => !r.employee?.bankIban);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${format(monthDate, 'MMMM')} payroll`}
        description={
          isLocked
            ? `${summary.count} people. The amounts are locked, so you can make the bank file.`
            : `${summary.count} people, paid through WPS. Check the amounts, then lock the month to make the bank file.`
        }
        actions={
          <div className="flex items-center gap-1 text-sm font-medium">
            <button type="button" aria-label="Month before" className={textAction} disabled={monthIndex >= monthOptions.length - 1} onClick={() => setSelectedMonth(monthOptions[monthIndex + 1])}><ChevronLeft className="h-4 w-4" /></button>
            <select aria-label="Month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="min-h-[2.75rem] rounded-lg border border-input bg-card px-3">
              {monthOptions.map((m) => <option key={m} value={m}>{format(new Date(`${m}-01T00:00:00`), 'MMMM yyyy')}</option>)}
            </select>
            <button type="button" aria-label="Month after" className={textAction} disabled={monthIndex <= 0} onClick={() => setSelectedMonth(monthOptions[monthIndex - 1])}><ChevronRight className="h-4 w-4" /></button>
          </div>
        }
      />

      <Panel><Steps current={isLocked ? 2 : 0} items={['Check amounts', 'Lock the month', 'Make WPS file', 'Print payslips']} /></Panel>

      <Split
        aside={
          <Panel>
            <p className="text-sm text-muted-foreground">To pay in total</p>
            <p className="mb-4 mt-1 text-4xl font-medium tabular-nums">{money(Math.round(summary.net * 100) / 100)} <span className="text-base font-normal text-muted-foreground">QAR</span></p>
            <KeyValues items={[
              ['Basic and allowances', money(summary.fixed)],
              ['Overtime', `+ ${money(summary.gross - summary.fixed)}`],
              ['Deductions', `− ${money(summary.deductions)}`],
            ]} />
            <div className="mt-5 grid gap-3">
              {isLocked ? (
                <>
                  <Button onClick={() => setIsWpsModalOpen(true)}><FileText className="mr-2 h-4 w-4" />Make WPS file</Button>
                  <Button variant="outline" isLoading={unlockPayrollMutation.isPending} onClick={() => unlockPayrollMutation.mutate()}><Unlock className="mr-2 h-4 w-4" />Unlock this month</Button>
                </>
              ) : (
                <Button disabled={payrollData.length === 0} isLoading={lockPayrollMutation.isPending} onClick={() => lockPayrollMutation.mutate()}><Lock className="mr-2 h-4 w-4" />Amounts are right, lock</Button>
              )}
            </div>
            {!isLocked && <p className="mt-3 text-sm text-muted-foreground">Until you lock it, the amounts follow changes in hours, leave and loans.</p>}
          </Panel>
        }
      >
        {noIban.length > 0 && (
          <Note
            tone="bad"
            icon={<AlertTriangle className="h-5 w-5" />}
            action={<Link to={`/employees/${noIban[0].employeeId}`} className="inline-flex min-h-[2.75rem] items-center rounded-lg border border-border bg-card px-4 font-medium text-primary">Add IBAN</Link>}
          >
            <b className="font-medium text-foreground">{noIban[0].employee?.firstName} {noIban[0].employee?.lastName}{noIban.length > 1 ? ` and ${noIban.length - 1} more have` : ' has'} no IBAN.</b> The bank will reject the file without it.
          </Note>
        )}
        <Panel title="Check amounts" actions={<SearchBox value={search} onChange={setSearch} placeholder="Name, code or QID" className="w-full sm:w-64" />}>
          {isLoading ? <LoadingState /> : (
            <Table
              minWidth={680}
              head={['Person', num('Basic and allowances'), num('Overtime'), num('Deductions'), num('They get'), '']}
              empty={<EmptyState title={search ? 'Nobody matches that search' : `No active people in ${format(monthDate, 'MMMM yyyy')}`} />}
            >
              {rows.map((row: any) => (
                <tr key={row.id}>
                  <td><Person name={`${row.employee?.firstName} ${row.employee?.lastName}`} detail={`${row.employee?.empCode}, QID ${row.employee?.qidNumber || 'missing'}`} size={36} /></td>
                  <td className="text-right tabular-nums">{money(fixedPay(row))}</td>
                  <td className="text-right tabular-nums">{money(row.extraHoursPay)}</td>
                  <td className="text-right tabular-nums">{money(takenOff(row))}</td>
                  <td className="text-right font-medium tabular-nums">{money(row.netSalary)}</td>
                  <td className="text-right"><button type="button" className={textAction} onClick={() => setSelectedRecordForPayslip(row)}>Payslip</button></td>
                </tr>
              ))}
            </Table>
          )}
          {!isLoading && rows.length > 0 && <p className="pt-4 text-sm text-muted-foreground">Showing {rows.length} of {summary.count}. Amounts in QAR.</p>}
        </Panel>
      </Split>

      <WPSGeneratorModal key={selectedMonth} isOpen={isWpsModalOpen} onClose={() => setIsWpsModalOpen(false)} month={selectedMonth} />
      <PayslipModal isOpen={!!selectedRecordForPayslip} onClose={() => setSelectedRecordForPayslip(null)} record={selectedRecordForPayslip ? { ...selectedRecordForPayslip, salaryMonth: format(monthDate, 'MMMM yyyy') } : null} />
    </div>
  );
}
