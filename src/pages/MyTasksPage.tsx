import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  LayoutGrid,
  List,
  ListTodo,
  Plus,
  Search,
} from "lucide-react";
import { addDays, format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { useMyTasks } from "@/hooks/useTasks";
import type { TaskWithDetails } from "@/hooks/useTasks";
import { isTaskOverdue } from "@/lib/tasks";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskTableView } from "@/components/tasks/TaskTableView";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

type ViewMode = "kanban" | "list";

export default function MyTasksPage() {
  const { employeeId } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");
  const [search, setSearch] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    data: tasks = [],
    isLoading,
    isError,
    error,
  } = useMyTasks();

  const stats = useMemo(() => {
    const todayStr = format(new Date(), "yyyy-MM-dd");
    const soonStr = format(addDays(new Date(), 3), "yyyy-MM-dd");

    let dueSoon = 0;
    let overdue = 0;
    let completed = 0;

    tasks.forEach((task) => {
      if (task.status === "completed") {
        completed += 1;
        return;
      }
      if (isTaskOverdue(task)) {
        overdue += 1;
      } else if (task.due_date && task.due_date >= todayStr && task.due_date <= soonStr) {
        dueSoon += 1;
      }
    });

    return {
      total: tasks.length,
      dueSoon,
      overdue,
      completed,
    };
  }, [tasks]);

  const kanbanTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description?.toLowerCase().includes(query) ?? false);
      const matchOverdue = !overdueOnly || isTaskOverdue(task);
      return matchSearch && matchOverdue;
    });
  }, [tasks, search, overdueOnly]);

  const handleTaskClick = (task: TaskWithDetails) => {
    setSelectedTaskId(task.id);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">My Tasks</h1>
          <p className="text-muted-foreground mt-1">
            Focus on tasks assigned to you and track upcoming deadlines
          </p>
        </div>
        {employeeId && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Personal Task
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Assigned Total</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.total}</p>
            </div>
            <ListTodo className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Due Today / Soon</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.dueSoon}</p>
            </div>
            <CalendarClock className="h-5 w-5 text-amber-500" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Overdue</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-destructive">
                {stats.overdue}
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.completed}</p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </CardContent>
        </Card>
      </div>

      {!employeeId && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No linked employee profile</AlertTitle>
          <AlertDescription>
            Your account is not linked to an employee record yet, so assigned tasks cannot
            be loaded. Please contact an administrator.
          </AlertDescription>
        </Alert>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load your tasks</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {viewMode === "kanban" ? (
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search my tasks..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
              <Switch checked={overdueOnly} onCheckedChange={setOverdueOnly} />
              <span>Overdue Only</span>
            </label>
          </div>
        ) : (
          <div />
        )}

        <div className="inline-flex rounded-lg border bg-card p-0.5 self-start sm:self-auto">
          <Button
            variant={viewMode === "kanban" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setViewMode("kanban")}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Kanban
          </Button>
          <Button
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setViewMode("list")}
          >
            <List className="h-3.5 w-3.5" />
            List
          </Button>
        </div>
      </div>

      {/* View */}
      {viewMode === "kanban" ? (
        <KanbanBoard
          tasks={kanbanTasks}
          isLoading={isLoading}
          showProjectBadge
          canCreate={Boolean(employeeId)}
          onTaskClick={handleTaskClick}
          onAddTask={() => setCreateOpen(true)}
        />
      ) : (
        <TaskTableView
          tasks={tasks}
          isLoading={isLoading}
          isError={isError}
          error={error instanceof Error ? error : null}
          showProjectColumn
          showAssigneeFilter={false}
          onTaskClick={handleTaskClick}
        />
      )}

      <TaskFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultProjectId={null}
        lockProject
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}
