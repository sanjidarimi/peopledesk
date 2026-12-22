import { useMemo, useState } from "react";
import { Loader2, Search, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEmployeeDirectory } from "@/hooks/useEmployees";
import {
  useAddProjectMember,
  useProjectMembers,
  useRemoveProjectMember,
  useUpdateProjectMemberRole,
} from "@/hooks/useProjectMembers";
import type { ProjectMemberRole } from "@/hooks/useProjectMembers";
import { getInitials } from "@/lib/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface ManageMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

export function ManageMembersDialog({
  open,
  onOpenChange,
  projectId,
}: ManageMembersDialogProps) {
  const { isAdmin } = useAuth();
  const { data: members, isLoading: membersLoading } = useProjectMembers(
    open ? projectId : undefined,
  );
  const { data: directory, isLoading: dirLoading } = useEmployeeDirectory();
  const addMember = useAddProjectMember();
  const updateRole = useUpdateProjectMemberRole();
  const removeMember = useRemoveProjectMember();

  const [search, setSearch] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<ProjectMemberRole>("member");

  const memberEmployeeIds = useMemo(
    () => new Set((members ?? []).map((m) => m.employee_id)),
    [members],
  );

  const availableEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (directory ?? []).filter((emp) => {
      if (!emp.id || memberEmployeeIds.has(emp.id)) return false;
      if (!query) return true;
      return (
        (emp.full_name?.toLowerCase().includes(query) ?? false) ||
        (emp.email?.toLowerCase().includes(query) ?? false) ||
        (emp.role?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [directory, memberEmployeeIds, search]);

  const handleAdd = () => {
    if (!selectedEmployeeId) return;
    addMember.mutate(
      {
        projectId,
        employeeId: selectedEmployeeId,
        memberRole: isAdmin ? selectedRole : "member",
      },
      {
        onSuccess: () => {
          setSelectedEmployeeId("");
          setSelectedRole("member");
          setSearch("");
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Manage Project Members</DialogTitle>
          <DialogDescription>
            {isAdmin
              ? "Add or remove team members and designate Project Managers."
              : "Add or remove regular team members for this project."}
          </DialogDescription>
        </DialogHeader>

        {/* Add Member Section */}
        <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search employees to add..."
              className="pl-8 h-9 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              value={selectedEmployeeId}
              onValueChange={setSelectedEmployeeId}
              disabled={dirLoading}
            >
              <SelectTrigger className="flex-1 h-9">
                <SelectValue
                  placeholder={
                    dirLoading
                      ? "Loading directory..."
                      : availableEmployees.length === 0
                        ? "No available employees"
                        : "Select employee..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {availableEmployees.map((emp) =>
                  emp.id ? (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.full_name ?? emp.email}
                      {emp.role ? ` — ${emp.role}` : ""}
                    </SelectItem>
                  ) : null,
                )}
              </SelectContent>
            </Select>

            {isAdmin && (
              <Select
                value={selectedRole}
                onValueChange={(v) => setSelectedRole(v as ProjectMemberRole)}
              >
                <SelectTrigger className="w-full sm:w-[120px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Button
              size="sm"
              className="h-9"
              onClick={handleAdd}
              disabled={!selectedEmployeeId || addMember.isPending}
            >
              {addMember.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                  Add
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Current Roster */}
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Current Members ({members?.length ?? 0})
          </p>

          {membersLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !members || members.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No members assigned yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {members.map((member) => {
                const name = member.employee?.full_name ?? "Employee";
                const subtitle = member.employee?.role ?? member.employee?.email ?? "";
                const canRemove = isAdmin || member.member_role === "member";

                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={member.employee?.profile_image_url ?? undefined}
                        />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {getInitials(name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isAdmin ? (
                        <Select
                          value={member.member_role}
                          onValueChange={(value) =>
                            updateRole.mutate({
                              id: member.id,
                              projectId,
                              memberRole: value as ProjectMemberRole,
                            })
                          }
                          disabled={updateRole.isPending}
                        >
                          <SelectTrigger className="h-8 w-[108px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant={
                            member.member_role === "manager" ? "default" : "secondary"
                          }
                          className="capitalize"
                        >
                          {member.member_role}
                        </Badge>
                      )}

                      {canRemove && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Remove ${name}`}
                          disabled={removeMember.isPending}
                          onClick={() =>
                            removeMember.mutate({ id: member.id, projectId })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
