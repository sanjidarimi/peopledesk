import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee, useInviteEmployee } from "@/hooks/useEmployees";
import type { Employee } from "@/hooks/useEmployees";
import { useAuth } from "@/hooks/useAuth";
import { useDepartments } from "@/hooks/useDepartments";
import { useDesignations } from "@/hooks/useDesignations";
import { useWorkSchedules } from "@/hooks/useWorkSchedules";
import { uploadAvatar } from "@/lib/storage";
import { toast } from "sonner";
import { EmployeeDocumentsDialog } from "@/components/employees/EmployeeDocumentsDialog";
import { employeeFormSchema } from "@/lib/validation/employee";
import type { EmployeeFormValues } from "@/lib/validation/employee";
import { formatCurrency, formatDate, getInitials } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Github,
  Linkedin,
  Facebook,
  AlertCircle,
  Download,
  FileText,
  UserPlus,
  Loader2,
  Upload,
} from "lucide-react";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";
type SortOption = "name_asc" | "name_desc" | "join_desc" | "join_asc" | "status";

const STATUS_LABELS: Record<Employee["status"], string> = {
  active: "Active",
  probation: "Probation",
  on_leave: "On Leave",
  inactive: "Inactive",
  terminated: "Terminated",
};

const NONE_VALUE = "__none__";

function getEmptyValues(): EmployeeFormValues {
  return {
    full_name: "",
    role: "",
    email: "",
    employee_type: "full-time",
    status: "active",
    department_id: NONE_VALUE,
    designation_id: NONE_VALUE,
    work_schedule_id: NONE_VALUE,
    salary: 0,
    join_date: new Date().toISOString().split("T")[0],
    employee_code: "",
    phone: "",
    address: "",
    emergency_contact: "",
    date_of_birth: "",
    profile_image_url: "",
    github_link: "",
    linkedin_link: "",
    discord_username: "",
    facebook_profile: "",
  };
}

function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== NONE_VALUE ? trimmed : null;
}

function typeBadgeVariant(type: Employee["employee_type"]): BadgeVariant {
  switch (type) {
    case "full-time":
      return "default";
    case "part-time":
      return "secondary";
    case "internship":
      return "outline";
  }
}

function statusBadgeVariant(status: Employee["status"]): BadgeVariant {
  switch (status) {
    case "active":
      return "default";
    case "probation":
    case "on_leave":
      return "secondary";
    case "inactive":
      return "outline";
    case "terminated":
      return "destructive";
  }
}

export default function EmployeesPage() {
  const { user } = useAuth();
  const { data: employees, isLoading, isError, error } = useEmployees();
  const { data: departments = [] } = useDepartments();
  const { data: designations = [] } = useDesignations();
  const { data: workSchedules = [] } = useWorkSchedules();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();
  const inviteEmployee = useInviteEmployee();
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [docsEmployee, setDocsEmployee] = useState<{ id: string; name: string } | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name_asc");
  const [formOpen, setFormOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: getEmptyValues(),
  });

  const departmentById = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach((dept) => map.set(dept.id, dept.name));
    return map;
  }, [departments]);

  const designationById = useMemo(() => {
    const map = new Map<string, string>();
    designations.forEach((desig) => map.set(desig.id, desig.title));
    return map;
  }, [designations]);

  const watchedDepartmentId = form.watch("department_id");
  const availableDesignations = useMemo(() => {
    const deptId = emptyToNull(watchedDepartmentId);
    if (!deptId) return designations;
    return designations.filter(
      (desig) => desig.department_id === deptId || desig.department_id === null,
    );
  }, [designations, watchedDepartmentId]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = (employees ?? []).filter((e) => {
      const matchSearch =
        !query ||
        e.full_name.toLowerCase().includes(query) ||
        e.email.toLowerCase().includes(query) ||
        e.role.toLowerCase().includes(query) ||
        (e.employee_code?.toLowerCase().includes(query) ?? false);
      const matchType = typeFilter === "all" || e.employee_type === typeFilter;
      const matchStatus = statusFilter === "all" || e.status === statusFilter;
      const matchDepartment =
        departmentFilter === "all" || e.department_id === departmentFilter;
      return matchSearch && matchType && matchStatus && matchDepartment;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "name_desc":
          return b.full_name.localeCompare(a.full_name);
        case "join_desc":
          return b.join_date.localeCompare(a.join_date);
        case "join_asc":
          return a.join_date.localeCompare(b.join_date);
        case "status":
          return a.status.localeCompare(b.status) || a.full_name.localeCompare(b.full_name);
        case "name_asc":
        default:
          return a.full_name.localeCompare(b.full_name);
      }
    });
  }, [employees, search, typeFilter, statusFilter, departmentFilter, sortBy]);

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    form.reset(getEmptyValues());
  };

  const onSubmit = (values: EmployeeFormValues) => {
    const payload = {
      full_name: values.full_name.trim(),
      role: values.role.trim(),
      email: values.email.trim(),
      employee_type: values.employee_type,
      status: values.status,
      department_id: emptyToNull(values.department_id),
      designation_id: emptyToNull(values.designation_id),
      work_schedule_id: emptyToNull(values.work_schedule_id),
      salary: values.salary,
      join_date: values.join_date,
      employee_code: emptyToNull(values.employee_code),
      phone: emptyToNull(values.phone),
      address: emptyToNull(values.address),
      emergency_contact: emptyToNull(values.emergency_contact),
      date_of_birth: emptyToNull(values.date_of_birth),
      profile_image_url: emptyToNull(values.profile_image_url),
      github_link: emptyToNull(values.github_link),
      linkedin_link: emptyToNull(values.linkedin_link),
      discord_username: emptyToNull(values.discord_username),
      facebook_profile: emptyToNull(values.facebook_profile),
    };

    if (editingId) {
      updateEmployee.mutate({ id: editingId, ...payload }, { onSuccess: closeForm });
    } else {
      createEmployee.mutate(payload, { onSuccess: closeForm });
    }
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    form.reset({
      full_name: emp.full_name,
      role: emp.role,
      email: emp.email,
      employee_type: emp.employee_type,
      status: emp.status,
      department_id: emp.department_id ?? NONE_VALUE,
      designation_id: emp.designation_id ?? NONE_VALUE,
      work_schedule_id: emp.work_schedule_id ?? NONE_VALUE,
      salary: emp.salary,
      join_date: emp.join_date,
      employee_code: emp.employee_code ?? "",
      phone: emp.phone ?? "",
      address: emp.address ?? "",
      emergency_contact: emp.emergency_contact ?? "",
      date_of_birth: emp.date_of_birth ?? "",
      profile_image_url: emp.profile_image_url ?? "",
      github_link: emp.github_link ?? "",
      linkedin_link: emp.linkedin_link ?? "",
      discord_username: emp.discord_username ?? "",
      facebook_profile: emp.facebook_profile ?? "",
    });
    setFormOpen(true);
  };

  const isSaving = createEmployee.isPending || updateEmployee.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Employees</h1>
          <p className="text-muted-foreground mt-1">Manage your team members</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={filtered.length === 0}
            onClick={() => {
              downloadCsv(
                "employees.csv",
                ["Name", "Code", "Role", "Department", "Email", "Type", "Status", "Join Date"],
                filtered.map((emp) => [
                  emp.full_name,
                  emp.employee_code ?? "",
                  emp.role,
                  emp.department_id ? departmentById.get(emp.department_id) ?? "" : "",
                  emp.email,
                  emp.employee_type,
                  emp.status,
                  emp.join_date,
                ]),
              );
            }}
          >
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
          <Dialog
          open={formOpen}
          onOpenChange={(open) => {
            if (!open) {
              closeForm();
            } else {
              setFormOpen(true);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setEditingId(null);
                form.reset(getEmptyValues());
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingId ? "Edit Employee" : "Add Employee"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Jane Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role *</FormLabel>
                        <FormControl>
                          <Input placeholder="Software Engineer" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Email *</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="jane@company.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="employee_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input placeholder="EMP-001" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="department_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select
                          value={field.value || NONE_VALUE}
                          onValueChange={(value) => {
                            field.onChange(value);
                            const currentDesigId = emptyToNull(form.getValues("designation_id"));
                            const nextDeptId = emptyToNull(value);
                            if (currentDesigId && nextDeptId) {
                              const desig = designations.find((d) => d.id === currentDesigId);
                              if (desig && desig.department_id && desig.department_id !== nextDeptId) {
                                form.setValue("designation_id", NONE_VALUE);
                              }
                            }
                          }}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>None</SelectItem>
                            {departments.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="designation_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Designation</FormLabel>
                        <Select
                          value={field.value || NONE_VALUE}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select designation" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>None</SelectItem>
                            {availableDesignations.map((desig) => (
                              <SelectItem key={desig.id} value={desig.id}>
                                {desig.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {workSchedules.length > 0 && (
                  <FormField
                    control={form.control}
                    name="work_schedule_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Work Schedule / Shift</FormLabel>
                        <Select
                          value={field.value || NONE_VALUE}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select shift" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>Default / Unassigned</SelectItem>
                            {workSchedules.map((sched) => (
                              <SelectItem key={sched.id} value={sched.id}>
                                {sched.name} ({sched.start_time.slice(0, 5)}–{sched.end_time.slice(0, 5)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="employee_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="full-time">Full-time</SelectItem>
                            <SelectItem value="part-time">Part-time</SelectItem>
                            <SelectItem value="internship">Internship</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="probation">Probation</SelectItem>
                            <SelectItem value="on_leave">On Leave</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="terminated">Terminated</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="salary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salary (BDT)</FormLabel>
                        <FormControl>
                          <Input type="number" min={0} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="join_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Join Date *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="+880..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="profile_image_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profile Image</FormLabel>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <FormControl>
                          <Input placeholder="https://..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <label className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                          {uploadingAvatar ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Upload
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingAvatar}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file || !user?.id) return;
                              setUploadingAvatar(true);
                              try {
                                const url = await uploadAvatar(user.id, file);
                                form.setValue("profile_image_url", url, {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                });
                                toast.success("Avatar uploaded");
                              } catch (err) {
                                toast.error(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to upload avatar.",
                                );
                              } finally {
                                setUploadingAvatar(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        PNG, JPG, or WEBP up to 2 MB.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="github_link"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>GitHub</FormLabel>
                        <FormControl>
                          <Input placeholder="https://github.com/..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="linkedin_link"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>LinkedIn</FormLabel>
                        <FormControl>
                          <Input placeholder="https://linkedin.com/in/..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="discord_username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discord</FormLabel>
                        <FormControl>
                          <Input placeholder="username" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="facebook_profile"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Facebook</FormLabel>
                        <FormControl>
                          <Input placeholder="https://facebook.com/..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : editingId ? "Update Employee" : "Add Employee"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load employees</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, role or code..."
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
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name_asc">Name (A–Z)</SelectItem>
            <SelectItem value="name_desc">Name (Z–A)</SelectItem>
            <SelectItem value="join_desc">Newest Join Date</SelectItem>
            <SelectItem value="join_asc">Oldest Join Date</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Join Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No employees found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((emp) => (
                <TableRow key={emp.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={emp.profile_image_url ?? undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {getInitials(emp.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{emp.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {emp.email}
                          {emp.employee_code ? ` · ${emp.employee_code}` : ""}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{emp.role}</TableCell>
                  <TableCell className="text-sm">
                    {emp.department_id && departmentById.get(emp.department_id) ? (
                      <Badge variant="outline">
                        {departmentById.get(emp.department_id)}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={typeBadgeVariant(emp.employee_type)}>
                      {emp.employee_type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant(emp.status)}>
                      {STATUS_LABELS[emp.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={emp.user_id ? "default" : "outline"}>
                      {emp.user_id ? "Linked" : "Not Invited"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(emp.join_date)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {!emp.user_id && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Invite employee login"
                              disabled={invitingId === emp.id && inviteEmployee.isPending}
                            >
                              {invitingId === emp.id && inviteEmployee.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <UserPlus className="h-4 w-4 text-primary" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Send login invitation?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Send an account invitation email to {emp.email} and link it
                                to {emp.full_name}.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => {
                                  setInvitingId(emp.id);
                                  inviteEmployee.mutate(
                                    {
                                      employee_id: emp.id,
                                      email: emp.email,
                                      full_name: emp.full_name,
                                    },
                                    {
                                      onSettled: () => setInvitingId(null),
                                    },
                                  );
                                }}
                              >
                                Send Invite
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Manage employee documents"
                        onClick={() =>
                          setDocsEmployee({ id: emp.id, name: emp.full_name })
                        }
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedEmployee(emp);
                          setProfileOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(emp)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete employee?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete {emp.full_name}.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteEmployee.mutate(emp.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Profile Modal */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Employee Profile</DialogTitle>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={selectedEmployee.profile_image_url ?? undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-lg">
                    {getInitials(selectedEmployee.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-display text-xl font-bold">
                    {selectedEmployee.full_name}
                  </h3>
                  <p className="text-muted-foreground">{selectedEmployee.role}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <Badge variant={typeBadgeVariant(selectedEmployee.employee_type)}>
                      {selectedEmployee.employee_type}
                    </Badge>
                    <Badge variant={statusBadgeVariant(selectedEmployee.status)}>
                      {STATUS_LABELS[selectedEmployee.status]}
                    </Badge>
                    <Badge variant={selectedEmployee.user_id ? "default" : "outline"}>
                      {selectedEmployee.user_id ? "Linked" : "Not Invited"}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="grid gap-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Email</span>
                  <span className="truncate">{selectedEmployee.email}</span>
                </div>
                {selectedEmployee.employee_code && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Employee Code</span>
                    <span>{selectedEmployee.employee_code}</span>
                  </div>
                )}
                {selectedEmployee.department_id && departmentById.get(selectedEmployee.department_id) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Department</span>
                    <span>{departmentById.get(selectedEmployee.department_id)}</span>
                  </div>
                )}
                {selectedEmployee.designation_id && designationById.get(selectedEmployee.designation_id) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Designation</span>
                    <span>{designationById.get(selectedEmployee.designation_id)}</span>
                  </div>
                )}
                {selectedEmployee.phone && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Phone</span>
                    <span>{selectedEmployee.phone}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Salary</span>
                  <span>{formatCurrency(selectedEmployee.salary)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Join Date</span>
                  <span>{formatDate(selectedEmployee.join_date)}</span>
                </div>
                {selectedEmployee.discord_username && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Discord</span>
                    <span>{selectedEmployee.discord_username}</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {selectedEmployee.github_link && (
                  <a
                    href={selectedEmployee.github_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub profile"
                  >
                    <Button variant="outline" size="icon">
                      <Github className="h-4 w-4" />
                    </Button>
                  </a>
                )}
                {selectedEmployee.linkedin_link && (
                  <a
                    href={selectedEmployee.linkedin_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn profile"
                  >
                    <Button variant="outline" size="icon">
                      <Linkedin className="h-4 w-4" />
                    </Button>
                  </a>
                )}
                {selectedEmployee.facebook_profile && (
                  <a
                    href={selectedEmployee.facebook_profile}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook profile"
                  >
                    <Button variant="outline" size="icon">
                      <Facebook className="h-4 w-4" />
                    </Button>
                  </a>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <EmployeeDocumentsDialog
        employeeId={docsEmployee?.id ?? null}
        employeeName={docsEmployee?.name ?? ""}
        open={docsEmployee !== null}
        onOpenChange={(open) => {
          if (!open) setDocsEmployee(null);
        }}
      />
    </div>
  );
}
