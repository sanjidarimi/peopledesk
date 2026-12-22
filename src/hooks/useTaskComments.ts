import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";

export type TaskComment = Tables<"task_comments">;

export interface TaskCommentAuthor {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
}

export interface TaskCommentWithAuthor extends TaskComment {
  author: TaskCommentAuthor | null;
}

export function useTaskComments(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-comments", taskId ?? null],
    enabled: Boolean(taskId),
    queryFn: async () => {
      if (!taskId) return [] as TaskCommentWithAuthor[];

      const { data: comments, error } = await supabase
        .from("task_comments")
        .select("*")
        .eq("task_id", taskId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      if (!comments || comments.length === 0) {
        return [] as TaskCommentWithAuthor[];
      }

      const authorIds = Array.from(new Set(comments.map((c) => c.author_id)));
      const authorMap = new Map<string, TaskCommentAuthor>();

      // profiles RLS allows users to read own profile and admins to read all.
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, email")
        .in("id", authorIds);

      profiles?.forEach((p) => {
        authorMap.set(p.id, {
          id: p.id,
          full_name: p.full_name,
          avatar_url: p.avatar_url,
          email: p.email,
        });
      });

      return comments.map((comment) => ({
        ...comment,
        author: authorMap.get(comment.author_id) ?? null,
      })) as TaskCommentWithAuthor[];
    },
  });
}

export function useCreateTaskComment() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      taskId,
      body,
      mentionedEmployeeIds = [],
    }: {
      taskId: string;
      body: string;
      mentionedEmployeeIds?: string[];
    }) => {
      if (!user?.id) {
        throw new Error("You must be signed in to post a comment");
      }

      const { data, error } = await supabase
        .from("task_comments")
        .insert({
          task_id: taskId,
          author_id: user.id,
          body: body.trim(),
          mentioned_employee_ids: mentionedEmployeeIds,
        })
        .select()
        .single();

      if (error) throw error;
      return data as TaskComment;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["task-comments", created.task_id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateTaskComment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      taskId,
      body,
    }: {
      id: string;
      taskId: string;
      body: string;
    }) => {
      const { data, error } = await supabase
        .from("task_comments")
        .update({ body: body.trim() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return { comment: data as TaskComment, taskId };
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ["task-comments", taskId] });
      toast.success("Comment updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteTaskComment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, taskId }: { id: string; taskId: string }) => {
      const { error } = await supabase
        .from("task_comments")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return { id, taskId };
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ["task-comments", taskId] });
      toast.success("Comment deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
