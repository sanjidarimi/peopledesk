import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  XCircle,
} from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { useEmployees } from "@/hooks/useEmployees";
import {
  useLeaveBalances,
  useUpsertLeaveBalance,
} from "@/hooks/useLeaveBalances";
import {
  useCancelLeaveRequest,
  useCreateLeaveRequest,
  useLeaveRequests,
  useReviewLeaveRequest,
} from "@/hooks/useLeaveRequests";
import type { LeaveType } from "@/lib/validation/leave";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import type {
  LeaveRequestWithEmployee,
  LeaveStatusFilter,
} from "@/hooks/useLeaveRequests";
import {
  LEAVE_STATUS_LABELS,
  LEAVE_STATUS_VARIANTS,
  LEAVE_TYPE_LABELS,
  LEAVE_TYPES,
  leaveRequestSchema,
  leaveReviewSchema,
} from "@/lib/validation/leave";
import type {
  LeaveRequestFormValues,
  LeaveReviewFormValues,
} from "@/lib/validation/leave";
import { formatDate, getInitials } from "@/lib/format";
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
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const FILTER_TABS: { value: LeaveStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

function getTodayIso(): string {
  return new Date().toISOString().split("T")[0];
}

function getDefaultLeaveValues(): LeaveRequestFormValues {
  const today = getTodayIso();
  return {
    leave_type: "annual",
    start_date: today,
    end_date: today,
    total_days: 1,
    reason: "",
  };
}

function calculateDaysInclusive(startDate: string, endDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return null;
  }
  const diff = differenceInCalendarDays(parseISO(endDate), parseISO(startDate));
  if (Number.isNaN(diff) || diff < 0) return null;
  return diff + 1;
}

export default function LeaveRequestsPage() {
  const { isAdmin, employeeId } = useAuth();
  const [statusFilter, setStatusFilter] = useState<LeaveStatusFilter>("all");
  const [applyOpen, setApplyOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<LeaveRequestWithEmployee | null>(null);
  const [reviewAction, setReviewAction] = useState<"approved" | "rejected">("approved");
  const currentYear = new Date().getFullYear();
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false);
  const [balEmployeeId, setBalEmployeeId] = useState("");
  const [balLeaveType, setBalLeaveType] = useState<LeaveType>("annual");
  const [balAllocatedDays, setBalAllocatedDays] = useState("15");

  const { data: employees = [] } = useEmployees();
  const { data: myBalances = [] } = useLeaveBalances(
    isAdmin ? undefined : employeeId ?? undefined,
    currentYear,
  );
  const upsertBalance = useUpsertLeaveBalance();

  const {
    data: allRequests = [],
    isLoading,
    isError,
    error,
  } = useLeaveRequests("all");

  const createLeave = useCreateLeaveRequest();
  const cancelLeave = useCancelLeaveRequest();
  const reviewLeave = useReviewLeaveRequest();

  const applyForm = useForm<LeaveRequestFormValues>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: getDefaultLeaveValues(),
  });

  const reviewForm = useForm<LeaveReviewFormValues>({
    resolver: zodResolver(leaveReviewSchema),
    defaultValues: {
      status: "approved",
      review_notes: "",
    },
  });

  const watchedStartDate = applyForm.watch("start_date");
  const watchedEndDate = applyForm.watch("end_date");

  useEffect(() => {
    if (!applyOpen) return;
    const computed = calculateDaysInclusive(watchedStartDate, watchedEndDate);
    if (computed !== null) {
      applyForm.setValue("total_days", computed, { shouldValidate: true });
    }
  }, [applyOpen, watchedStartDate, watchedEndDate, applyForm]);

  const counts = useMemo(() => {
    const currentMonth = getTodayIso().slice(0, 7);
    let pending = 0;
    let approved = 0;
    let approvedThisMonth = 0;
    let rejected = 0;
    let cancelled = 0;

    for (const req of allRequests) {
      if (req.status === "pending") pending += 1;
      if (req.status === "approved") {
        approved += 1;
        const refDate = req.reviewed_at ?? req.start_date;
        if (refDate.slice(0, 7) === currentMonth) {
          approvedThisMonth += 1;
        }
      }
      if (req.status === "rejected") rejected += 1;
      if (req.status === "cancelled") cancelled += 1;
    }

    return {
      all: allRequests.length,
      pending,
      approved,
      approvedThisMonth,
      rejected,
      cancelled,
    };
  }, [allRequests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "all") return allRequests;
    return allRequests.filter((req) => req.status === statusFilter);
  }, [allRequests, statusFilter]);

  const openApplyDialog = () => {
    applyForm.reset(getDefaultLeaveValues());
    setApplyOpen(true);
  };

  const handleApplySubmit = async (values: LeaveRequestFormValues) => {
    try {
      await createLeave.mutateAsync({
        leave_type: values.leave_type,
        start_date: values.start_date,
        end_date: values.end_date,
        total_days: values.total_days,
        reason: values.reason ?? null,
      });
      setApplyOpen(false);
      applyForm.reset(getDefaultLeaveValues());
    } catch {
      // Error toast is handled by the mutation hook.
    }
  };

  const openReviewDialog = (
    request: LeaveRequestWithEmployee,
    action: "approved" | "rejected",
  ) => {
    setReviewTarget(request);
    setReviewAction(action);
    reviewForm.reset({
      status: action,
      review_notes: request.review_notes ?? "",
    });
  };

  const handleReviewSubmit = async (values: LeaveReviewFormValues) => {
    if (!reviewTarget) return;
    try {
      await reviewLeave.mutateAsync({
        id: reviewTarget.id,
        status: values.status,
        review_notes: values.review_notes ?? null,
      });
      setReviewTarget(null);
      reviewForm.reset({ status: "approved", review_notes: "" });
    } catch {
      // Error toast is handled by the mutation hook.
    }
  };

  const emptyColSpan = isAdmin ? 8 : 7;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leave Requests</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Review, approve, or reject employee leave requests across the organization."
              : "Apply for leave and track the status of your requests."}
          </p>
        </div>
        {employeeId && (
          <Button onClick={openApplyDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Apply for Leave
          </Button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="mt-1 text-2xl font-bold">{counts.pending}</p>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-2.5 text-amber-600 dark:text-amber-400">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Approved This Month</p>
              <p className="mt-1 text-2xl font-bold">{counts.approvedThisMonth}</p>
            </div>
            <div className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">Rejected</p>
              <p className="mt-1 text-2xl font-bold">{counts.rejected}</p>
            </div>
            <div className="rounded-lg bg-destructive/10 p-2.5 text-destructive">
              <XCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leave Balances (M9-06) */}
      {(myBalances.length > 0 || isAdmin) && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold">
                  Leave Balances ({currentYear})
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isAdmin
                    ? "Balances auto-deduct when a leave request is approved."
                    : "Your remaining leave days for the current year."}
                </p>
              </div>
              {isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!balEmployeeId && employees[0]) {
                      setBalEmployeeId(employees[0].id);
                    }
                    setBalanceDialogOpen(true);
                  }}
                >
                  Configure Allocation
                </Button>
              )}
            </div>

            {!isAdmin && myBalances.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {myBalances.map((balance) => {
                  const remaining = Math.max(
                    0,
                    Number(balance.allocated_days) - Number(balance.used_days),
                  );
                  const pct =
                    Number(balance.allocated_days) > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (Number(balance.used_days) / Number(balance.allocated_days)) * 100,
                          ),
                        )
                      : 0;
                  return (
                    <div key={balance.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {LEAVE_TYPE_LABELS[balance.leave_type]}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {remaining} left
                        </span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {balance.used_days} used of {balance.allocated_days} days
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!isAdmin && !employeeId && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No linked employee profile</AlertTitle>
          <AlertDescription>
            Your account is not linked to an employee record yet. Please contact an administrator before applying for leave.
          </AlertDescription>
        </Alert>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load leave requests</AlertTitle>
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "An unexpected error occurred while loading leave requests."}
          </AlertDescription>
        </Alert>
      )}

      {/* Status Filter Tabs */}
      <Tabs
        value={statusFilter}
        onValueChange={(value) => setStatusFilter(value as LeaveStatusFilter)}
        className="space-y-4"
      >
        <TabsList className="flex-wrap h-auto">
          {FILTER_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
              {tab.label}
              <Badge variant="secondary" className="text-xs">
                {counts[tab.value]}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="rounded-lg border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {isAdmin && <TableHead>Employee</TableHead>}
                <TableHead>Type</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Review Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {isAdmin && (
                      <TableCell>
                        <Skeleton className="h-8 w-40" />
                      </TableCell>
                    )}
                    <TableCell>
                      <Skeleton className="h-6 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-36" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-12" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-8 w-24 ml-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={emptyColSpan} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <CalendarDays className="mb-3 h-10 w-10 opacity-40" />
                      <p className="text-sm font-medium text-foreground">
                        No leave requests found
                      </p>
                      <p className="mt-1 text-xs">
                        {statusFilter === "all"
                          ? "There are no leave requests to display yet."
                          : `No ${statusFilter} leave requests right now.`}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredRequests.map((req) => {
                  const canCancel =
                    req.status === "pending" &&
                    !isAdmin &&
                    employeeId !== null &&
                    req.employee_id === employeeId;
                  const canReview = isAdmin && req.status === "pending";

                  return (
                    <TableRow key={req.id}>
                      {isAdmin && (
                        <TableCell>
                          <div className="flex items-center gap-2.5 whitespace-nowrap">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={req.employee?.profile_image_url ?? undefined}
                              />
                              <AvatarFallback className="text-xs">
                                {getInitials(req.employee?.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="leading-tight">
                              <p className="text-sm font-medium">
                                {req.employee?.full_name ?? "Unknown"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {req.employee?.role ?? "—"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                      )}
                      <TableCell className="whitespace-nowrap text-sm font-medium">
                        {LEAVE_TYPE_LABELS[req.leave_type]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDate(req.start_date)}
                        {req.end_date !== req.start_date
                          ? ` – ${formatDate(req.end_date)}`
                          : ""}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="whitespace-nowrap">
                          {req.total_days} {req.total_days === 1 ? "day" : "days"}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                        {req.reason || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={LEAVE_STATUS_VARIANTS[req.status]}>
                          {LEAVE_STATUS_LABELS[req.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate text-sm text-muted-foreground">
                        {req.review_notes || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {canReview ? (
                          <div className="flex justify-end gap-1.5 whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 text-emerald-600 hover:text-emerald-700"
                              onClick={() => openReviewDialog(req, "approved")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 text-destructive hover:text-destructive"
                              onClick={() => openReviewDialog(req, "rejected")}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        ) : canCancel ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-destructive hover:text-destructive"
                                disabled={cancelLeave.isPending}
                              >
                                Cancel
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel leave request?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will cancel your pending{" "}
                                  {LEAVE_TYPE_LABELS[req.leave_type].toLowerCase()} request
                                  for {formatDate(req.start_date)}
                                  {req.end_date !== req.start_date
                                    ? ` – ${formatDate(req.end_date)}`
                                    : ""}
                                  .
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Keep Request</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  onClick={() => cancelLeave.mutate(req.id)}
                                >
                                  Cancel Request
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Tabs>

      {/* Apply for Leave Dialog */}
      <Dialog
        open={applyOpen}
        onOpenChange={(open) => {
          setApplyOpen(open);
          if (!open) {
            applyForm.reset(getDefaultLeaveValues());
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Apply for Leave</DialogTitle>
            <DialogDescription>
              Total days are auto-calculated from your selected dates. You can override
              this for half-days (e.g. 0.5).
            </DialogDescription>
          </DialogHeader>
          <Form {...applyForm}>
            <form
              onSubmit={applyForm.handleSubmit(handleApplySubmit)}
              className="space-y-4"
            >
              <FormField
                control={applyForm.control}
                name="leave_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Leave Type *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select leave type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LEAVE_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {LEAVE_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={applyForm.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={applyForm.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={applyForm.control}
                name="total_days"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Days *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="365"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={applyForm.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Optional details about your leave request..."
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
                  onClick={() => setApplyOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createLeave.isPending}>
                  {createLeave.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Submit Request
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Admin Review Dialog */}
      <Dialog
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReviewTarget(null);
            reviewForm.reset({ status: "approved", review_notes: "" });
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "approved"
                ? "Approve Leave Request"
                : "Reject Leave Request"}
            </DialogTitle>
            {reviewTarget && (
              <DialogDescription>
                {reviewTarget.employee?.full_name ?? "Employee"} ·{" "}
                {LEAVE_TYPE_LABELS[reviewTarget.leave_type]} ·{" "}
                {formatDate(reviewTarget.start_date)}
                {reviewTarget.end_date !== reviewTarget.start_date
                  ? ` – ${formatDate(reviewTarget.end_date)}`
                  : ""}{" "}
                ({reviewTarget.total_days}{" "}
                {reviewTarget.total_days === 1 ? "day" : "days"})
              </DialogDescription>
            )}
          </DialogHeader>
          {reviewTarget?.reason && (
            <div className="rounded-md bg-muted p-3 text-sm">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Employee Reason
              </p>
              <p>{reviewTarget.reason}</p>
            </div>
          )}
          <Form {...reviewForm}>
            <form
              onSubmit={reviewForm.handleSubmit(handleReviewSubmit)}
              className="space-y-4"
            >
              <FormField
                control={reviewForm.control}
                name="review_notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Review Notes (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add an optional note for the employee..."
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
                  onClick={() => setReviewTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={reviewAction === "rejected" ? "destructive" : "default"}
                  disabled={reviewLeave.isPending}
                >
                  {reviewLeave.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {reviewAction === "approved" ? "Confirm Approval" : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      {/* Admin Leave Balance Allocation Dialog */}
      <Dialog open={balanceDialogOpen} onOpenChange={setBalanceDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Leave Allocation ({currentYear})</DialogTitle>
            <DialogDescription>
              Set the yearly allocated days for an employee and leave type.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!balEmployeeId) return;
              const days = Number(balAllocatedDays);
              if (Number.isNaN(days) || days < 0) return;
              try {
                await upsertBalance.mutateAsync({
                  employeeId: balEmployeeId,
                  year: currentYear,
                  leaveType: balLeaveType,
                  allocatedDays: days,
                });
                setBalanceDialogOpen(false);
              } catch {
                // Toast handled by hook.
              }
            }}
          >
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select value={balEmployeeId} onValueChange={setBalEmployeeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Leave Type</Label>
                <Select
                  value={balLeaveType}
                  onValueChange={(v) => setBalLeaveType(v as LeaveType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAVE_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {LEAVE_TYPE_LABELS[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bal-days">Allocated Days</Label>
                <Input
                  id="bal-days"
                  type="number"
                  step="0.5"
                  min="0"
                  value={balAllocatedDays}
                  onChange={(e) => setBalAllocatedDays(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBalanceDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!balEmployeeId || upsertBalance.isPending}
              >
                {upsertBalance.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Allocation
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
