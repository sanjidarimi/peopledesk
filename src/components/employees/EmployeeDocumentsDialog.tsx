import { useState } from "react";
import {
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  DOCUMENT_TYPE_LABELS,
  useDeleteEmployeeDocument,
  useEmployeeDocuments,
  useToggleDocumentVisibility,
  useUploadEmployeeDocument,
} from "@/hooks/useEmployeeDocuments";
import type { EmployeeDocumentType } from "@/hooks/useEmployeeDocuments";
import { createSignedFileUrl, formatFileSize } from "@/lib/storage";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

export interface EmployeeDocumentsDialogProps {
  employeeId: string | null;
  employeeName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DOC_TYPES: EmployeeDocumentType[] = [
  "contract",
  "id_proof",
  "appointment",
  "confirmation",
  "other",
];

export function EmployeeDocumentsDialog({
  employeeId,
  employeeName,
  open,
  onOpenChange,
}: EmployeeDocumentsDialogProps) {
  const { data: documents = [], isLoading } = useEmployeeDocuments(
    open && employeeId ? employeeId : undefined,
  );
  const uploadDoc = useUploadEmployeeDocument();
  const toggleVisibility = useToggleDocumentVisibility();
  const deleteDoc = useDeleteEmployeeDocument();

  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState<EmployeeDocumentType>("contract");
  const [visibleToEmployee, setVisibleToEmployee] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !selectedFile) return;

    try {
      await uploadDoc.mutateAsync({
        employeeId,
        title: title.trim() || selectedFile.name,
        docType,
        isVisibleToEmployee: visibleToEmployee,
        file: selectedFile,
      });
      setTitle("");
      setSelectedFile(null);
      setVisibleToEmployee(false);
    } catch {
      // Toast handled by hook.
    }
  };

  const handleDownload = async (id: string, storagePath: string) => {
    setDownloadingId(id);
    try {
      const signedUrl = await createSignedFileUrl("employee-documents", storagePath, 300);
      window.open(signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download document.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Documents — {employeeName}</DialogTitle>
          <DialogDescription>
            Private HR document vault. Documents remain hidden from the employee unless
            explicitly shared.
          </DialogDescription>
        </DialogHeader>

        {/* Upload form */}
        <form onSubmit={handleUpload} className="space-y-3 rounded-lg border bg-muted/30 p-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="doc-title" className="text-xs">Title</Label>
              <Input
                id="doc-title"
                placeholder="e.g. Employment Contract 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Document Type</Label>
              <Select
                value={docType}
                onValueChange={(v) => setDocType(v as EmployeeDocumentType)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {DOCUMENT_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <Switch
                checked={visibleToEmployee}
                onCheckedChange={setVisibleToEmployee}
              />
              <span>Visible to employee</span>
            </label>

            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center rounded-md border border-input bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent">
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                {selectedFile ? selectedFile.name.slice(0, 20) : "Choose File"}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <Button
                type="submit"
                size="sm"
                className="h-8"
                disabled={!selectedFile || uploadDoc.isPending}
              >
                {uploadDoc.isPending && (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                )}
                Upload
              </Button>
            </div>
          </div>
        </form>

        {/* Document list */}
        <div className="space-y-2 pt-1">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
              <FileText className="mx-auto mb-1.5 h-7 w-7 opacity-35" />
              No documents uploaded for this employee yet.
            </div>
          ) : (
            documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium">{doc.title}</p>
                    <Badge variant="outline" className="text-[10px]">
                      {DOCUMENT_TYPE_LABELS[doc.doc_type as EmployeeDocumentType] ?? doc.doc_type}
                    </Badge>
                    <Badge
                      variant={doc.is_visible_to_employee ? "default" : "secondary"}
                      className="gap-1 text-[10px]"
                    >
                      {doc.is_visible_to_employee ? (
                        <>
                          <Eye className="h-2.5 w-2.5" />
                          Shared
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-2.5 w-2.5" />
                          Private
                        </>
                      )}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {formatFileSize(doc.file_size)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={doc.is_visible_to_employee}
                    onCheckedChange={(checked) => {
                      if (!employeeId) return;
                      toggleVisibility.mutate({
                        id: doc.id,
                        employeeId,
                        isVisible: checked,
                      });
                    }}
                    aria-label={`Toggle visibility for ${doc.title}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={downloadingId === doc.id}
                    onClick={() => void handleDownload(doc.id, doc.storage_path)}
                    aria-label={`Download ${doc.title}`}
                  >
                    {downloadingId === doc.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Delete ${doc.title}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete document?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete <strong>{doc.title}</strong>.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => {
                            if (!employeeId) return;
                            deleteDoc.mutate({
                              id: doc.id,
                              employeeId,
                              storagePath: doc.storage_path,
                            });
                          }}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
