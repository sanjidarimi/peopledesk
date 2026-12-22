import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  FolderKanban,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useActivityLog } from "@/hooks/useActivityLog";
import {
  useArchiveProject,
  useDeleteProject,
  useProject,
} from "@/hooks/useProjects";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import {
  useDeleteProjectAttachment,
  useProjectAttachments,
  useUploadProjectAttachment,
} from "@/hooks/useAttachments";
import { useTasks } from "@/hooks/useTasks";
import type { TaskWithDetails } from "@/hooks/useTasks";
import { ActivityFeed } from "@/components/ActivityFeed";
import { AttachmentsList } from "@/components/AttachmentsList";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { ManageMembersDialog } from "@/components/projects/ManageMembersDialog";
import { MilestonesTab } from "@/components/projects/MilestonesTab";
import { ProjectDiscussionsTab } from "@/components/projects/ProjectDiscussionsTab";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskTableView } from "@/components/tasks/TaskTableView";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer";
import { formatDate, getInitials } from "@/lib/format";
import {
  isProjectOverdue,
  PRIORITY_LABELS,
  PRIORITY_VARIANTS,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_VARIANTS,
} from "@/lib/projects";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, employeeId } = useAuth();

  const { data: project, isLoading, isError, error } = useProject(id);
  const { data: members, isLoading: membersLoading } = useProjectMembers(id);
  const {
    data: projectTasks = [],
    isLoading: tasksLoading,
    isError: tasksIsError,
    error: tasksError,
  } = useTasks(id ? { projectId: id } : undefined);
  const {
    data: projectActivity,
    isLoading: activityLoading,
    isError: activityIsError,
    error: activityError,
  } = useActivityLog({ projectId: id, limit: 30 });
  const {
    data: projectAttachments = [],
    isLoading: attachmentsLoading,
    isError: attachmentsIsError,
    error: attachmentsError,
  } = useProjectAttachments(id);
  const uploadProjectAttachment = useUploadProjectAttachment();
  const deleteProjectAttachment = useDeleteProjectAttachment();
  const archiveProject = useArchiveProject();
  const deleteProject = useDeleteProject();

  const [editOpen, setEditOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [taskViewMode, setTaskViewMode] = useState<"kanban" | "list">("kanban");
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskDrawerOpen, setTaskDrawerOpen] = useState(false);

  const completedTaskCount = useMemo(
    () => projectTasks.filter((t) => t.status === "completed").length,
    [projectTasks],
  );

  const currentUserMemberRole = useMemo(() => {
    if (!employeeId || !members) return null;
    return members.find((m) => m.employee_id === employeeId)?.member_role ?? null;
  }, [employeeId, members]);

  const managers = useMemo(
    () => (members ?? []).filter((m) => m.member_role === "manager"),
    [members],
  );

  const canManageProject = isAdmin || currentUserMemberRole === "manager";
  const managedProjectIds = useMemo(() => {
    const set = new Set<string>();
    if (canManageProject && project?.id) {
      set.add(project.id);
    }
    return set;
  }, [canManageProject, project?.id]);

  const handleTaskClick = (task: TaskWithDetails) => {
    setSelectedTaskId(task.id);
    setTaskDrawerOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/projects">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load project</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FolderKanban className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold">
              Project not found or access denied
            </h1>
            <p className="text-sm text-muted-foreground">
              This project does not exist or you are not assigned to participate in it.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/projects">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const overdue = isProjectOverdue(project);

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Projects
        </Link>
      </Button>

      {/* Header Banner */}
      <Card className="overflow-hidden">
        {project.cover_image_url ? (
          <div className="h-40 w-full overflow-hidden bg-muted">
            <img
              src={project.cover_image_url}
              alt={`${project.name} cover`}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="h-24 w-full bg-gradient-to-br from-primary/15 via-accent to-secondary" />
        )}

        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {project.code && (
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    {project.code}
                  </span>
                )}
                <Badge variant={PROJECT_STATUS_VARIANTS[project.status]}>
                  {PROJECT_STATUS_LABELS[project.status]}
                </Badge>
                <Badge variant={PRIORITY_VARIANTS[project.priority]}>
                  {PRIORITY_LABELS[project.priority]}
                </Badge>
                {project.is_archived && (
                  <Badge variant="outline">Archived</Badge>
                )}
                {overdue && (
                  <Badge variant="destructive" className="gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Overdue
                  </Badge>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold break-words">
                {project.name}
              </h1>
            </div>

            {canManageProject && (
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>

                {isAdmin && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={archiveProject.isPending}
                      onClick={() =>
                        archiveProject.mutate({
                          id: project.id,
                          isArchived: !project.is_archived,
                        })
                      }
                    >
                      {project.is_archived ? (
                        <>
                          <ArchiveRestore className="mr-1.5 h-3.5 w-3.5" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="mr-1.5 h-3.5 w-3.5" />
                          Archive
                        </>
                      )}
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete project?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete <strong>{project.name}</strong> and
                            remove all project member assignments.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              deleteProject.mutate(project.id, {
                                onSuccess: () => navigate("/projects", { replace: true }),
                              })
                            }
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 space-y-1.5 max-w-md">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Overall Progress</span>
              <span className="font-semibold">{project.progress}%</span>
            </div>
            <Progress value={project.progress} className="h-2.5" />
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="members">
            Members ({members?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="tasks">
            Tasks ({projectTasks.length})
          </TabsTrigger>
          <TabsTrigger value="milestones">Milestones</TabsTrigger>
          <TabsTrigger value="discussions">Discussions</TabsTrigger>
          <TabsTrigger value="documents">
            Documents ({projectAttachments.length})
          </TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="font-display text-lg">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {project.description || "No description provided for this project."}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg">Project Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" /> Start Date
                  </span>
                  <span className="font-medium">
                    {project.start_date ? formatDate(project.start_date) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" /> Deadline
                  </span>
                  <span className={`font-medium ${overdue ? "text-destructive" : ""}`}>
                    {project.deadline ? formatDate(project.deadline) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Users className="h-4 w-4" /> Team Size
                  </span>
                  <span className="font-medium">{members?.length ?? 0} members</span>
                </div>

                <div className="border-t pt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <UserCog className="h-3.5 w-3.5" /> Project Manager(s)
                  </p>
                  {managers.length === 0 ? (
                    <p className="text-xs text-muted-foreground">None assigned</p>
                  ) : (
                    <div className="space-y-2">
                      {managers.map((m) => (
                        <div key={m.id} className="flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarImage src={m.employee?.profile_image_url ?? undefined} />
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                              {getInitials(m.employee?.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {m.employee?.full_name ?? "Employee"}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {m.employee?.role ?? ""}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Members Tab */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold">Project Roster</h2>
            {canManageProject && (
              <Button size="sm" onClick={() => setMembersOpen(true)}>
                <Users className="mr-1.5 h-3.5 w-3.5" />
                Manage Members
              </Button>
            )}
          </div>

          <div className="rounded-xl border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Job Role</TableHead>
                  <TableHead>Project Role</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {membersLoading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <TableRow key={idx}>
                      <TableCell><Skeleton className="h-8 w-44" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                    </TableRow>
                  ))
                ) : !members || members.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No members assigned to this project yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={member.employee?.profile_image_url ?? undefined}
                            />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {getInitials(member.employee?.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">
                              {member.employee?.full_name ?? "Employee"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {member.employee?.email ?? ""}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {member.employee?.role ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            member.member_role === "manager" ? "default" : "secondary"
                          }
                          className="capitalize"
                        >
                          {member.member_role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(member.joined_at)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-semibold">Project Tasks</h2>
              <p className="text-xs text-muted-foreground">
                {completedTaskCount} of {projectTasks.length} completed
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border bg-card p-0.5">
                <Button
                  variant={taskViewMode === "kanban" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setTaskViewMode("kanban")}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Kanban
                </Button>
                <Button
                  variant={taskViewMode === "list" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setTaskViewMode("list")}
                >
                  <List className="h-3.5 w-3.5" />
                  List
                </Button>
              </div>

              {canManageProject && (
                <Button size="sm" onClick={() => setTaskFormOpen(true)}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Task
                </Button>
              )}
            </div>
          </div>

          {taskViewMode === "kanban" ? (
            <KanbanBoard
              tasks={projectTasks}
              isLoading={tasksLoading}
              canCreate={canManageProject}
              managedProjectIds={managedProjectIds}
              onTaskClick={handleTaskClick}
              onAddTask={() => setTaskFormOpen(true)}
            />
          ) : (
            <TaskTableView
              tasks={projectTasks}
              isLoading={tasksLoading}
              isError={tasksIsError}
              error={tasksError instanceof Error ? tasksError : null}
              managedProjectIds={managedProjectIds}
              onTaskClick={handleTaskClick}
            />
          )}
        </TabsContent>

        <TabsContent value="milestones">
          <MilestonesTab
            projectId={project.id}
            tasks={projectTasks}
            canManage={canManageProject}
          />
        </TabsContent>

        <TabsContent value="discussions">
          <ProjectDiscussionsTab
            projectId={project.id}
            canManage={canManageProject}
          />
        </TabsContent>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Project Documents</CardTitle>
              <CardDescription>
                Share specs, assets, and reference files securely with project members.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttachmentsList
                bucket="project-attachments"
                items={projectAttachments}
                isLoading={attachmentsLoading}
                isError={attachmentsIsError}
                error={attachmentsError instanceof Error ? attachmentsError : null}
                isUploading={uploadProjectAttachment.isPending}
                canUpload
                canDeleteAll={canManageProject}
                onUpload={(file) =>
                  uploadProjectAttachment.mutate({ projectId: project.id, file })
                }
                onDelete={(item) =>
                  deleteProjectAttachment.mutate({
                    id: item.id,
                    projectId: project.id,
                    storagePath: item.storage_path,
                  })
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Project Activity</CardTitle>
              <CardDescription>
                Chronological history of updates, tasks, assignees, and milestones.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed
                items={projectActivity}
                isLoading={activityLoading}
                isError={activityIsError}
                error={activityError instanceof Error ? activityError : null}
                emptyMessage="No activity recorded for this project yet."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {canManageProject && (
        <>
          <ProjectFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            project={project}
          />
          <ManageMembersDialog
            open={membersOpen}
            onOpenChange={setMembersOpen}
            projectId={project.id}
          />
          <TaskFormDialog
            open={taskFormOpen}
            onOpenChange={setTaskFormOpen}
            defaultProjectId={project.id}
            lockProject
          />
        </>
      )}

      <TaskDetailDrawer
        taskId={selectedTaskId}
        open={taskDrawerOpen}
        onOpenChange={setTaskDrawerOpen}
      />
    </div>
  );
}
