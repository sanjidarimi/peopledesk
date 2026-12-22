import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LEAVE_TYPE_LABELS } from "@/lib/validation/leave";
import { PROJECT_STATUS_LABELS } from "@/lib/projects";
import { TASK_STATUS_LABELS, isTaskOverdue } from "@/lib/tasks";

export interface ReportDateRange {
  startDate: string;
  endDate: string;
}

export interface AttendanceTrendPoint {
  date: string;
  present: number;
  late: number;
  absent: number;
  leave: number;
}

export interface BreakdownPoint {
  name: string;
  value: number;
}

export interface WorkloadPoint {
  employee: string;
  activeTasks: number;
}

export interface ReportsSummary {
  attendanceTrend: AttendanceTrendPoint[];
  leaveByType: BreakdownPoint[];
  leaveByStatus: BreakdownPoint[];
  projectByStatus: BreakdownPoint[];
  taskByStatus: BreakdownPoint[];
  workloadByEmployee: WorkloadPoint[];
  kpis: {
    totalEmployees: number;
    totalProjects: number;
    totalTasks: number;
    overdueTasks: number;
    completedTasks: number;
    pendingLeaves: number;
  };
}

export function useReports(range: ReportDateRange) {
  return useQuery({
    queryKey: ["reports", range.startDate, range.endDate],
    queryFn: async (): Promise<ReportsSummary> => {
      const [
        attendanceRes,
        leaveRes,
        projectsRes,
        tasksRes,
        assigneesRes,
        directoryRes,
      ] = await Promise.all([
        supabase
          .from("attendance")
          .select("date, status")
          .gte("date", range.startDate)
          .lte("date", range.endDate)
          .order("date", { ascending: true }),
        supabase
          .from("leave_requests")
          .select("leave_type, status, start_date")
          .gte("start_date", range.startDate)
          .lte("start_date", range.endDate),
        supabase.from("projects").select("id, status").eq("is_archived", false),
        supabase.from("tasks").select("id, status, due_date"),
        supabase.from("task_assignees").select("task_id, employee_id"),
        supabase.from("employee_directory").select("id, full_name"),
      ]);

      if (attendanceRes.error) throw attendanceRes.error;
      if (leaveRes.error) throw leaveRes.error;
      if (projectsRes.error) throw projectsRes.error;
      if (tasksRes.error) throw tasksRes.error;
      if (assigneesRes.error) throw assigneesRes.error;
      if (directoryRes.error) throw directoryRes.error;

      // 1. Attendance trend by date
      const attendanceMap = new Map<string, AttendanceTrendPoint>();
      (attendanceRes.data ?? []).forEach((row) => {
        const point = attendanceMap.get(row.date) ?? {
          date: row.date,
          present: 0,
          late: 0,
          absent: 0,
          leave: 0,
        };
        if (row.status === "present") point.present += 1;
        else if (row.status === "late") point.late += 1;
        else if (row.status === "absent") point.absent += 1;
        else if (row.status === "leave") point.leave += 1;
        attendanceMap.set(row.date, point);
      });
      const attendanceTrend = Array.from(attendanceMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      );

      // 2. Leave breakdown
      const leaveTypeCounts = new Map<string, number>();
      const leaveStatusCounts = new Map<string, number>();
      let pendingLeaves = 0;
      (leaveRes.data ?? []).forEach((row) => {
        const typeLabel = LEAVE_TYPE_LABELS[row.leave_type] ?? row.leave_type;
        leaveTypeCounts.set(typeLabel, (leaveTypeCounts.get(typeLabel) ?? 0) + 1);
        leaveStatusCounts.set(row.status, (leaveStatusCounts.get(row.status) ?? 0) + 1);
        if (row.status === "pending") pendingLeaves += 1;
      });
      const leaveByType = Array.from(leaveTypeCounts.entries()).map(([name, value]) => ({
        name,
        value,
      }));
      const leaveByStatus = Array.from(leaveStatusCounts.entries()).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));

      // 3. Project status distribution
      const projectCounts = new Map<string, number>();
      const projects = projectsRes.data ?? [];
      projects.forEach((p) => {
        const label = PROJECT_STATUS_LABELS[p.status] ?? p.status;
        projectCounts.set(label, (projectCounts.get(label) ?? 0) + 1);
      });
      const projectByStatus = Array.from(projectCounts.entries()).map(([name, value]) => ({
        name,
        value,
      }));

      // 4. Task status & overdue counts
      const taskCounts = new Map<string, number>();
      const tasks = tasksRes.data ?? [];
      const activeTaskIds = new Set<string>();
      let overdueTasks = 0;
      let completedTasks = 0;

      tasks.forEach((t) => {
        const label = TASK_STATUS_LABELS[t.status] ?? t.status;
        taskCounts.set(label, (taskCounts.get(label) ?? 0) + 1);
        if (t.status === "completed") {
          completedTasks += 1;
        } else {
          activeTaskIds.add(t.id);
        }
        if (isTaskOverdue({ due_date: t.due_date, status: t.status })) {
          overdueTasks += 1;
        }
      });

      const taskByStatus = Array.from(taskCounts.entries()).map(([name, value]) => ({
        name,
        value,
      }));

      // 5. Workload by employee (active assigned tasks)
      const nameById = new Map<string, string>();
      (directoryRes.data ?? []).forEach((emp) => {
        if (emp.id) nameById.set(emp.id, emp.full_name ?? "Employee");
      });

      const workloadCounts = new Map<string, number>();
      (assigneesRes.data ?? []).forEach((a) => {
        if (!activeTaskIds.has(a.task_id)) return;
        const name = nameById.get(a.employee_id) ?? "Employee";
        workloadCounts.set(name, (workloadCounts.get(name) ?? 0) + 1);
      });

      const workloadByEmployee = Array.from(workloadCounts.entries())
        .map(([employee, activeTasks]) => ({ employee, activeTasks }))
        .sort((a, b) => b.activeTasks - a.activeTasks)
        .slice(0, 12);

      return {
        attendanceTrend,
        leaveByType,
        leaveByStatus,
        projectByStatus,
        taskByStatus,
        workloadByEmployee,
        kpis: {
          totalEmployees: (directoryRes.data ?? []).length,
          totalProjects: projects.length,
          totalTasks: tasks.length,
          overdueTasks,
          completedTasks,
          pendingLeaves,
        },
      };
    },
  });
}
