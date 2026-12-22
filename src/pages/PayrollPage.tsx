import { useMemo, useState } from "react";
import { format } from "date-fns";
import jsPDF from "jspdf";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Pencil,
  Receipt,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEmployees } from "@/hooks/useEmployees";
import {
  useGenerateMonthlyPayroll,
  useMarkPayrollPaid,
  useSalaryRecords,
  useUpdateSalaryRecord,
} from "@/hooks/usePayroll";
import type { SalaryRecordWithEmployee } from "@/hooks/usePayroll";
import { formatCurrency, formatDate } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

function escapeCsvValue(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getCurrentMonthFirstDay(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function downloadPayslipPdf(record: SalaryRecordWithEmployee, fallbackName: string) {
  const doc = new jsPDF();
  const employeeName = record.employee?.full_name ?? fallbackName;
  const periodLabel = format(new Date(`${record.period_month}T00:00:00`), "MMMM yyyy");

  doc.setFontSize(18);
  doc.text("PeopleDesk — Payslip", 20, 22);
  doc.setFontSize(11);
  doc.text(`Period: ${periodLabel}`, 20, 34);
  doc.text(`Employee: ${employeeName}`, 20, 42);
  doc.text(`Role: ${record.employee?.role ?? "—"}`, 20, 50);
  doc.text(`Status: ${record.status.toUpperCase()}`, 20, 58);
  if (record.paid_at) {
    doc.text(`Paid On: ${formatDate(record.paid_at)}`, 20, 66);
  }

  doc.line(20, 74, 190, 74);
  doc.text(`Base Salary:`, 20, 86);
  doc.text(formatCurrency(record.base_salary), 190, 86, { align: "right" });
  doc.text(`Allowances:`, 20, 96);
  doc.text(formatCurrency(record.allowances), 190, 96, { align: "right" });
  doc.text(`Deductions:`, 20, 106);
  doc.text(`- ${formatCurrency(record.deductions)}`, 190, 106, { align: "right" });
  doc.line(20, 114, 190, 114);
  doc.setFontSize(13);
  doc.text(`Net Salary:`, 20, 124);
  doc.text(
    formatCurrency(record.net_salary ?? record.base_salary + record.allowances - record.deductions),
    190,
    124,
    { align: "right" },
  );

  doc.save(`payslip-${record.period_month.slice(0, 7)}.pdf`);
}

export default function PayrollPage() {
  const { isAdmin, profile } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthFirstDay().slice(0, 7));
  const periodMonth = `${selectedMonth}-01`;

  const { data: employees = [] } = useEmployees();
  const {
    data: records = [],
    isLoading,
    isError,
    error,
  } = useSalaryRecords(isAdmin ? periodMonth : undefined);

  const generateDrafts = useGenerateMonthlyPayroll();
  const updateRecord = useUpdateSalaryRecord();
  const markPaid = useMarkPayrollPaid();

  const [editingRecord, setEditingRecord] = useState<SalaryRecordWithEmployee | null>(null);
  const [allowances, setAllowances] = useState("0");
  const [deductions, setDeductions] = useState("0");
  const [notes, setNotes] = useState("");

  const totals = useMemo(() => {
    let base = 0;
    let allow = 0;
    let deduct = 0;
    let net = 0;
    let paidCount = 0;

    records.forEach((r) => {
      base += Number(r.base_salary);
      allow += Number(r.allowances);
      deduct += Number(r.deductions);
      net += Number(r.net_salary ?? Number(r.base_salary) + Number(r.allowances) - Number(r.deductions));
      if (r.status === "paid") paidCount += 1;
    });

    return { base, allow, deduct, net, paidCount };
  }, [records]);

  const openEdit = (record: SalaryRecordWithEmployee) => {
    setEditingRecord(record);
    setAllowances(String(record.allowances));
    setDeductions(String(record.deductions));
    setNotes(record.notes ?? "");
  };

  const handleSaveAdjustments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    const allowNum = Number(allowances);
    const dedNum = Number(deductions);
    if (Number.isNaN(allowNum) || allowNum < 0 || Number.isNaN(dedNum) || dedNum < 0) return;

    try {
      await updateRecord.mutateAsync({
        id: editingRecord.id,
        allowances: allowNum,
        deductions: dedNum,
        notes: notes.trim() || null,
      });
      setEditingRecord(null);
    } catch {
      // Toast handled by hook.
    }
  };

  const handleExportCsv = () => {
    if (records.length === 0) return;
    const headers = [
      "Employee",
      "Role",
      "Period",
      "Base Salary",
      "Allowances",
      "Deductions",
      "Net Salary",
      "Status",
      "Paid At",
    ];
    const rows = records.map((r) => [
      r.employee?.full_name ?? "Employee",
      r.employee?.role ?? "",
      r.period_month.slice(0, 7),
      r.base_salary,
      r.allowances,
      r.deductions,
      r.net_salary ?? Number(r.base_salary) + Number(r.allowances) - Number(r.deductions),
      r.status,
      r.paid_at ?? "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsvValue).join(","))
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `payroll-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {isAdmin ? "Payroll" : "My Payslips"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin
              ? "Generate monthly salary drafts, apply adjustments, and mark payouts paid"
              : "View and download your released salary payslips"}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-[165px]"
            />
            <Button
              variant="outline"
              onClick={handleExportCsv}
              disabled={records.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              onClick={() => generateDrafts.mutate({ periodMonth, employees })}
              disabled={generateDrafts.isPending}
            >
              {generateDrafts.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Generate Drafts
            </Button>
          </div>
        )}
      </div>

      {/* Admin Totals Strip */}
      {isAdmin && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Base Salaries</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{formatCurrency(totals.base)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Allowances</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{formatCurrency(totals.allow)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Deductions</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{formatCurrency(totals.deduct)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Net Payout</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{formatCurrency(totals.net)}</p>
                <p className="text-[11px] text-muted-foreground">
                  {totals.paidCount}/{records.length} paid
                </p>
              </div>
              <Wallet className="h-5 w-5 text-primary" />
            </CardContent>
          </Card>
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load payroll records</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card py-12 text-center text-muted-foreground">
          <Receipt className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p className="text-sm font-medium text-foreground">
            {isAdmin ? "No payroll records for this month" : "No released payslips yet"}
          </p>
          <p className="mt-1 text-xs">
            {isAdmin
              ? 'Click "Generate Drafts" to initialize records for active employees.'
              : "Released (paid) payslips will appear here once processed."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {isAdmin && <TableHead>Employee</TableHead>}
                {!isAdmin && <TableHead>Period</TableHead>}
                <TableHead className="text-right">Base</TableHead>
                <TableHead className="text-right">Allowances</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Net Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r) => {
                const netVal =
                  r.net_salary ??
                  Number(r.base_salary) + Number(r.allowances) - Number(r.deductions);

                return (
                  <TableRow key={r.id}>
                    {isAdmin && (
                      <TableCell>
                        <div className="leading-tight">
                          <p className="font-medium text-sm">
                            {r.employee?.full_name ?? "Employee"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {r.employee?.role ?? "—"}
                          </p>
                        </div>
                      </TableCell>
                    )}
                    {!isAdmin && (
                      <TableCell className="font-medium text-sm whitespace-nowrap">
                        {format(new Date(`${r.period_month}T00:00:00`), "MMMM yyyy")}
                      </TableCell>
                    )}
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCurrency(r.base_salary)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCurrency(r.allowances)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCurrency(r.deductions)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm font-semibold">
                      {formatCurrency(netVal)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.status === "paid" ? "default" : "secondary"} className="capitalize">
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5 whitespace-nowrap">
                        {isAdmin && r.status === "draft" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(r)}
                              aria-label="Edit adjustments"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1"
                              disabled={markPaid.isPending}
                              onClick={() => markPaid.mutate(r.id)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Paid
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            downloadPayslipPdf(r, profile?.full_name ?? "Employee")
                          }
                          aria-label="Download PDF payslip"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit Adjustments Dialog */}
      <Dialog open={editingRecord !== null} onOpenChange={(open) => !open && setEditingRecord(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Payroll</DialogTitle>
            {editingRecord && (
              <DialogDescription>
                {editingRecord.employee?.full_name} · Base:{" "}
                {formatCurrency(editingRecord.base_salary)}
              </DialogDescription>
            )}
          </DialogHeader>
          <form onSubmit={handleSaveAdjustments} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="payroll-allowances">Allowances (BDT)</Label>
                <Input
                  id="payroll-allowances"
                  type="number"
                  min="0"
                  step="0.01"
                  value={allowances}
                  onChange={(e) => setAllowances(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="payroll-deductions">Deductions (BDT)</Label>
                <Input
                  id="payroll-deductions"
                  type="number"
                  min="0"
                  step="0.01"
                  value={deductions}
                  onChange={(e) => setDeductions(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payroll-notes">Notes</Label>
              <Textarea
                id="payroll-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingRecord(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateRecord.isPending}>
                {updateRecord.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Adjustments
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
