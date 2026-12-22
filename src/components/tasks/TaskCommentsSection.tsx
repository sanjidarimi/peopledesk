import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEmployeeDirectory } from "@/hooks/useEmployees";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import {
  useCreateTaskComment,
  useDeleteTaskComment,
  useTaskComments,
  useUpdateTaskComment,
} from "@/hooks/useTaskComments";
import type { TaskCommentWithAuthor } from "@/hooks/useTaskComments";
import { getInitials } from "@/lib/format";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export interface TaskCommentsSectionProps {
  taskId: string;
  projectId?: string | null;
}

interface MentionCandidate {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
}

function formatCommentTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return formatDistanceToNow(parsed, { addSuffix: true });
}

function renderCommentBody(body: string, candidateNames: string[]): React.ReactNode {
  if (candidateNames.length === 0) return body;

  const escaped = candidateNames
    .filter((name) => name.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  if (escaped.length === 0) return body;

  const pattern = new RegExp(`(@(?:${escaped.join("|")}))`, "g");
  const parts = body.split(pattern);

  return parts.map((part, idx) =>
    part.startsWith("@") && escaped.some((e) => new RegExp(`^@${e}$`).test(part)) ? (
      <span
        key={idx}
        className="rounded bg-primary/10 px-1 py-0.5 font-medium text-primary"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function TaskCommentsSection({
  taskId,
  projectId = null,
}: TaskCommentsSectionProps) {
  const { user, isAdmin } = useAuth();
  const { data: comments = [], isLoading, isError, error } = useTaskComments(taskId);
  const { data: projectMembers = [] } = useProjectMembers(projectId ?? undefined);
  const { data: directory = [] } = useEmployeeDirectory();

  const createComment = useCreateTaskComment();
  const updateComment = useUpdateTaskComment();
  const deleteComment = useDeleteTaskComment();

  const [newBody, setNewBody] = useState("");
  const [mentionedIds, setMentionedIds] = useState<string[]>([]);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");

  const mentionCandidates = useMemo<MentionCandidate[]>(() => {
    if (projectId) {
      return projectMembers
        .filter((m) => Boolean(m.employee_id && m.employee?.full_name))
        .map((m) => ({
          id: m.employee_id,
          full_name: m.employee?.full_name ?? "",
          role: m.employee?.role ?? m.member_role,
          avatar_url: m.employee?.profile_image_url ?? null,
        }));
    }

    if (!isAdmin) return [];
    return directory
      .filter((e): e is typeof e & { id: string; full_name: string } =>
        Boolean(e.id && e.full_name),
      )
      .map((e) => ({
        id: e.id,
        full_name: e.full_name,
        role: e.role ?? "—",
        avatar_url: e.profile_image_url ?? null,
      }));
  }, [projectId, projectMembers, directory, isAdmin]);

  const filteredMentions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return mentionCandidates
      .filter((c) => !q || c.full_name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionCandidates, mentionQuery]);

  const candidateNames = useMemo(
    () => mentionCandidates.map((c) => c.full_name),
    [mentionCandidates],
  );

  const handleBodyChange = (value: string) => {
    setNewBody(value);
    const match = value.match(/@([\w ]{0,30})$/);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (candidate: MentionCandidate) => {
    setNewBody((prev) => prev.replace(/@([\w ]{0,30})$/, `@${candidate.full_name} `));
    setMentionedIds((prev) =>
      prev.includes(candidate.id) ? prev : [...prev, candidate.id],
    );
    setMentionQuery(null);
  };

  const handleSubmit = async () => {
    const trimmed = newBody.trim();
    if (!trimmed || createComment.isPending) return;
    // Keep only IDs whose @Name is still present in the body
    const activeMentionIds = mentionedIds.filter((id) => {
      const candidate = mentionCandidates.find((c) => c.id === id);
      return candidate ? trimmed.includes(`@${candidate.full_name}`) : false;
    });

    try {
      await createComment.mutateAsync({
        taskId,
        body: trimmed,
        mentionedEmployeeIds: activeMentionIds,
      });
      setNewBody("");
      setMentionedIds([]);
      setMentionQuery(null);
    } catch {
      // Toast handled by hook.
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape" && mentionQuery !== null) {
      setMentionQuery(null);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const startEdit = (comment: TaskCommentWithAuthor) => {
    setEditingId(comment.id);
    setEditingBody(comment.body);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingBody("");
  };

  const handleSaveEdit = async (commentId: string) => {
    const trimmed = editingBody.trim();
    if (!trimmed || updateComment.isPending) return;
    try {
      await updateComment.mutateAsync({ id: commentId, taskId, body: trimmed });
      cancelEdit();
    } catch {
      // Toast handled by hook.
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 py-2">
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-16 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4 py-1">
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {error instanceof Error ? error.message : "Failed to load comments."}
          </AlertDescription>
        </Alert>
      )}

      {comments.length === 0 ? (
        <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
          <MessageSquare className="mx-auto mb-1.5 h-6 w-6 opacity-35" />
          No comments yet. Start the discussion below.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isOwn = Boolean(user?.id && comment.author_id === user.id);
            const canModify = isOwn || isAdmin;
            const authorName =
              comment.author?.full_name ||
              comment.author?.email?.split("@")[0] ||
              (isOwn ? "You" : "Team Member");
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="flex items-start gap-2.5 rounded-lg border bg-card p-3"
              >
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarImage src={comment.author?.avatar_url ?? undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                    {getInitials(authorName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold">{authorName}</span>
                      <span className="ml-2 text-[11px] text-muted-foreground">
                        {formatCommentTime(comment.created_at)}
                      </span>
                    </div>

                    {canModify && !isEditing && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => startEdit(comment)}
                          aria-label="Edit comment"
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Delete comment"
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete comment?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This comment will be permanently removed from the task.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() =>
                                  deleteComment.mutate({ id: comment.id, taskId })
                                }
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <Textarea
                        rows={2}
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        className="text-sm"
                      />
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={!editingBody.trim() || updateComment.isPending}
                          onClick={() => void handleSaveEdit(comment.id)}
                        >
                          {updateComment.isPending && (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {renderCommentBody(comment.body, candidateNames)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Composer with @mention autocomplete */}
      <div className="relative space-y-2 pt-1">
        {mentionQuery !== null && filteredMentions.length > 0 && (
          <div className="absolute bottom-full left-0 z-20 mb-1 w-full rounded-lg border bg-popover p-1 shadow-md">
            {filteredMentions.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                onClick={() => insertMention(candidate)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent"
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={candidate.avatar_url ?? undefined} />
                  <AvatarFallback className="text-[9px]">
                    {getInitials(candidate.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-medium">{candidate.full_name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {candidate.role}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        <Textarea
          rows={2}
          placeholder="Write a comment... Use @ to mention a teammate"
          value={newBody}
          onChange={(e) => handleBodyChange(e.target.value)}
          onKeyDown={handleComposerKeyDown}
          className="text-sm"
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">
            Ctrl/Cmd + Enter to post
          </span>
          <Button
            type="button"
            size="sm"
            disabled={!newBody.trim() || createComment.isPending}
            onClick={() => void handleSubmit()}
          >
            {createComment.isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-3.5 w-3.5" />
            )}
            Comment
          </Button>
        </div>
      </div>
    </div>
  );
}
