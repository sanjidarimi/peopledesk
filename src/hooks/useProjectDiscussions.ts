import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type ProjectDiscussion = Tables<"project_discussions">;

export interface DiscussionAuthor {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
}

export interface ProjectDiscussionWithAuthor extends ProjectDiscussion {
  author: DiscussionAuthor | null;
}

export function useProjectDiscussions(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project-discussions", projectId ?? null],
    enabled: Boolean(projectId),
    queryFn: async () => {
      if (!projectId) return [] as ProjectDiscussionWithAuthor[];

      const { data: rows, error } = await supabase
        .from("project_discussions")
        .select("*")
        .eq("project_id", projectId)
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!rows || rows.length === 0) {
        return [] as ProjectDiscussionWithAuthor[];
      }

      const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
      const authorMap = new Map<string, DiscussionAuthor>();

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

      return rows.map((row) => ({
        ...row,
        author: authorMap.get(row.author_id) ?? null,
      })) as ProjectDiscussionWithAuthor[];
    },
  });
}

export function useCreateDiscussion() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      projectId,
      title,
      body,
      parentId = null,
    }: {
      projectId: string;
      title?: string | null;
      body: string;
      parentId?: string | null;
    }) => {
      if (!user?.id) {
        throw new Error("You must be signed in to post a discussion");
      }

      const { data, error } = await supabase
        .from("project_discussions")
        .insert({
          project_id: projectId,
          author_id: user.id,
          title: title?.trim() || null,
          body: body.trim(),
          parent_id: parentId,
        })
        .select()
        .single();

      if (error) throw error;
      return data as ProjectDiscussion;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["project-discussions", created.project_id] });
      toast.success(created.parent_id ? "Reply posted" : "Discussion posted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateDiscussion() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      projectId,
      ...updates
    }: TablesUpdate<"project_discussions"> & {
      id: string;
      projectId: string;
    }) => {
      const { data, error } = await supabase
        .from("project_discussions")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return { discussion: data as ProjectDiscussion, projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["project-discussions", projectId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteDiscussion() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, projectId }: { id: string; projectId: string }) => {
      const { error } = await supabase
        .from("project_discussions")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return { id, projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["project-discussions", projectId] });
      toast.success("Discussion deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
