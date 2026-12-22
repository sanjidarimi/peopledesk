import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";

export type Holiday = Tables<"holidays">;
export type HolidayInsert = TablesInsert<"holidays">;
export type HolidayUpdate = TablesUpdate<"holidays">;

export function useHolidays() {
  return useQuery({
    queryKey: ["holidays"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("holidays")
        .select("*")
        .order("holiday_date", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Holiday[];
    },
  });
}

export function useCreateHoliday() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (holiday: HolidayInsert) => {
      const { data, error } = await supabase
        .from("holidays")
        .insert(holiday)
        .select()
        .single();
      if (error) throw error;
      return data as Holiday;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Holiday added");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateHoliday() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: HolidayUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("holidays")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Holiday;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Holiday updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("holidays").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Holiday deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
