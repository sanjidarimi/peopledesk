import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  Milestone as MilestoneIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useCreateMilestone,
  useDeleteMilestone,
  useMilestones,
  useUpdateMilestone,
} from "@/hooks/useMilestones";
import type { Milestone, MilestoneStatus } from "@/hooks/useMilestones";
import type { TaskWithDetails } from "@/hooks/useTasks";
import { formatDate } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

const MILESTONE_STATUSES: MilestoneStatus[] = [
  "pending",
  "in_progress",
  "completed",
  "overdue",
];

const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  completed: "Completed",
  overdue: "Overdue",
};

const MILESTONE_STATUS_VARIANTS: Record<MilestoneStatus, BadgeVariant> = {
  pending: "outline",
  in_progress: "default",
  completed: "default",
  overdue: "destructive",
};

function isMilestoneOverdue(milestone: Milestone): boolean {
  if (milestone.status === "overdue") return true;
  if (!milestone.due_date || milestone.status === "completed") return false;
  const today = new Date().toISOString().split("T")[0];
  return milestone.due_date < today;
}

export interface MilestonesTabProps {
  projectId: string;
  tasks: TaskWithDetails[];
  canManage: boolean;
}

export function MilestonesTab({
  projectId,
  tasks,
  canManage,
}: MilestonesTabProps) {
  const { data: milestones = [], isLoading, isError, error } = useMilestones(projectId);
  const createMilestone = useCreateMilestone();
  const updateMilestone = useUpdateMilestone();
  const deleteMilestone = useDeleteMilestone();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<MilestoneStatus>("pending");
  const [titleError, setTitleError] = useState<string | null>(null);

  const taskStatsByMilestone = useMemo(() => {
    const map = new Map<string, { total: number; completed: number }>();
    tasks.forEach((task) => {
      if (!task.milestone_id) return;
      const current = map.get(task.milestone_id) ?? { total: 0, completed: 0 };
      current.total += 1;
      if (task.status === "completed") current.completed += 1;
      map.set(task.milestone_id, current);
    });
    return map;
  }, [tasks]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setDueDate("");
    setStatus("pending");
    setTitleError(null);
    setDialogOpen(true);
  };

  const openEdit = (milestone: Milestone) => {
    setEditing(milestone);
    setTitle(milestone.title);
    setDescription(milestone.description ?? "");
    setDueDate(milestone.due_date ?? "");
    setStatus(milestone.status);
    setTitleError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setTitleError("Milestone title must be at least 2 characters.");
      return;
    }
    setTitleError(null);

    try {
      if (editing) {
        await updateMilestone.mutateAsync({
          id: editing.id,
          project_id: projectId,
          title: trimmed,
          description: description.trim() || null,
          due_date: dueDate || null,
          status,
        });
      } else {
        await createMilestone.mutateAsync({
          project_id: projectId,
          title: trimmed,
          description: description.trim() || null,
          due_date: dueDate || null,
          status,
          sort_order: milestones.length,
        });
      }
      setDialogOpen(false);
      setEditing(null);
    } catch {
      // Toast handled by hook.
    }
  };

  const isSaving = createMilestone.isPending || updateMilestone.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Project Milestones</h2>
          <p className="text-xs text-muted-foreground">
            Track major deliverables and target dates for this project.
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Milestone
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load milestones</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : milestones.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MilestoneIcon className="mb-3 h-10 w-10 text-muted-foreground/50" />
            <h3 className="text-sm font-semibold">No milestones yet</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              {canManage
                ? "Create your first milestone to organize project phases and track completion."
                : "No milestones have been defined for this project yet."}
            </p>
            {canManage && (
              <Button size="sm" className="mt-4" onClick={openCreate}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Milestone
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {milestones.map((milestone) => {
            const overdue = isMilestoneOverdue(milestone);
            const taskStats = taskStatsByMilestone.get(milestone.id) ?? {
              total: 0,
              completed: 0,
            };
            const pct =
              taskStats.total > 0
                ? Math.round((taskStats.completed / taskStats.total) * 100)
                : milestone.status === "completed"
                  ? 100
                  : 0;

            return (
              <Card
                key={milestone.id}
                className={overdue ? "border-destructive/40" : undefined}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold">
                          {milestone.title}
                        </h3>
                        <Badge variant={MILESTONE_STATUS_VARIANTS[milestone.status]}>
                          {MILESTONE_STATUS_LABELS[milestone.status]}
                        </Badge>
                        {overdue && milestone.status !== "overdue" && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Overdue
                          </Badge>
                        )}
                      </div>
                      {milestone.description && (
                        <p className="text-sm text-muted-foreground">
                          {milestone.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                        {milestone.due_date ? (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              overdue ? "font-medium text-destructive" : ""
                            }`}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            Due {formatDate(milestone.due_date)}
                          </span>
                        ) : (
                          <span>No due date</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {taskStats.completed}/{taskStats.total} linked tasks completed
                        </span>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-1 shrink-0">
                        {milestone.status !== "completed" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            disabled={updateMilestone.isPending}
                            onClick={() =>
                              updateMilestone.mutate({
                                id: milestone.id,
                                project_id: projectId,
                                status: "completed",
                              })
                            }
                          >
                            Mark Complete
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(milestone)}
                          aria-label={`Edit ${milestone.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${milestone.title}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete milestone?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Deleting{" "}
                                <span className="font-medium text-foreground">
                                  {milestone.title}
                                </span>{" "}
                                will unlink any attached tasks without deleting them.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() =>
                                  deleteMilestone.mutate({
                                    id: milestone.id,
                                    projectId,
                                  })
                                }
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>

                  {(taskStats.total > 0 || milestone.status === "completed") && (
                    <div className="flex items-center gap-3">
                      <Progress value={pct} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium tabular-nums text-muted-foreground w-9 text-right">
                        {pct}%
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Milestone Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing ? "Edit Milestone" : "Add Milestone"}
            </DialogTitle>
            <DialogDescription>
              Define a key checkpoint and target completion date.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="milestone-title">Title *</Label>
              <Input
                id="milestone-title"
                placeholder="e.g. Beta Launch"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError(null);
                }}
              />
              {titleError && (
                <p className="text-xs font-medium text-destructive">{titleError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="milestone-description">Description</Label>
              <Textarea
                id="milestone-description"
                rows={3}
                placeholder="Deliverables or goals for this milestone..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="milestone-due-date">Due Date</Label>
                <Input
                  id="milestone-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as MilestoneStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MILESTONE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {MILESTONE_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Milestone"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
