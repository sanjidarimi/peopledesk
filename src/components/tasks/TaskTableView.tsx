import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckSquare,
  ExternalLink,
  FolderKanban,
  Search,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMoveTaskKanban } from "@/hooks/useTasks";
import type { TaskPriority, TaskStatus, TaskWithDetails } from "@/hooks/useTasks";
import {
  isTaskOverdue,
  PRIORITY_LABELS,
  PRIORITY_LEVELS,
  PRIORITY_ORDER,
  PRIORITY_VARIANTS,
  TASK_STATUS_LABELS,
  TASK_STATUS_VARIANTS,
  TASK_STATUSES,
} from "@/lib/tasks";
import { formatDate, getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SortOption = "due_asc" | "due_desc" | "priority" | "status" | "updated_desc";

export interface TaskTableViewProps {
  tasks: TaskWithDetails[];
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  showProjectColumn?: boolean;
  showAssigneeFilter?: boolean;
  managedProjectIds?: Set<string>;
  defaultOverdueOnly?: boolean;
  onTaskClick: (task: TaskWithDetails) => void;
}

const MAX_VISIBLE_ASSIGNEES = 3;

const STATUS_ORDER: Record<TaskStatus, number> = {
  todo: 0,
  in_progress: 1,
  in_review: 2,
  completed: 3,
};

export function TaskTableView({
  tasks,
  isLoading = false,
  isError = false,
  error = null,
  showProjectColumn = false,
  showAssigneeFilter = true,
  managedProjectIds,
  defaultOverdueOnly = false,
  onTaskClick,
}: TaskTableViewProps) {
  const { user, isAdmin, employeeId } = useAuth();
  const moveTaskKanban = useMoveTaskKanban();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [overdueOnly, setOverdueOnly] = useState(defaultOverdueOnly);
  const [sortBy, setSortBy] = useState<SortOption>("due_asc");

  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    tasks.forEach((task) => {
      task.assignees.forEach((assignee) => {
        if (!map.has(assignee.employee_id)) {
          map.set(assignee.employee_id, assignee.full_name ?? "Employee");
        }
      });
    });
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [tasks]);

  const canChangeTaskStatus = (task: TaskWithDetails): boolean => {
    if (isAdmin) return true;
    if (task.project_id && managedProjectIds?.has(task.project_id)) return true;
    if (employeeId && task.assignee_ids.includes(employeeId)) return true;
    if (!task.project_id && user?.id && task.created_by === user.id) return true;
    return false;
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = tasks.filter((task) => {
      const matchSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description?.toLowerCase().includes(query) ?? false);
      const matchStatus = statusFilter === "all" || task.status === statusFilter;
      const matchPriority =
        priorityFilter === "all" || task.priority === (priorityFilter as TaskPriority);
      const matchAssignee =
        assigneeFilter === "all" || task.assignee_ids.includes(assigneeFilter);
      const matchOverdue = !overdueOnly || isTaskOverdue(task);
      return matchSearch && matchStatus && matchPriority && matchAssignee && matchOverdue;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "due_desc": {
          if (a.due_date && b.due_date) return b.due_date.localeCompare(a.due_date);
          if (a.due_date) return -1;
          if (b.due_date) return 1;
          return 0;
        }
        case "priority":
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        case "status":
          return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        case "updated_desc":
          return b.updated_at.localeCompare(a.updated_at);
        case "due_asc":
        default: {
          if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
          if (a.due_date) return -1;
          if (b.due_date) return 1;
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        }
      }
    });
  }, [tasks, search, statusFilter, priorityFilter, assigneeFilter, overdueOnly, sortBy]);

  const handleStatusChange = (task: TaskWithDetails, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return;
    moveTaskKanban.mutate({
      taskId: task.id,
      status: nextStatus,
      position: task.position,
      projectId: task.project_id,
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search title or description..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {TASK_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[135px]">
            <SelectValue placeholder="All Priorities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            {PRIORITY_LEVELS.map((priority) => (
              <SelectItem key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {showAssigneeFilter && assigneeOptions.length > 0 && (
          <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Assignees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Assignees</SelectItem>
              {assigneeOptions.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
          <SelectTrigger className="w-[155px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="due_asc">Due Date (Soonest)</SelectItem>
            <SelectItem value="due_desc">Due Date (Latest)</SelectItem>
            <SelectItem value="priority">Priority</SelectItem>
            <SelectItem value="status">Status</SelectItem>
            <SelectItem value="updated_desc">Recently Updated</SelectItem>
          </SelectContent>
        </Select>

        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
          <Switch checked={overdueOnly} onCheckedChange={setOverdueOnly} />
          <span>Overdue Only</span>
        </label>
      </div>

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load tasks</AlertTitle>
          <AlertDescription>
            {error?.message || "An unexpected error occurred while loading tasks."}
          </AlertDescription>
        </Alert>
      )}

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[220px]">Task</TableHead>
              <TableHead className="w-[145px]">Status</TableHead>
              <TableHead className="w-[100px]">Priority</TableHead>
              <TableHead className="w-[130px]">Assignees</TableHead>
              <TableHead className="w-[135px]">Due Date</TableHead>
              <TableHead className="w-[120px]">Progress</TableHead>
              <TableHead className="w-[60px] text-right">Open</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={idx}>
                  <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-7 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <CheckSquare className="mb-2 h-9 w-9 opacity-30" />
                    <p className="text-sm font-medium text-foreground">No tasks found</p>
                    <p className="mt-1 text-xs">
                      Try adjusting your search or filter criteria.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((task) => {
                const overdue = isTaskOverdue(task);
                const editable = canChangeTaskStatus(task);
                const visibleAssignees = task.assignees.slice(0, MAX_VISIBLE_ASSIGNEES);
                const overflowCount = Math.max(
                  0,
                  task.assignees.length - MAX_VISIBLE_ASSIGNEES,
                );

                return (
                  <TableRow
                    key={task.id}
                    onClick={() => onTaskClick(task)}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-muted/40",
                      overdue && "bg-destructive/5",
                    )}
                  >
                    <TableCell>
                      <div className="space-y-1">
                        <p className="font-medium text-sm leading-snug">{task.title}</p>
                        {showProjectColumn && (
                          <Badge
                            variant="outline"
                            className="gap-1 text-[10px] px-1.5 py-0 font-normal"
                          >
                            {task.project ? (
                              <>
                                <FolderKanban className="h-2.5 w-2.5" />
                                {task.project.name}
                              </>
                            ) : (
                              "Standalone"
                            )}
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {editable ? (
                        <Select
                          value={task.status}
                          onValueChange={(value) =>
                            handleStatusChange(task, value as TaskStatus)
                          }
                        >
                          <SelectTrigger className="h-8 w-[130px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TASK_STATUSES.map((status) => (
                              <SelectItem key={status} value={status} className="text-xs">
                                {TASK_STATUS_LABELS[status]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant={TASK_STATUS_VARIANTS[task.status]}>
                          {TASK_STATUS_LABELS[task.status]}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <Badge variant={PRIORITY_VARIANTS[task.priority]}>
                        {PRIORITY_LABELS[task.priority]}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {task.assignees.length === 0 ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <div className="flex items-center -space-x-2">
                          {visibleAssignees.map((assignee) => (
                            <Avatar
                              key={assignee.employee_id}
                              className="h-7 w-7 border-2 border-card"
                              title={assignee.full_name ?? "Employee"}
                            >
                              <AvatarImage src={assignee.profile_image_url ?? undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                {getInitials(assignee.full_name)}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                          {overflowCount > 0 && (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-muted-foreground">
                              +{overflowCount}
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      {task.due_date ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap",
                            overdue ? "text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {overdue ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                          )}
                          {formatDate(task.due_date)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={task.progress} className="h-1.5 w-16" />
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {task.progress}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTaskClick(task);
                        }}
                        aria-label={`Open ${task.title}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
