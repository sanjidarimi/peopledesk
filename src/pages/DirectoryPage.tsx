import { useMemo, useState } from "react";
import { AlertCircle, Github, Linkedin, Mail, Search, Users } from "lucide-react";
import { useEmployeeDirectory } from "@/hooks/useEmployees";
import { useDepartments } from "@/hooks/useDepartments";
import { getInitials } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  probation: "Probation",
  on_leave: "On Leave",
  inactive: "Inactive",
  terminated: "Terminated",
};

export default function DirectoryPage() {
  const { data: members, isLoading, isError, error } = useEmployeeDirectory();
  const { data: departments = [] } = useDepartments();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");

  const departmentById = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach((dept) => map.set(dept.id, dept.name));
    return map;
  }, [departments]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (members ?? []).filter((member) => {
      const matchSearch =
        !query ||
        (member.full_name?.toLowerCase().includes(query) ?? false) ||
        (member.role?.toLowerCase().includes(query) ?? false) ||
        (member.email?.toLowerCase().includes(query) ?? false);
      const matchType = typeFilter === "all" || member.employee_type === typeFilter;
      const matchStatus = statusFilter === "all" || member.status === statusFilter;
      const matchDepartment =
        departmentFilter === "all" || member.department_id === departmentFilter;
      return matchSearch && matchType && matchStatus && matchDepartment;
    });
  }, [members, search, typeFilter, statusFilter, departmentFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Employee Directory</h1>
        <p className="text-muted-foreground mt-1">
          Browse team members and public contact details
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, role, or email..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="full-time">Full-time</SelectItem>
            <SelectItem value="part-time">Part-time</SelectItem>
            <SelectItem value="internship">Internship</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="probation">Probation</SelectItem>
            <SelectItem value="on_leave">On Leave</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="terminated">Terminated</SelectItem>
          </SelectContent>
        </Select>
        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
          <SelectTrigger className="w-[170px]">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load directory</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border bg-card py-12 text-center text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No team members match your filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <Card key={member.id ?? member.email} className="transition-shadow hover:shadow-md">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={member.profile_image_url ?? undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">
                      {getInitials(member.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-semibold truncate">
                      {member.full_name ?? "Unnamed"}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {member.role ?? "—"}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {member.employee_type && (
                        <Badge variant="default" className="text-[10px]">
                          {member.employee_type}
                        </Badge>
                      )}
                      {member.status && (
                        <Badge variant="secondary" className="text-[10px]">
                          {STATUS_LABELS[member.status] ?? member.status}
                        </Badge>
                      )}
                      {member.department_id && departmentById.get(member.department_id) && (
                        <Badge variant="outline" className="text-[10px]">
                          {departmentById.get(member.department_id)}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground border-t pt-3">
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="flex items-center gap-2 hover:text-foreground truncate"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{member.email}</span>
                    </a>
                  )}
                  {member.discord_username && (
                    <p className="truncate">Discord: {member.discord_username}</p>
                  )}
                </div>

                {(member.github_link || member.linkedin_link) && (
                  <div className="flex gap-2">
                    {member.github_link && (
                      <a
                        href={member.github_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.full_name ?? "Employee"} GitHub`}
                      >
                        <Button variant="outline" size="icon" className="h-8 w-8">
                          <Github className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                    {member.linkedin_link && (
                      <a
                        href={member.linkedin_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.full_name ?? "Employee"} LinkedIn`}
                      >
                        <Button variant="outline" size="icon" className="h-8 w-8">
                          <Linkedin className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
