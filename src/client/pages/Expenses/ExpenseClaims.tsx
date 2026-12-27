import { useState } from "react";
import { Check, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, EmptyState, IconAction, LoadingState, PageHeader, Pager, Panel, SearchBox, inputClass, money, textAction } from '@/components/ui';
import { toast } from '@/hooks/useToast';
import api from "@/lib/api";
import SubmitExpenseModal, { EXPENSE_CATEGORIES } from "./SubmitExpenseModal";
import { format } from "date-fns";

const COLUMNS = [
  { status: 'PENDING_APPROVAL', title: 'Waiting for you', empty: 'Nothing is waiting.' },
  { status: 'APPROVED', title: 'Ready to pay', empty: 'Nothing to pay.' },
  { status: 'PAID', title: 'Paid', empty: 'Nothing paid yet.' },
  { status: 'REJECTED', title: 'Declined', empty: '' },
];

export default function ExpenseClaims() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [editExpense, setEditExpense] = useState<any>(null);

  const deleteExpenseMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/expenses/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
    onError: () => toast({ title: 'The claim was not deleted', type: 'error' }),
  });

  const {
    data: responseData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["expenses", page, searchTerm, categoryFilter],
    queryFn: async () => {
      const res = await api.get("/expenses", {
        params: {
          page,
          limit: 60,
          search: searchTerm || undefined,
          category: categoryFilter !== "ALL" ? categoryFilter : undefined,
        },
      });
      return res.data;
    },
  });

  const expenses = Array.isArray(responseData?.data) ? responseData.data : [];
  const pagination = responseData?.pagination || { total: 0, page: 1, limit: 60, totalPages: 1 };
  const metrics = responseData?.metrics || { pendingCount: 0, approvedTotal: 0, reimbursedMTD: 0, rejectionRate: 0 };

  const answer = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'APPROVE' | 'REJECT' | 'PAID' }) =>
      action === 'PAID' ? api.put(`/expenses/${id}`, { status: 'PAID' }) : api.post(`/approvals/expense/${id}/action`, { action }),
    onSuccess: (_res, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast({ title: { APPROVE: 'Claim approved', REJECT: 'Claim declined', PAID: 'Marked as paid' }[action], type: 'success' });
    },
    onError: (error: any) => toast({ title: 'That did not work', description: error.response?.data?.message, type: 'error' }),
  });

  const groups = COLUMNS.map((c) => ({ ...c, items: expenses.filter((e: any) => e.status === c.status) }))
    .filter((c) => c.status !== 'REJECTED' || c.items.length > 0);
  const sum = (items: any[]) => items.reduce((n, e) => n + Number(e.amount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense claims"
        description={`${metrics.pendingCount === 0 ? 'Nothing waits' : metrics.pendingCount === 1 ? 'One waits' : `${metrics.pendingCount} wait`} for your answer. ${money(metrics.approvedTotal)} QAR is approved and needs paying. ${money(metrics.reimbursedMTD)} QAR was paid this month.`}
        actions={<Button onClick={() => setShowIssueModal(true)}><Plus className="mr-2 h-4 w-4" />Add a claim</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} placeholder="Name or what it was for" className="w-full sm:w-80" />
        <select aria-label="Category" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} className={`${inputClass} sm:w-60`}>
          <option value="ALL">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {isLoading ? <LoadingState /> : expenses.length === 0 ? (
        <Panel><EmptyState title="No claims here">Claims people send, and claims you add for them, show up on this page.</EmptyState></Panel>
      ) : (
        <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
          {groups.map((g) => (
            <section key={g.status} aria-label={g.title} className="min-w-0">
              <h2 className="mb-3 font-medium">{g.title} <span className="font-normal text-muted-foreground">{g.items.length ? `${money(sum(g.items))} QAR` : ''}</span></h2>
              <div className="space-y-3">
                {g.items.length === 0 && <p className="rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">{g.empty}</p>}
                {g.items.map((e: any) => (
                  <Panel key={e.id}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xl font-medium tabular-nums">{money(e.amount)} QAR</p>
                      {e.receiptUrl
                        ? <a href={e.receiptUrl} target="_blank" rel="noreferrer" className={textAction + ' -my-2'}><FileText className="h-4 w-4" />Receipt</a>
                        : <span className="text-sm text-muted-foreground">No receipt</span>}
                    </div>
                    <p className="mt-2 break-words font-medium">{e.description || e.category}</p>
                    <p className="text-sm text-muted-foreground">{e.employee?.firstName} {e.employee?.lastName}, {format(new Date(e.claimDate || e.createdAt), 'd MMMM')}</p>
                    <p className="text-sm text-muted-foreground">{e.category}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {g.status === 'PENDING_APPROVAL' && (
                        <>
                          <Button size="sm" disabled={answer.isPending} onClick={() => answer.mutate({ id: e.id, action: 'APPROVE' })}><Check className="mr-1.5 h-4 w-4" />Approve</Button>
                          <Button size="sm" variant="outline" className="text-bad-foreground" disabled={answer.isPending} onClick={() => answer.mutate({ id: e.id, action: 'REJECT' })}>Decline</Button>
                        </>
                      )}
                      {g.status === 'APPROVED' && <Button size="sm" variant="outline" disabled={answer.isPending} onClick={() => answer.mutate({ id: e.id, action: 'PAID' })}>Mark as paid</Button>}
                      <span className="ml-auto flex">
                        <IconAction label="Edit claim" onClick={() => { setEditExpense(e); setShowIssueModal(true); }}><Pencil /></IconAction>
                        <IconAction danger label="Delete claim" disabled={deleteExpenseMutation.isPending} onClick={() => window.confirm('Delete this claim? This cannot be undone.') && deleteExpenseMutation.mutate(e.id)}><Trash2 /></IconAction>
                      </span>
                    </div>
                  </Panel>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Pager page={page} totalPages={pagination.totalPages} total={pagination.total} noun="claims" onChange={setPage} />

      <SubmitExpenseModal
        isOpen={showIssueModal}
        onClose={() => { setShowIssueModal(false); setEditExpense(null); }}
        onSuccess={refetch}
        initialData={editExpense}
      />
    </div>
  );
}
