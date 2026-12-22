import type { TaskStatus } from "@/lib/validation/task";
import type { PriorityLevel } from "@/lib/validation/project";
import {
  PRIORITY_LABELS,
  PRIORITY_LEVELS,
  PRIORITY_VARIANTS,
} from "@/lib/projects";
import type { BadgeVariant } from "@/lib/projects";

export { PRIORITY_LABELS, PRIORITY_LEVELS, PRIORITY_VARIANTS };
export type { BadgeVariant };

export const TASK_STATUSES: TaskStatus[] = [
  "todo",
  "in_progress",
  "in_review",
  "completed",
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  completed: "Completed",
};

export const TASK_STATUS_VARIANTS: Record<TaskStatus, BadgeVariant> = {
  todo: "outline",
  in_progress: "default",
  in_review: "secondary",
  completed: "default",
};

export const TASK_STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  in_review: "bg-amber-500",
  completed: "bg-emerald-500",
};

export const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const KANBAN_POSITION_STEP = 1000;

/**
 * Computes a floating-point Kanban position for inserting between prevPos and nextPos.
 * Uses midpoint insertion with a fixed gap fallback for empty/edge slots.
 */
export function computeKanbanPosition(
  prevPos?: number | null,
  nextPos?: number | null,
): number {
  const hasPrev = typeof prevPos === "number" && Number.isFinite(prevPos);
  const hasNext = typeof nextPos === "number" && Number.isFinite(nextPos);

  if (!hasPrev && !hasNext) {
    return KANBAN_POSITION_STEP;
  }
  if (!hasPrev && hasNext) {
    return nextPos! - KANBAN_POSITION_STEP;
  }
  if (hasPrev && !hasNext) {
    return prevPos! + KANBAN_POSITION_STEP;
  }
  return (prevPos! + nextPos!) / 2;
}

export function isTaskOverdue(task: {
  due_date: string | null;
  status: TaskStatus;
}): boolean {
  if (!task.due_date) return false;
  if (task.status === "completed") return false;
  const today = new Date().toISOString().split("T")[0];
  return task.due_date < today;
}
