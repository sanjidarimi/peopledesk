import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { EmployeeDirectoryEntry } from "@/hooks/useEmployees";
import type { Database, Tables } from "@/integrations/supabase/types";

export type ProjectMember = Tables<"project_members">;
export type ProjectMemberRole = Database["public"]["Enums"]["project_member_role"];

export interface ProjectMemberWithEmployee extends ProjectMember {
  employee: EmployeeDirectoryEntry | null;
}

export function useProjectMembers(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project-members", projectId ?? null],
    enabled: Boolean(projectId),
    queryFn: async () => {
      if (!projectId) return [] as ProjectMemberWithEmployee[];

      const { data: members, error: membersError } = await supabase
        .from("project_members")
        .select("*")
        .eq("project_id", projectId)
        .order("member_role")
        .order("joined_at");

      if (membersError) throw membersError;
      if (!members || members.length === 0) {
        return [] as ProjectMemberWithEmployee[];
      }

      const employeeIds = members.map((m) => m.employee_id);
      const { data: directoryRows, error: dirError } = await supabase
        .from("employee_directory")
        .select(
          "id, full_name, role, email, profile_image_url, github_link, linkedin_link, discord_username, employee_type, status",
        )
        .in("id", employeeIds);

      if (dirError) throw dirError;

      const byId = new Map<string, EmployeeDirectoryEntry>();
      directoryRows?.forEach((entry) => {
        if (entry.id) byId.set(entry.id, entry);
      });

      return members.map((member) => ({
        ...member,
        employee: byId.get(member.employee_id) ?? null,
      })) as ProjectMemberWithEmployee[];
    },
  });
}

export function useAddProjectMember() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      projectId,
      employeeId,
      memberRole = "member",
    }: {
      projectId: string;
      employeeId: string;
      memberRole?: ProjectMemberRole;
    }) => {
      const { data, error } = await supabase
        .from("project_members")
        .insert({
          project_id: projectId,
          employee_id: employeeId,
          member_role: memberRole,
          added_by: user?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as ProjectMember;
    },
    onSuccess: (member) => {
      qc.invalidateQueries({ queryKey: ["project-members", member.project_id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Member added to project");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateProjectMemberRole() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      projectId,
      memberRole,
    }: {
      id: string;
      projectId: string;
      memberRole: ProjectMemberRole;
    }) => {
      const { data, error } = await supabase
        .from("project_members")
        .update({ member_role: memberRole })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return { member: data as ProjectMember, projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["project-members", projectId] });
      toast.success("Member role updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useRemoveProjectMember() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, projectId }: { id: string; projectId: string }) => {
      const { error } = await supabase.from("project_members").delete().eq("id", id);
      if (error) throw error;
      return { projectId };
    },
    onSuccess: ({ projectId }) => {
      qc.invalidateQueries({ queryKey: ["project-members", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Member removed from project");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
