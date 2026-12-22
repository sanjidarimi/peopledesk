import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeFileName, validateFile } from "@/lib/storage";
import type { Tables } from "@/integrations/supabase/types";

export type ProjectAttachment = Tables<"project_attachments">;
export type TaskAttachment = Tables<"task_attachments">;

const MAX_ATTACHMENT_MB = 10;

export function useProjectAttachments(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project-attachments", projectId ?? null],
    enabled: Boolean(projectId),
    queryFn: async () => {
      if (!projectId) return [] as ProjectAttachment[];
      const { data, error } = await supabase
        .from("project_attachments")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProjectAttachment[];
    },
  });
}

export function useUploadProjectAttachment() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ projectId, file }: { projectId: string; file: File }) => {
      const validationError = validateFile(file, { maxMB: MAX_ATTACHMENT_MB });
      if (validationError) throw new Error(validationError);

      const safeName = sanitizeFileName(file.name) || "file";
      const storagePath = `${projectId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("project-attachments")
        .upload(storagePath, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data, error: dbError } = await supabase
        .from("project_attachments")
        .insert({
          project_id: projectId,
          file_name: file.name,
          storage_path: storagePath,
          file_size: file.size,
          mime_type: file.type || null,
          uploaded_by: user?.id ?? null,
        })
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from("project-attachments").remove([storagePath]);
        throw dbError;
      }

      return data as ProjectAttachment;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["project-attachments", created.project_id] });
      toast.success("File uploaded");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteProjectAttachment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      projectId,
      storagePath,
    }: {
      id: string;
      projectId: string;
      storagePath: string;
    }) => {
      const { error: dbError } = await supabase
        .from("project_attachments")
        .delete()
        .eq("id", id);
      if (dbError) throw dbError;

      await supabase.storage.from("project-attachments").remove([storagePath]);
      return { projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["project-attachments", projectId] });
      toast.success("Attachment deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useTaskAttachments(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-attachments", taskId ?? null],
    enabled: Boolean(taskId),
    queryFn: async () => {
      if (!taskId) return [] as TaskAttachment[];
      const { data, error } = await supabase
        .from("task_attachments")
        .select("*")
        .eq("task_id", taskId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TaskAttachment[];
    },
  });
}

export function useUploadTaskAttachment() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ taskId, file }: { taskId: string; file: File }) => {
      const validationError = validateFile(file, { maxMB: MAX_ATTACHMENT_MB });
      if (validationError) throw new Error(validationError);

      const safeName = sanitizeFileName(file.name) || "file";
      const storagePath = `${taskId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("task-attachments")
        .upload(storagePath, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data, error: dbError } = await supabase
        .from("task_attachments")
        .insert({
          task_id: taskId,
          file_name: file.name,
          storage_path: storagePath,
          file_size: file.size,
          mime_type: file.type || null,
          uploaded_by: user?.id ?? null,
        })
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from("task-attachments").remove([storagePath]);
        throw dbError;
      }

      return data as TaskAttachment;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["task-attachments", created.task_id] });
      toast.success("File uploaded");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteTaskAttachment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      taskId,
      storagePath,
    }: {
      id: string;
      taskId: string;
      storagePath: string;
    }) => {
      const { error: dbError } = await supabase
        .from("task_attachments")
        .delete()
        .eq("id", id);
      if (dbError) throw dbError;

      await supabase.storage.from("task-attachments").remove([storagePath]);
      return { taskId };
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ["task-attachments", taskId] });
      toast.success("Attachment deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
