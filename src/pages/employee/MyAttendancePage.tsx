import { useMemo, useState } from "react";
import { format, getDaysInMonth } from "date-fns";
import { AlertCircle, CalendarCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyAttendance } from "@/hooks/useAttendance";
import type { AttendanceStatus } from "@/hooks/useAttendance";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const STATUSES: AttendanceStatus[] = ["present", "late", "absent", "leave", "weekend"];

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
  leave: "Leave",
  weekend: "Weekend",
};

const STATUS_SHORT_LABELS: Record<AttendanceStatus, string> = {
  present: "P",
  late: "L",
  absent: "A",
  leave: "LV",
  weekend: "W",
};

const STATUS_CLASSES: Record<AttendanceStatus, string> = {
  present: "attendance-present",
  late: "attendance-late",
  absent: "attendance-absent",
  leave: "attendance-leave",
  weekend: "attendance-weekend",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MyAttendancePage() {
  const { employeeId } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const { data: attendance, isLoading, isError, error } = useMyAttendance(year, month);

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOffset = new Date(year, month, 1).getDay();

  const attendanceByDate = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    attendance?.forEach((record) => {
      map[record.date] = record.status;
    });
    return map;
  }, [attendance]);

  const counts = useMemo(() => {
    const summary: Record<AttendanceStatus, number> = {
      present: 0,
      late: 0,
      absent: 0,
      leave: 0,
      weekend: 0,
    };
    attendance?.forEach((record) => {
      summary[record.status] += 1;
    });
    return summary;
  }, [attendance]);

  const getDateStr = (day: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  if (!employeeId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">My Attendance</h1>
          <p className="text-muted-foreground mt-1">
            View your monthly attendance record
          </p>
        </div>
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2 text-lg">
              <CalendarCheck className="h-5 w-5 text-muted-foreground" />
              No linked employee record
            </CardTitle>
            <CardDescription>
              Your login account is not linked to an employee record yet. Please
              contact your administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">My Attendance</h1>
        <p className="text-muted-foreground mt-1">
          Read-only view of your monthly attendance history
        </p>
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

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load attendance</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary Cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {STATUSES.map((status) => (
          <Card key={status}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{STATUS_LABELS[status]}</p>
                {isLoading ? (
                  <Skeleton className="h-7 w-10 mt-1" />
                ) : (
                  <p className="font-display text-2xl font-bold">{counts[status]}</p>
                )}
              </div>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold ${STATUS_CLASSES[status]}`}
              >
                {STATUS_SHORT_LABELS[status]}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Calendar Grid */}
      {isLoading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base">Monthly Calendar</CardTitle>
            {attendance && attendance.length === 0 && (
              <CardDescription>
                No attendance records have been logged for this month yet.
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 mb-2">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-medium text-muted-foreground py-1"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="h-14 sm:h-16" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const dateStr = getDateStr(day);
                const status = attendanceByDate[dateStr];
                return (
                  <div
                    key={dateStr}
                    className={`h-14 sm:h-16 rounded-lg border p-1.5 flex flex-col justify-between ${
                      status ? `${STATUS_CLASSES[status]} border-transparent` : "bg-muted/30"
                    }`}
                    title={status ? `${dateStr}: ${STATUS_LABELS[status]}` : `${dateStr}: Not marked`}
                  >
                    <span className="text-xs font-semibold">{day}</span>
                    <span className="text-[10px] font-medium self-end">
                      {status ? STATUS_SHORT_LABELS[status] : "–"}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
