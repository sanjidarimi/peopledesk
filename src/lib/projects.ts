import type { PriorityLevel, ProjectStatus } from "@/lib/validation/project";

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "planning",
  "active",
  "on_hold",
  "completed",
  "cancelled",
];

export const PRIORITY_LEVELS: PriorityLevel[] = [
  "low",
  "medium",
  "high",
  "urgent",
];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On Hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PROJECT_STATUS_VARIANTS: Record<ProjectStatus, BadgeVariant> = {
  planning: "outline",
  active: "default",
  on_hold: "secondary",
  completed: "default",
  cancelled: "destructive",
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const PRIORITY_VARIANTS: Record<PriorityLevel, BadgeVariant> = {
  low: "outline",
  medium: "secondary",
  high: "default",
  urgent: "destructive",
};

export function isProjectOverdue(project: {
  deadline: string | null;
  status: ProjectStatus;
}): boolean {
  if (!project.deadline) return false;
  if (project.status === "completed" || project.status === "cancelled") {
    return false;
  }
  const today = new Date().toISOString().split("T")[0];
  return project.deadline < today;
}
