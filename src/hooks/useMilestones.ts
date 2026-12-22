import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";

export type Milestone = Tables<"project_milestones">;
export type MilestoneInsert = TablesInsert<"project_milestones">;
export type MilestoneUpdate = TablesUpdate<"project_milestones">;
export type MilestoneStatus = Milestone["status"];

export function useMilestones(projectId: string | undefined) {
  return useQuery({
    queryKey: ["milestones", projectId ?? null],
    enabled: Boolean(projectId),
    queryFn: async () => {
      if (!projectId) return [] as Milestone[];
      const { data, error } = await supabase
        .from("project_milestones")
        .select("*")
        .eq("project_id", projectId)
        .order("sort_order", { ascending: true })
        .order("due_date", { ascending: true, nullsFirst: false });

      if (error) throw error;
      return (data ?? []) as Milestone[];
    },
  });
}

export function useCreateMilestone() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (milestone: MilestoneInsert) => {
      const { data, error } = await supabase
        .from("project_milestones")
        .insert(milestone)
        .select()
        .single();
      if (error) throw error;
      return data as Milestone;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["milestones", created.project_id] });
      qc.invalidateQueries({ queryKey: ["activity_log"] });
      toast.success("Milestone created successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateMilestone() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      project_id: _pid,
      ...updates
    }: MilestoneUpdate & { id: string; project_id: string }) => {
      const payload: MilestoneUpdate = {
        ...updates,
        completed_at:
          updates.status === "completed"
            ? updates.completed_at ?? new Date().toISOString()
            : updates.status
              ? null
              : updates.completed_at,
      };
      const { data, error } = await supabase
        .from("project_milestones")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Milestone;
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["milestones", updated.project_id] });
      qc.invalidateQueries({ queryKey: ["activity_log"] });
      toast.success("Milestone updated successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteMilestone() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      projectId,
    }: {
      id: string;
      projectId: string;
    }) => {
      const { error } = await supabase
        .from("project_milestones")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return { id, projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["milestones", projectId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["activity_log"] });
      toast.success("Milestone deleted successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
