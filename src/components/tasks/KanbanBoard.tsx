import { useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMoveTaskKanban } from "@/hooks/useTasks";
import type { TaskStatus, TaskWithDetails } from "@/hooks/useTasks";
import { computeKanbanPosition, TASK_STATUSES } from "@/lib/tasks";
import { KanbanColumn } from "@/components/tasks/KanbanColumn";
import { TaskCard } from "@/components/tasks/TaskCard";
import { Skeleton } from "@/components/ui/skeleton";

export interface KanbanBoardProps {
  tasks: TaskWithDetails[];
  isLoading?: boolean;
  showProjectBadge?: boolean;
  canCreate?: boolean;
  managedProjectIds?: Set<string>;
  onTaskClick: (task: TaskWithDetails) => void;
  onAddTask?: (status: TaskStatus) => void;
}

export function KanbanBoard({
  tasks,
  isLoading = false,
  showProjectBadge = false,
  canCreate = false,
  managedProjectIds,
  onTaskClick,
  onAddTask,
}: KanbanBoardProps) {
  const { user, isAdmin, employeeId } = useAuth();
  const moveTaskKanban = useMoveTaskKanban();

  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const groupedTasks = useMemo(() => {
    const groups: Record<TaskStatus, TaskWithDetails[]> = {
      todo: [],
      in_progress: [],
      in_review: [],
      completed: [],
    };

    tasks.forEach((task) => {
      groups[task.status].push(task);
    });

    TASK_STATUSES.forEach((status) => {
      groups[status].sort((a, b) => a.position - b.position);
    });

    return groups;
  }, [tasks]);

  const canMoveTask = (task: TaskWithDetails): boolean => {
    if (isAdmin) return true;
    if (task.project_id && managedProjectIds?.has(task.project_id)) return true;
    if (employeeId && task.assignee_ids.includes(employeeId)) return true;
    if (!task.project_id && user?.id && task.created_by === user.id) return true;
    return false;
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    task: TaskWithDetails,
  ) => {
    if (!canMoveTask(task)) {
      e.preventDefault();
      return;
    }
    setDraggingTaskId(task.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragOverStatus(null);
  };

  const handleColumnDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    status: TaskStatus,
  ) => {
    if (!draggingTaskId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleColumnDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOverStatus(null);
    }
  };

  const commitMove = (
    task: TaskWithDetails,
    targetStatus: TaskStatus,
    newPosition: number,
  ) => {
    if (task.status === targetStatus && task.position === newPosition) {
      return;
    }
    moveTaskKanban.mutate({
      taskId: task.id,
      status: targetStatus,
      position: newPosition,
      projectId: task.project_id,
    });
  };

  const handleDropOnCard = (
    e: React.DragEvent<HTMLDivElement>,
    targetTask: TaskWithDetails,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const taskId = draggingTaskId ?? e.dataTransfer.getData("text/plain");
    setDraggingTaskId(null);
    setDragOverStatus(null);

    if (!taskId || taskId === targetTask.id) return;
    const draggedTask = tasks.find((t) => t.id === taskId);
    if (!draggedTask || !canMoveTask(draggedTask)) return;

    const columnTasks = groupedTasks[targetTask.status].filter(
      (t) => t.id !== draggedTask.id,
    );
    const targetIdx = columnTasks.findIndex((t) => t.id === targetTask.id);
    if (targetIdx === -1) return;

    const prevPos = targetIdx > 0 ? columnTasks[targetIdx - 1].position : null;
    const nextPos = columnTasks[targetIdx].position;
    const newPosition = computeKanbanPosition(prevPos, nextPos);

    commitMove(draggedTask, targetTask.status, newPosition);
  };

  const handleDropOnColumn = (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: TaskStatus,
  ) => {
    e.preventDefault();

    const taskId = draggingTaskId ?? e.dataTransfer.getData("text/plain");
    setDraggingTaskId(null);
    setDragOverStatus(null);

    if (!taskId) return;
    const draggedTask = tasks.find((t) => t.id === taskId);
    if (!draggedTask || !canMoveTask(draggedTask)) return;

    const columnTasks = groupedTasks[targetStatus].filter(
      (t) => t.id !== draggedTask.id,
    );
    const lastTask =
      columnTasks.length > 0 ? columnTasks[columnTasks.length - 1] : null;
    const newPosition = computeKanbanPosition(lastTask?.position ?? null, null);

    if (draggedTask.status === targetStatus && !lastTask) return;
    commitMove(draggedTask, targetStatus, newPosition);
  };

  const handleMoveViaMenu = (
    task: TaskWithDetails,
    targetStatus: TaskStatus,
  ) => {
    if (!canMoveTask(task) || task.status === targetStatus) return;
    const columnTasks = groupedTasks[targetStatus];
    const lastTask =
      columnTasks.length > 0 ? columnTasks[columnTasks.length - 1] : null;
    const newPosition = computeKanbanPosition(lastTask?.position ?? null, null);
    commitMove(task, targetStatus, newPosition);
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-4">
        {TASK_STATUSES.map((status) => (
          <div
            key={status}
            className="w-[290px] shrink-0 rounded-xl border bg-muted/35 p-3 space-y-2.5 lg:w-auto"
          >
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-3 lg:grid lg:grid-cols-4 lg:overflow-x-visible">
      {TASK_STATUSES.map((status) => {
        const columnTasks = groupedTasks[status];
        return (
          <KanbanColumn
            key={status}
            status={status}
            count={columnTasks.length}
            isOver={dragOverStatus === status}
            canCreate={canCreate}
            onAddTask={onAddTask}
            onDragOver={(e) => handleColumnDragOver(e, status)}
            onDragLeave={handleColumnDragLeave}
            onDrop={(e) => handleDropOnColumn(e, status)}
          >
            {columnTasks.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed py-8 text-xs text-muted-foreground">
                No tasks
              </div>
            ) : (
              columnTasks.map((task) => {
                const movable = canMoveTask(task);
                return (
                  <TaskCard
                    key={task.id}
                    task={task}
                    showProjectBadge={showProjectBadge}
                    canMove={movable}
                    isDragging={draggingTaskId === task.id}
                    onClick={onTaskClick}
                    onMoveToStatus={handleMoveViaMenu}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleColumnDragOver(e, status)}
                    onDrop={handleDropOnCard}
                  />
                );
              })
            )}
          </KanbanColumn>
        );
      })}
    </div>
  );
}
