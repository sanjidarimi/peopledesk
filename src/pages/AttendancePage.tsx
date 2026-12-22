import { useState, useMemo } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance, useUpsertAttendance } from "@/hooks/useAttendance";
import type { AttendanceStatus } from "@/hooks/useAttendance";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { format, getDaysInMonth } from "date-fns";

const statuses: AttendanceStatus[] = ["present", "late", "absent", "leave", "weekend"];

const statusLabels: Record<AttendanceStatus, string> = {
  present: "P",
  late: "L",
  absent: "A",
  leave: "LV",
  weekend: "W",
};

const statusClasses: Record<AttendanceStatus, string> = {
  present: "attendance-present",
  late: "attendance-late",
  absent: "attendance-absent",
  leave: "attendance-leave",
  weekend: "attendance-weekend",
};

const summaryStickyRight: Record<AttendanceStatus, string> = {
  present: "right-[144px]",
  late: "right-[108px]",
  absent: "right-[72px]",
  leave: "right-[36px]",
  weekend: "right-0",
};

function escapeCsvValue(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

type StatusCounts = Record<AttendanceStatus, number>;

function createEmptyCounts(): StatusCounts {
  return {
    present: 0,
    late: 0,
    absent: 0,
    leave: 0,
    weekend: 0,
  };
}

export default function AttendancePage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

  const {
    data: employees,
    isLoading: empLoading,
    isError: empIsError,
    error: empError,
  } = useEmployees();
  const {
    data: attendance,
    isLoading: attLoading,
    isError: attIsError,
    error: attError,
  } = useAttendance(year, month);
  const upsertAttendance = useUpsertAttendance();

  const daysInMonth = getDaysInMonth(currentDate);
  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth],
  );

  const attendanceMap = useMemo(() => {
    const map: Record<string, Record<string, AttendanceStatus>> = {};
    attendance?.forEach((a) => {
      if (!map[a.employee_id]) map[a.employee_id] = {};
      map[a.employee_id][a.date] = a.status;
    });
    return map;
  }, [attendance]);

  const getDateStr = (day: number) =>
    `${monthKey}-${String(day).padStart(2, "0")}`;

  const summaryByEmployee = useMemo(() => {
    const result: Record<string, StatusCounts> = {};
    employees?.forEach((emp) => {
      const counts = createEmptyCounts();
      const empRecords = attendanceMap[emp.id];
      if (empRecords) {
        days.forEach((d) => {
          const status = empRecords[`${monthKey}-${String(d).padStart(2, "0")}`];
          if (status) {
            counts[status] += 1;
          }
        });
      }
      result[emp.id] = counts;
    });
    return result;
  }, [employees, attendanceMap, days, monthKey]);

  const cycleStatus = (employeeId: string, day: number) => {
    const dateStr = getDateStr(day);
    const current = attendanceMap[employeeId]?.[dateStr];
    const currentIdx = current ? statuses.indexOf(current) : -1;
    const nextStatus = statuses[(currentIdx + 1) % statuses.length];
    upsertAttendance.mutate({ employee_id: employeeId, date: dateStr, status: nextStatus });
  };

  const handleExportCsv = () => {
    if (!employees || employees.length === 0) return;

    const headers = [
      "Employee",
      "Role",
      ...days.map((d) => `${monthKey}-${String(d).padStart(2, "0")}`),
      "Present",
      "Late",
      "Absent",
      "Leave",
      "Weekend",
    ];

    const rows = employees.map((emp) => {
      const counts = summaryByEmployee[emp.id] ?? createEmptyCounts();
      const dayCells = days.map((d) => {
        const status = attendanceMap[emp.id]?.[getDateStr(d)];
        return status ? statusLabels[status] : "";
      });
      return [
        emp.full_name,
        emp.role,
        ...dayCells,
        counts.present,
        counts.late,
        counts.absent,
        counts.leave,
        counts.weekend,
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvValue).join(","))
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csvContent}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${monthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const isLoading = empLoading || attLoading;
  const hasError = empIsError || attIsError;
  const errorMessage =
    empError instanceof Error
      ? empError.message
      : attError instanceof Error
        ? attError.message
        : "An unexpected error occurred while loading attendance.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Attendance</h1>
          <p className="text-muted-foreground mt-1">
            Track daily attendance for all employees
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleExportCsv}
          disabled={isLoading || hasError || !employees || employees.length === 0}
        >
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={prevMonth} aria-label="Previous month">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-display text-lg font-semibold min-w-[160px] text-center">
          {format(currentDate, "MMMM yyyy")}
        </span>
        <Button variant="outline" size="icon" onClick={nextMonth} aria-label="Next month">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Legend */}
      <div className="flex gap-3 flex-wrap">
        {statuses.map((s) => (
          <div key={s} className="flex items-center gap-1.5 text-xs">
            <span
              className={`inline-block w-6 h-6 rounded text-center leading-6 text-[10px] font-semibold ${statusClasses[s]}`}
            >
              {statusLabels[s]}
            </span>
            <span className="capitalize text-muted-foreground">{s}</span>
          </div>
        ))}
      </div>

      {/* Error State */}
      {hasError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load attendance</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Grid */}
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !employees || employees.length === 0 ? (
        <div className="rounded-xl border bg-card py-12 text-center text-sm text-muted-foreground">
          No employees found to display attendance.
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b">
                <th className="sticky left-0 bg-card z-20 px-3 py-2 text-left font-medium min-w-[150px] border-r">
                  Employee
                </th>
                {days.map((d) => {
                  const dayDate = new Date(year, month, d);
                  const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                  return (
                    <th
                      key={d}
                      className={`px-1 py-2 text-center font-medium min-w-[32px] ${
                        isWeekend ? "bg-muted/50" : ""
                      }`}
                    >
                      {d}
                    </th>
                  );
                })}
                {statuses.map((s, idx) => (
                  <th
                    key={s}
                    title={`Total ${s}`}
                    className={`sticky ${summaryStickyRight[s]} z-20 w-[36px] min-w-[36px] bg-card px-1 py-2 text-center font-semibold uppercase ${
                      idx === 0 ? "border-l" : ""
                    }`}
                  >
                    {statusLabels[s]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const counts = summaryByEmployee[emp.id] ?? createEmptyCounts();
                return (
                  <tr key={emp.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="sticky left-0 bg-card z-10 px-3 py-2 font-medium truncate max-w-[150px] border-r">
                      {emp.full_name}
                    </td>
                    {days.map((d) => {
                      const dateStr = getDateStr(d);
                      const status = attendanceMap[emp.id]?.[dateStr];
                      return (
                        <td key={d} className="px-0.5 py-1 text-center">
                          <button
                            className={`w-7 h-7 rounded text-[10px] font-semibold transition-colors cursor-pointer hover:opacity-80 ${
                              status
                                ? statusClasses[status]
                                : "bg-muted/30 text-muted-foreground hover:bg-muted"
                            }`}
                            onClick={() => cycleStatus(emp.id, d)}
                            title={`Click to mark attendance for ${emp.full_name} on ${dateStr}`}
                          >
                            {status ? statusLabels[status] : "–"}
                          </button>
                        </td>
                      );
                    })}
                    {statuses.map((s, idx) => (
                      <td
                        key={s}
                        className={`sticky ${summaryStickyRight[s]} z-10 w-[36px] min-w-[36px] bg-card px-1 py-2 text-center font-semibold tabular-nums ${
                          idx === 0 ? "border-l" : ""
                        } ${counts[s] > 0 ? "text-foreground" : "text-muted-foreground/60"}`}
                        title={`${emp.full_name}: ${counts[s]} ${s}`}
                      >
                        {counts[s]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
