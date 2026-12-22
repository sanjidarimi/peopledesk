import { formatDistanceToNow } from "date-fns";
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CalendarOff,
  CheckSquare,
  FolderKanban,
  Mail,
  Milestone,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ActivityLog } from "@/hooks/useActivityLog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

const ENTITY_ICONS: Record<string, LucideIcon> = {
  employee: Users,
  project: FolderKanban,
  task: CheckSquare,
  milestone: Milestone,
  attendance: CalendarCheck,
  leave: CalendarOff,
  event: Mail,
};

export interface ActivityFeedProps {
  items: ActivityLog[] | undefined;
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  emptyMessage?: string;
}

function formatRelativeTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export function ActivityFeed({
  items,
  isLoading = false,
  isError = false,
  error = null,
  emptyMessage = "No recent activity.",
}: ActivityFeedProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="text-xs">
          {error?.message || "Failed to load activity feed."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!items || items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const Icon =
          (item.entity_type ? ENTITY_ICONS[item.entity_type] : undefined) ?? Activity;

        return (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-lg bg-muted/50 p-3"
          >
            <div className="mt-0.5 rounded-md bg-background p-1.5 text-muted-foreground shadow-sm">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium leading-snug">{item.action}</p>
              {item.details && (
                <p className="text-xs text-muted-foreground break-words">
                  {item.details}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground/80">
                {formatRelativeTime(item.created_at)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
