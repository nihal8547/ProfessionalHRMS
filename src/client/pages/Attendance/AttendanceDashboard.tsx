import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Moon, QrCode, RefreshCw } from "lucide-react";
import { addDays, format, isSameDay } from "date-fns";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import BiometricSyncModal from "@/components/attendance/BiometricSyncModal";
import QrCodeModal from "@/components/attendance/QrCodeModal";
import { Button, Choices, EmptyState, Figures, IconAction, LoadingState, PageHeader, Person, SearchBox } from "@/components/ui";

const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;
const lateBy = (checkIn: Date) => {
  const minutes = checkIn.getHours() * 60 + checkIn.getMinutes() - 8 * 60;
  return minutes > 15 ? minutes : 0;
};
const lateText = (m: number) => (m < 60 ? `${m} min late` : `${Math.floor(m / 60)} h ${m % 60} min late`);

export default function AttendanceDashboard() {
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [isRamadanActive, setIsRamadanActive] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const { hasPermission } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [show, setShow] = useState<"ALL" | "LATE" | "OUT" | "LEAVE">("ALL");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["attendance", selectedDate, isRamadanActive, page, searchTerm],
    queryFn: async () => {
      const res = await api.get("/attendance/daily", {
        params: {
          date: selectedDate,
          isRamadan: isRamadanActive,
          page,
          limit: 100,
          search: searchTerm || undefined,
        },
      });
      return res.data.data;
    },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const res = await api.get("/employees?limit=1000");
      return res.data.data;
    },
  });

  const attendanceData: any[] = data?.records || [];
  const metrics = data?.metrics || { onTime: 0, late: 0, absent: 0, overtimeHours: 0 };
  const pagination = data?.pagination || { total: 0, page: 1, limit: 100, totalPages: 1 };

  const day = new Date(`${selectedDate}T00:00:00`);
  const now = new Date();
  const isToday = isSameDay(day, now);

  const rows = useMemo(() => {
    const punched = new Map(attendanceData.map((r) => [r.employee?.id, r]));
    const term = searchTerm.trim().toLowerCase();
    // The daily list holds only people with a punch, so add everyone else from the employee list.
    const rest = pagination.totalPages > 1 ? [] : employees.filter((e: any) =>
      !punched.has(e.id) &&
      !["TERMINATED", "RESIGNED"].includes(e.status) &&
      (!term || `${e.firstName} ${e.lastName} ${e.empCode}`.toLowerCase().includes(term))
    );
    return [
      ...attendanceData.map((r) => ({
        person: r.employee,
        record: r,
        state: !r.checkIn ? "OUT" : lateBy(new Date(r.checkIn)) ? "LATE" : "IN",
      })),
      ...rest.map((e: any) => ({ person: e, record: null, state: e.status === "ON_LEAVE" ? "LEAVE" : "OUT" })),
    ];
  }, [attendanceData, employees, searchTerm, pagination.totalPages]);

  const count = (state: string) => rows.filter((r) => r.state === state).length;
  const shown = rows.filter((r) => show === "ALL" || r.state === show);

  // The ruler covers the earliest punch to the latest one, and at least 06:00 to 18:00.
  const hours = attendanceData.flatMap((r) => [r.checkIn, r.checkOut].filter(Boolean).map((t: string) => hourOf(new Date(t))));
  const from = Math.max(0, Math.floor(Math.min(6, ...hours)));
  const to = Math.min(24, Math.ceil(Math.max(18, ...hours, isToday ? hourOf(now) : 0)));
  const at = (h: number) => ((h - from) / (to - from)) * 100;
  const ticks = Array.from({ length: Math.ceil((to - from) / 2) }, (_, i) => from + i * 2);
  const move = (days: number) => { setSelectedDate(format(addDays(day, days), "yyyy-MM-dd")); setPage(1); };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${metrics.presentCount ?? attendanceData.length} of ${metrics.totalScheduled ?? employees.length} ${isToday ? "are in" : "came in"}`}
        description={`${format(day, "EEEE, d MMMM")}${isToday ? `, ${format(now, "HH:mm")}` : ""}. Each bar shows when a person came in and left.`}
        actions={
          <>
            {hasPermission("attendance", "approve") && <Button onClick={() => setIsQrOpen(true)}><QrCode className="h-[1.125rem] w-[1.125rem]" />Show QR code</Button>}
            <Button variant="outline" onClick={() => setIsSyncModalOpen(true)}><RefreshCw className="h-[1.125rem] w-[1.125rem]" />Bring in punches</Button>
          </>
        }
      />

      <Figures
        items={[
          { value: count("IN"), label: "came on time" },
          { value: count("LATE"), label: "came late" },
          { value: count("OUT"), label: isToday ? "have not punched in" : "did not punch in", bad: count("OUT") > 0 },
          { value: `${Number(metrics.overtimeHours || 0).toFixed(1)} h`, label: isToday ? "overtime so far" : "overtime" },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Choices
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: "ALL", label: "Everyone" },
            { value: "LATE", label: `Late ${count("LATE")}` },
            { value: "OUT", label: `Not in ${count("OUT")}` },
            { value: "LEAVE", label: `On leave ${count("LEAVE")}` },
          ]}
        />
        <SearchBox value={searchTerm} onChange={(term) => { setSearchTerm(term); setPage(1); }} placeholder="Name or employee code" className="max-w-[300px]" />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button variant={isRamadanActive ? "secondary" : "ghost"} aria-pressed={isRamadanActive} onClick={() => setIsRamadanActive(!isRamadanActive)}>
            <Moon className="h-[1.125rem] w-[1.125rem]" />{isRamadanActive ? "Ramadan hours on" : "Ramadan hours"}
          </Button>
          <IconAction label="Day before" onClick={() => move(-1)}><ChevronLeft /></IconAction>
          <input type="date" aria-label="Day" value={selectedDate} onChange={(e) => e.target.value && setSelectedDate(e.target.value)} className="min-h-[2.875rem] rounded-lg border border-input bg-card px-3 text-sm" />
          <IconAction label="Day after" onClick={() => move(1)}><ChevronRight /></IconAction>
        </div>
      </div>

      {isLoading ? <LoadingState /> : (
        <section className="rounded-2xl bg-card px-4 py-5 sm:px-6">
          {shown.length === 0 ? (
            <EmptyState title="Nobody to show">Choose another day or clear the search.</EmptyState>
          ) : (
            <>
              <div aria-hidden="true" className="ml-[12.75rem] hidden h-7 text-sm text-muted-foreground md:block">
                <div className="relative">
                  {ticks.map((h) => <span key={h} className="absolute" style={{ left: `${at(h)}%` }}>{String(h).padStart(2, "0")}:00</span>)}
                </div>
              </div>
              <ul>
                {shown.map(({ person, record, state }) => {
                  const start = record?.checkIn ? new Date(record.checkIn) : null;
                  const end = record?.checkOut ? new Date(record.checkOut) : null;
                  const late = start ? lateBy(start) : 0;
                  const overtime = Number(record?.overtimeHours) || 0;
                  const worked = (Number(record?.regularHours) || 0) + overtime;
                  const left = start ? at(hourOf(start)) : 0;
                  const right = end ? (isSameDay(start!, end) ? at(hourOf(end)) : 100) : isToday ? at(hourOf(now)) : left;
                  const text = start && [
                    end ? `${format(start, "HH:mm")} to ${format(end, "HH:mm")}` : format(start, "HH:mm"),
                    !end && (isToday ? "still here" : "no punch out"),
                    late ? lateText(late) : end && worked > 0 && `${Number(worked.toFixed(1))} h`,
                    overtime > 0 && `${Number(overtime.toFixed(1))} h overtime`,
                    Number(record.overtimePay) > 0 && `${Number(record.overtimePay).toFixed(2)} QAR`,
                  ].filter(Boolean).join(", ");
                  return (
                    <li key={record?.id || person?.id} className="flex flex-col gap-2 border-b border-border py-2.5 last:border-b-0 md:flex-row md:items-center md:gap-4">
                      <div className="shrink-0 md:w-[11.75rem]"><Person name={`${person?.firstName} ${person?.lastName}`} detail={<>{person?.department || "General"}, {person?.empCode}{record?.checkInPlace && <span className="block truncate">QR at {record.checkInPlace}</span>}</>} /></div>
                      {start ? (
                        <div className="relative h-9 min-w-0 flex-1 rounded-lg bg-muted">
                          {ticks.slice(1).map((h) => <span key={h} className="absolute inset-y-0 w-px bg-border" style={{ left: `${at(h)}%` }} />)}
                          <div
                            title={text || undefined}
                            className={cn("absolute inset-y-1 rounded-md", late ? "bg-ochre-400" : "bg-primary")}
                            style={{ left: `${left}%`, width: `${Math.max(1, right - left)}%` }}
                          />
                          <span
                            className={cn("absolute inset-y-0 flex items-center whitespace-nowrap px-3 text-sm font-medium", right - left < 42 ? "text-foreground" : late ? "text-[#2B1D00]" : "text-primary-foreground")}
                            style={right - left < 42 ? (right < 55 ? { left: `${right}%` } : { right: `${100 - left}%` }) : { left: `${left}%` }}
                          >
                            {text}
                          </span>
                        </div>
                      ) : (
                        <div className={cn("flex h-9 min-w-0 flex-1 items-center rounded-lg px-3 text-sm", state === "LEAVE" ? "bg-muted text-muted-foreground" : "bg-bad text-bad-foreground")}>
                          {state === "LEAVE" ? "On leave" : <>No punch{isToday ? " today" : ""}{person?.phone ? `. Call ${person.phone}` : ""}</>}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
              <span>Page {pagination.page} of {pagination.totalPages}, {pagination.total} people</span>
              <span className="flex gap-2">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Back</Button>
                <Button variant="outline" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
              </span>
            </div>
          )}
        </section>
      )}

      {isQrOpen && <QrCodeModal onClose={() => { setIsQrOpen(false); refetch(); }} />}
      <BiometricSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onSyncComplete={refetch}
      />
    </div>
  );
}
