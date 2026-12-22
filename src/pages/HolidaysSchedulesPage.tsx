import { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateHoliday,
  useDeleteHoliday,
  useHolidays,
  useUpdateHoliday,
} from "@/hooks/useHolidays";
import type { Holiday } from "@/hooks/useHolidays";
import {
  useCreateWorkSchedule,
  useDeleteWorkSchedule,
  useUpdateWorkSchedule,
  useWorkSchedules,
  WEEKDAY_LABELS,
} from "@/hooks/useWorkSchedules";
import type { WorkSchedule } from "@/hooks/useWorkSchedules";
import { formatDate } from "@/lib/format";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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

export default function HolidaysSchedulesPage() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<"holidays" | "schedules">("holidays");

  const { data: holidays = [], isLoading: holidaysLoading, error: holidaysError } = useHolidays();
  const { data: schedules = [], isLoading: schedulesLoading, error: schedulesError } = useWorkSchedules();

  const createHoliday = useCreateHoliday();
  const updateHoliday = useUpdateHoliday();
  const deleteHoliday = useDeleteHoliday();

  const createSchedule = useCreateWorkSchedule();
  const updateSchedule = useUpdateWorkSchedule();
  const deleteSchedule = useDeleteWorkSchedule();

  // Holiday dialog state
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [holName, setHolName] = useState("");
  const [holDate, setHolDate] = useState("");
  const [holDesc, setHolDesc] = useState("");
  const [holRecurring, setHolRecurring] = useState(false);

  // Schedule dialog state
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<WorkSchedule | null>(null);
  const [schedName, setSchedName] = useState("");
  const [schedStart, setSchedStart] = useState("09:00");
  const [schedEnd, setSchedEnd] = useState("18:00");
  const [schedDays, setSchedDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [schedDefault, setSchedDefault] = useState(false);

  const openCreateHoliday = () => {
    setEditingHoliday(null);
    setHolName("");
    setHolDate("");
    setHolDesc("");
    setHolRecurring(false);
    setHolidayDialogOpen(true);
  };

  const openEditHoliday = (h: Holiday) => {
    setEditingHoliday(h);
    setHolName(h.name);
    setHolDate(h.holiday_date);
    setHolDesc(h.description ?? "");
    setHolRecurring(h.is_recurring);
    setHolidayDialogOpen(true);
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holName.trim() || !holDate) return;
    try {
      if (editingHoliday) {
        await updateHoliday.mutateAsync({
          id: editingHoliday.id,
          name: holName.trim(),
          holiday_date: holDate,
          description: holDesc.trim() || null,
          is_recurring: holRecurring,
        });
      } else {
        await createHoliday.mutateAsync({
          name: holName.trim(),
          holiday_date: holDate,
          description: holDesc.trim() || null,
          is_recurring: holRecurring,
        });
      }
      setHolidayDialogOpen(false);
    } catch {
      // Toast handled by hook.
    }
  };

  const openCreateSchedule = () => {
    setEditingSchedule(null);
    setSchedName("");
    setSchedStart("09:00");
    setSchedEnd("18:00");
    setSchedDays([0, 1, 2, 3, 4]);
    setSchedDefault(false);
    setScheduleDialogOpen(true);
  };

  const openEditSchedule = (s: WorkSchedule) => {
    setEditingSchedule(s);
    setSchedName(s.name);
    setSchedStart(s.start_time.slice(0, 5));
    setSchedEnd(s.end_time.slice(0, 5));
    setSchedDays(s.working_days ?? [0, 1, 2, 3, 4]);
    setSchedDefault(s.is_default);
    setScheduleDialogOpen(true);
  };

  const toggleDay = (day: number) => {
    setSchedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedName.trim() || !schedStart || !schedEnd) return;
    try {
      if (editingSchedule) {
        await updateSchedule.mutateAsync({
          id: editingSchedule.id,
          name: schedName.trim(),
          start_time: schedStart,
          end_time: schedEnd,
          working_days: schedDays,
          is_default: schedDefault,
        });
      } else {
        await createSchedule.mutateAsync({
          name: schedName.trim(),
          start_time: schedStart,
          end_time: schedEnd,
          working_days: schedDays,
          is_default: schedDefault,
        });
      }
      setScheduleDialogOpen(false);
    } catch {
      // Toast handled by hook.
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Holidays &amp; Shifts</h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin
              ? "Manage company holidays and working shift schedules"
              : "View upcoming company holidays and standard working hours"}
          </p>
        </div>

        {isAdmin && (
          activeTab === "holidays" ? (
            <Button onClick={openCreateHoliday}>
              <Plus className="mr-2 h-4 w-4" /> Add Holiday
            </Button>
          ) : (
            <Button onClick={openCreateSchedule}>
              <Plus className="mr-2 h-4 w-4" /> Add Shift
            </Button>
          )
        )}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "holidays" | "schedules")}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="holidays" className="gap-2">
            <CalendarDays className="h-4 w-4" />
            Holidays
            <Badge variant="secondary" className="text-xs">{holidays.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="schedules" className="gap-2">
            <Clock className="h-4 w-4" />
            Work Schedules
            <Badge variant="secondary" className="text-xs">{schedules.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="holidays" className="space-y-4">
          {holidaysError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Failed to load holidays</AlertTitle>
              <AlertDescription>{holidaysError.message}</AlertDescription>
            </Alert>
          )}

          {holidaysLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : holidays.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card py-12 text-center text-sm text-muted-foreground">
              No holidays configured yet.
            </div>
          ) : (
            <div className="rounded-xl border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    {isAdmin && <TableHead className="w-[100px] text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holidays.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="font-medium">{h.name}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDate(h.holiday_date)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={h.is_recurring ? "default" : "outline"}>
                          {h.is_recurring ? "Recurring" : "One-time"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {h.description || "—"}
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditHoliday(h)}
                            >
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
                                  <AlertDialogTitle>Delete holiday?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Remove <strong>{h.name}</strong> from the holiday calendar?
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => deleteHoliday.mutate(h.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="schedules" className="space-y-4">
          {schedulesError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Failed to load work schedules</AlertTitle>
              <AlertDescription>{schedulesError.message}</AlertDescription>
            </Alert>
          )}

          {schedulesLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : schedules.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card py-12 text-center text-sm text-muted-foreground">
              No work schedules configured yet.
            </div>
          ) : (
            <div className="rounded-xl border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Shift Name</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Working Days</TableHead>
                    {isAdmin && <TableHead className="w-[100px] text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{s.name}</span>
                          {s.is_default && <Badge variant="default">Default</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                        {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(s.working_days ?? []).map((day) => (
                            <Badge key={day} variant="outline" className="text-[10px]">
                              {WEEKDAY_LABELS.find((w) => w.value === day)?.short ?? day}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditSchedule(s)}
                            >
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
                                  <AlertDialogTitle>Delete work schedule?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Employees assigned to <strong>{s.name}</strong> will be
                                    unlinked rather than deleted.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => deleteSchedule.mutate(s.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Holiday Dialog */}
      <Dialog open={holidayDialogOpen} onOpenChange={setHolidayDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingHoliday ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
            <DialogDescription>Configure a company holiday date.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveHoliday} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="hol-name">Name *</Label>
              <Input
                id="hol-name"
                value={holName}
                onChange={(e) => setHolName(e.target.value)}
                placeholder="e.g. Independence Day"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hol-date">Date *</Label>
              <Input
                id="hol-date"
                type="date"
                value={holDate}
                onChange={(e) => setHolDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hol-desc">Description</Label>
              <Textarea
                id="hol-desc"
                rows={2}
                value={holDesc}
                onChange={(e) => setHolDesc(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={holRecurring} onCheckedChange={setHolRecurring} />
              <span>Recurring annually</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setHolidayDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createHoliday.isPending || updateHoliday.isPending}
              >
                {(createHoliday.isPending || updateHoliday.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Work Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingSchedule ? "Edit Shift" : "Add Shift"}</DialogTitle>
            <DialogDescription>Configure working hours and days (default Sun–Thu).</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sched-name">Shift Name *</Label>
              <Input
                id="sched-name"
                value={schedName}
                onChange={(e) => setSchedName(e.target.value)}
                placeholder="e.g. Standard Day Shift"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="sched-start">Start Time *</Label>
                <Input
                  id="sched-start"
                  type="time"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sched-end">End Time *</Label>
                <Input
                  id="sched-end"
                  type="time"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Working Days</Label>
              <div className="flex flex-wrap gap-3">
                {WEEKDAY_LABELS.map((day) => (
                  <label key={day.value} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <Checkbox
                      checked={schedDays.includes(day.value)}
                      onCheckedChange={() => toggleDay(day.value)}
                    />
                    {day.short}
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={schedDefault} onCheckedChange={setSchedDefault} />
              <span>Set as default shift</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setScheduleDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createSchedule.isPending || updateSchedule.isPending}
              >
                {(createSchedule.isPending || updateSchedule.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
