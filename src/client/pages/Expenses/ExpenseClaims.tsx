import { useState } from "react";
import {
  FileText,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Banknote,
  Pencil,
  Trash2,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatusCard } from "@/components/ui/StatusCard";
import api from "@/lib/api";
import SubmitExpenseModal from "./SubmitExpenseModal";
import { format } from "date-fns";

export default function ExpenseClaims() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [editExpense, setEditExpense] = useState<any>(null);

  const deleteExpenseMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/expenses/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
    onError: () => alert('Failed to delete expense'),
  });

  const {
    data: responseData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["expenses", page, searchTerm, statusFilter, categoryFilter],
    queryFn: async () => {
      const res = await api.get("/expenses", {
        params: {
          page,
          limit: 10,
          search: searchTerm || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          category: categoryFilter !== "ALL" ? categoryFilter : undefined,
        },
      });
      return res.data;
    },
  });

  const expenses = Array.isArray(responseData?.data) ? responseData.data : [];
  const pagination = responseData?.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const metrics = responseData?.metrics || { pendingCount: 0, approvedTotal: 0, reimbursedMTD: 0, rejectionRate: 0 };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING_APPROVAL":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
            <Clock className="w-3 h-3 mr-1" /> Pending
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Approved
          </span>
        );
      case "PAID":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Reimbursed
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3 h-3 mr-1" /> Rejected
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
            <FileText className="mr-2 h-6 w-6 text-primary" />
            Expenses & Claims
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review, approve, and reimburse employee out-of-pocket expenses.
          </p>
        </div>
        <button
          onClick={() => setShowIssueModal(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center shadow-sm"
        >
          <Plus className="mr-2 h-4 w-4" />
          Submit Claim
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatusCard
          title="Pending Approvals"
          value={metrics.pendingCount.toString()}
          icon={Clock}
          variant="warning"
        />
        <StatusCard
          title="Approved (Awaiting Payout)"
          value={`QAR ${metrics.approvedTotal.toLocaleString()}`}
          icon={CheckCircle2}
          variant="primary"
        />
        <StatusCard
          title="Total Reimbursed (MTD)"
          value={`QAR ${metrics.reimbursedMTD.toLocaleString()}`}
          icon={Banknote}
          variant="success"
        />
        <StatusCard
          title="Rejection Rate"
          value={`${metrics.rejectionRate}%`}
          icon={XCircle}
          variant="danger"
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
              placeholder="Search by employee name or claim ID..."
              className="block w-full pl-10 pr-3 py-2 border border-border rounded-lg leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-border rounded-lg text-sm font-medium text-foreground bg-background hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Categories</option>
              <option value="Travel">Travel</option>
              <option value="Meals & Entertainment">Meals & Entertainment</option>
              <option value="Office Supplies">Office Supplies</option>
              <option value="Medical">Medical</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-border rounded-lg text-sm font-medium text-foreground bg-background hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="PAID">Paid / Reimbursed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {expenses.map((expense) => (
            <div key={expense.id} className="p-3.5 space-y-2.5 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-foreground text-xs font-mono">
                    EXP-{expense.id.substring(0, 6)}
                  </span>
                  <div className="font-semibold text-foreground text-sm mt-0.5">
                    {expense.employee?.firstName} {expense.employee?.lastName}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {expense.employee?.empCode} • {expense.employee?.department}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-foreground font-mono text-sm">
                    QAR {expense.amount.toLocaleString()}
                  </div>
                  <div className="mt-1">{getStatusBadge(expense.status)}</div>
                </div>
              </div>

              <div className="text-xs p-2.5 rounded-lg bg-muted/40 space-y-1">
                <span className="font-semibold text-foreground">{expense.category}: </span>
                <span className="text-muted-foreground">{expense.description}</span>
                {expense.receiptUrl && (
                  <div className="pt-1">
                    <span className="inline-flex items-center text-[10px] text-primary font-medium">
                      <FileText className="w-3 h-3 mr-1" /> Receipt Attached
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span>Date: {format(new Date(expense.createdAt), "dd MMM yyyy")}</span>
                <div className="flex items-center gap-1.5">
                  {expense.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        onClick={() => { setEditExpense(expense); setShowIssueModal(true); }}
                        className="p-1 text-primary hover:bg-primary/10 rounded border border-border"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button className="text-emerald-600 hover:bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-xs font-semibold">
                        Approve
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      if (confirm(`Delete this expense claim? This cannot be undone.`)) {
                        deleteExpenseMutation.mutate(expense.id);
                      }
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded border border-border"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {expenses.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No expense claims found.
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
                  Claim ID & Date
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
                  Details
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Amount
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
              {expenses.map((expense) => (
                <tr
                  key={expense.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-foreground">
                      EXP-{expense.id.substring(0, 6)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(expense.createdAt), "dd MMM yyyy")}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold mr-3">
                        {expense.employee?.firstName.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {expense.employee?.firstName}{" "}
                          {expense.employee?.lastName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {expense.employee?.empCode} •{" "}
                          {expense.employee?.department}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-foreground">
                      {expense.category}
                    </div>
                    <div
                      className="text-xs text-muted-foreground truncate max-w-xs"
                      title={expense.description}
                    >
                      {expense.description}
                    </div>
                    {expense.receiptUrl && (
                      <span className="inline-flex items-center mt-1 text-[10px] text-blue-600 font-medium">
                        <FileText className="w-3 h-3 mr-1" /> Receipt Attached
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-bold text-foreground">
                      QAR {expense.amount.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(expense.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      {expense.status === "PENDING_APPROVAL" && (
                        <>
                          <button
                            onClick={() => { setEditExpense(expense); setShowIssueModal(true); }}
                            className="inline-flex items-center p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button className="text-green-600 hover:text-green-700 text-xs font-medium">
                            Approve
                          </button>
                          <button className="text-red-600 hover:text-red-700 text-xs font-medium">
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          if (confirm(`Delete this expense claim? This cannot be undone.`)) {
                            deleteExpenseMutation.mutate(expense.id);
                          }
                        }}
                        className="inline-flex items-center p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dynamic Server-Side Pagination */}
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

      <SubmitExpenseModal
        isOpen={showIssueModal}
        onClose={() => { setShowIssueModal(false); setEditExpense(null); }}
        onSuccess={() => { refetch(); setEditExpense(null); }}
        initialData={editExpense}
      />
    </div>
  );
}
