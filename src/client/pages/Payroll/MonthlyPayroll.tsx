import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  FileText,
  Printer,
  Calculator,
  Users,
  Banknote,
  TrendingDown,
  Landmark,
  Lock
} from "lucide-react";
import api from "@/lib/api";
import { StatusCard } from "@/components/ui/StatusCard";
import { DataTable } from "@/components/ui/DataTable";
import WPSGeneratorModal from "./WPSGeneratorModal";
import PayslipModal from "@/components/payroll/PayslipModal";
import { format, subMonths } from "date-fns";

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
      if (!confirm("Are you sure you want to finalize and lock the payroll for this month? This action cannot be undone.")) {
        throw new Error("Cancelled by user");
      }
      const res = await api.post("/payroll/lock", {
        month: selectedMonth,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", selectedMonth] });
      alert("Payroll finalized and locked successfully!");
    },
    onError: (error: any) => {
      if (error.message !== "Cancelled by user") {
        alert(error.response?.data?.message || "Failed to lock payroll");
      }
    },
  });

  const unlockPayrollMutation = useMutation({
    mutationFn: async () => {
      if (!confirm("Are you sure you want to unlock this payroll? This will revert it to live mode.")) {
        throw new Error("Cancelled by user");
      }
      const res = await api.post("/payroll/unlock", {
        month: selectedMonth,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", selectedMonth] });
      alert("Payroll unlocked successfully!");
    },
    onError: (error: any) => {
      if (error.message !== "Cancelled by user") {
        alert(error.response?.data?.message || "Failed to unlock payroll");
      }
    },
  });

  const summary = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let net = 0;
    payrollData.forEach((rec: any) => {
      const eGross =
        Number(rec.basicSalary) +
        Number(rec.housingAllowance) +
        Number(rec.transportAllowance) +
        Number(rec.otherAllowances) +
        Number(rec.extraHoursPay);
      gross += eGross;
      deductions += (Number(rec.sickLeaveDeduction) + Number(rec.absenceDeduction) + Number(rec.otherDeductions));
      net += Number(rec.netSalary);
    });
    return { gross, deductions, net, count: payrollData.length };
  }, [payrollData]);

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const d = subMonths(new Date(), i);
    return format(d, "yyyy-MM");
  });

  const columns = [
    {
      header: "Employee",
      accessor: (row: any) => (
        <div>
          <div className="font-medium text-foreground">
            {row.employee?.firstName} {row.employee?.lastName}
          </div>
          <div className="text-xs text-muted-foreground">
            {row.employee?.empCode} | QID: {row.employee?.qidNumber}
          </div>
        </div>
      ),
    },
    {
      header: "Basic + Allowances",
      accessor: (row: any) => {
        const total =
          Number(row.basicSalary) +
          Number(row.housingAllowance) +
          Number(row.transportAllowance) +
          Number(row.otherAllowances);
        return <span className="font-mono">QAR {total.toFixed(2)}</span>;
      },
    },
    {
      header: "Overtime",
      accessor: (row: any) => (
        <span className="font-mono text-green-600">
          QAR {Number(row.extraHoursPay).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Deductions",
      accessor: (row: any) => {
        const d = Number(row.sickLeaveDeduction) + Number(row.absenceDeduction) + Number(row.otherDeductions);
        return (
        <span className="font-mono text-destructive">
          QAR {d.toFixed(2)}
        </span>
      )},
    },
    {
      header: "Net Salary",
      accessor: (row: any) => (
        <span className="font-mono font-bold text-primary">
          QAR {Number(row.netSalary).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Actions",
      accessor: (row: any) => (
        <button
          onClick={() => setSelectedRecordForPayslip(row)}
          className="p-1.5 text-muted-foreground hover:text-primary transition-colors bg-muted rounded-md"
          title="Print Payslip"
        >
          <Printer className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Monthly Payroll & WPS
          </h1>
          <div className="text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center gap-2 mt-1">
            <span>Disbursements and Qatar SIF WPS generation.</span>
            {!isLocked && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            )}
            {isLocked && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-semibold">
                <Lock className="w-3 h-3" />
                Locked
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="flex-1 sm:flex-initial px-3 py-1.5 bg-card border border-input rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {!isLocked && (
            <button
              onClick={() => lockPayrollMutation.mutate()}
              disabled={lockPayrollMutation.isPending || isLoading || payrollData.length === 0}
              className="flex-1 sm:flex-initial flex items-center justify-center px-3 py-1.5 bg-secondary text-secondary-foreground border border-border rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50 text-xs font-semibold"
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" />
              {lockPayrollMutation.isPending ? "Locking..." : "Lock Payroll"}
            </button>
          )}

          {isLocked && (
            <button
              onClick={() => unlockPayrollMutation.mutate()}
              disabled={unlockPayrollMutation.isPending || isLoading}
              className="flex-1 sm:flex-initial flex items-center justify-center px-3 py-1.5 bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 rounded-lg hover:bg-amber-200 transition-colors disabled:opacity-50 text-xs font-semibold"
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" />
              {unlockPayrollMutation.isPending ? "Unlocking..." : "Unlock"}
            </button>
          )}

          <button
            onClick={() => setIsWpsModalOpen(true)}
            disabled={!isLocked}
            title={!isLocked ? "Payroll must be locked to generate WPS" : ""}
            className="w-full sm:w-auto flex items-center justify-center px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            WPS (.SIF)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatusCard
          title="Processed Employees"
          value={summary.count}
          icon={Users}
          variant="primary"
        />
        <StatusCard
          title="Total Gross Pay"
          value={`QAR ${summary.gross.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
          icon={Banknote}
          variant="success"
        />
        <StatusCard
          title="Total Deductions"
          value={`QAR ${summary.deductions.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
          icon={TrendingDown}
          variant="danger"
        />
        <StatusCard
          title="Net SIF Transfer"
          value={`QAR ${summary.net.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
          icon={Landmark}
          variant="purple"
        />
      </div>

      <DataTable
        data={payrollData}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Search employee records..."
        emptyTitle={`No active employees found for ${selectedMonth}.`}
      />

      <WPSGeneratorModal
        isOpen={isWpsModalOpen}
        onClose={() => setIsWpsModalOpen(false)}
        month={selectedMonth}
      />

      <PayslipModal
        isOpen={!!selectedRecordForPayslip}
        onClose={() => setSelectedRecordForPayslip(null)}
        record={selectedRecordForPayslip}
      />
    </div>
  );
}
