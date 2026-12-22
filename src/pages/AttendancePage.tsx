import { useState, useMemo } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance, useUpsertAttendance } from "@/hooks/useAttendance";
import type { AttendanceStatus } from "@/hooks/useAttendance";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

export default function AttendancePage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const { data: employees, isLoading: empLoading } = useEmployees();
  const { data: attendance, isLoading: attLoading } = useAttendance(year, month);
  const upsertAttendance = useUpsertAttendance();

  const daysInMonth = getDaysInMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const attendanceMap = useMemo(() => {
    const map: Record<string, Record<string, AttendanceStatus>> = {};
    attendance?.forEach((a) => {
      if (!map[a.employee_id]) map[a.employee_id] = {};
      map[a.employee_id][a.date] = a.status;
    });
    return map;
  }, [attendance]);

  const getDateStr = (day: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const cycleStatus = (employeeId: string, day: number) => {
    const dateStr = getDateStr(day);
    const current = attendanceMap[employeeId]?.[dateStr];
    const currentIdx = current ? statuses.indexOf(current) : -1;
    const nextStatus = statuses[(currentIdx + 1) % statuses.length];
    upsertAttendance.mutate({ employee_id: employeeId, date: dateStr, status: nextStatus });
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Attendance</h1>
        <p className="text-muted-foreground mt-1">Track daily attendance for all employees</p>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="font-display text-lg font-semibold min-w-[160px] text-center">
          {format(currentDate, "MMMM yyyy")}
        </span>
        <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
      </div>

      {/* Legend */}
      <div className="flex gap-3 flex-wrap">
        {statuses.map((s) => (
          <div key={s} className="flex items-center gap-1.5 text-xs">
            <span className={`inline-block w-6 h-6 rounded text-center leading-6 text-[10px] font-semibold ${statusClasses[s]}`}>
              {statusLabels[s]}
            </span>
            <span className="capitalize text-muted-foreground">{s}</span>
          </div>
        ))}
      </div>

      {/* Grid */}
      {empLoading || attLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-xl border bg-card overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="sticky left-0 bg-card z-10 px-3 py-2 text-left font-medium min-w-[150px]">Employee</th>
                {days.map((d) => {
                  const dayDate = new Date(year, month, d);
                  const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                  return (
                    <th key={d} className={`px-1 py-2 text-center font-medium min-w-[32px] ${isWeekend ? "bg-muted/50" : ""}`}>
                      {d}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {employees?.map((emp) => (
                <tr key={emp.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="sticky left-0 bg-card z-10 px-3 py-2 font-medium truncate max-w-[150px]">
                    {emp.full_name}
                  </td>
                  {days.map((d) => {
                    const dateStr = getDateStr(d);
                    const status = attendanceMap[emp.id]?.[dateStr];
                    return (
                      <td key={d} className="px-0.5 py-1 text-center">
                        <button
                          className={`w-7 h-7 rounded text-[10px] font-semibold transition-colors cursor-pointer hover:opacity-80 ${
                            status ? statusClasses[status] : "bg-muted/30 text-muted-foreground hover:bg-muted"
                          }`}
                          onClick={() => cycleStatus(emp.id, d)}
                          title={`Click to mark attendance for ${emp.full_name} on ${dateStr}`}
                        >
                          {status ? statusLabels[status] : "–"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
