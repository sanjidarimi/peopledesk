import { useMemo } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  CalendarCheck,
  Clock,
  UserX,
  CalendarOff,
  FolderKanban,
  CheckSquare,
  AlertTriangle,
  UserCircle,
  Users,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyAttendance } from "@/hooks/useAttendance";
import { useMyEmployeeRecord } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useMyTasks } from "@/hooks/useTasks";
import { formatDate } from "@/lib/format";
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_VARIANTS } from "@/lib/projects";
import { isTaskOverdue, PRIORITY_LABELS, PRIORITY_VARIANTS } from "@/lib/tasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeDashboardPage() {
  const { profile, user } = useAuth();
  const { data: employee } = useMyEmployeeRecord();
  const today = new Date();
  const { data: attendance, isLoading: attLoading } = useMyAttendance(
    today.getFullYear(),
    today.getMonth(),
  );
  const { data: assignedProjects, isLoading: projectsLoading } = useProjects();
  const { data: myTasks, isLoading: tasksLoading } = useMyTasks();

  const taskSummary = useMemo(() => {
    const open = (myTasks ?? []).filter((t) => t.status !== "completed");
    const overdue = open.filter((t) => isTaskOverdue(t));
    return {
      openCount: open.length,
      overdueCount: overdue.length,
      upcoming: open.slice(0, 5),
    };
  }, [myTasks]);

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let leave = 0;
    attendance?.forEach((record) => {
      if (record.status === "present") present += 1;
      else if (record.status === "late") late += 1;
      else if (record.status === "absent") absent += 1;
      else if (record.status === "leave") leave += 1;
    });
    return { present, late, absent, leave };
  }, [attendance]);

  const displayName =
    employee?.full_name || profile?.full_name || user?.email?.split("@")[0] || "there";

  const stats = [
    { label: "Present Days", value: counts.present, icon: CalendarCheck, color: "text-success" },
    { label: "Late Days", value: counts.late, icon: Clock, color: "text-warning" },
    { label: "Absent Days", value: counts.absent, icon: UserX, color: "text-destructive" },
    { label: "Leave Days", value: counts.leave, icon: CalendarOff, color: "text-info" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Welcome, {displayName}</h1>
        <p className="text-muted-foreground mt-1">
          Your personal overview for {format(today, "MMMM yyyy")}.
        </p>
      </div>

      {/* Attendance Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            {attLoading ? (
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

      {/* Quick Links */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <UserCircle className="h-4 w-4 text-primary" /> My Profile
            </CardTitle>
            <CardDescription>View employment info &amp; update contact details</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/my-profile">
                Open Profile <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" /> My Attendance
            </CardTitle>
            <CardDescription>Review your monthly attendance calendar</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/my-attendance">
                View Attendance <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" /> Team Directory
            </CardTitle>
            <CardDescription>Find colleagues and public contact links</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/directory">
                Browse Directory <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Projects & Tasks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-primary" /> Assigned Projects
              </CardTitle>
              <CardDescription>Projects you are participating in</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/projects">
                View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {projectsLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : !assignedProjects || assignedProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No projects assigned to you yet.
              </p>
            ) : (
              assignedProjects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="block rounded-lg border p-3 hover:bg-muted/40 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm truncate">
                      {project.name}
                    </span>
                    <Badge variant={PROJECT_STATUS_VARIANTS[project.status]}>
                      {PROJECT_STATUS_LABELS[project.status]}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={project.progress} className="h-1.5 flex-1" />
                    <span className="text-xs text-muted-foreground w-8 text-right">
                      {project.progress}%
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-primary" /> My Tasks
              </CardTitle>
              <CardDescription>
                {tasksLoading
                  ? "Loading your tasks..."
                  : `${taskSummary.openCount} open · ${taskSummary.overdueCount} overdue`}
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/my-tasks">
                View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {tasksLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : taskSummary.upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No open tasks assigned to you. You&apos;re all caught up!
              </p>
            ) : (
              taskSummary.upcoming.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <Link
                    key={task.id}
                    to="/my-tasks"
                    className="block rounded-lg border p-3 hover:bg-muted/40 transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-sm leading-snug line-clamp-1">
                        {task.title}
                      </span>
                      <Badge variant={PRIORITY_VARIANTS[task.priority]} className="shrink-0">
                        {PRIORITY_LABELS[task.priority]}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">
                        {task.project?.name ?? "Standalone"}
                      </span>
                      {task.due_date ? (
                        <span
                          className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                            overdue ? "text-destructive" : ""
                          }`}
                        >
                          {overdue && <AlertTriangle className="h-3 w-3" />}
                          {formatDate(task.due_date)}
                        </span>
                      ) : (
                        <span className="shrink-0">No due date</span>
                      )}
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
