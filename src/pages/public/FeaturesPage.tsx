import type { LucideIcon } from "lucide-react";
import {
  Activity,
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
  ListTodo,
  MessageSquare,
  Milestone,
  ShieldCheck,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/public/PageHeader";
import { SectionHeading } from "@/components/public/SectionHeading";
import { FeatureCard } from "@/components/public/FeatureCard";
import { CTASection } from "@/components/public/CTASection";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface FeatureItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

interface FeatureCategory {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: FeatureItem[];
  runtimeNote?: string;
}

const categories: FeatureCategory[] = [
  {
    id: "hrm",
    eyebrow: "01 · Human Resource Management",
    title: "Structured employee and organizational records",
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
    eyebrow: "02 · Employee Self-Service",
    title: "Focused portal tools for every team member",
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
    eyebrow: "03 · Attendance & Leave",
    title: "Daily tracking paired with structured leave workflows",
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
    eyebrow: "04 · Project & Task Management",
    title: "Deliver work with clear ownership and progress",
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
    eyebrow: "05 · Team Collaboration",
    title: "Context-rich communication tied directly to work",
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
    eyebrow: "06 · Payroll & Documents",
    title: "Controlled compensation records and file storage",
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
          "Admins upload employee documents with visibility toggles (`is_visible_to_employee`) and short-lived signed download URLs.",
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
    eyebrow: "07 · Reports & Analytics",
    title: "Operational visibility with safe exports",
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

function StaticKanbanPreview() {
  const columns = [
    { name: "Todo", count: 2, items: ["Draft onboarding guide", "Verify shift schedule"] },
    { name: "In Progress", count: 1, items: ["Update milestone plan"] },
    { name: "In Review", count: 1, items: ["Monthly attendance audit"] },
    { name: "Completed", count: 2, items: ["Department setup", "Holiday calendar"] },
  ];

  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="font-display text-base">
          Static Preview — Project Kanban Workflow
        </CardTitle>
        <Badge variant="outline" className="text-xs">
          Illustrative UI
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((col) => (
          <div key={col.name} className="rounded-lg border bg-background p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">{col.name}</span>
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {col.count}
              </Badge>
            </div>
            <div className="space-y-2">
              {col.items.map((item) => (
                <div
                  key={item}
                  className="rounded-md border bg-card px-2.5 py-2 text-xs text-muted-foreground"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function StaticReportsPreview() {
  const metrics = [
    { label: "Attendance Coverage", value: 92 },
    { label: "Project Milestones On Track", value: 78 },
    { label: "Task Completion Progress", value: 64 },
  ];

  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="font-display text-base">
          Static Preview — Analytics &amp; Progress Summary
        </CardTitle>
        <Badge variant="outline" className="text-xs">
          Illustrative UI
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-5 md:grid-cols-3">
        {metrics.map((metric) => (
          <div key={metric.label} className="space-y-2 rounded-lg border bg-background p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{metric.label}</span>
              <span className="text-muted-foreground">Sample</span>
            </div>
            <Progress value={metric.value} className="h-2" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function FeaturesPage() {
  useDocumentMeta({
    title: "Features — PeopleDesk",
    description:
      "Explore PeopleDesk capabilities across HRM, employee self-service, attendance, leave, projects, tasks, collaboration, payroll, documents, and reports.",
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Features Overview"
        title="Capabilities built into PeopleDesk today."
        description="Explore all seven functional areas of the platform — verified directly against the implemented Admin and Employee modules."
      >
        <nav
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Feature categories"
        >
          {categories.map((cat) => (
            <a
              key={cat.id}
              href={`#${cat.id}`}
              className="rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {cat.eyebrow.replace(/^\d+\s*·\s*/, "")}
            </a>
          ))}
        </nav>
      </PageHeader>

      {categories.map((category, index) => (
        <section
          key={category.id}
          id={category.id}
          className={`scroll-mt-20 py-16 sm:py-20 ${
            index % 2 === 1 ? "border-y bg-card/40" : ""
          }`}
        >
          <div className="container">
            <SectionHeading
              eyebrow={category.eyebrow}
              title={category.title}
              subtitle={category.subtitle}
              align="left"
            />
            <div
              className={`mt-10 grid gap-6 sm:grid-cols-2 ${
                category.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
              }`}
            >
              {category.items.map((item) => (
                <FeatureCard
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  description={item.description}
                />
              ))}
            </div>

            {category.id === "projects-tasks" && <StaticKanbanPreview />}
            {category.id === "reports" && <StaticReportsPreview />}

            {category.runtimeNote && (
              <p className="mt-6 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Deployment note:</span>{" "}
                {category.runtimeNote}
              </p>
            )}
          </div>
        </section>
      ))}

      <CTASection
        title="Ready to see PeopleDesk in your workspace?"
        description="Sign in with your organization account or get in touch with questions about deployment and setup."
        primaryLabel="Sign In"
        primaryTo="/login"
        secondaryLabel="Contact Us"
        secondaryTo="/contact"
      />
    </div>
  );
}
