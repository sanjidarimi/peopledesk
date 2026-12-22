import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  CalendarOff,
  CheckCheck,
  CheckSquare,
  FolderKanban,
  Info,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/useNotifications";
import type { Notification } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

const NOTIFICATION_ICONS: Record<string, LucideIcon> = {
  task_assigned: CheckSquare,
  task_comment: CheckSquare,
  task_status: CheckSquare,
  deadline_reminder: CheckSquare,
  mention: CheckSquare,
  project_added: FolderKanban,
  leave_status: CalendarOff,
};

function formatTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);

  const { data: notifications = [], isLoading } = useNotifications(30);
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const handleNotificationClick = (item: Notification) => {
    if (!item.is_read) {
      markRead.mutate(item.id);
    }

    setOpen(false);
    if (item.entity_type === "project" && item.entity_id) {
      navigate(`/projects/${item.entity_id}`);
    } else if (item.entity_type === "task") {
      navigate(isAdmin ? "/tasks" : "/my-tasks");
    } else if (item.entity_type === "leave") {
      navigate("/leave");
    }
  };

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {badgeLabel}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <h3 className="text-sm font-semibold">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </Button>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {isLoading ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center text-muted-foreground">
              <Bell className="mb-2 h-7 w-7 opacity-30" />
              <p className="text-xs font-medium text-foreground">All caught up</p>
              <p className="mt-0.5 text-[11px]">No notifications yet.</p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((item) => {
                const Icon = NOTIFICATION_ICONS[item.type] ?? Info;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className={cn(
                      "flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                      !item.is_read && "bg-primary/5",
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 rounded-md p-1.5 shrink-0",
                        item.is_read
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/10 text-primary",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "text-xs leading-snug",
                            !item.is_read ? "font-semibold" : "font-medium",
                          )}
                        >
                          {item.title}
                        </p>
                        {!item.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </div>
                      {item.body && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {item.body}
                        </p>
                      )}
                      <p className="text-[10px] text-muted-foreground/80">
                        {formatTime(item.created_at)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
