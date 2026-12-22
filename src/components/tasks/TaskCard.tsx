import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  FolderKanban,
  Lock,
} from "lucide-react";
import type { TaskStatus, TaskWithDetails } from "@/hooks/useTasks";
import {
  isTaskOverdue,
  PRIORITY_LABELS,
  PRIORITY_VARIANTS,
  TASK_STATUS_DOT_CLASSES,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
} from "@/lib/tasks";
import { formatDate, getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";

export interface TaskCardProps {
  task: TaskWithDetails;
  showProjectBadge?: boolean;
  canMove?: boolean;
  isDragging?: boolean;
  onClick?: (task: TaskWithDetails) => void;
  onMoveToStatus?: (task: TaskWithDetails, nextStatus: TaskStatus) => void;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>, task: TaskWithDetails) => void;
  onDragEnd?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>, task: TaskWithDetails) => void;
  onDrop?: (e: React.DragEvent<HTMLDivElement>, task: TaskWithDetails) => void;
}

const MAX_VISIBLE_ASSIGNEES = 3;

export function TaskCard({
  task,
  showProjectBadge = false,
  canMove = false,
  isDragging = false,
  onClick,
  onMoveToStatus,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task);
  const visibleAssignees = task.assignees.slice(0, MAX_VISIBLE_ASSIGNEES);
  const overflowCount = Math.max(0, task.assignees.length - MAX_VISIBLE_ASSIGNEES);
  const showProgress = task.progress > 0 && task.status !== "completed";

  return (
    <Card
      draggable={canMove && Boolean(onDragStart)}
      onDragStart={(e) => onDragStart?.(e, task)}
      onDragEnd={onDragEnd}
      onDragOver={(e) => onDragOver?.(e, task)}
      onDrop={(e) => onDrop?.(e, task)}
      onClick={() => onClick?.(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.(task);
        }
      }}
      className={cn(
        "group relative select-none border bg-card transition-all hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        canMove && onDragStart ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        isDragging && "opacity-40 ring-2 ring-primary/40",
        overdue && "border-destructive/40",
      )}
    >
      <CardContent className="p-3.5 space-y-2.5">
        {/* Top row: Priority + optional project badge + move menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <Badge
              variant={PRIORITY_VARIANTS[task.priority]}
              className="text-[10px] px-1.5 py-0"
            >
              {PRIORITY_LABELS[task.priority]}
            </Badge>
            {showProjectBadge && (
              <Badge
                variant="outline"
                className="max-w-[140px] gap-1 truncate text-[10px] px-1.5 py-0 font-normal"
              >
                {task.project ? (
                  <>
                    <FolderKanban className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{task.project.name}</span>
                  </>
                ) : (
                  <span>Standalone</span>
                )}
              </Badge>
            )}
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {canMove && onMoveToStatus ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-70 hover:opacity-100"
                    aria-label={`Move ${task.title} to another status`}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel className="text-xs">Move to</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {TASK_STATUSES.filter((s) => s !== task.status).map((status) => (
                    <DropdownMenuItem
                      key={status}
                      onClick={() => onMoveToStatus(task, status)}
                    >
                      <span
                        className={cn(
                          "mr-2 h-2 w-2 rounded-full",
                          TASK_STATUS_DOT_CLASSES[status],
                        )}
                      />
                      {TASK_STATUS_LABELS[status]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : !canMove ? (
              <span
                className="text-muted-foreground/50 p-1"
                title="Read-only task"
                aria-label="Read-only task"
              >
                <Lock className="h-3 w-3" />
              </span>
            ) : null}
          </div>
        </div>

        {/* Title */}
        <h4 className="text-sm font-medium leading-snug line-clamp-2 break-words">
          {task.title}
        </h4>

        {/* Progress bar */}
        {showProgress && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Progress</span>
              <span className="tabular-nums font-medium">{task.progress}%</span>
            </div>
            <Progress value={task.progress} className="h-1.5" />
          </div>
        )}

        {/* Footer: Due date & stacked assignee avatars */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {task.due_date ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap",
                overdue ? "text-destructive" : "text-muted-foreground",
              )}
              title={overdue ? "Overdue" : "Due date"}
            >
              {overdue ? (
                <AlertTriangle className="h-3 w-3 shrink-0" />
              ) : (
                <Calendar className="h-3 w-3 shrink-0" />
              )}
              {formatDate(task.due_date)}
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground/60">No due date</span>
          )}

          {task.assignees.length > 0 && (
            <div className="flex items-center -space-x-2">
              {visibleAssignees.map((assignee) => (
                <Avatar
                  key={assignee.employee_id}
                  className="h-6 w-6 border-2 border-card"
                  title={assignee.full_name ?? "Employee"}
                >
                  <AvatarImage src={assignee.profile_image_url ?? undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-[9px] font-semibold">
                    {getInitials(assignee.full_name)}
                  </AvatarFallback>
                </Avatar>
              ))}
              {overflowCount > 0 && (
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-muted text-[9px] font-semibold text-muted-foreground"
                  title={`${overflowCount} more assignee${overflowCount === 1 ? "" : "s"}`}
                >
                  +{overflowCount}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
