import { Link } from "react-router-dom";
import { AlertTriangle, Calendar, FolderKanban } from "lucide-react";
import type { Project } from "@/hooks/useProjects";
import { formatDate } from "@/lib/format";
import {
  isProjectOverdue,
  PRIORITY_LABELS,
  PRIORITY_VARIANTS,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_VARIANTS,
} from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const overdue = isProjectOverdue(project);

  return (
    <Link to={`/projects/${project.id}`} className="block group">
      <Card className="h-full overflow-hidden transition-all duration-200 hover:shadow-md group-hover:border-primary/40">
        {project.cover_image_url ? (
          <div className="h-32 w-full overflow-hidden bg-muted">
            <img
              src={project.cover_image_url}
              alt={`${project.name} cover`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : (
          <div className="h-24 w-full bg-gradient-to-br from-primary/15 via-accent to-secondary flex items-center justify-center">
            <FolderKanban className="h-8 w-8 text-primary/60" />
          </div>
        )}

        <CardContent className="p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              {project.code ? (
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                  {project.code}
                </span>
              ) : (
                <span />
              )}
              {project.is_archived && (
                <Badge variant="outline" className="text-[10px]">
                  Archived
                </Badge>
              )}
            </div>
            <h3 className="font-display text-lg font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-1">
              {project.name}
            </h3>
            {project.description && (
              <p className="text-xs text-muted-foreground line-clamp-2">
                {project.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant={PROJECT_STATUS_VARIANTS[project.status]}>
              {PROJECT_STATUS_LABELS[project.status]}
            </Badge>
            <Badge variant={PRIORITY_VARIANTS[project.priority]}>
              {PRIORITY_LABELS[project.priority]}
            </Badge>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{project.progress}%</span>
            </div>
            <Progress value={project.progress} className="h-2" />
          </div>

          <div className="flex items-center justify-between text-xs pt-1 border-t">
            <div
              className={`flex items-center gap-1.5 ${
                overdue ? "text-destructive font-medium" : "text-muted-foreground"
              }`}
            >
              {overdue ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <Calendar className="h-3.5 w-3.5" />
              )}
              <span>
                {project.deadline ? formatDate(project.deadline) : "No deadline"}
              </span>
            </div>
            {overdue && <span className="text-destructive text-[10px] font-semibold">Overdue</span>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
