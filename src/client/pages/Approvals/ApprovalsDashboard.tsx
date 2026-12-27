import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import api from "../../lib/api";
import { Avatar, Button, Choices, EmptyState, KeyValues, LoadingState, PageHeader, plain } from "../../components/ui";
import { ActionModal } from "../../components/ui/ActionModal";
import { cn } from "../../lib/utils";

const TYPES = ["ALL", "LEAVE", "EXPENSE", "OVERTIME", "LOAN"];
const day = (value?: string) => (value ? format(new Date(value), "d MMM yyyy") : "-");
const qar = (value: unknown) => `${Number(value || 0).toLocaleString()} QAR`;

/** The facts an approver needs, by kind of request. */
function facts(item: ApprovalItem): [string, React.ReactNode][] {
  const raw = item.raw || {};
  const base: [string, React.ReactNode][] = [
    ["Department", item.employee.department],
    ["Staff number", item.employee.empCode],
  ];
  if (item.type === "LEAVE") {
    return [["First day", day(raw.startDate)], ["Last day", day(raw.endDate)], ["Days", Number(raw.daysRequested || 0)], ...base];
  }
  if (item.type === "LOAN") {
    return [["Amount", qar(raw.totalAmount)], ["Taken from salary each month", qar(raw.monthlyDeduction)], ["Months", raw.installments ?? "-"], ...base];
  }
  if (item.type === "EXPENSE") {
    return [["Amount", qar(raw.amount)], ["Spent on", day(raw.claimDate)], ["Kind", raw.category || "-"], ["Receipt", raw.receiptUrl || raw.receiptAttached ? "Attached" : "Missing"], ...base];
  }
  return [["Date worked", day(raw.date)], ["Hours", Number(raw.hours || 0)], ["Rate", raw.multiplier ? `${Number(raw.multiplier)}x` : "-"], ["Pay", qar(raw.totalAmount)], ...base];
}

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
  raw?: any;
}

export default function ApprovalsDashboard() {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
      queryClient.invalidateQueries({ queryKey: ["pending-approvals-count"] });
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

  const selected = filteredApprovals.find((a) => a.id === selectedId) || filteredApprovals[0];
  const reason = selected?.raw?.reason || selected?.raw?.description;
  // The API sends "ANNUAL Leave"; show it as "Annual leave"
  const what = (a: ApprovalItem) => (a.type === "LEAVE" ? plain(a.details) : a.details);
  const name = (a: ApprovalItem) => `${a.employee.firstName} ${a.employee.lastName}`;
  const count = (type: string) => (type === "ALL" ? approvals.length : approvals.filter((a) => a.type === type).length);

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={approvals.length === 0 ? "Nothing is waiting for you" : `${approvals.length} ${approvals.length === 1 ? "request needs" : "requests need"} your answer`}
        description="Pick a request, read the facts, then answer."
      />

      <Choices
        label="Kind of request"
        value={filterType}
        onChange={setFilterType}
        options={TYPES.map((type) => ({ value: type, label: `${type === "ALL" ? "All" : plain(type)} ${count(type)}` }))}
      />

      {!selected ? (
        <div className="rounded-2xl bg-card">
          <EmptyState title="All answered">New requests for leave, loans, expenses and overtime will show here.</EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <ul className="space-y-1 rounded-2xl bg-card p-2">
            {filteredApprovals.map((item) => {
              const active = item.id === selected.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedId(item.id);
                      if (window.innerWidth < 1024) setTimeout(() => document.getElementById("request-detail")?.scrollIntoView({ block: "start" }), 50);
                    }}
                    className={cn("flex w-full items-center gap-3 rounded-xl p-3.5 text-left", active ? "bg-soft" : "hover:bg-muted/60")}
                  >
                    <Avatar name={name(item)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{what(item)}, {item.amountOrDuration}</span>
                      <span className="block truncate text-xs text-muted-foreground">{name(item)}, asked {formatDistanceToNow(new Date(item.date), { addSuffix: true })}</span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-muted-foreground">{plain(item.type)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <section id="request-detail" className="scroll-mt-4 rounded-2xl bg-card p-6 lg:sticky lg:top-0">
            <p className="text-sm text-muted-foreground">{name(selected)} asks for</p>
            <h2 className="text-2xl font-medium">{what(selected)}</h2>
            <p className="mt-1 text-base">{selected.amountOrDuration}</p>
            {reason && <p className="mt-4 rounded-xl bg-muted/60 px-4 py-3.5 text-sm">{reason}</p>}
            <KeyValues className="mt-4" items={facts(selected)} />
            {selected.raw?.receiptUrl && (
              <a href={selected.raw.receiptUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-[2.5rem] items-center text-sm font-medium text-primary hover:underline">Open the receipt</a>
            )}
            <div className="mt-5 flex gap-2.5">
              <Button className="flex-1" onClick={() => handleAction(selected.type, selected.id, "APPROVE")} disabled={actionMutation.isPending}>
                <Check className="h-[1.125rem] w-[1.125rem]" /> Approve
              </Button>
              <Button className="flex-1" variant="destructive" onClick={() => handleAction(selected.type, selected.id, "REJECT")} disabled={actionMutation.isPending}>
                <X className="h-[1.125rem] w-[1.125rem]" /> Decline
              </Button>
            </div>
          </section>
        </div>
      )}

      <ActionModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleModalConfirm}
        title={modalState.action === "APPROVE" ? "Approve this request?" : "Decline this request?"}
        message={selected ? `${name(selected)}: ${what(selected)}, ${selected.amountOrDuration}.` : ""}
        type="confirm"
        confirmText={modalState.action === "APPROVE" ? "Approve" : "Decline"}
        cancelText="Go back"
        isDanger={modalState.action === "REJECT"}
      />
    </div>
  );
}
