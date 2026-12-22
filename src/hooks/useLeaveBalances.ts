import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { LeaveType } from "@/lib/validation/leave";
import type { Tables } from "@/integrations/supabase/types";

export type LeaveBalance = Tables<"leave_balances">;

export function useLeaveBalances(
  employeeId?: string | null,
  year: number = new Date().getFullYear(),
) {
  return useQuery({
    queryKey: ["leave-balances", employeeId ?? "all", year],
    queryFn: async () => {
      let query = supabase
        .from("leave_balances")
        .select("*")
        .eq("year", year)
        .order("leave_type", { ascending: true });

      if (employeeId) {
        query = query.eq("employee_id", employeeId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as LeaveBalance[];
    },
  });
}

export function useUpsertLeaveBalance() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      employeeId,
      year,
      leaveType,
      allocatedDays,
    }: {
      employeeId: string;
      year: number;
      leaveType: LeaveType;
      allocatedDays: number;
    }) => {
      const { data, error } = await supabase
        .from("leave_balances")
        .upsert(
          {
            employee_id: employeeId,
            year,
            leave_type: leaveType,
            allocated_days: allocatedDays,
          },
          { onConflict: "employee_id,year,leave_type" },
        )
        .select()
        .single();
      if (error) throw error;
      return data as LeaveBalance;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave-balances"] });
      toast.success("Leave balance updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
