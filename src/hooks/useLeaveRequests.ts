import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { LeaveStatus } from "@/lib/validation/leave";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type LeaveRequest = Tables<"leave_requests">;
export type LeaveRequestInsert = TablesInsert<"leave_requests">;
export type LeaveStatusFilter = LeaveStatus | "all";

export interface LeaveEmployeeSummary {
  id: string;
  full_name: string;
  email: string;
  role: string;
  profile_image_url: string | null;
}

export interface LeaveRequestWithEmployee extends LeaveRequest {
  employee: LeaveEmployeeSummary | null;
}

export interface CreateLeaveRequestInput {
  employee_id?: string;
  leave_type: LeaveRequestInsert["leave_type"];
  start_date: string;
  end_date: string;
  total_days: number;
  reason?: string | null;
}

export interface ReviewLeaveRequestInput {
  id: string;
  status: "approved" | "rejected";
  review_notes?: string | null;
}

export function useLeaveRequests(statusFilter: LeaveStatusFilter = "all") {
  return useQuery({
    queryKey: ["leave-requests", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("leave_requests")
        .select(
          "*, employee:employees!leave_requests_employee_id_fkey(id, full_name, email, role, profile_image_url)",
        )
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as LeaveRequestWithEmployee[];
    },
  });
}

export function useCreateLeaveRequest() {
  const qc = useQueryClient();
  const { employeeId } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateLeaveRequestInput) => {
      const targetEmployeeId = input.employee_id ?? employeeId;
      if (!targetEmployeeId) {
        throw new Error("No linked employee profile found for this account");
      }

      const { data, error } = await supabase
        .from("leave_requests")
        .insert({
          employee_id: targetEmployeeId,
          leave_type: input.leave_type,
          start_date: input.start_date,
          end_date: input.end_date,
          total_days: input.total_days,
          reason: input.reason?.trim() || null,
          status: "pending",
        })
        .select()
        .single();
      if (error) throw error;
      return data as LeaveRequest;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave-requests"] });
      toast.success("Leave request submitted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCancelLeaveRequest() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("leave_requests")
        .update({ status: "cancelled" })
        .eq("id", id)
        .eq("status", "pending")
        .select()
        .single();
      if (error) throw error;
      return data as LeaveRequest;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave-requests"] });
      toast.success("Leave request cancelled");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useReviewLeaveRequest() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, status, review_notes }: ReviewLeaveRequestInput) => {
      const { data, error } = await supabase
        .from("leave_requests")
        .update({
          status,
          review_notes: review_notes?.trim() || null,
          reviewed_by: user?.id ?? null,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as LeaveRequest;
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["leave-requests"] });
      toast.success(
        updated.status === "approved"
          ? "Leave request approved"
          : "Leave request rejected",
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
