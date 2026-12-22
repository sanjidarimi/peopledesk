import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type Designation = Tables<"designations">;
export type DesignationInsert = TablesInsert<"designations">;
export type DesignationUpdate = TablesUpdate<"designations">;

export function useDesignations(departmentId?: string) {
  return useQuery({
    queryKey: ["designations", departmentId ?? "all"],
    queryFn: async () => {
      let query = supabase
        .from("designations")
        .select("*")
        .order("title", { ascending: true });

      if (departmentId) {
        query = query.eq("department_id", departmentId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Designation[];
    },
  });
}

export function useCreateDesignation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (designation: DesignationInsert) => {
      const { data, error } = await supabase
        .from("designations")
        .insert(designation)
        .select()
        .single();
      if (error) throw error;
      return data as Designation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["designations"] });
      toast.success("Designation created successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateDesignation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: DesignationUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("designations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Designation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["designations"] });
      toast.success("Designation updated successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteDesignation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("designations").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["designations"] });
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employee-directory"] });
      toast.success("Designation deleted successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
