import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  Inbox,
  Plane,
  Wallet,
  Receipt,
  Timer
} from "lucide-react";
import { format } from "date-fns";
import { DataTable, Button } from "../../components/ui";
import { ActionModal } from "../../components/ui/ActionModal";
import { StatusCard } from "../../components/ui/StatusCard";

interface ApprovalItem {
  id: string;
  type: "LEAVE" | "LOAN" | "EXPENSE" | "OVERTIME";
  employee: {
    firstName: string;
    lastName: string;
    empCode: string;
    department: string;
  };
  details: string;
  amountOrDuration: string;
  date: string;
  status: string;
}

export default function ApprovalsDashboard() {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<string>("ALL");
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: string;
    id: string;
    action: "APPROVE" | "REJECT" | "";
  }>({ isOpen: false, type: '', id: '', action: '' });

  const { data: approvals = [], isLoading } = useQuery<ApprovalItem[]>({
    queryKey: ["pending-approvals"],
    queryFn: async () => {
      const res = await api.get("/approvals/pending");
      return res.data.data;
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      type,
      id,
      action,
    }: {
      type: string;
      id: string;
      action: "APPROVE" | "REJECT";
    }) => {
      const res = await api.post(
        `/approvals/${type.toLowerCase()}/${id}/action`,
        { action },
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending-approvals"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
    },
  });

  const handleAction = (
    type: string,
    id: string,
    action: "APPROVE" | "REJECT",
  ) => {
    setModalState({ isOpen: true, type, id, action });
  };

  const handleModalConfirm = () => {
    if (modalState.action) {
      actionMutation.mutate({ type: modalState.type, id: modalState.id, action: modalState.action as "APPROVE" | "REJECT" });
    }
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  const filteredApprovals = approvals.filter(
    (item) => filterType === "ALL" || item.type === filterType,
  );

  const columns = [
    {
      header: "Employee",
      accessor: (row: ApprovalItem) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
            {row.employee.firstName[0]}
            {row.employee.lastName[0]}
          </div>
          <div>
            <div className="font-medium text-foreground">
              {row.employee.firstName} {row.employee.lastName}
            </div>
            <div className="text-xs text-muted-foreground">
              {row.employee.empCode} | {row.employee.department}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: "Request Type",
      accessor: (row: ApprovalItem) => (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium ${
            row.type === "LEAVE"
              ? "bg-purple-100 text-purple-800"
              : row.type === "LOAN"
                ? "bg-blue-100 text-blue-800"
                : row.type === "EXPENSE"
                  ? "bg-green-100 text-green-800"
                  : "bg-orange-100 text-orange-800"
          }`}
        >
          {row.type}
        </span>
      ),
    },
    {
      header: "Details",
      accessor: (row: ApprovalItem) => (
        <div>
          <div className="text-sm font-medium">{row.details}</div>
          <div className="text-xs text-muted-foreground">
            {row.amountOrDuration}
          </div>
        </div>
      ),
    },
    {
      header: "Requested On",
      accessor: (row: ApprovalItem) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(row.date), "MMM dd, yyyy")}
        </span>
      ),
    },
    {
      header: "Actions",
      accessor: (row: ApprovalItem) => (
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            onClick={() => handleAction(row.type, row.id, "APPROVE")}
            disabled={actionMutation.isPending}
            className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-none border-none"
          >
            <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleAction(row.type, row.id, "REJECT")}
            disabled={actionMutation.isPending}
          >
            <XCircle className="w-4 h-4 mr-1" /> Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Inbox className="mr-2 h-6 w-6 text-primary" />
            Unified Approvals Inbox
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and action all pending employee requests across the
            organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-muted/50 border border-border rounded-xl p-1">
          {["ALL", "LEAVE", "LOAN", "EXPENSE", "OVERTIME"].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                filterType === type
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {type === "ALL" ? "All Requests" : `${type}s`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatusCard
          title="Total Pending"
          value={approvals.length}
          icon={Clock}
          variant="orange"
        />
        <StatusCard
          title="Leaves"
          value={approvals.filter((a) => a.type === "LEAVE").length}
          icon={Plane}
          variant="purple"
        />
        <StatusCard
          title="Loans"
          value={approvals.filter((a) => a.type === "LOAN").length}
          icon={Wallet}
          variant="primary"
        />
        <StatusCard
          title="Expenses"
          value={approvals.filter((a) => a.type === "EXPENSE").length}
          icon={Receipt}
          variant="success"
        />
        <StatusCard
          title="Overtime"
          value={approvals.filter((a) => a.type === "OVERTIME").length}
          icon={Timer}
          variant="warning"
        />
      </div>

      <DataTable
        data={filteredApprovals}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Search requests..."
        emptyTitle={`No pending ${filterType === "ALL" ? "" : filterType.toLowerCase() + " "}approvals found. You're all caught up!`}
      />
      <ActionModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleModalConfirm}
        title={`${modalState.action === 'APPROVE' ? 'Approve' : 'Reject'} ${modalState.type}`}
        message={`Are you sure you want to ${modalState.action?.toLowerCase()} this ${modalState.type?.toLowerCase()} request?`}
        type="confirm"
        confirmText={modalState.action === 'APPROVE' ? 'Approve' : 'Reject'}
        isDanger={modalState.action === 'REJECT'}
      />
    </div>
  );
}
