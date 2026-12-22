import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import {
  useCreateDepartment,
  useDeleteDepartment,
  useDepartments,
  useUpdateDepartment,
} from "@/hooks/useDepartments";
import type { Department } from "@/hooks/useDepartments";
import {
  useCreateDesignation,
  useDeleteDesignation,
  useDesignations,
  useUpdateDesignation,
} from "@/hooks/useDesignations";
import type { Designation } from "@/hooks/useDesignations";
import { useEmployees } from "@/hooks/useEmployees";
import type { Employee } from "@/hooks/useEmployees";
import {
  departmentSchema,
  designationSchema,
} from "@/lib/validation/organization";
import type {
  DepartmentFormValues,
  DesignationFormValues,
} from "@/lib/validation/organization";
import { getInitials } from "@/lib/format";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Textarea } from "@/components/ui/textarea";

const NONE_VALUE = "__none__";

function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== NONE_VALUE ? trimmed : null;
}

function getEmptyDepartmentValues(): DepartmentFormValues {
  return {
    name: "",
    description: "",
    head_employee_id: NONE_VALUE,
  };
}

function getEmptyDesignationValues(): DesignationFormValues {
  return {
    title: "",
    department_id: NONE_VALUE,
    description: "",
  };
}

function DepartmentsPageContent() {
  const [activeTab, setActiveTab] = useState<"departments" | "designations">("departments");

  const {
    data: departments = [],
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useDepartments();
  const {
    data: designations = [],
    isLoading: designationsLoading,
    error: designationsError,
  } = useDesignations();
  const {
    data: employees = [],
    isLoading: employeesLoading,
    error: employeesError,
  } = useEmployees();

  const createDepartment = useCreateDepartment();
  const updateDepartment = useUpdateDepartment();
  const deleteDepartment = useDeleteDepartment();

  const createDesignation = useCreateDesignation();
  const updateDesignation = useUpdateDesignation();
  const deleteDesignation = useDeleteDesignation();

  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);

  const [desigDialogOpen, setDesigDialogOpen] = useState(false);
  const [editingDesignation, setEditingDesignation] = useState<Designation | null>(null);

  const deptForm = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: getEmptyDepartmentValues(),
  });

  const desigForm = useForm<DesignationFormValues>({
    resolver: zodResolver(designationSchema),
    defaultValues: getEmptyDesignationValues(),
  });

  const employeeById = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((emp) => map.set(emp.id, emp));
    return map;
  }, [employees]);

  const departmentById = useMemo(() => {
    const map = new Map<string, Department>();
    departments.forEach((dept) => map.set(dept.id, dept));
    return map;
  }, [departments]);

  const memberCountByDept = useMemo(() => {
    const counts = new Map<string, number>();
    employees.forEach((emp) => {
      if (emp.department_id) {
        counts.set(emp.department_id, (counts.get(emp.department_id) ?? 0) + 1);
      }
    });
    return counts;
  }, [employees]);

  const openCreateDepartment = () => {
    setEditingDepartment(null);
    deptForm.reset(getEmptyDepartmentValues());
    setDeptDialogOpen(true);
  };

  const openEditDepartment = (dept: Department) => {
    setEditingDepartment(dept);
    deptForm.reset({
      name: dept.name,
      description: dept.description ?? "",
      head_employee_id: dept.head_employee_id ?? NONE_VALUE,
    });
    setDeptDialogOpen(true);
  };

  const handleDepartmentSubmit = async (values: DepartmentFormValues) => {
    const payload = {
      name: values.name.trim(),
      description: emptyToNull(values.description),
      head_employee_id: emptyToNull(values.head_employee_id),
    };

    try {
      if (editingDepartment) {
        await updateDepartment.mutateAsync({ id: editingDepartment.id, ...payload });
      } else {
        await createDepartment.mutateAsync(payload);
      }
      setDeptDialogOpen(false);
      setEditingDepartment(null);
      deptForm.reset(getEmptyDepartmentValues());
    } catch {
      // Error toast is handled by the mutation hook.
    }
  };

  const openCreateDesignation = () => {
    setEditingDesignation(null);
    desigForm.reset(getEmptyDesignationValues());
    setDesigDialogOpen(true);
  };

  const openEditDesignation = (desig: Designation) => {
    setEditingDesignation(desig);
    desigForm.reset({
      title: desig.title,
      department_id: desig.department_id ?? NONE_VALUE,
      description: desig.description ?? "",
    });
    setDesigDialogOpen(true);
  };

  const handleDesignationSubmit = async (values: DesignationFormValues) => {
    const payload = {
      title: values.title.trim(),
      department_id: emptyToNull(values.department_id),
      description: emptyToNull(values.description),
    };

    try {
      if (editingDesignation) {
        await updateDesignation.mutateAsync({ id: editingDesignation.id, ...payload });
      } else {
        await createDesignation.mutateAsync(payload);
      }
      setDesigDialogOpen(false);
      setEditingDesignation(null);
      desigForm.reset(getEmptyDesignationValues());
    } catch {
      // Error toast is handled by the mutation hook.
    }
  };

  const isDeptSubmitting = createDepartment.isPending || updateDepartment.isPending;
  const isDesigSubmitting = createDesignation.isPending || updateDesignation.isPending;
  const isDepartmentsTabLoading = departmentsLoading || employeesLoading;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Departments &amp; Designations</h1>
          <p className="text-sm text-muted-foreground">
            Manage organizational departments, department heads, and job designations.
          </p>
        </div>
        {activeTab === "departments" ? (
          <Button onClick={openCreateDepartment}>
            <Plus className="mr-2 h-4 w-4" />
            Add Department
          </Button>
        ) : (
          <Button onClick={openCreateDesignation}>
            <Plus className="mr-2 h-4 w-4" />
            Add Designation
          </Button>
        )}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          setActiveTab(value as "departments" | "designations")
        }
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="departments" className="gap-2">
            <Building2 className="h-4 w-4" />
            Departments
            <Badge variant="secondary" className="ml-1 text-xs">
              {departments.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="designations" className="gap-2">
            <Briefcase className="h-4 w-4" />
            Designations
            <Badge variant="secondary" className="ml-1 text-xs">
              {designations.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="departments" className="space-y-4">
          {(departmentsError || employeesError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Failed to load departments</AlertTitle>
              <AlertDescription>
                {(departmentsError ?? employeesError)?.message ||
                  "An unexpected error occurred while loading data."}
              </AlertDescription>
            </Alert>
          )}

          {isDepartmentsTabLoading ? (
            <div className="rounded-lg border bg-card p-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card p-12 text-center">
              <Building2 className="mb-3 h-10 w-10 text-muted-foreground" />
              <h3 className="text-base font-semibold">No departments yet</h3>
              <p className="mt-1 mb-4 max-w-sm text-sm text-muted-foreground">
                Create your first department to organize teams and assign department heads.
              </p>
              <Button onClick={openCreateDepartment}>
                <Plus className="mr-2 h-4 w-4" />
                Add Department
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Department Head</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead className="w-[110px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((dept) => {
                    const head = dept.head_employee_id
                      ? employeeById.get(dept.head_employee_id) ?? null
                      : null;
                    const memberCount = memberCountByDept.get(dept.id) ?? 0;

                    return (
                      <TableRow key={dept.id}>
                        <TableCell className="font-medium whitespace-nowrap">
                          {dept.name}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {dept.description || "—"}
                        </TableCell>
                        <TableCell>
                          {head ? (
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Avatar className="h-7 w-7">
                                <AvatarImage src={head.profile_image_url ?? undefined} />
                                <AvatarFallback className="text-[11px]">
                                  {getInitials(head.full_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="leading-tight">
                                <p className="text-sm font-medium">{head.full_name}</p>
                                <p className="text-xs text-muted-foreground">{head.role}</p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="gap-1 whitespace-nowrap">
                            <Users className="h-3 w-3" />
                            {memberCount}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDepartment(dept)}
                              aria-label={`Edit ${dept.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${dept.name}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete department?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete{" "}
                                    <span className="font-medium text-foreground">
                                      {dept.name}
                                    </span>
                                    ? Assigned employees and designations will be unlinked
                                    rather than deleted.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => deleteDepartment.mutate(dept.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="designations" className="space-y-4">
          {(designationsError || departmentsError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Failed to load designations</AlertTitle>
              <AlertDescription>
                {(designationsError ?? departmentsError)?.message ||
                  "An unexpected error occurred while loading data."}
              </AlertDescription>
            </Alert>
          )}

          {designationsLoading ? (
            <div className="rounded-lg border bg-card p-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : designations.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card p-12 text-center">
              <Briefcase className="mb-3 h-10 w-10 text-muted-foreground" />
              <h3 className="text-base font-semibold">No designations yet</h3>
              <p className="mt-1 mb-4 max-w-sm text-sm text-muted-foreground">
                Add job titles and optionally link them to departments.
              </p>
              <Button onClick={openCreateDesignation}>
                <Plus className="mr-2 h-4 w-4" />
                Add Designation
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[110px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {designations.map((desig) => {
                    const dept = desig.department_id
                      ? departmentById.get(desig.department_id) ?? null
                      : null;

                    return (
                      <TableRow key={desig.id}>
                        <TableCell className="font-medium whitespace-nowrap">
                          {desig.title}
                        </TableCell>
                        <TableCell>
                          {dept ? (
                            <Badge variant="secondary" className="whitespace-nowrap">
                              {dept.name}
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {desig.description || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDesignation(desig)}
                              aria-label={`Edit ${desig.title}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${desig.title}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete designation?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete{" "}
                                    <span className="font-medium text-foreground">
                                      {desig.title}
                                    </span>
                                    ? Employees holding this designation will be unlinked
                                    rather than deleted.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => deleteDesignation.mutate(desig.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create / Edit Department Dialog */}
      <Dialog
        open={deptDialogOpen}
        onOpenChange={(open) => {
          setDeptDialogOpen(open);
          if (!open) {
            setEditingDepartment(null);
            deptForm.reset(getEmptyDepartmentValues());
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDepartment ? "Edit Department" : "Create Department"}
            </DialogTitle>
          </DialogHeader>
          <Form {...deptForm}>
            <form
              onSubmit={deptForm.handleSubmit(handleDepartmentSubmit)}
              className="space-y-4"
            >
              <FormField
                control={deptForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Engineering" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={deptForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Short overview of this department..."
                        rows={3}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={deptForm.control}
                name="head_employee_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department Head</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || NONE_VALUE}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department head" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NONE_VALUE}>None</SelectItem>
                        {employees.map((emp) => (
                          <SelectItem key={emp.id} value={emp.id}>
                            {emp.full_name} ({emp.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeptDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isDeptSubmitting}>
                  {isDeptSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingDepartment ? "Save Changes" : "Create Department"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Designation Dialog */}
      <Dialog
        open={desigDialogOpen}
        onOpenChange={(open) => {
          setDesigDialogOpen(open);
          if (!open) {
            setEditingDesignation(null);
            desigForm.reset(getEmptyDesignationValues());
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDesignation ? "Edit Designation" : "Create Designation"}
            </DialogTitle>
          </DialogHeader>
          <Form {...desigForm}>
            <form
              onSubmit={desigForm.handleSubmit(handleDesignationSubmit)}
              className="space-y-4"
            >
              <FormField
                control={desigForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Senior Frontend Engineer" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={desigForm.control}
                name="department_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || NONE_VALUE}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NONE_VALUE}>Unassigned</SelectItem>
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
                control={desigForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Short description of this designation..."
                        rows={3}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDesigDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isDesigSubmitting}>
                  {isDesigSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingDesignation ? "Save Changes" : "Create Designation"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function DepartmentsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DepartmentsPageContent />
    </ProtectedRoute>
  );
}
