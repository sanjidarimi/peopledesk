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
  UserCircle,
  Users,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyAttendance } from "@/hooks/useAttendance";
import { useMyEmployeeRecord } from "@/hooks/useEmployees";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeDashboardPage() {
  const { profile, user } = useAuth();
  const { data: employee } = useMyEmployeeRecord();
  const today = new Date();
  const { data: attendance, isLoading: attLoading } = useMyAttendance(
    today.getFullYear(),
    today.getMonth(),
  );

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

      {/* Upcoming Modules Placeholders */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <FolderKanban className="h-5 w-5 text-muted-foreground" /> Assigned Projects
            </CardTitle>
            <CardDescription>
              Projects you are participating in will appear here once Project Management (M03) is enabled.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-muted-foreground" /> My Tasks
            </CardTitle>
            <CardDescription>
              Tasks assigned to you will appear here once Task Management (M06) is enabled.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
