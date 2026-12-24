import { useState } from "react";
import {
  Banknote,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Wallet,
  CalendarClock,
  Pencil,
  Trash2,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatusCard } from "@/components/ui/StatusCard";
import api from "@/lib/api";
import IssueLoanModal from "./IssueLoanModal";
import { format } from "date-fns";

export default function LoanManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [editLoan, setEditLoan] = useState<any>(null);

  const deleteLoanMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/loans/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['loans'] }),
    onError: () => alert('Failed to delete loan'),
  });

  const {
    data: responseData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["loans", page, searchTerm, statusFilter],
    queryFn: async () => {
      const res = await api.get("/loans", {
        params: {
          page,
          limit: 10,
          search: searchTerm || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
        },
      });
      return res.data;
    },
  });

  const loans = Array.isArray(responseData?.data) ? responseData.data : [];
  const pagination = responseData?.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const metrics = responseData?.metrics || { activeLoansCount: 0, totalDisbursed: 0, pendingRecoveries: 0, nextDeductionRun: 0 };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3 mr-1" /> Active
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Settled
          </span>
        );
      case "PENDING_APPROVAL":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
            Pending
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            Unknown
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Banknote className="mr-2 h-6 w-6 text-primary" />
            Loans & Advances
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage employee loans, salary advances, and monthly payroll
            deductions.
          </p>
        </div>
        <button
          onClick={() => setShowIssueModal(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center shadow-sm"
        >
          <Plus className="mr-2 h-4 w-4" />
          Issue New Loan
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatusCard
          title="Active Loans"
          value={metrics.activeLoansCount.toString()}
          icon={Wallet}
          variant="primary"
        />
        <StatusCard
          title="Total Disbursed"
          value={`QAR ${metrics.totalDisbursed.toLocaleString()}`}
          icon={Banknote}
          variant="success"
        />
        <StatusCard
          title="Pending Recoveries"
          value={`QAR ${metrics.pendingRecoveries.toLocaleString()}`}
          icon={Clock}
          variant="warning"
        />
        <StatusCard
          title="Next Deduction Run"
          value={`QAR ${metrics.nextDeductionRun.toLocaleString()}`}
          icon={CalendarClock}
          variant="purple"
        />
      </div>

      {/* Main Content */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 justify-between bg-muted/20">
          <div className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <input
              type="text"
              placeholder="Search by employee name or ID..."
              className="block w-full pl-10 pr-3 py-2 border border-border rounded-lg leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-border rounded-lg text-sm font-medium text-foreground bg-background hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="FULLY_PAID">Settled / Paid</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {loans.map((loan) => (
            <div key={loan.id} className="p-3.5 space-y-2.5 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-foreground text-xs font-mono">
                    LOAN-{loan.id.substring(0, 6)}
                  </span>
                  <div className="font-semibold text-foreground text-sm mt-0.5">
                    {loan.employee?.firstName} {loan.employee?.lastName}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {loan.employee?.empCode} • {loan.employee?.department}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-foreground font-mono text-sm">
                    QAR {loan.amount.toLocaleString()}
                  </div>
                  <div className="mt-1">{getStatusBadge(loan.status)}</div>
                </div>
              </div>

              <div className="text-xs p-2.5 rounded-lg bg-muted/40 space-y-1.5">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-muted-foreground">Repaid Progress:</span>
                  <span className="font-bold text-foreground">
                    {loan.installmentsPaid || 0} / {loan.installments} Mos ({Math.round(((loan.installmentsPaid || 0) / loan.installments) * 100)}%)
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full ${loan.remainingAmount === 0 ? "bg-emerald-500" : "bg-primary"}`}
                    style={{
                      width: `${((loan.installmentsPaid || 0) / loan.installments) * 100}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-muted-foreground pt-0.5">
                  <span>Balance: <strong className="text-foreground">QAR {loan.remainingAmount.toLocaleString()}</strong></span>
                  <span>Deduction: <strong className="text-foreground">QAR {loan.monthlyDeduction}/mo</strong></span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span>Date: {format(new Date(loan.createdAt), "dd MMM yyyy")}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { setEditLoan(loan); setShowIssueModal(true); }}
                    className="p-1 text-primary hover:bg-primary/10 rounded border border-border"
                    title="Edit Loan"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete this loan for ${loan.employee?.firstName}? This cannot be undone.`)) {
                        deleteLoanMutation.mutate(loan.id);
                      }
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded border border-border"
                    title="Delete Loan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {loan.status === "PENDING_APPROVAL" && (
                    <button className="text-emerald-600 hover:bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-xs font-semibold">
                      Approve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {loans.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No loans found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[700px]">
            <thead className="bg-muted/50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Reference & Date
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Employee
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Loan Details
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Progress
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Status
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {loans.map((loan) => (
                <tr
                  key={loan.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-foreground">
                      LOAN-{loan.id.substring(0, 6)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(loan.createdAt), "dd MMM yyyy")}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold mr-3">
                        {loan.employee?.firstName.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {loan.employee?.firstName} {loan.employee?.lastName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {loan.employee?.empCode} • {loan.employee?.department}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-foreground">
                      {loan.type}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Total: QAR {loan.totalAmount.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col w-full max-w-[150px]">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">
                          {loan.installmentsPaid || 0} / {loan.installments}{" "}
                          Paid
                        </span>
                        <span className="font-medium text-foreground">
                          {Math.round(
                            ((loan.installmentsPaid || 0) / loan.installments) *
                              100,
                          )}
                          %
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full ${loan.remainingAmount === 0 ? "bg-green-500" : "bg-primary"}`}
                          style={{
                            width: `${((loan.installmentsPaid || 0) / loan.installments) * 100}%`,
                          }}
                        ></div>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-1">
                        Bal: QAR {loan.remainingAmount.toLocaleString()} (QAR{" "}
                        {loan.monthlyDeduction}/mo)
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(loan.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => { setEditLoan(loan); setShowIssueModal(true); }}
                        className="inline-flex items-center p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        title="Edit Loan"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete this loan for ${loan.employee?.firstName}? This cannot be undone.`)) {
                            deleteLoanMutation.mutate(loan.id);
                          }
                        }}
                        className="inline-flex items-center p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                        title="Delete Loan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {loan.status === "PENDING_APPROVAL" && (
                        <button className="text-green-600 hover:text-green-700 text-xs font-medium">
                          Approve
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-card px-4 py-3 border-t border-border flex items-center justify-between sm:px-6">
          <div className="flex-1 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium text-foreground">{pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}</span>{" "}
                to <span className="font-medium text-foreground">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of{" "}
                <span className="font-medium text-foreground">{pagination.total}</span> results
              </p>
            </div>
            <div>
              <nav
                className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px"
                aria-label="Pagination"
              >
                <button
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="relative inline-flex items-center px-3 py-1.5 rounded-l-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <span className="relative inline-flex items-center px-4 py-1.5 border border-border bg-primary text-sm font-medium text-primary-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="relative inline-flex items-center px-3 py-1.5 rounded-r-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <IssueLoanModal
        isOpen={showIssueModal}
        onClose={() => { setShowIssueModal(false); setEditLoan(null); }}
        onSuccess={() => { refetch(); setEditLoan(null); }}
        initialData={editLoan}
      />
    </div>
  );
}
