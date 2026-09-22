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
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Monthly Payroll & WPS
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
            Manage salary disbursements and generate Qatar SIF files.
            {!isLocked && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold ml-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Payroll Sync
              </div>
            )}
            {isLocked && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold ml-2">
                <Lock className="w-3 h-3" />
                Payroll Locked
              </div>
            )}
          </p>
        </div>

        <div className="flex space-x-3 items-center">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-card border border-input rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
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
              className="flex items-center px-4 py-2 bg-secondary text-secondary-foreground border border-border rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 font-medium"
            >
              <Lock className="h-4 w-4 mr-2" />
              {lockPayrollMutation.isPending ? "Locking..." : "Finalize & Lock Payroll"}
            </button>
          )}

          {isLocked && (
            <button
              onClick={() => unlockPayrollMutation.mutate()}
              disabled={unlockPayrollMutation.isPending || isLoading}
              className="flex items-center px-4 py-2 bg-amber-100 text-amber-800 border border-amber-300 rounded-md hover:bg-amber-200 transition-colors disabled:opacity-50 font-medium"
            >
              <Lock className="h-4 w-4 mr-2" />
              {unlockPayrollMutation.isPending ? "Unlocking..." : "Unlock Payroll"}
            </button>
          )}

          <button
            onClick={() => setIsWpsModalOpen(true)}
            disabled={!isLocked}
            title={!isLocked ? "Payroll must be locked to generate WPS" : ""}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <Download className="h-4 w-4 mr-2" />
            Download WPS (.SIF)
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
        company={{}}
      />
    </div>
  );
}
