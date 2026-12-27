import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Choices, EmptyState, IconAction, LoadingState, PageHeader, Pager, Panel, Person, Progress, SearchBox, Status, money } from '@/components/ui';
import { toast } from '@/hooks/useToast';
import api from "@/lib/api";
import IssueLoanModal from "./IssueLoanModal";
import { format } from "date-fns";

const LABELS: Record<string, string> = { PENDING_APPROVAL: 'Waiting', ACTIVE: 'Paying back', FULLY_PAID: 'Finished', COMPLETED: 'Finished', REJECTED: 'Declined' };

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
    onError: () => toast({ title: 'The loan was not deleted', type: 'error' }),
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

  const answer = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'APPROVE' | 'REJECT' }) => api.post(`/approvals/loan/${id}/action`, { action }),
    onSuccess: (_res, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      toast({ title: action === 'APPROVE' ? 'Loan approved' : 'Loan declined', type: 'success' });
    },
    onError: (error: any) => toast({ title: 'That did not work', description: error.response?.data?.message, type: 'error' }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${money(metrics.pendingRecoveries)} QAR still to come back`}
        description={`The next ${money(metrics.nextDeductionRun)} QAR comes off salaries with this month's payroll. ${metrics.activeLoansCount} loans are open, ${money(metrics.totalDisbursed)} QAR given in all.`}
        actions={<Button onClick={() => setShowIssueModal(true)}><Plus className="mr-2 h-4 w-4" />Give a loan</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} placeholder="Name or code" className="w-full sm:w-72" />
        <Choices
          label="Show"
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1); }}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'PENDING_APPROVAL', label: 'Waiting' },
            { value: 'ACTIVE', label: 'Paying back' },
            { value: 'FULLY_PAID', label: 'Finished' },
            { value: 'REJECTED', label: 'Declined' },
          ]}
        />
      </div>

      {isLoading ? <LoadingState /> : loans.length === 0 ? (
        <Panel><EmptyState title="No loans here">Loans you give, and loans people ask for, show up on this page.</EmptyState></Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {loans.map((loan: any) => {
            const total = Number(loan.totalAmount || 0);
            const left = Number(loan.remainingAmount || 0);
            const waiting = loan.status === 'PENDING_APPROVAL';
            const paid = waiting ? 0 : Math.max(0, total - left);
            return (
              <Panel key={loan.id}>
                <div className="flex items-start justify-between gap-3">
                  <Person name={`${loan.employee?.firstName} ${loan.employee?.lastName}`} detail={`${loan.type || 'Loan'}, ${loan.employee?.empCode}`} />
                  <Status value={loan.status} label={LABELS[loan.status]} />
                </div>
                <p className="mt-4 text-2xl font-medium tabular-nums">
                  {waiting || loan.status === 'REJECTED' ? `${money(total)} QAR` : `${money(left)} QAR left`}
                </p>
                {!waiting && loan.status !== 'REJECTED' && <Progress className="my-3" value={total ? (paid / total) * 100 : 0} label="Paid back" />}
                <p className="text-sm text-muted-foreground">
                  {waiting || loan.status === 'REJECTED'
                    ? `Over ${loan.installments} months, ${money(loan.monthlyDeduction)} QAR a month. Asked ${format(new Date(loan.createdAt), 'd MMMM')}.`
                    : `${money(paid)} of ${money(total)} QAR paid, ${loan.installmentsPaid} of ${loan.installments} months. ${money(loan.monthlyDeduction)} QAR a month.`}
                </p>
                {loan.reason && <p className="mt-1 text-sm text-muted-foreground">For: {loan.reason}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {waiting && (
                    <>
                      <Button className="flex-1" isLoading={answer.isPending && answer.variables?.id === loan.id && answer.variables.action === 'APPROVE'} onClick={() => answer.mutate({ id: loan.id, action: 'APPROVE' })}><Check className="mr-2 h-4 w-4" />Approve</Button>
                      <Button variant="outline" className="text-bad-foreground" disabled={answer.isPending} onClick={() => answer.mutate({ id: loan.id, action: 'REJECT' })}>Decline</Button>
                    </>
                  )}
                  <span className="ml-auto flex">
                    <IconAction label="Edit loan" onClick={() => { setEditLoan(loan); setShowIssueModal(true); }}><Pencil /></IconAction>
                    <IconAction danger label="Delete loan" disabled={deleteLoanMutation.isPending} onClick={() => window.confirm('Delete this loan? This cannot be undone.') && deleteLoanMutation.mutate(loan.id)}><Trash2 /></IconAction>
                  </span>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <Pager page={page} totalPages={pagination.totalPages} total={pagination.total} noun="loans" onChange={setPage} />

      <IssueLoanModal
        isOpen={showIssueModal}
        onClose={() => { setShowIssueModal(false); setEditLoan(null); }}
        onSuccess={refetch}
        initialData={editLoan}
      />
    </div>
  );
}
