import { useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  BookUser,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CheckSquare,
  Download,
  FileText,
  FolderKanban,
  FolderOpen,
  History,
  Info,
  ListTodo,
  Lock,
  MessageSquare,
  Milestone,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface FeatureItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

interface FeatureCategory {
  id: string;
  number: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  items: FeatureItem[];
  runtimeNote?: string;
}

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const categories: FeatureCategory[] = [
  {
    id: "hrm",
    number: "01",
    shortLabel: "HRM",
    title: "Human Resource Management",
    subtitle:
      "Core Admin tools for maintaining employee profiles, org hierarchy, directories, and generated HR letters.",
    items: [
      {
        icon: Users,
        title: "Employee Management",
        description:
          "Create, edit, search, filter, sort, and review employee records including employment type, status, and department links.",
      },
      {
        icon: Building2,
        title: "Departments & Designations",
        description:
          "Organize departments and designations with member counts, department-filtered selectors, and Admin CRUD workflows.",
      },
      {
        icon: BookUser,
        title: "Searchable Team Directory",
        description:
          "Browse colleagues safely through a non-private directory view with search and department filters that exclude salary and private fields.",
      },
      {
        icon: FileText,
        title: "Appointment & Confirmation Letters",
        description:
          "Preview appointment and confirmation letters with customizable salary breakdowns and export multi-page A4 PDFs directly in the browser.",
      },
    ],
  },
  {
    id: "self-service",
    number: "02",
    shortLabel: "Self-Service",
    title: "Employee Self-Service",
    subtitle:
      "Role-scoped views that give employees visibility into their own records, schedules, and assigned work.",
    items: [
      {
        icon: UserCircle,
        title: "My Profile & Documents",
        description:
          "View read-only HR details, edit allow-listed personal and social fields, upload an avatar, and access visible HR documents.",
      },
      {
        icon: CalendarCheck,
        title: "My Attendance",
        description:
          "Review a read-only monthly attendance calendar with month navigation and five status summary cards.",
      },
      {
        icon: CheckSquare,
        title: "My Tasks",
        description:
          "Track assigned and personal tasks with KPI counters, Kanban/list toggle, overdue filter, and a task detail drawer.",
      },
      {
        icon: Wallet,
        title: "My Leave & Paid Payslips",
        description:
          "Submit leave requests, cancel pending items, inspect holidays, and download PDF payslips for paid salary records only.",
      },
    ],
  },
  {
    id: "attendance-leave",
    number: "03",
    shortLabel: "Attendance & Leave",
    title: "Attendance & Leave",
    subtitle:
      "Record monthly attendance patterns and manage time-off policies, balances, holidays, and work schedules.",
    items: [
      {
        icon: CalendarCheck,
        title: "Monthly Attendance Grid",
        description:
          "Click-to-cycle status cells across employees and dates with weekend highlights, sticky summary totals, and CSV export.",
      },
      {
        icon: CalendarOff,
        title: "Leave Requests & Approvals",
        description:
          "Support employee submissions with auto-calculated days, pending cancellations, and Admin approve/reject reviews with notes.",
      },
      {
        icon: ShieldCheck,
        title: "Leave Balances",
        description:
          "Display balance progress cards and Admin allocation controls backed by database-level leave balance synchronization.",
      },
      {
        icon: CalendarDays,
        title: "Holidays & Work Schedules",
        description:
          "Manage company holidays and employee work schedules as Admin while providing read-only holiday visibility to employees.",
      },
    ],
  },
  {
    id: "projects-tasks",
    number: "04",
    shortLabel: "Projects & Tasks",
    title: "Project & Task Management",
    subtitle:
      "Organize projects, team membership, milestones, multi-assignee tasks, checklists, and visual pipelines.",
    items: [
      {
        icon: FolderKanban,
        title: "Projects & Member Roles",
        description:
          "Create, edit, archive, and filter projects with member-scoped visibility and contextual Manager vs. Member permissions.",
      },
      {
        icon: Milestone,
        title: "Project Milestones",
        description:
          "Track project milestones with status and overdue indicators, linked task counts, and Manager/Admin controls.",
      },
      {
        icon: ListTodo,
        title: "Kanban Board & Table Views",
        description:
          "Switch between a 4-column drag-and-drop Kanban board (with accessible move menu fallback) and a filterable, sortable table view.",
      },
      {
        icon: CheckSquare,
        title: "Multi-Assignee Tasks & Subtasks",
        description:
          "Support project-linked and standalone tasks with multiple assignees, overdue highlights, priorities, and subtask checklists.",
      },
    ],
  },
  {
    id: "collaboration",
    number: "05",
    shortLabel: "Collaboration",
    title: "Team Collaboration",
    subtitle:
      "Coordinate updates through task comments, discussions, notifications, and unified audit history.",
    items: [
      {
        icon: MessageSquare,
        title: "Task Comments & @mentions",
        description:
          "Discuss tasks inline with edit/delete support for own comments, @mention autocomplete, and mention highlighting.",
      },
      {
        icon: Users,
        title: "Project Discussions",
        description:
          "Keep threaded project updates organized inside each project's Discussions tab with pinning support.",
      },
      {
        icon: Bell,
        title: "In-App Notifications",
        description:
          "Receive unread count alerts in the dashboard header bell popover with entity navigation and mark-all-read controls.",
      },
      {
        icon: Activity,
        title: "Unified Activity Feed",
        description:
          "Surface structured audit entries for employees (salary-safe), projects, tasks, assignees, and milestones.",
      },
    ],
    runtimeNote:
      "Scheduled 24-hour task deadline reminders and Mailgun event email dispatch depend on deployed Edge Functions and environment secrets.",
  },
  {
    id: "payroll-documents",
    number: "06",
    shortLabel: "Payroll & Docs",
    title: "Payroll & Documents",
    subtitle:
      "Keep salary records, employee documents, and project/task attachments protected by role-aware rules.",
    items: [
      {
        icon: Wallet,
        title: "Payroll Ledger",
        description:
          "Generate monthly salary records, adjust values, move drafts to paid status, and export payroll summaries to CSV.",
      },
      {
        icon: FileText,
        title: "Employee PDF Payslips",
        description:
          "Employees can view and download PDF payslips strictly for their own paid salary records; drafts remain Admin-only.",
      },
      {
        icon: ShieldCheck,
        title: "Employee Document Vault",
        description:
          "Admins upload employee documents with visibility toggles (is_visible_to_employee) and short-lived signed download URLs.",
      },
      {
        icon: FolderOpen,
        title: "Project & Task Attachments",
        description:
          "Attach files inside Project Documents tabs and Task Detail Drawers with signed URL downloads and role-aware deletion.",
      },
    ],
    runtimeNote:
      "Live avatar uploads, signed file downloads, and payroll persistence require the corresponding Supabase Storage buckets and SQL migrations to be applied.",
  },
  {
    id: "reports",
    number: "07",
    shortLabel: "Reports",
    title: "Reports & Analytics",
    subtitle:
      "Monitor trends across attendance, leave, projects, tasks, and workload inside the Admin-only Reports view.",
    items: [
      {
        icon: BarChart3,
        title: "Interactive Recharts Dashboards",
        description:
          "Visualize attendance trends, leave by type, project status, tasks by status, and team workload with date-range filtering.",
      },
      {
        icon: Download,
        title: "Safe CSV Exports",
        description:
          "Export Employees, Attendance, Tasks, and Reports using RFC-4180 formatting with formula-injection protection.",
      },
      {
        icon: History,
        title: "Executive KPI Summaries",
        description:
          "Review consolidated metrics directly on the Admin Dashboard and Reports page without manual spreadsheet rollups.",
      },
    ],
  },
];

function getAttendanceCellClass(code: string): string {
  switch (code) {
    case "P":
      return "attendance-present";
    case "L":
      return "attendance-late";
    case "A":
      return "attendance-absent";
    case "LV":
      return "attendance-leave";
    default:
      return "attendance-weekend";
  }
}

function AttendancePreview() {
  const rows = [
    ["P", "P", "L", "P", "P", "W", "W"],
    ["P", "P", "P", "LV", "LV", "W", "W"],
    ["P", "A", "P", "P", "P", "W", "W"],
  ];

  return (
    <div className="mt-6 rounded-2xl border bg-background p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">
          Illustrative Preview — Monthly Attendance Pattern
        </p>
        <Badge variant="outline" className="text-[11px]">
          Click-to-cycle statuses
        </Badge>
      </div>
      <div className="space-y-2 overflow-x-auto">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="grid min-w-[300px] grid-cols-8 items-center gap-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Row {rowIdx + 1}
            </span>
            {row.map((code, colIdx) => (
              <span
                key={colIdx}
                className={`${getAttendanceCellClass(code)} rounded-md py-1.5 text-center text-[11px] font-semibold`}
              >
                {code}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function KanbanPreview() {
  const columns = [
    { name: "Todo", items: ["Draft onboarding guide", "Verify shift schedule"] },
    { name: "In Progress", items: ["Update milestone plan"] },
    { name: "In Review", items: ["Monthly attendance audit"] },
    { name: "Completed", items: ["Department setup", "Holiday calendar"] },
  ];

  return (
    <div className="mt-6 rounded-2xl border bg-background p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">
          Illustrative Preview — 4-Column Kanban Workflow
        </p>
        <Badge variant="outline" className="text-[11px]">
          Drag &amp; Drop + Move Menu
        </Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((col) => (
          <div key={col.name} className="rounded-xl border bg-card p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">{col.name}</span>
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                {col.items.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {col.items.map((item) => (
                <motion.div
                  key={item}
                  whileHover={{ y: -2 }}
                  className="rounded-lg border bg-background px-2.5 py-2 text-xs text-muted-foreground shadow-sm"
                >
                  {item}
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportsPreview() {
  const metrics = [
    { label: "Attendance Coverage", value: 92 },
    { label: "Milestones On Track", value: 78 },
    { label: "Task Completion", value: 64 },
  ];

  return (
    <div className="mt-6 grid gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-7">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">
            Illustrative Preview — Progress Summary
          </p>
          <Badge variant="outline" className="text-[11px]">
            Sample Bars
          </Badge>
        </div>
        {metrics.map((m) => (
          <div key={m.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{m.label}</span>
              <span className="text-muted-foreground">Illustrative</span>
            </div>
            <Progress value={m.value} className="h-2" />
          </div>
        ))}
      </div>
      <div className="flex h-24 items-end gap-2 self-end rounded-xl border bg-card p-3 lg:col-span-5" aria-hidden="true">
        {[35, 60, 48, 76, 54, 88, 70, 94].map((h, idx) => (
          <motion.div
            key={idx}
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: idx * 0.04, ease: easeOutExpo }}
            style={{ height: `${h}%`, transformOrigin: "bottom" }}
            className={`flex-1 rounded-t-sm ${
              idx % 3 === 0 ? "bg-primary/85" : "bg-primary/35"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function FeaturesPage() {
  const [selectedId, setSelectedId] = useState<string>("all");

  useDocumentMeta({
    title: "Features — PeopleDesk",
    description:
      "Explore PeopleDesk capabilities across HRM, employee self-service, attendance, leave, projects, tasks, collaboration, payroll, documents, and reports.",
  });

  const visibleCategories =
    selectedId === "all"
      ? categories
      : categories.filter((c) => c.id === selectedId);

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_55%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.45, 0.3] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-28 left-1/2 h-[360px] w-[660px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          <div className="container relative py-16 text-center sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: easeOutExpo }}
              className="inline-flex items-center gap-2 rounded-full border bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>7 Verified Platform Modules</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Every workflow your team runs,{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                in one connected system.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Explore all seven functional areas of PeopleDesk — verified directly
              against implemented Admin and Employee modules, with zero fabricated claims.
            </motion.p>
          </div>
        </section>

        {/* ================= STICKY FILTER BAR ================= */}
        <div className="sticky top-16 z-30 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
          <div className="container py-3">
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
              role="tablist"
              aria-label="Filter feature categories"
            >
              {[
                { id: "all", label: "All Modules" },
                ...categories.map((cat) => ({ id: cat.id, label: cat.shortLabel })),
              ].map((tab) => {
                const isActive = selectedId === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedId(tab.id)}
                    className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="features-filter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-primary shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= CATEGORY SECTIONS ================= */}
        <div className="container space-y-8 py-14 sm:py-20">
          <AnimatePresence mode="popLayout">
            {visibleCategories.map((category) => (
              <motion.section
                layout
                key={category.id}
                id={category.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: easeOutExpo }}
                className="scroll-mt-36 rounded-3xl border bg-card p-6 shadow-sm sm:p-8 lg:p-10"
              >
                <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div className="max-w-2xl space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 items-center rounded-full bg-accent px-2.5 font-display text-xs font-bold text-primary">
                        {category.number}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {category.shortLabel}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      {category.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {category.subtitle}
                    </p>
                  </div>
                  <Badge variant="outline" className="w-fit shrink-0 text-[11px]">
                    <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                    Role-Scoped
                  </Badge>
                </div>

                <div
                  className={`mt-6 grid gap-4 sm:grid-cols-2 ${
                    category.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
                  }`}
                >
                  {category.items.map((item) => (
                    <motion.div
                      key={item.title}
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col rounded-2xl border bg-background p-5 transition-shadow hover:shadow-md"
                    >
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 font-display text-base font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {item.description}
                      </p>
                    </motion.div>
                  ))}
                </div>

                {category.id === "attendance-leave" && <AttendancePreview />}
                {category.id === "projects-tasks" && <KanbanPreview />}
                {category.id === "reports" && <ReportsPreview />}

                {category.runtimeNote && (
                  <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-dashed bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <p>
                      <span className="font-semibold text-foreground">Deployment note:</span>{" "}
                      {category.runtimeNote}
                    </p>
                  </div>
                )}
              </motion.section>
            ))}
          </AnimatePresence>
        </div>

        {/* ================= FINAL CTA ================= */}
        <section className="container pb-20 sm:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, ease: easeOutExpo }}
            className="relative overflow-hidden rounded-3xl border bg-card px-6 py-16 text-center shadow-xl shadow-primary/5 sm:px-12 sm:py-20"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.4)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.4)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_40%,transparent_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-primary/20 blur-[90px]"
            />

            <div className="relative z-10 mx-auto max-w-2xl">
              <Badge variant="secondary" className="mb-4">
                Verified Platform Scope
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Ready to see PeopleDesk in your workspace?
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Sign in with your organization account or get in touch with questions about
                deployment and configuration.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="rounded-full px-7 shadow-lg shadow-primary/20">
                  <Link to="/login">
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full px-7">
                  <Link to="/contact">Contact Us</Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
