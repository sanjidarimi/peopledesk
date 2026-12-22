import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Employee } from "@/hooks/useEmployees";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type SalaryRecord = Tables<"salary_records">;

export interface SalaryRecordWithEmployee extends SalaryRecord {
  employee: {
    id: string;
    full_name: string;
    role: string;
    email: string;
    employee_code: string | null;
  } | null;
}

export function useSalaryRecords(periodMonth?: string) {
  return useQuery({
    queryKey: ["salary-records", periodMonth ?? "all"],
    queryFn: async () => {
      let query = supabase
        .from("salary_records")
        .select(
          "*, employee:employees!salary_records_employee_id_fkey(id, full_name, role, email, employee_code)",
        )
        .order("period_month", { ascending: false })
        .order("created_at", { ascending: false });

      if (periodMonth) {
        query = query.eq("period_month", periodMonth);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as SalaryRecordWithEmployee[];
    },
  });
}

export function useGenerateMonthlyPayroll() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      periodMonth,
      employees,
    }: {
      periodMonth: string;
      employees: Employee[];
    }) => {
      const activeEmployees = employees.filter(
        (emp) => emp.status === "active" || emp.status === "probation" || emp.status === "on_leave",
      );
      if (activeEmployees.length === 0) {
        throw new Error("No active employees found to generate payroll.");
      }

      const payload = activeEmployees.map((emp) => ({
        employee_id: emp.id,
        period_month: periodMonth,
        base_salary: emp.salary,
        allowances: 0,
        deductions: 0,
        status: "draft",
      }));

      const { error } = await supabase
        .from("salary_records")
        .upsert(payload, {
          onConflict: "employee_id,period_month",
          ignoreDuplicates: true,
        });

      if (error) throw error;
      return payload.length;
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["salary-records"] });
      toast.success(`Payroll drafts checked/generated for ${count} employees`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateSalaryRecord() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: TablesUpdate<"salary_records"> & { id: string }) => {
      const { data, error } = await supabase
        .from("salary_records")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as SalaryRecord;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["salary-records"] });
      toast.success("Payroll record updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useMarkPayrollPaid() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (recordId: string) => {
      const { data, error } = await supabase.rpc("mark_payroll_paid", {
        p_record_id: recordId,
      });
      if (error) throw error;
      return data as SalaryRecord;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["salary-records"] });
      toast.success("Payroll marked as paid");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
