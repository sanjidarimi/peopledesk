import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  LayoutGrid,
  List,
  ListTodo,
  Plus,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import type { TaskWithDetails } from "@/hooks/useTasks";
import { downloadCsv } from "@/lib/csv";
import { isTaskOverdue, PRIORITY_LABELS, TASK_STATUS_LABELS } from "@/lib/tasks";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskTableView } from "@/components/tasks/TaskTableView";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ScopeFilter = "all" | "projects" | "standalone";
type ViewMode = "kanban" | "list";

function TasksPageContent() {
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: projects = [] } = useProjects();
  const {
    data: allTasks = [],
    isLoading,
    isError,
    error,
  } = useTasks();

  const scopedTasks = useMemo(() => {
    return allTasks.filter((task) => {
      if (scope === "projects" && task.project_id === null) return false;
      if (scope === "standalone" && task.project_id !== null) return false;
      if (scope !== "standalone" && projectFilter !== "all") {
        return task.project_id === projectFilter;
      }
      return true;
    });
  }, [allTasks, scope, projectFilter]);

  const stats = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let inReview = 0;
    let overdue = 0;
    let completed = 0;

    scopedTasks.forEach((task) => {
      if (task.status === "completed") {
        completed += 1;
      } else {
        open += 1;
      }
      if (task.status === "in_progress") inProgress += 1;
      if (task.status === "in_review") inReview += 1;
      if (isTaskOverdue(task)) overdue += 1;
    });

    return { open, inProgress, inReview, overdue, completed };
  }, [scopedTasks]);

  const scopeCounts = useMemo(() => {
    let projectCount = 0;
    let standaloneCount = 0;
    allTasks.forEach((task) => {
      if (task.project_id) projectCount += 1;
      else standaloneCount += 1;
    });
    return {
      all: allTasks.length,
      projects: projectCount,
      standalone: standaloneCount,
    };
  }, [allTasks]);

  const handleTaskClick = (task: TaskWithDetails) => {
    setSelectedTaskId(task.id);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Tasks</h1>
          <p className="text-muted-foreground mt-1">
            Monitor project tasks and standalone operational work across the team
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={scopedTasks.length === 0}
            onClick={() => {
              downloadCsv(
                "tasks.csv",
                ["Title", "Project", "Status", "Priority", "Progress", "Due Date", "Assignees"],
                scopedTasks.map((t) => [
                  t.title,
                  t.project?.name ?? "Standalone",
                  TASK_STATUS_LABELS[t.status],
                  PRIORITY_LABELS[t.priority],
                  `${t.progress}%`,
                  t.due_date ?? "",
                  t.assignees.map((a) => a.full_name ?? "Employee").join("; "),
                ]),
              );
            }}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Total Open</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.open}</p>
            </div>
            <ListTodo className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">In Progress</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.inProgress}</p>
            </div>
            <Clock className="h-5 w-5 text-blue-500" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">In Review</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.inReview}</p>
            </div>
            <Eye className="h-5 w-5 text-amber-500" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Overdue</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-destructive">
                {stats.overdue}
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Completed</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{stats.completed}</p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs
          value={scope}
          onValueChange={(value) => {
            const nextScope = value as ScopeFilter;
            setScope(nextScope);
            if (nextScope === "standalone") {
              setProjectFilter("all");
            }
          }}
        >
          <TabsList>
            <TabsTrigger value="all" className="gap-1.5">
              All Tasks
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {scopeCounts.all}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="projects" className="gap-1.5">
              Project Tasks
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {scopeCounts.projects}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="standalone" className="gap-1.5">
              Standalone
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {scopeCounts.standalone}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          {scope !== "standalone" && (
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="w-[190px]">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <div className="inline-flex rounded-lg border bg-card p-0.5">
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
      </div>

      {/* View */}
      {viewMode === "kanban" ? (
        <KanbanBoard
          tasks={scopedTasks}
          isLoading={isLoading}
          showProjectBadge
          canCreate
          onTaskClick={handleTaskClick}
          onAddTask={() => setCreateOpen(true)}
        />
      ) : (
        <TaskTableView
          tasks={scopedTasks}
          isLoading={isLoading}
          isError={isError}
          error={error instanceof Error ? error : null}
          showProjectColumn
          onTaskClick={handleTaskClick}
        />
      )}

      <TaskFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultProjectId={
          scope === "standalone"
            ? null
            : projectFilter !== "all"
              ? projectFilter
              : null
        }
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <TasksPageContent />
    </ProtectedRoute>
  );
}
