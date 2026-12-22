import { useState } from "react";
import { format, subDays } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, Download } from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useReports } from "@/hooks/useReports";
import { downloadCsv } from "@/lib/csv";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
];

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
      {message}
    </div>
  );
}

function ReportsPageContent() {
  const today = new Date();
  const [startDate, setStartDate] = useState(format(subDays(today, 29), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(today, "yyyy-MM-dd"));

  const { data, isLoading, isError, error } = useReports({ startDate, endDate });

  const handleExportSummary = () => {
    if (!data) return;
    const rows: (string | number)[][] = [
      ["Date Range", `${startDate} to ${endDate}`],
      ["Total Employees", data.kpis.totalEmployees],
      ["Active Projects", data.kpis.totalProjects],
      ["Total Tasks", data.kpis.totalTasks],
      ["Completed Tasks", data.kpis.completedTasks],
      ["Overdue Tasks", data.kpis.overdueTasks],
      ["Pending Leave Requests", data.kpis.pendingLeaves],
      [],
      ["Employee Workload", "Active Tasks"],
      ...data.workloadByEmployee.map((w) => [w.employee, w.activeTasks]),
    ];
    downloadCsv(`peopledesk-report-${startDate}-to-${endDate}.csv`, ["Metric", "Value"], rows);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Reports &amp; Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Insights across attendance, leave, projects, tasks, and team workload
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-[150px]"
            aria-label="Start date"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-[150px]"
            aria-label="End date"
          />
          <Button variant="outline" onClick={handleExportSummary} disabled={!data}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load analytics</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* KPI Strip */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Employees", value: data?.kpis.totalEmployees ?? 0 },
          { label: "Projects", value: data?.kpis.totalProjects ?? 0 },
          { label: "Total Tasks", value: data?.kpis.totalTasks ?? 0 },
          { label: "Completed", value: data?.kpis.completedTasks ?? 0 },
          { label: "Overdue", value: data?.kpis.overdueTasks ?? 0 },
          { label: "Pending Leaves", value: data?.kpis.pendingLeaves ?? 0 },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              {isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {kpi.value}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Attendance Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-display text-lg">Attendance Trend</CardTitle>
            <CardDescription>Daily counts of present, late, absent, and leave</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : !data || data.attendanceTrend.length === 0 ? (
              <EmptyChart message="No attendance records in this date range." />
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.attendanceTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="present" name="Present" fill="#10b981" stackId="a" />
                    <Bar dataKey="late" name="Late" fill="#f59e0b" stackId="a" />
                    <Bar dataKey="leave" name="Leave" fill="#3b82f6" stackId="a" />
                    <Bar dataKey="absent" name="Absent" fill="#ef4444" stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leave Requests Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Leave by Type</CardTitle>
            <CardDescription>Leave requests submitted within selected range</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !data || data.leaveByType.length === 0 ? (
              <EmptyChart message="No leave requests in this date range." />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.leaveByType}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {data.leaveByType.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Project Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Project Status</CardTitle>
            <CardDescription>Active (non-archived) projects by status</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !data || data.projectByStatus.length === 0 ? (
              <EmptyChart message="No active projects to display." />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.projectByStatus}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      label
                    >
                      {data.projectByStatus.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tasks by Status */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Tasks by Status</CardTitle>
            <CardDescription>Overall task breakdown across statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !data || data.taskByStatus.length === 0 ? (
              <EmptyChart message="No tasks created yet." />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.taskByStatus}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Tasks" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Employee Workload */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Team Workload</CardTitle>
            <CardDescription>Active (non-completed) assigned tasks per employee</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !data || data.workloadByEmployee.length === 0 ? (
              <EmptyChart message="No active assigned tasks yet." />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.workloadByEmployee} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="employee"
                      width={110}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="activeTasks"
                      name="Active Tasks"
                      fill="#8b5cf6"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <ReportsPageContent />
    </ProtectedRoute>
  );
}
