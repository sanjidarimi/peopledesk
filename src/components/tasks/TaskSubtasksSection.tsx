import { useState } from "react";
import { AlertCircle, CheckSquare, Loader2, Plus, Trash2 } from "lucide-react";
import {
  useCreateSubtask,
  useDeleteSubtask,
  useTaskSubtasks,
  useToggleSubtask,
} from "@/hooks/useTaskSubtasks";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

export interface TaskSubtasksSectionProps {
  taskId: string;
  canEdit: boolean;
}

export function TaskSubtasksSection({
  taskId,
  canEdit,
}: TaskSubtasksSectionProps) {
  const [newTitle, setNewTitle] = useState("");
  const { data: subtasks = [], isLoading, isError, error } = useTaskSubtasks(taskId);
  const createSubtask = useCreateSubtask();
  const toggleSubtask = useToggleSubtask();
  const deleteSubtask = useDeleteSubtask();

  const completedCount = subtasks.filter((item) => item.is_completed).length;
  const totalCount = subtasks.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    try {
      await createSubtask.mutateAsync({
        taskId,
        title: trimmed,
        sortOrder: totalCount,
      });
      setNewTitle("");
    } catch {
      // Toast handled by hook.
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2 py-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-3 py-1">
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {error instanceof Error ? error.message : "Failed to load checklist."}
          </AlertDescription>
        </Alert>
      )}

      {totalCount > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">
              {completedCount}/{totalCount} completed
            </span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <Progress value={progressPct} className="h-1.5" />
        </div>
      )}

      {totalCount === 0 ? (
        <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
          <CheckSquare className="mx-auto mb-1.5 h-6 w-6 opacity-35" />
          No checklist items yet.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {subtasks.map((item) => (
            <li
              key={item.id}
              className="group flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-sm"
            >
              <Checkbox
                checked={item.is_completed}
                disabled={!canEdit}
                onCheckedChange={(checked) => {
                  if (!canEdit) return;
                  toggleSubtask.mutate({
                    id: item.id,
                    taskId,
                    isCompleted: checked === true,
                  });
                }}
              />
              <span
                className={cn(
                  "flex-1 break-words text-sm",
                  item.is_completed && "line-through text-muted-foreground",
                )}
              >
                {item.title}
              </span>
              {canEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-60 hover:opacity-100"
                  disabled={deleteSubtask.isPending}
                  onClick={() => deleteSubtask.mutate({ id: item.id, taskId })}
                  aria-label={`Delete subtask ${item.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <form onSubmit={handleAdd} className="flex items-center gap-2 pt-1">
          <Input
            placeholder="Add a subtask..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="h-9 text-sm"
          />
          <Button
            type="submit"
            size="sm"
            className="h-9 shrink-0"
            disabled={!newTitle.trim() || createSubtask.isPending}
          >
            {createSubtask.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-1 h-4 w-4" />
            )}
            Add
          </Button>
        </form>
      )}
    </div>
  );
}
