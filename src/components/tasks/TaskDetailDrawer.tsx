import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Loader2,
  MessageSquare,
  Paperclip,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useActivityLog } from "@/hooks/useActivityLog";
import {
  useDeleteTaskAttachment,
  useTaskAttachments,
  useUploadTaskAttachment,
} from "@/hooks/useAttachments";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import {
  useDeleteTask,
  useMoveTaskKanban,
  useTask,
  useUpdateTask,
} from "@/hooks/useTasks";
import type { TaskStatus } from "@/hooks/useTasks";
import {
  isTaskOverdue,
  PRIORITY_LABELS,
  PRIORITY_VARIANTS,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
} from "@/lib/tasks";
import { formatDate, getInitials } from "@/lib/format";
import { ActivityFeed } from "@/components/ActivityFeed";
import { AttachmentsList } from "@/components/AttachmentsList";
import { TaskCommentsSection } from "@/components/tasks/TaskCommentsSection";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskSubtasksSection } from "@/components/tasks/TaskSubtasksSection";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface TaskDetailDrawerProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function TaskDetailDrawer({
  taskId,
  open,
  onOpenChange,
  onDeleted,
}: TaskDetailDrawerProps) {
  const { user, isAdmin, employeeId } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);

  const {
    data: task,
    isLoading,
    isError,
    error,
  } = useTask(open ? taskId ?? undefined : undefined);

  const {
    data: taskActivity,
    isLoading: activityLoading,
    isError: activityIsError,
    error: activityError,
  } = useActivityLog({
    entityType: "task",
    entityId: open && taskId ? taskId : undefined,
    limit: 20,
  });

  const { data: projectMembers = [] } = useProjectMembers(
    task?.project_id ?? undefined,
  );
  const {
    data: taskAttachments = [],
    isLoading: attachmentsLoading,
    isError: attachmentsIsError,
    error: attachmentsError,
  } = useTaskAttachments(open && taskId ? taskId : undefined);
  const uploadTaskAttachment = useUploadTaskAttachment();
  const deleteTaskAttachment = useDeleteTaskAttachment();

  const moveTaskKanban = useMoveTaskKanban();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const permissions = useMemo(() => {
    if (!task) {
      return { canFullEdit: false, canChangeStatus: false };
    }
    const isStandalone = task.project_id === null;
    const isProjectManager = Boolean(
      employeeId &&
        projectMembers.some(
          (member) =>
            member.employee_id === employeeId && member.member_role === "manager",
        ),
    );
    const isAssignedToMe = Boolean(
      employeeId && task.assignee_ids.includes(employeeId),
    );
    const canFullEdit =
      isAdmin ||
      isProjectManager ||
      (isStandalone && Boolean(user?.id) && task.created_by === user?.id);
    const canChangeStatus = canFullEdit || isAssignedToMe;

    return { canFullEdit, canChangeStatus };
  }, [task, isAdmin, employeeId, projectMembers, user?.id]);

  const handleStatusChange = (nextStatus: TaskStatus) => {
    if (!task || !permissions.canChangeStatus) return;
    moveTaskKanban.mutate({
      taskId: task.id,
      status: nextStatus,
      position: task.position,
    });
  };

  const handleProgressCommit = (nextValues: number[]) => {
    if (!task || !permissions.canChangeStatus) return;
    const nextProgress = nextValues[0];
    if (nextProgress === undefined || nextProgress === task.progress) return;
    updateTask.mutate({
      id: task.id,
      progress: nextProgress,
      previous_project_id: task.project_id,
    });
  };

  const handleDelete = () => {
    if (!task) return;
    deleteTask.mutate(
      { id: task.id, projectId: task.project_id },
      {
        onSuccess: () => {
          onOpenChange(false);
          onDeleted?.();
        },
      },
    );
  };

  const overdue = task ? isTaskOverdue(task) : false;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto flex flex-col gap-5">
          {isLoading ? (
            <div className="space-y-4 pt-6">
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isError ? (
            <div className="pt-6">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Failed to load task</AlertTitle>
                <AlertDescription>
                  {error instanceof Error ? error.message : "An unexpected error occurred."}
                </AlertDescription>
              </Alert>
            </div>
          ) : !task ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Task not found or you do not have permission to view it.
            </div>
          ) : (
            <>
              <SheetHeader className="space-y-2 text-left">
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  {task.project ? (
                    <Link
                      to={`/projects/${task.project.id}`}
                      onClick={() => onOpenChange(false)}
                    >
                      <Badge variant="outline" className="gap-1 hover:bg-accent">
                        <FolderKanban className="h-3 w-3" />
                        {task.project.name}
                      </Badge>
                    </Link>
                  ) : (
                    <Badge variant="secondary">Standalone</Badge>
                  )}

                  <Badge variant={PRIORITY_VARIANTS[task.priority]}>
                    {PRIORITY_LABELS[task.priority]}
                  </Badge>

                  {overdue && (
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Overdue
                    </Badge>
                  )}
                </div>

                <SheetTitle className="font-display text-xl leading-snug">
                  {task.title}
                </SheetTitle>
                <SheetDescription>
                  {task.description || "No description provided."}
                </SheetDescription>
              </SheetHeader>

              {permissions.canFullEdit && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={deleteTask.isPending}
                      >
                        {deleteTask.isPending ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete task?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete{" "}
                          <span className="font-medium text-foreground">
                            {task.title}
                          </span>
                          .
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={handleDelete}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}

              <Separator />

              {/* Status & Progress */}
              <div className="grid gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Status
                  </label>
                  {permissions.canChangeStatus ? (
                    <Select
                      value={task.status}
                      onValueChange={(value) => handleStatusChange(value as TaskStatus)}
                      disabled={moveTaskKanban.isPending}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TASK_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {TASK_STATUS_LABELS[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div>
                      <Badge variant="outline">{TASK_STATUS_LABELS[task.status]}</Badge>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Progress
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {task.progress}%
                    </span>
                  </div>
                  {permissions.canChangeStatus ? (
                    <Slider
                      min={0}
                      max={100}
                      step={5}
                      defaultValue={[task.progress]}
                      key={`${task.id}-${task.progress}`}
                      onValueCommit={handleProgressCommit}
                      disabled={updateTask.isPending}
                    />
                  ) : (
                    <Progress value={task.progress} className="h-2" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-sm">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      Start Date
                    </p>
                    <p className="font-medium">
                      {task.start_date ? formatDate(task.start_date) : "—"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      Due Date
                    </p>
                    <p className={`font-medium ${overdue ? "text-destructive" : ""}`}>
                      {task.due_date ? formatDate(task.due_date) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Assignees */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    Assignees ({task.assignees.length})
                  </h4>
                  {permissions.canFullEdit && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => setEditOpen(true)}
                    >
                      Manage
                    </Button>
                  )}
                </div>
                {task.assignees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No one assigned yet.</p>
                ) : (
                  <div className="space-y-2">
                    {task.assignees.map((assignee) => (
                      <div
                        key={assignee.employee_id}
                        className="flex items-center gap-2.5 rounded-md border p-2"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={assignee.profile_image_url ?? undefined}
                          />
                          <AvatarFallback className="text-xs">
                            {getInitials(assignee.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 leading-tight">
                          <p className="truncate text-sm font-medium">
                            {assignee.full_name ?? "Employee"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {assignee.role ?? "—"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Placeholder tabs for future milestones */}
              <Tabs defaultValue="checklists" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="checklists" className="gap-1.5 text-xs">
                    <CheckSquare className="h-3.5 w-3.5" />
                    Checklists
                  </TabsTrigger>
                  <TabsTrigger value="comments" className="gap-1.5 text-xs">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Comments
                  </TabsTrigger>
                  <TabsTrigger value="files" className="gap-1.5 text-xs">
                    <Paperclip className="h-3.5 w-3.5" />
                    Files ({taskAttachments.length})
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="checklists">
                  <TaskSubtasksSection
                    taskId={task.id}
                    canEdit={permissions.canChangeStatus}
                  />
                </TabsContent>
                <TabsContent value="comments">
                  <TaskCommentsSection taskId={task.id} projectId={task.project_id} />
                </TabsContent>
                <TabsContent value="files">
                  <AttachmentsList
                    bucket="task-attachments"
                    items={taskAttachments}
                    isLoading={attachmentsLoading}
                    isError={attachmentsIsError}
                    error={attachmentsError instanceof Error ? attachmentsError : null}
                    isUploading={uploadTaskAttachment.isPending}
                    canUpload
                    canDeleteAll={permissions.canFullEdit}
                    onUpload={(file) =>
                      uploadTaskAttachment.mutate({ taskId: task.id, file })
                    }
                    onDelete={(item) =>
                      deleteTaskAttachment.mutate({
                        id: item.id,
                        taskId: task.id,
                        storagePath: item.storage_path,
                      })
                    }
                  />
                </TabsContent>
              </Tabs>

              <Separator />

              {/* Collapsible Activity Section */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setActivityOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground"
                >
                  <span className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    Activity ({taskActivity?.length ?? 0})
                  </span>
                  {activityOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {activityOpen && (
                  <ActivityFeed
                    items={taskActivity}
                    isLoading={activityLoading}
                    isError={activityIsError}
                    error={activityError instanceof Error ? activityError : null}
                    emptyMessage="No activity recorded for this task yet."
                  />
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {task && (
        <TaskFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          task={task}
        />
      )}
    </>
  );
}
