import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEmployeeDirectory } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import { useMilestones } from "@/hooks/useMilestones";
import {
  useCreateTask,
  useSyncTaskAssignees,
  useUpdateTask,
} from "@/hooks/useTasks";
import type { TaskWithDetails } from "@/hooks/useTasks";
import {
  PRIORITY_LABELS,
  PRIORITY_LEVELS,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
} from "@/lib/tasks";
import { taskFormSchema } from "@/lib/validation/task";
import type { TaskFormValues } from "@/lib/validation/task";
import { getInitials } from "@/lib/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";

const STANDALONE_VALUE = "__standalone__";

interface AssigneeCandidate {
  id: string;
  full_name: string;
  role: string;
  profile_image_url: string | null;
}

export interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: TaskWithDetails | null;
  defaultProjectId?: string | null;
  lockProject?: boolean;
  onSaved?: (taskId: string) => void;
}

function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== STANDALONE_VALUE ? trimmed : null;
}

function getDefaultValues(
  task: TaskWithDetails | null | undefined,
  defaultProjectId: string | null | undefined,
  isAdmin: boolean,
  employeeId: string | null,
): TaskFormValues {
  if (task) {
    return {
      title: task.title,
      description: task.description ?? "",
      project_id: task.project_id ?? STANDALONE_VALUE,
      milestone_id: task.milestone_id ?? STANDALONE_VALUE,
      status: task.status,
      priority: task.priority,
      progress: task.progress,
      start_date: task.start_date ?? "",
      due_date: task.due_date ?? "",
      assignee_ids: task.assignee_ids ?? [],
    };
  }

  const initialProject = defaultProjectId ?? STANDALONE_VALUE;
  const isStandalone = initialProject === STANDALONE_VALUE;
  return {
    title: "",
    description: "",
    project_id: initialProject,
    milestone_id: STANDALONE_VALUE,
    status: "todo",
    priority: "medium",
    progress: 0,
    start_date: "",
    due_date: "",
    assignee_ids: isStandalone && !isAdmin && employeeId ? [employeeId] : [],
  };
}

export function TaskFormDialog({
  open,
  onOpenChange,
  task = null,
  defaultProjectId = null,
  lockProject = false,
  onSaved,
}: TaskFormDialogProps) {
  const { isAdmin, employeeId } = useAuth();
  const isEditing = Boolean(task);

  const { data: projects = [] } = useProjects();
  const { data: directory = [] } = useEmployeeDirectory();

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const syncAssignees = useSyncTaskAssignees();

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: getDefaultValues(task, defaultProjectId, isAdmin, employeeId),
  });

  useEffect(() => {
    if (open) {
      form.reset(getDefaultValues(task, defaultProjectId, isAdmin, employeeId));
    }
  }, [open, task, defaultProjectId, isAdmin, employeeId, form]);

  const watchedProjectValue = form.watch("project_id");
  const selectedProjectId = emptyToNull(watchedProjectValue);
  const isStandalone = selectedProjectId === null;

  const { data: projectMembers = [], isLoading: membersLoading } = useProjectMembers(
    selectedProjectId ?? undefined,
  );
  const { data: milestones = [] } = useMilestones(selectedProjectId ?? undefined);

  const assigneeCandidates = useMemo<AssigneeCandidate[]>(() => {
    if (selectedProjectId) {
      return projectMembers
        .filter((member) => Boolean(member.employee_id))
        .map((member) => ({
          id: member.employee_id,
          full_name: member.employee?.full_name ?? "Unknown Employee",
          role: member.employee?.role ?? member.member_role,
          profile_image_url: member.employee?.profile_image_url ?? null,
        }));
    }

    const fromDirectory = directory
      .filter((entry): entry is typeof entry & { id: string } => Boolean(entry.id))
      .map((entry) => ({
        id: entry.id,
        full_name: entry.full_name ?? "Unnamed Employee",
        role: entry.role ?? "—",
        profile_image_url: entry.profile_image_url ?? null,
      }));

    if (isAdmin) return fromDirectory;
    if (!employeeId) return [];
    return fromDirectory.filter((entry) => entry.id === employeeId);
  }, [selectedProjectId, projectMembers, directory, isAdmin, employeeId]);

  const handleProjectChange = (
    nextValue: string,
    onChange: (value: string) => void,
  ) => {
    onChange(nextValue);
    form.setValue("milestone_id", STANDALONE_VALUE);
    const nextProjectId = emptyToNull(nextValue);
    if (!nextProjectId && !isAdmin && employeeId) {
      form.setValue("assignee_ids", [employeeId]);
    } else {
      form.setValue("assignee_ids", []);
    }
  };

  const toggleAssignee = (
    id: string,
    current: string[],
    onChange: (next: string[]) => void,
  ) => {
    if (current.includes(id)) {
      onChange(current.filter((item) => item !== id));
    } else {
      onChange([...current, id]);
    }
  };

  const handleSubmit = async (values: TaskFormValues) => {
    const projectId = emptyToNull(values.project_id);
    const basePayload = {
      title: values.title.trim(),
      description: emptyToNull(values.description),
      project_id: projectId,
      milestone_id: projectId ? emptyToNull(values.milestone_id) : null,
      status: values.status,
      priority: values.priority,
      progress: values.progress,
      start_date: emptyToNull(values.start_date),
      due_date: emptyToNull(values.due_date),
    };

    try {
      if (task) {
        const updated = await updateTask.mutateAsync({
          id: task.id,
          previous_project_id: task.project_id,
          ...basePayload,
        });
        await syncAssignees.mutateAsync({
          taskId: task.id,
          employeeIds: values.assignee_ids,
        });
        onOpenChange(false);
        onSaved?.(updated.id);
      } else {
        const created = await createTask.mutateAsync({
          ...basePayload,
          assignee_ids: values.assignee_ids,
        });
        onOpenChange(false);
        onSaved?.(created.id);
      }
    } catch {
      // Error toast is handled by the mutation hooks.
    }
  };

  const isSaving =
    createTask.isPending || updateTask.isPending || syncAssignees.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEditing ? "Edit Task" : "Create Task"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update task details, timeline, and assignees."
              : "Create a project task or a standalone operational task."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Build onboarding checklist" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe deliverables, context, or acceptance criteria..."
                      rows={3}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="project_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project</FormLabel>
                  <Select
                    value={field.value || STANDALONE_VALUE}
                    onValueChange={(value) => handleProjectChange(value, field.onChange)}
                    disabled={lockProject}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select project" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={STANDALONE_VALUE}>
                        Standalone (No project)
                      </SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedProjectId && milestones.length > 0 && (
              <FormField
                control={form.control}
                name="milestone_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Milestone (optional)</FormLabel>
                    <Select
                      value={field.value || STANDALONE_VALUE}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select milestone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={STANDALONE_VALUE}>No milestone</SelectItem>
                        {milestones.map((milestone) => (
                          <SelectItem key={milestone.id} value={milestone.id}>
                            {milestone.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TASK_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {TASK_STATUS_LABELS[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PRIORITY_LEVELS.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {PRIORITY_LABELS[priority]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="progress"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Progress</FormLabel>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {field.value}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FormControl>
                      <Slider
                        min={0}
                        max={100}
                        step={5}
                        value={[Number(field.value) || 0]}
                        onValueChange={([val]) => field.onChange(val)}
                        className="flex-1"
                      />
                    </FormControl>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      className="w-20 tabular-nums"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="assignee_ids"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      Assignees
                    </FormLabel>
                    <span className="text-xs text-muted-foreground">
                      {isStandalone
                        ? isAdmin
                          ? "From directory"
                          : "Self-assigned"
                        : "Project members only"}
                    </span>
                  </div>
                  <div className="max-h-44 overflow-y-auto rounded-lg border p-2.5 space-y-2">
                    {selectedProjectId && membersLoading ? (
                      <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        Loading project members...
                      </div>
                    ) : assigneeCandidates.length === 0 ? (
                      <p className="py-3 text-center text-xs text-muted-foreground">
                        {selectedProjectId
                          ? "No members are assigned to this project yet."
                          : "No eligible employees found."}
                      </p>
                    ) : (
                      assigneeCandidates.map((candidate) => (
                        <label
                          key={candidate.id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/50"
                        >
                          <Checkbox
                            checked={field.value.includes(candidate.id)}
                            onCheckedChange={() =>
                              toggleAssignee(candidate.id, field.value, field.onChange)
                            }
                          />
                          <Avatar className="h-7 w-7">
                            <AvatarImage
                              src={candidate.profile_image_url ?? undefined}
                            />
                            <AvatarFallback className="text-[10px]">
                              {getInitials(candidate.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1 leading-tight">
                            <p className="truncate text-sm font-medium">
                              {candidate.full_name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {candidate.role}
                            </p>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Save Changes" : "Create Task"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
