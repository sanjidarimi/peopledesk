import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeFileName, validateFile } from "@/lib/storage";
import type { Tables } from "@/integrations/supabase/types";

export type EmployeeDocument = Tables<"employee_documents">;
export type EmployeeDocumentType =
  | "contract"
  | "id_proof"
  | "appointment"
  | "confirmation"
  | "other";

export const DOCUMENT_TYPE_LABELS: Record<EmployeeDocumentType, string> = {
  contract: "Contract",
  id_proof: "ID Proof",
  appointment: "Appointment Letter",
  confirmation: "Confirmation Letter",
  other: "Other",
};

const MAX_DOCUMENT_MB = 10;

export function useEmployeeDocuments(employeeId: string | undefined) {
  return useQuery({
    queryKey: ["employee-documents", employeeId ?? null],
    enabled: Boolean(employeeId),
    queryFn: async () => {
      if (!employeeId) return [] as EmployeeDocument[];
      const { data, error } = await supabase
        .from("employee_documents")
        .select("*")
        .eq("employee_id", employeeId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EmployeeDocument[];
    },
  });
}

export function useUploadEmployeeDocument() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      employeeId,
      title,
      docType,
      isVisibleToEmployee,
      file,
    }: {
      employeeId: string;
      title: string;
      docType: EmployeeDocumentType;
      isVisibleToEmployee: boolean;
      file: File;
    }) => {
      const validationError = validateFile(file, { maxMB: MAX_DOCUMENT_MB });
      if (validationError) throw new Error(validationError);

      const safeName = sanitizeFileName(file.name) || "document";
      const storagePath = `${employeeId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("employee-documents")
        .upload(storagePath, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data, error: dbError } = await supabase
        .from("employee_documents")
        .insert({
          employee_id: employeeId,
          title: title.trim() || file.name,
          doc_type: docType,
          storage_path: storagePath,
          file_size: file.size,
          mime_type: file.type || null,
          is_visible_to_employee: isVisibleToEmployee,
          uploaded_by: user?.id ?? null,
        })
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from("employee-documents").remove([storagePath]);
        throw dbError;
      }

      return data as EmployeeDocument;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["employee-documents", created.employee_id] });
      toast.success("Document uploaded");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useToggleDocumentVisibility() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      employeeId,
      isVisible,
    }: {
      id: string;
      employeeId: string;
      isVisible: boolean;
    }) => {
      const { data, error } = await supabase
        .from("employee_documents")
        .update({ is_visible_to_employee: isVisible })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return { doc: data as EmployeeDocument, employeeId };
    },
    onSuccess: ({ doc, employeeId }) => {
      qc.invalidateQueries({ queryKey: ["employee-documents", employeeId] });
      toast.success(
        doc.is_visible_to_employee
          ? "Document shared with employee"
          : "Document hidden from employee",
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteEmployeeDocument() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      employeeId,
      storagePath,
    }: {
      id: string;
      employeeId: string;
      storagePath: string;
    }) => {
      const { error: dbError } = await supabase
        .from("employee_documents")
        .delete()
        .eq("id", id);
      if (dbError) throw dbError;

      await supabase.storage.from("employee-documents").remove([storagePath]);
      return { employeeId };
    },
    onSuccess: ({ employeeId }) => {
      qc.invalidateQueries({ queryKey: ["employee-documents", employeeId] });
      toast.success("Document deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
