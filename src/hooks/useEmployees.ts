import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type Employee = Tables<"employees">;
export type EmployeeInsert = TablesInsert<"employees">;
export type EmployeeUpdate = TablesUpdate<"employees">;
export type EmployeeDirectoryEntry = Database["public"]["Views"]["employee_directory"]["Row"];
export type UpdateMyProfileInput = Database["public"]["Functions"]["update_my_profile"]["Args"];

export function useEmployees() {
  return useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .order("full_name");
      if (error) throw error;
      return data as Employee[];
    },
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (employee: EmployeeInsert) => {
      const { data, error } = await supabase.from("employees").insert(employee).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee added successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: EmployeeUpdate & { id: string }) => {
      const { data, error } = await supabase.from("employees").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee updated successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee deleted successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export interface InviteEmployeeInput {
  employee_id: string;
  email: string;
  full_name: string;
}

export function useInviteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: InviteEmployeeInput) => {
      const { data, error } = await supabase.functions.invoke("invite-employee", {
        body: payload,
      });

      if (error) {
        const context = (error as { context?: Response }).context;
        if (context?.status === 409) {
          throw new Error("This employee already has a linked login account.");
        }
        throw new Error(error.message || "Failed to send employee invitation.");
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Invitation email sent and account linked");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useEmployeeDirectory() {
  return useQuery({
    queryKey: ["employee-directory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_directory")
        .select(
          "id, full_name, role, email, profile_image_url, github_link, linkedin_link, discord_username, employee_type, status",
        )
        .order("full_name");
      if (error) throw error;
      return data as EmployeeDirectoryEntry[];
    },
  });
}

export function useMyEmployeeRecord() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-employee", user?.id ?? null],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Employee | null;
    },
  });
}

export function useUpdateMyProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateMyProfileInput) => {
      const { data, error } = await supabase.rpc("update_my_profile", payload);
      if (error) throw error;
      return data as Employee;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-employee"] });
      qc.invalidateQueries({ queryKey: ["employee-directory"] });
      toast.success("Profile updated successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
