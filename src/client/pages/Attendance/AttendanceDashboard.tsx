import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar as CalendarIcon,
  Clock,
  HardDriveDownload,
  Search,
  Moon,
  CheckCircle2,
  UserX,
  Calculator,
} from "lucide-react";
import api from "@/lib/api";
import { StatusCard } from "@/components/ui/StatusCard";
import { DataTable } from "@/components/ui/DataTable";
import BiometricSyncModal from "@/components/attendance/BiometricSyncModal";
import { format } from "date-fns";

export default function AttendanceDashboard() {
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [isRamadanActive, setIsRamadanActive] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["attendance", selectedDate, isRamadanActive, page, searchTerm],
    queryFn: async () => {
      const res = await api.get("/attendance/daily", {
        params: {
          date: selectedDate,
          isRamadan: isRamadanActive,
          page,
          limit: 50,
          search: searchTerm || undefined,
        },
      });
      return res.data.data;
    },
  });

  const attendanceData = data?.records || [];
  const metrics = data?.metrics || { onTime: 0, late: 0, absent: 0, overtimeHours: 0 };
  const pagination = data?.pagination || { total: 0, page: 1, limit: 50, totalPages: 1 };

  const columns = [
    {
      header: "Employee",
      accessor: (row: any) => (
        <div>
          <div className="font-medium text-foreground">{row.employee?.firstName} {row.employee?.lastName}</div>
          <div className="text-xs text-muted-foreground">{row.employee?.empCode}</div>
        </div>
      ),
    },
    {
      header: "Check-In",
      accessor: (row: any) =>
        row.checkIn ? (
          format(new Date(row.checkIn), "hh:mm a")
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      header: "Check-Out",
      accessor: (row: any) =>
        row.checkOut ? (
          format(new Date(row.checkOut), "hh:mm a")
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      header: "Regular Hrs",
      accessor: (row: any) => (
        <span className="font-mono">
          {Number(row.regularHours).toFixed(2)}h
        </span>
      ),
    },
    {
      header: "Overtime Hrs",
      accessor: (row: any) => (
        <span
          className={`font-mono ${row.overtimeHours > 0 ? "text-primary font-bold" : ""}`}
        >
          {Number(row.overtimeHours).toFixed(2)}h
        </span>
      ),
    },
    {
      header: "Overtime Pay (QAR)",
      accessor: (row: any) => (
        <span
          className={`font-mono ${row.overtimePay > 0 ? "text-green-600 font-bold" : ""}`}
        >
          {Number(row.overtimePay).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: (row: any) => {
        if (!row.checkIn)
          return (
            <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">
              ABSENT
            </span>
          );
        
        const checkInHour = new Date(row.checkIn).getHours();
        const checkInMinute = new Date(row.checkIn).getMinutes();
        const isLate = checkInHour > 8 || (checkInHour === 8 && checkInMinute > 15);

        if (isLate)
          return (
            <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
              LATE
            </span>
          );
        return (
          <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
            ON TIME
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Attendance & Shifts
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage daily logs and track exact working hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Ramadan Toggle */}
          <div className="flex items-center space-x-2 bg-card border border-border px-2.5 py-1.5 rounded-lg shadow-xs text-xs">
            <Moon
              className={`h-3.5 w-3.5 ${isRamadanActive ? "text-primary" : "text-muted-foreground"}`}
            />
            <label className="font-medium cursor-pointer flex items-center">
              <span className="mr-1.5">Ramadan</span>
              <div className="relative inline-block w-8 align-middle select-none transition duration-200 ease-in">
                <input
                  type="checkbox"
                  checked={isRamadanActive}
                  onChange={(e) => setIsRamadanActive(e.target.checked)}
                  className="toggle-checkbox absolute block w-4 h-4 rounded-full bg-white border-2 appearance-none cursor-pointer border-gray-300 checked:right-0 checked:border-primary transition-all"
                  style={{ right: isRamadanActive ? "0" : "50%" }}
                />
                <div
                  className={`toggle-label block overflow-hidden h-4 rounded-full ${isRamadanActive ? "bg-primary/50" : "bg-muted"}`}
                ></div>
              </div>
            </label>
          </div>

          <div className="flex items-center bg-card border border-border px-2.5 py-1.5 rounded-lg shadow-xs text-xs">
            <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-medium focus:outline-none"
            />
          </div>

          <button
            onClick={() => setIsSyncModalOpen(true)}
            className="flex items-center px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-xs text-xs font-semibold"
          >
            <HardDriveDownload className="h-3.5 w-3.5 mr-1.5" />
            Sync Device
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatusCard
          title="On Time"
          value={metrics.onTime}
          icon={CheckCircle2}
          variant="success"
        />
        <StatusCard
          title="Late Arrivals"
          value={metrics.late}
          icon={Clock}
          variant="warning"
        />
        <StatusCard
          title="Absent"
          value={metrics.absent}
          icon={UserX}
          variant="danger"
        />
        <StatusCard
          title="Total Overtime (Hrs)"
          value={metrics.overtimeHours.toFixed(1)}
          icon={Calculator}
          variant="primary"
        />
      </div>

      <DataTable
        data={attendanceData}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Filter by Employee or Code..."
        onSearch={(term) => {
          setSearchTerm(term);
          setPage(1);
        }}
        serverSide={true}
        totalRecords={pagination.total}
        currentPage={pagination.page}
        onPageChange={setPage}
        emptyMessage={`No attendance records found for ${selectedDate}. Check your filter or click 'Sync Device'.`}
      />

      <BiometricSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onSyncComplete={refetch}
      />
    </div>
  );
}
