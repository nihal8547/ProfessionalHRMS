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
    data: rawExpenses = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const res = await api.get("/expenses");
      return res.data.data;
    },
  });

  const expenses = rawExpenses.filter(
    (expense: any) =>
      expense.employee?.firstName
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      expense.employee?.lastName
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      expense.employee?.empCode
        .toLowerCase()
        .includes(searchTerm.toLowerCase()),
  );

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
          value="14"
          icon={Clock}
          variant="warning"
        />
        <StatusCard
          title="Approved (Awaiting Payout)"
          value="QAR 8,250"
          icon={CheckCircle2}
          variant="primary"
        />
        <StatusCard
          title="Total Reimbursed (MTD)"
          value="QAR 24,100"
          icon={Banknote}
          variant="success"
        />
        <StatusCard
          title="Rejection Rate"
          value="4.2%"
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
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <button className="flex items-center px-3 py-2 border border-border rounded-lg text-sm font-medium text-foreground bg-background hover:bg-muted transition-colors">
              <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
              Filter Status
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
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
