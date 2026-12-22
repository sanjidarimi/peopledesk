import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ActivityLog = Tables<"activity_log">;

export interface ActivityLogFilters {
  limit?: number;
  projectId?: string;
  entityType?: string;
  entityId?: string;
}

export function useActivityLog(input: number | ActivityLogFilters = 10) {
  const filters: ActivityLogFilters =
    typeof input === "number" ? { limit: input } : input;
  const limit = filters.limit ?? 10;
  const projectId = filters.projectId;
  const entityType = filters.entityType;
  const entityId = filters.entityId;

  return useQuery({
    queryKey: [
      "activity_log",
      {
        limit,
        projectId: projectId ?? null,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
      },
    ],
    queryFn: async () => {
      let query = supabase
        .from("activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (projectId) {
        query = query.eq("project_id", projectId);
      }
      if (entityType) {
        query = query.eq("entity_type", entityType);
      }
      if (entityId) {
        query = query.eq("entity_id", entityId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as ActivityLog[];
    },
  });
}
