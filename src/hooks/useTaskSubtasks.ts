import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type TaskSubtask = Tables<"task_subtasks">;

export function useTaskSubtasks(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-subtasks", taskId ?? null],
    enabled: Boolean(taskId),
    queryFn: async () => {
      if (!taskId) return [] as TaskSubtask[];
      const { data, error } = await supabase
        .from("task_subtasks")
        .select("*")
        .eq("task_id", taskId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TaskSubtask[];
    },
  });
}

export function useCreateSubtask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      taskId,
      title,
      sortOrder = 0,
    }: {
      taskId: string;
      title: string;
      sortOrder?: number;
    }) => {
      const { data, error } = await supabase
        .from("task_subtasks")
        .insert({
          task_id: taskId,
          title: title.trim(),
          sort_order: sortOrder,
        })
        .select()
        .single();
      if (error) throw error;
      return data as TaskSubtask;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["task-subtasks", created.task_id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useToggleSubtask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      taskId,
      isCompleted,
    }: {
      id: string;
      taskId: string;
      isCompleted: boolean;
    }) => {
      const { data, error } = await supabase
        .from("task_subtasks")
        .update({ is_completed: isCompleted })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return { subtask: data as TaskSubtask, taskId };
    },
    onMutate: async ({ id, taskId, isCompleted }) => {
      await qc.cancelQueries({ queryKey: ["task-subtasks", taskId] });
      const previous = qc.getQueryData<TaskSubtask[]>(["task-subtasks", taskId]);
      if (previous) {
        qc.setQueryData<TaskSubtask[]>(
          ["task-subtasks", taskId],
          previous.map((item) =>
            item.id === id ? { ...item, is_completed: isCompleted } : item,
          ),
        );
      }
      return { previous, taskId };
    },
    onError: (err: Error, _variables, context) => {
      if (context?.previous) {
        qc.setQueryData(["task-subtasks", context.taskId], context.previous);
      }
      toast.error(err.message);
    },
    onSettled: (_data, _error, variables) => {
      qc.invalidateQueries({ queryKey: ["task-subtasks", variables.taskId] });
    },
  });
}

export function useDeleteSubtask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, taskId }: { id: string; taskId: string }) => {
      const { error } = await supabase.from("task_subtasks").delete().eq("id", id);
      if (error) throw error;
      return { id, taskId };
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ["task-subtasks", taskId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
