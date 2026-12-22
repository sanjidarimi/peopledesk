import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";

export type WorkSchedule = Tables<"work_schedules">;
export type WorkScheduleInsert = TablesInsert<"work_schedules">;
export type WorkScheduleUpdate = TablesUpdate<"work_schedules">;

export const WEEKDAY_LABELS: { value: number; short: string }[] = [
  { value: 0, short: "Sun" },
  { value: 1, short: "Mon" },
  { value: 2, short: "Tue" },
  { value: 3, short: "Wed" },
  { value: 4, short: "Thu" },
  { value: 5, short: "Fri" },
  { value: 6, short: "Sat" },
];

export function useWorkSchedules() {
  return useQuery({
    queryKey: ["work-schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_schedules")
        .select("*")
        .order("is_default", { ascending: false })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as WorkSchedule[];
    },
  });
}

export function useCreateWorkSchedule() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (schedule: WorkScheduleInsert) => {
      const { data, error } = await supabase
        .from("work_schedules")
        .insert(schedule)
        .select()
        .single();
      if (error) throw error;
      return data as WorkSchedule;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      toast.success("Work schedule created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateWorkSchedule() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: WorkScheduleUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("work_schedules")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as WorkSchedule;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      toast.success("Work schedule updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteWorkSchedule() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("work_schedules")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Work schedule deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
