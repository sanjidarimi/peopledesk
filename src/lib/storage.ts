import { supabase } from "@/integrations/supabase/client";

export interface ValidateFileOptions {
  maxMB: number;
  allowedTypes?: string[];
}

export const AVATAR_ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

export const AVATAR_MAX_MB = 2;

export function validateFile(
  file: File,
  { maxMB, allowedTypes }: ValidateFileOptions,
): string | null {
  const maxBytes = maxMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File size must be ${maxMB} MB or smaller.`;
  }

  if (allowedTypes && allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    const labels = allowedTypes
      .map((t) => t.split("/")[1]?.toUpperCase() ?? t)
      .join(", ");
    return `Unsupported file type. Allowed: ${labels}.`;
  }

  return null;
}

export function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
}

export async function uploadAvatar(
  userId: string,
  file: File,
): Promise<string> {
  const errorMessage = validateFile(file, {
    maxMB: AVATAR_MAX_MB,
    allowedTypes: AVATAR_ALLOWED_TYPES,
  });
  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const safeName = sanitizeFileName(file.name) || "avatar.png";
  const path = `${userId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return data.publicUrl;
}

export async function createSignedFileUrl(
  bucket: "employee-documents" | "project-attachments" | "task-attachments",
  path: string,
  expiresIn = 300,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
