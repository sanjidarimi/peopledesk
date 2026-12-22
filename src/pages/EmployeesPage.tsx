import { useState } from "react";
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee } from "@/hooks/useEmployees";
import type { Employee, EmployeeInsert } from "@/hooks/useEmployees";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Search, Pencil, Trash2, Eye, Github, Linkedin, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

const emptyForm: EmployeeInsert = {
  full_name: "",
  role: "",
  email: "",
  employee_type: "full-time",
  salary: 0,
  join_date: new Date().toISOString().split("T")[0],
};

export default function EmployeesPage() {
  const { data: employees, isLoading } = useEmployees();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeInsert>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = employees?.filter((e) => {
    const matchSearch =
      e.full_name.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase()) ||
      e.role.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || e.employee_type === typeFilter;
    return matchSearch && matchType;
  }) || [];

  const handleSubmit = () => {
    if (!form.full_name || !form.email || !form.role) return;
    if (editingId) {
      updateEmployee.mutate({ id: editingId, ...form }, { onSuccess: () => { setFormOpen(false); setEditingId(null); setForm(emptyForm); } });
    } else {
      createEmployee.mutate(form, { onSuccess: () => { setFormOpen(false); setForm(emptyForm); } });
    }
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      full_name: emp.full_name,
      role: emp.role,
      email: emp.email,
      github_link: emp.github_link,
      linkedin_link: emp.linkedin_link,
      discord_username: emp.discord_username,
      facebook_profile: emp.facebook_profile,
      profile_image_url: emp.profile_image_url,
      join_date: emp.join_date,
      employee_type: emp.employee_type,
      salary: emp.salary,
    });
    setFormOpen(true);
  };

  const typeBadgeVariant = (type: string) => {
    switch (type) {
      case "full-time": return "default";
      case "part-time": return "secondary";
      case "internship": return "outline";
      default: return "default";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Employees</h1>
          <p className="text-muted-foreground mt-1">Manage your team members</p>
        </div>
        <Dialog open={formOpen} onOpenChange={(o) => { setFormOpen(o); if (!o) { setEditingId(null); setForm(emptyForm); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Add Employee</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">{editingId ? "Edit Employee" : "Add Employee"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Role *</Label>
                  <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee Type</Label>
                  <Select value={form.employee_type} onValueChange={(v) => setForm({ ...form, employee_type: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Salary</Label>
                  <Input type="number" value={form.salary ?? 0} onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Join Date</Label>
                <Input type="date" value={form.join_date ?? ""} onChange={(e) => setForm({ ...form, join_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Profile Image URL</Label>
                <Input value={form.profile_image_url ?? ""} onChange={(e) => setForm({ ...form, profile_image_url: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>GitHub</Label>
                  <Input value={form.github_link ?? ""} onChange={(e) => setForm({ ...form, github_link: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>LinkedIn</Label>
                  <Input value={form.linkedin_link ?? ""} onChange={(e) => setForm({ ...form, linkedin_link: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Discord</Label>
                  <Input value={form.discord_username ?? ""} onChange={(e) => setForm({ ...form, discord_username: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Facebook</Label>
                  <Input value={form.facebook_profile ?? ""} onChange={(e) => setForm({ ...form, facebook_profile: e.target.value })} />
                </div>
              </div>
              <Button onClick={handleSubmit} disabled={createEmployee.isPending || updateEmployee.isPending}>
                {editingId ? "Update" : "Add"} Employee
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search employees..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="full-time">Full-time</SelectItem>
            <SelectItem value="part-time">Part-time</SelectItem>
            <SelectItem value="internship">Internship</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Type</TableHead>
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
                  <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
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
                          {emp.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{emp.full_name}</p>
                        <p className="text-xs text-muted-foreground">{emp.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{emp.role}</TableCell>
                  <TableCell>
                    <Badge variant={typeBadgeVariant(emp.employee_type) as any}>{emp.employee_type}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(emp.join_date), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => { setSelectedEmployee(emp); setProfileOpen(true); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(emp)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete employee?</AlertDialogTitle>
                            <AlertDialogDescription>This will permanently delete {emp.full_name}.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteEmployee.mutate(emp.id)}>Delete</AlertDialogAction>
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
                    {selectedEmployee.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-display text-xl font-bold">{selectedEmployee.full_name}</h3>
                  <p className="text-muted-foreground">{selectedEmployee.role}</p>
                  <Badge variant={typeBadgeVariant(selectedEmployee.employee_type) as any} className="mt-1">
                    {selectedEmployee.employee_type}
                  </Badge>
                </div>
              </div>
              <div className="grid gap-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span>{selectedEmployee.email}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Salary</span><span>${selectedEmployee.salary.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Join Date</span><span>{format(new Date(selectedEmployee.join_date), "MMM d, yyyy")}</span></div>
                {selectedEmployee.discord_username && <div className="flex justify-between"><span className="text-muted-foreground">Discord</span><span>{selectedEmployee.discord_username}</span></div>}
              </div>
              <div className="flex gap-2">
                {selectedEmployee.github_link && (
                  <a href={selectedEmployee.github_link} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="icon"><Github className="h-4 w-4" /></Button>
                  </a>
                )}
                {selectedEmployee.linkedin_link && (
                  <a href={selectedEmployee.linkedin_link} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="icon"><Linkedin className="h-4 w-4" /></Button>
                  </a>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
