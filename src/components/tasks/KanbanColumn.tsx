import { Plus } from "lucide-react";
import type { TaskStatus } from "@/hooks/useTasks";
import { TASK_STATUS_DOT_CLASSES, TASK_STATUS_LABELS } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface KanbanColumnProps {
  status: TaskStatus;
  count: number;
  isOver?: boolean;
  canCreate?: boolean;
  onAddTask?: (status: TaskStatus) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}

export function KanbanColumn({
  status,
  count,
  isOver = false,
  canCreate = false,
  onAddTask,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}: KanbanColumnProps) {
  return (
    <section
      aria-label={`${TASK_STATUS_LABELS[status]} column`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "flex w-[290px] shrink-0 flex-col rounded-xl border bg-muted/35 p-3 transition-colors sm:w-[300px] lg:w-auto lg:min-w-[250px] lg:flex-1",
        isOver && "border-primary/60 bg-primary/5 ring-2 ring-primary/20",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "h-2.5 w-2.5 shrink-0 rounded-full",
              TASK_STATUS_DOT_CLASSES[status],
            )}
          />
          <h3 className="truncate text-sm font-semibold">
            {TASK_STATUS_LABELS[status]}
          </h3>
          <Badge variant="secondary" className="text-[11px] px-1.5 py-0 tabular-nums">
            {count}
          </Badge>
        </div>

        {canCreate && onAddTask && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            onClick={() => onAddTask(status)}
            aria-label={`Add task to ${TASK_STATUS_LABELS[status]}`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 min-h-[140px]">
        {children}
      </div>
    </section>
  );
}
