import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { EmployeeDirectoryEntry } from "@/hooks/useEmployees";
import { PRIORITY_ORDER } from "@/lib/tasks";
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";

export type Task = Tables<"tasks">;
export type TaskInsert = TablesInsert<"tasks">;
export type TaskUpdate = TablesUpdate<"tasks">;
export type TaskStatus = Task["status"];
export type TaskPriority = Task["priority"];

export interface TaskAssigneeProfile {
  employee_id: string;
  full_name: string | null;
  role: string | null;
  email: string | null;
  profile_image_url: string | null;
}

export interface TaskProjectSummary {
  id: string;
  name: string;
}

export interface TaskWithDetails extends Task {
  project: TaskProjectSummary | null;
  assignees: TaskAssigneeProfile[];
  assignee_ids: string[];
}

export interface TaskFilters {
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  standaloneOnly?: boolean;
  assigneeId?: string;
}

export interface CreateTaskInput extends Omit<TaskInsert, "created_by"> {
  assignee_ids?: string[];
}

export interface UpdateTaskInput extends TaskUpdate {
  id: string;
  previous_project_id?: string | null;
}

export interface SyncTaskAssigneesInput {
  taskId: string;
  employeeIds: string[];
}

export interface MoveTaskKanbanInput {
  taskId: string;
  status: TaskStatus;
  position: number;
  projectId?: string | null;
}

interface MoveTaskKanbanContext {
  previousTasksQueries: [readonly unknown[], TaskWithDetails[] | undefined][];
  previousMyTasksQueries: [readonly unknown[], TaskWithDetails[] | undefined][];
  previousTaskDetail: TaskWithDetails | null | undefined;
}

interface RawTaskRow extends Task {
  project: TaskProjectSummary | null;
  task_assignees: { employee_id: string }[] | null;
}

async function fetchDirectoryMap(
  employeeIds: string[],
): Promise<Map<string, EmployeeDirectoryEntry>> {
  const uniqueIds = Array.from(new Set(employeeIds.filter(Boolean)));
  const map = new Map<string, EmployeeDirectoryEntry>();
  if (uniqueIds.length === 0) return map;

  const { data, error } = await supabase
    .from("employee_directory")
    .select("*")
    .in("id", uniqueIds);

  if (error) throw error;
  (data ?? []).forEach((entry) => {
    if (entry.id) {
      map.set(entry.id, entry);
    }
  });
  return map;
}

function hydrateTasks(
  rows: RawTaskRow[],
  directoryMap: Map<string, EmployeeDirectoryEntry>,
): TaskWithDetails[] {
  return rows.map((row) => {
    const ids = (row.task_assignees ?? []).map((a) => a.employee_id);
    const assignees: TaskAssigneeProfile[] = ids.map((empId) => {
      const entry = directoryMap.get(empId);
      return {
        employee_id: empId,
        full_name: entry?.full_name ?? null,
        role: entry?.role ?? null,
        email: entry?.email ?? null,
        profile_image_url: entry?.profile_image_url ?? null,
      };
    });

    const { task_assignees: _ignored, ...taskFields } = row;
    return {
      ...taskFields,
      project: row.project ?? null,
      assignees,
      assignee_ids: ids,
    };
  });
}

function invalidateTaskAndProjectQueries(
  qc: ReturnType<typeof useQueryClient>,
  taskId?: string,
  projectIds?: (string | null | undefined)[],
) {
  qc.invalidateQueries({ queryKey: ["tasks"] });
  qc.invalidateQueries({ queryKey: ["my-tasks"] });
  if (taskId) {
    qc.invalidateQueries({ queryKey: ["task", taskId] });
  }
  qc.invalidateQueries({ queryKey: ["projects"] });
  const uniqueProjectIds = Array.from(
    new Set((projectIds ?? []).filter((id): id is string => Boolean(id))),
  );
  uniqueProjectIds.forEach((pid) => {
    qc.invalidateQueries({ queryKey: ["project", pid] });
  });
}

export function useTasks(filters?: TaskFilters) {
  const projectId = filters?.projectId;
  const status = filters?.status;
  const priority = filters?.priority;
  const standaloneOnly = filters?.standaloneOnly ?? false;
  const assigneeId = filters?.assigneeId;

  return useQuery({
    queryKey: [
      "tasks",
      {
        projectId: projectId ?? null,
        status: status ?? null,
        priority: priority ?? null,
        standaloneOnly,
        assigneeId: assigneeId ?? null,
      },
    ],
    queryFn: async () => {
      let query = supabase
        .from("tasks")
        .select(
          "*, project:projects!tasks_project_id_fkey(id, name), task_assignees(employee_id)",
        )
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });

      if (projectId) {
        query = query.eq("project_id", projectId);
      } else if (standaloneOnly) {
        query = query.is("project_id", null);
      }

      if (status) {
        query = query.eq("status", status);
      }

      if (priority) {
        query = query.eq("priority", priority);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rawRows = (data ?? []) as unknown as RawTaskRow[];
      const allEmployeeIds = rawRows.flatMap((row) =>
        (row.task_assignees ?? []).map((a) => a.employee_id),
      );
      const directoryMap = await fetchDirectoryMap(allEmployeeIds);
      const hydrated = hydrateTasks(rawRows, directoryMap);

      if (assigneeId) {
        return hydrated.filter((task) => task.assignee_ids.includes(assigneeId));
      }

      return hydrated;
    },
  });
}

export function useMyTasks(filters?: Omit<TaskFilters, "assigneeId">) {
  const { employeeId } = useAuth();
  const projectId = filters?.projectId;
  const status = filters?.status;
  const priority = filters?.priority;
  const standaloneOnly = filters?.standaloneOnly ?? false;

  return useQuery({
    queryKey: [
      "my-tasks",
      employeeId ?? null,
      {
        projectId: projectId ?? null,
        status: status ?? null,
        priority: priority ?? null,
        standaloneOnly,
      },
    ],
    enabled: Boolean(employeeId),
    queryFn: async () => {
      if (!employeeId) return [] as TaskWithDetails[];

      const { data: assignedRows, error: assignedError } = await supabase
        .from("task_assignees")
        .select("task_id")
        .eq("employee_id", employeeId);

      if (assignedError) throw assignedError;
      const taskIds = Array.from(
        new Set((assignedRows ?? []).map((row) => row.task_id)),
      );
      if (taskIds.length === 0) return [] as TaskWithDetails[];

      let query = supabase
        .from("tasks")
        .select(
          "*, project:projects!tasks_project_id_fkey(id, name), task_assignees(employee_id)",
        )
        .in("id", taskIds);

      if (projectId) {
        query = query.eq("project_id", projectId);
      } else if (standaloneOnly) {
        query = query.is("project_id", null);
      }

      if (status) {
        query = query.eq("status", status);
      }

      if (priority) {
        query = query.eq("priority", priority);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rawRows = (data ?? []) as unknown as RawTaskRow[];
      const allEmployeeIds = rawRows.flatMap((row) =>
        (row.task_assignees ?? []).map((a) => a.employee_id),
      );
      const directoryMap = await fetchDirectoryMap(allEmployeeIds);
      const hydrated = hydrateTasks(rawRows, directoryMap);

      return hydrated.sort((a, b) => {
        if (a.due_date && b.due_date) {
          const dateDiff = a.due_date.localeCompare(b.due_date);
          if (dateDiff !== 0) return dateDiff;
        } else if (a.due_date && !b.due_date) {
          return -1;
        } else if (!a.due_date && b.due_date) {
          return 1;
        }
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      });
    },
  });
}

export function useTask(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task", taskId ?? null],
    enabled: Boolean(taskId),
    queryFn: async () => {
      if (!taskId) return null;
      const { data, error } = await supabase
        .from("tasks")
        .select(
          "*, project:projects!tasks_project_id_fkey(id, name), task_assignees(employee_id)",
        )
        .eq("id", taskId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      const rawRow = data as unknown as RawTaskRow;
      const employeeIds = (rawRow.task_assignees ?? []).map((a) => a.employee_id);
      const directoryMap = await fetchDirectoryMap(employeeIds);
      return hydrateTasks([rawRow], directoryMap)[0] ?? null;
    },
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ assignee_ids, ...task }: CreateTaskInput) => {
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          ...task,
          created_by: user?.id ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      const created = data as Task;

      const uniqueAssignees = Array.from(new Set(assignee_ids ?? []));
      if (uniqueAssignees.length > 0) {
        const { error: assigneeError } = await supabase
          .from("task_assignees")
          .insert(
            uniqueAssignees.map((employee_id) => ({
              task_id: created.id,
              employee_id,
              assigned_by: user?.id ?? null,
            })),
          );
        if (assigneeError) throw assigneeError;
      }

      return created;
    },
    onSuccess: (created) => {
      invalidateTaskAndProjectQueries(qc, created.id, [created.project_id]);
      toast.success("Task created successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, previous_project_id: _prev, ...updates }: UpdateTaskInput) => {
      const { data, error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    },
    onSuccess: (updated, variables) => {
      invalidateTaskAndProjectQueries(qc, updated.id, [
        updated.project_id,
        variables.previous_project_id,
      ]);
      toast.success("Task updated successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useSyncTaskAssignees() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ taskId, employeeIds }: SyncTaskAssigneesInput) => {
      const desired = new Set(employeeIds.filter(Boolean));
      const { data: existingRows, error: fetchError } = await supabase
        .from("task_assignees")
        .select("employee_id")
        .eq("task_id", taskId);

      if (fetchError) throw fetchError;
      const existing = new Set((existingRows ?? []).map((r) => r.employee_id));

      const toAdd = Array.from(desired).filter((id) => !existing.has(id));
      const toRemove = Array.from(existing).filter((id) => !desired.has(id));

      if (toRemove.length > 0) {
        const { error: deleteError } = await supabase
          .from("task_assignees")
          .delete()
          .eq("task_id", taskId)
          .in("employee_id", toRemove);
        if (deleteError) throw deleteError;
      }

      if (toAdd.length > 0) {
        const { error: insertError } = await supabase
          .from("task_assignees")
          .insert(
            toAdd.map((employee_id) => ({
              task_id: taskId,
              employee_id,
              assigned_by: user?.id ?? null,
            })),
          );
        if (insertError) throw insertError;
      }

      return { taskId, employeeIds: Array.from(desired) };
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["task", taskId] });
      toast.success("Task assignees updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: string | { id: string; projectId?: string | null },
    ) => {
      const id = typeof input === "string" ? input : input.id;
      const projectId = typeof input === "string" ? null : input.projectId ?? null;
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
      return { id, projectId };
    },
    onSuccess: ({ id, projectId }) => {
      qc.removeQueries({ queryKey: ["task", id] });
      invalidateTaskAndProjectQueries(qc, undefined, [projectId]);
      toast.success("Task deleted successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useMoveTaskKanban() {
  const qc = useQueryClient();

  return useMutation<Task, Error, MoveTaskKanbanInput, MoveTaskKanbanContext>({
    mutationFn: async ({ taskId, status, position }: MoveTaskKanbanInput) => {
      const { data, error } = await supabase.rpc("move_task_kanban", {
        p_task_id: taskId,
        p_status: status,
        p_position: position,
      });
      if (error) throw error;
      return data as Task;
    },
    onMutate: async ({ taskId, status, position }) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: ["tasks"] }),
        qc.cancelQueries({ queryKey: ["my-tasks"] }),
        qc.cancelQueries({ queryKey: ["task", taskId] }),
      ]);

      const previousTasksQueries = qc.getQueriesData<TaskWithDetails[]>({
        queryKey: ["tasks"],
      });
      const previousMyTasksQueries = qc.getQueriesData<TaskWithDetails[]>({
        queryKey: ["my-tasks"],
      });
      const previousTaskDetail = qc.getQueryData<TaskWithDetails | null>([
        "task",
        taskId,
      ]);

      const applyOptimistic = (list: TaskWithDetails[] | undefined) => {
        if (!list) return list;
        return list
          .map((item) => {
            if (item.id !== taskId) return item;
            return {
              ...item,
              status,
              position,
              progress:
                status === "completed"
                  ? 100
                  : item.status === "completed" && item.progress === 100
                    ? 0
                    : item.progress,
            };
          })
          .sort((a, b) => a.position - b.position);
      };

      qc.setQueriesData<TaskWithDetails[]>({ queryKey: ["tasks"] }, applyOptimistic);
      qc.setQueriesData<TaskWithDetails[]>({ queryKey: ["my-tasks"] }, applyOptimistic);
      if (previousTaskDetail) {
        qc.setQueryData<TaskWithDetails>(["task", taskId], {
          ...previousTaskDetail,
          status,
          position,
          progress:
            status === "completed"
              ? 100
              : previousTaskDetail.status === "completed" &&
                  previousTaskDetail.progress === 100
                ? 0
                : previousTaskDetail.progress,
        });
      }

      return {
        previousTasksQueries,
        previousMyTasksQueries,
        previousTaskDetail,
      };
    },
    onError: (err, variables, context) => {
      context?.previousTasksQueries.forEach(([queryKey, data]) => {
        qc.setQueryData(queryKey, data);
      });
      context?.previousMyTasksQueries.forEach(([queryKey, data]) => {
        qc.setQueryData(queryKey, data);
      });
      if (context?.previousTaskDetail !== undefined) {
        qc.setQueryData(["task", variables.taskId], context.previousTaskDetail);
      }
      toast.error(err.message);
    },
    onSettled: (updated, _error, variables) => {
      invalidateTaskAndProjectQueries(qc, variables.taskId, [
        updated?.project_id ?? variables.projectId,
      ]);
    },
  });
}
