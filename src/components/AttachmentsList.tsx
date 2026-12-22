import { useState } from "react";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  Paperclip,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { createSignedFileUrl, formatFileSize } from "@/lib/storage";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export interface AttachmentItem {
  id: string;
  file_name: string;
  storage_path: string;
  file_size: number | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface AttachmentsListProps {
  bucket: "project-attachments" | "task-attachments";
  items: AttachmentItem[];
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  isUploading?: boolean;
  canUpload?: boolean;
  canDeleteAll?: boolean;
  onUpload: (file: File) => void;
  onDelete: (item: AttachmentItem) => void;
}

export function AttachmentsList({
  bucket,
  items,
  isLoading = false,
  isError = false,
  error = null,
  isUploading = false,
  canUpload = true,
  canDeleteAll = false,
  onUpload,
  onDelete,
}: AttachmentsListProps) {
  const { user } = useAuth();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onUpload(file);
  };

  const handleDownload = async (item: AttachmentItem) => {
    setDownloadingId(item.id);
    try {
      const signedUrl = await createSignedFileUrl(bucket, item.storage_path, 300);
      window.open(signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download file.");
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2 py-2">
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {canUpload && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Private files (max 10 MB each, temporary download links)
          </p>
          <label className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
            {isUploading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-3.5 w-3.5" />
            )}
            Upload File
            <input
              type="file"
              className="hidden"
              disabled={isUploading}
              onChange={handleFileChange}
            />
          </label>
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {error?.message || "Failed to load attachments."}
          </AlertDescription>
        </Alert>
      )}

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
          <Paperclip className="mx-auto mb-1.5 h-6 w-6 opacity-35" />
          No files attached yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const canDelete =
              canDeleteAll || Boolean(user?.id && item.uploaded_by === user.id);

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="rounded-md bg-muted p-1.5 text-muted-foreground shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-sm font-medium">{item.file_name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatFileSize(item.file_size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={downloadingId === item.id}
                    onClick={() => void handleDownload(item)}
                    aria-label={`Download ${item.file_name}`}
                  >
                    {downloadingId === item.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                  </Button>

                  {canDelete && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Delete ${item.file_name}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete attachment?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete{" "}
                            <span className="font-medium text-foreground">
                              {item.file_name}
                            </span>
                            .
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => onDelete(item)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
