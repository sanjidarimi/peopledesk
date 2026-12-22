import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Pin,
  PinOff,
  Reply,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateDiscussion,
  useDeleteDiscussion,
  useProjectDiscussions,
  useUpdateDiscussion,
} from "@/hooks/useProjectDiscussions";
import type { ProjectDiscussionWithAuthor } from "@/hooks/useProjectDiscussions";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export interface ProjectDiscussionsTabProps {
  projectId: string;
  canManage: boolean;
}

function formatRelative(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export function ProjectDiscussionsTab({
  projectId,
  canManage,
}: ProjectDiscussionsTabProps) {
  const { user } = useAuth();
  const {
    data: discussions = [],
    isLoading,
    isError,
    error,
  } = useProjectDiscussions(projectId);

  const createDiscussion = useCreateDiscussion();
  const updateDiscussion = useUpdateDiscussion();
  const deleteDiscussion = useDeleteDiscussion();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");

  const { topLevel, repliesByParent } = useMemo(() => {
    const parents: ProjectDiscussionWithAuthor[] = [];
    const replies = new Map<string, ProjectDiscussionWithAuthor[]>();

    discussions.forEach((item) => {
      if (item.parent_id) {
        const list = replies.get(item.parent_id) ?? [];
        list.push(item);
        replies.set(item.parent_id, list);
      } else {
        parents.push(item);
      }
    });

    // Sort replies oldest-first for natural reading order
    replies.forEach((list) => {
      list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    });

    return { topLevel: parents, repliesByParent: replies };
  }, [discussions]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || createDiscussion.isPending) return;
    try {
      await createDiscussion.mutateAsync({
        projectId,
        title: title.trim() || null,
        body: body.trim(),
      });
      setTitle("");
      setBody("");
    } catch {
      // Toast handled by hook.
    }
  };

  const handleCreateReply = async (parentId: string) => {
    if (!replyBody.trim() || createDiscussion.isPending) return;
    try {
      await createDiscussion.mutateAsync({
        projectId,
        body: replyBody.trim(),
        parentId,
      });
      setReplyBody("");
      setReplyingToId(null);
    } catch {
      // Toast handled by hook.
    }
  };

  return (
    <div className="space-y-5">
      {/* New Discussion Composer */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleCreatePost} className="space-y-3">
            <Input
              placeholder="Title (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Textarea
              rows={3}
              placeholder="Share a project update, decision, or question..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={!body.trim() || createDiscussion.isPending}
              >
                {createDiscussion.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                )}
                Post Update
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {error instanceof Error ? error.message : "Failed to load discussions."}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : topLevel.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <h3 className="text-sm font-semibold">No discussions yet</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Start a conversation with your project team above.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {topLevel.map((post) => {
            const isAuthor = Boolean(user?.id && post.author_id === user.id);
            const canDelete = isAuthor || canManage;
            const authorName =
              post.author?.full_name ||
              post.author?.email?.split("@")[0] ||
              (isAuthor ? "You" : "Team Member");
            const replies = repliesByParent.get(post.id) ?? [];

            return (
              <Card
                key={post.id}
                className={post.is_pinned ? "border-primary/40 bg-primary/[0.02]" : undefined}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={post.author?.avatar_url ?? undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {getInitials(authorName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{authorName}</span>
                          {post.is_pinned && (
                            <Badge variant="default" className="gap-1 text-[10px] px-1.5 py-0">
                              <Pin className="h-2.5 w-2.5" />
                              Pinned
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {formatRelative(post.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={post.is_pinned ? "Unpin post" : "Pin post"}
                          onClick={() =>
                            updateDiscussion.mutate({
                              id: post.id,
                              projectId,
                              is_pinned: !post.is_pinned,
                            })
                          }
                        >
                          {post.is_pinned ? (
                            <PinOff className="h-3.5 w-3.5" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      )}
                      {canDelete && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              aria-label="Delete discussion"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete discussion?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete the post and all its replies.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() =>
                                  deleteDiscussion.mutate({ id: post.id, projectId })
                                }
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>

                  {post.title && (
                    <h4 className="font-display text-base font-semibold">{post.title}</h4>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {post.body}
                  </p>

                  {/* Replies */}
                  {replies.length > 0 && (
                    <div className="ml-4 space-y-2 border-l-2 border-border pl-4 pt-1">
                      {replies.map((reply) => {
                        const isReplyAuthor = Boolean(
                          user?.id && reply.author_id === user.id,
                        );
                        const replyName =
                          reply.author?.full_name ||
                          reply.author?.email?.split("@")[0] ||
                          (isReplyAuthor ? "You" : "Team Member");

                        return (
                          <div key={reply.id} className="rounded-lg bg-muted/45 p-3 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold">{replyName}</span>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatRelative(reply.created_at)}
                                </span>
                              </div>
                              {(isReplyAuthor || canManage) && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  aria-label="Delete reply"
                                  onClick={() =>
                                    deleteDiscussion.mutate({
                                      id: reply.id,
                                      projectId,
                                    })
                                  }
                                >
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </Button>
                              )}
                            </div>
                            <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">
                              {reply.body}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Reply action / inline composer */}
                  {replyingToId === post.id ? (
                    <div className="ml-4 space-y-2 border-l-2 border-border pl-4 pt-1">
                      <Textarea
                        rows={2}
                        placeholder="Write a reply..."
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        className="text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            setReplyingToId(null);
                            setReplyBody("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 text-xs"
                          disabled={!replyBody.trim() || createDiscussion.isPending}
                          onClick={() => void handleCreateReply(post.id)}
                        >
                          Post Reply
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground"
                      onClick={() => {
                        setReplyingToId(post.id);
                        setReplyBody("");
                      }}
                    >
                      <Reply className="mr-1 h-3.5 w-3.5" />
                      Reply ({replies.length})
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
