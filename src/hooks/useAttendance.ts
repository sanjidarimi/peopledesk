import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type AttendanceRecord = Tables<"attendance">;
export type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

export function useAttendance(year: number, month: number) {
  const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];

  return useQuery({
    queryKey: ["attendance", year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .gte("date", startDate)
        .lte("date", endDate);
      if (error) throw error;
      return data as AttendanceRecord[];
    },
  });
}

export function useUpsertAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      employee_id,
      date,
      status,
    }: {
      employee_id: string;
      date: string;
      status: AttendanceStatus;
    }) => {
      const { data, error } = await supabase
        .from("attendance")
        .upsert({ employee_id, date, status }, { onConflict: "employee_id,date" })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useMyAttendance(year: number, month: number) {
  const { employeeId } = useAuth();
  const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];

  return useQuery({
    queryKey: ["my-attendance", employeeId, year, month],
    enabled: Boolean(employeeId),
    queryFn: async () => {
      if (!employeeId) return [] as AttendanceRecord[];
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employeeId)
        .gte("date", startDate)
        .lte("date", endDate)
        .order("date");
      if (error) throw error;
      return data as AttendanceRecord[];
    },
  });
}
