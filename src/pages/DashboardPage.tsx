import {
  Users,
  CalendarCheck,
  UserX,
  CalendarDays,
  Activity,
  FolderKanban,
  ListTodo,
  AlertTriangle,
} from "lucide-react";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance } from "@/hooks/useAttendance";
import { useEvents } from "@/hooks/useEvents";
import { useActivityLog } from "@/hooks/useActivityLog";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { isTaskOverdue } from "@/lib/tasks";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function DashboardPage() {
  const today = new Date();
  const { data: employees, isLoading: empLoading } = useEmployees();
  const { data: attendance, isLoading: attLoading } = useAttendance(today.getFullYear(), today.getMonth());
  const { data: events } = useEvents();
  const { data: activities } = useActivityLog(5);
  const { data: projects, isLoading: projectsLoading } = useProjects();
  const { data: tasks, isLoading: tasksLoading } = useTasks();

  const activeProjectsCount = projects?.filter((p) => p.status === "active").length ?? 0;
  const openTasksCount = tasks?.filter((t) => t.status !== "completed").length ?? 0;
  const overdueTasksCount = tasks?.filter((t) => isTaskOverdue(t)).length ?? 0;

  const todayStr = format(today, "yyyy-MM-dd");
  const todayAttendance = attendance?.filter((a) => a.date === todayStr) || [];
  const presentCount = todayAttendance.filter((a) => a.status === "present" || a.status === "late").length;
  const absentCount = todayAttendance.filter((a) => a.status === "absent").length;

  const upcomingEvents = events?.filter((e) => e.event_date && new Date(e.event_date) >= today).slice(0, 5) || [];

  const stats = [
    { label: "Total Employees", value: employees?.length ?? 0, icon: Users, color: "text-primary" },
    { label: "Present Today", value: presentCount, icon: CalendarCheck, color: "text-success" },
    { label: "Absent Today", value: absentCount, icon: UserX, color: "text-destructive" },
    { label: "Active Projects", value: activeProjectsCount, icon: FolderKanban, color: "text-info" },
    { label: "Open Tasks", value: openTasksCount, icon: ListTodo, color: "text-primary" },
    { label: "Overdue Tasks", value: overdueTasksCount, icon: AlertTriangle, color: "text-destructive" },
    { label: "Upcoming Events", value: upcomingEvents.length, icon: CalendarDays, color: "text-warning" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back! Here's your overview.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            {empLoading || attLoading || projectsLoading || tasksLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : (
              <div className="flex items-center gap-4">
                <div className={`rounded-lg bg-muted p-3 ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="font-display text-2xl font-bold">{stat.value}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Events */}
        <div className="stat-card">
          <h2 className="font-display text-lg font-semibold mb-4">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? (
            <p className="text-muted-foreground text-sm">No upcoming events</p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((event) => (
                <div key={event.id} className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                  <CalendarDays className="h-4 w-4 text-info" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{event.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {event.event_date && format(new Date(event.event_date), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="stat-card">
          <h2 className="font-display text-lg font-semibold mb-4">Recent Activity</h2>
          {!activities || activities.length === 0 ? (
            <p className="text-muted-foreground text-sm">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
                  <Activity className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{activity.action}</p>
                    {activity.details && (
                      <p className="text-xs text-muted-foreground truncate">{activity.details}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(activity.created_at), "MMM d, HH:mm")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
