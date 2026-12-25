import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Lock,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SectionHeading } from "@/components/public/SectionHeading";
import { FeatureCard } from "@/components/public/FeatureCard";
import { CTASection } from "@/components/public/CTASection";
import { FAQAccordion } from "@/components/public/FAQAccordion";
import type { FAQItem } from "@/components/public/FAQAccordion";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface CoreFeature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const valuePillars: CoreFeature[] = [
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    description:
      "Separate Admin and Employee views keep sensitive HR, payroll, and organizational controls restricted to authorized roles.",
  },
  {
    icon: FolderKanban,
    title: "HR & Projects Together",
    description:
      "Manage employees, departments, attendance, leave, projects, tasks, and milestones inside one connected workspace.",
  },
  {
    icon: UserCheck,
    title: "Employee Self-Service",
    description:
      "Give team members clear access to their own profile, attendance calendar, leave requests, assigned tasks, and paid payslips.",
  },
];

const coreFeatures: CoreFeature[] = [
  {
    icon: Users,
    title: "Employee Management",
    description:
      "Maintain employee records, departments, designations, employment status, searchable team directory, and document vaults.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance Tracking",
    description:
      "Track daily attendance across a monthly calendar grid with present, late, absent, leave, and weekend summaries plus CSV export.",
  },
  {
    icon: CalendarOff,
    title: "Leave & Holidays",
    description:
      "Support employee leave submissions, pending cancellations, Admin approval queues, leave balances, holidays, and work schedules.",
  },
  {
    icon: FolderKanban,
    title: "Project Management",
    description:
      "Organize active and archived projects with metadata, cover banners, deadlines, milestones, progress tracking, and member roles.",
  },
  {
    icon: ListTodo,
    title: "Task Management & Kanban",
    description:
      "Coordinate project and standalone tasks with multi-assignee support, subtasks, overdue indicators, Kanban board, and table views.",
  },
  {
    icon: MessageSquare,
    title: "Team Collaboration",
    description:
      "Keep context attached to work with task comments, @mentions, project discussions, in-app notifications, and activity feeds.",
  },
  {
    icon: Wallet,
    title: "Payroll & Documents",
    description:
      "Manage draft-to-paid salary records, CSV exports, employee PDF payslips, appointment/confirmation letter PDFs, and file attachments.",
  },
  {
    icon: BarChart3,
    title: "Reports & Analytics",
    description:
      "Inspect attendance trends, leave breakdowns, project status, task progress, and team workload with charts and safe CSV exports.",
  },
];

const steps = [
  {
    step: "01",
    title: "Organize Your Team Structure",
    description:
      "Configure departments, designations, work schedules, holidays, and employee records with role-based accounts.",
  },
  {
    step: "02",
    title: "Run Daily Operations & Projects",
    description:
      "Record monthly attendance, review leave requests, assign project members, and move tasks through Kanban stages.",
  },
  {
    step: "03",
    title: "Review Payroll & Executive Reports",
    description:
      "Generate salary records, publish employee payslips, attach HR documents, and monitor trends through analytics.",
  },
];

const adminBenefits = [
  "Centralized employee CRUD, department hierarchy, and document visibility controls",
  "Monthly attendance grid with sticky summary totals and one-click CSV export",
  "Leave approval workflow with notes and automatic balance tracking",
  "Global tasks, project archive controls, and manager role assignments",
  "Draft-to-paid payroll ledger, event announcements, and executive reports",
];

const employeeBenefits = [
  "Personal dashboard showing attendance summary, assigned projects, and upcoming tasks",
  "Self-service profile editor restricted to allow-listed personal and social fields",
  "Read-only monthly attendance calendar and team directory access",
  "Kanban and list views for My Tasks with subtasks and comment threads",
  "Direct access to leave submissions, company holidays, and paid PDF payslips",
];

const homeFaqItems: FAQItem[] = [
  {
    id: "what-is-peopledesk",
    question: "What is PeopleDesk?",
    answer:
      "PeopleDesk is an integrated workforce and project management web application built for managing employees, attendance, leave, projects, tasks, collaboration, payroll, documents, and analytics in one place.",
  },
  {
    id: "who-can-access-features",
    question: "How does access control work between Admins and Employees?",
    answer:
      "PeopleDesk enforces role-based access control separating Admin and Employee permissions. Admins manage organization-wide HR, payroll, reports, and settings, while Employees access self-service tools, assigned projects, and their own tasks and paid payslips.",
  },
  {
    id: "self-signup",
    question: "Can visitors create an account directly from the website?",
    answer:
      "No. Public self-registration is not enabled. Accounts are provisioned and managed by an organization's administrator.",
  },
  {
    id: "project-task-tracking",
    question: "Does PeopleDesk support both HR workflows and project tracking?",
    answer:
      "Yes. Alongside employee records, attendance, leave, and payroll, teams can organize projects, milestones, subtasks, multi-assignee tasks, Kanban boards, comments with @mentions, and activity logs.",
  },
];

function DashboardPreviewMock() {
  const kpis = [
    { label: "Team Roster", value: "Directory", tone: "text-foreground" },
    { label: "Attendance", value: "Monthly Grid", tone: "text-success" },
    { label: "Projects", value: "Milestones", tone: "text-primary" },
    { label: "Tasks", value: "Kanban & List", tone: "text-info" },
  ];

  const sampleTasks = [
    { title: "Onboarding checklist", stage: "Completed", progress: 100 },
    { title: "Q2 project milestone", stage: "In Progress", progress: 65 },
    { title: "Monthly attendance review", stage: "In Review", progress: 85 },
  ];

  return (
    <div
      className="mx-auto mt-12 max-w-5xl overflow-hidden rounded-xl border bg-card shadow-sm"
      aria-label="Illustrative PeopleDesk dashboard interface preview"
    >
      <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning/70" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-success/70" aria-hidden="true" />
          <span className="ml-2 text-xs font-medium text-muted-foreground">
            PeopleDesk Workspace Preview (Illustrative UI)
          </span>
        </div>
        <Badge variant="outline" className="text-[11px]">
          <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
          Role-Protected
        </Badge>
      </div>

      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-12">
        <div className="hidden space-y-2 rounded-lg border bg-background p-3 lg:col-span-3 lg:block">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          {[
            "Dashboard",
            "Employees",
            "Departments",
            "Projects",
            "Tasks",
            "Attendance",
            "Leave Requests",
            "Payroll",
            "Reports",
          ].map((item, idx) => (
            <div
              key={item}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                idx === 0
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {item}
            </div>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-9">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border bg-background p-3.5 text-left"
              >
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className={`mt-1 font-display text-sm font-semibold ${kpi.tone}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border bg-background p-4 text-left">
              <p className="text-xs font-semibold text-foreground">
                Project &amp; Task Progress
              </p>
              <div className="mt-3 space-y-3">
                {sampleTasks.map((task) => (
                  <div key={task.title} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{task.title}</span>
                      <span className="text-muted-foreground">{task.stage}</span>
                    </div>
                    <Progress value={task.progress} className="h-1.5" />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-background p-4 text-left">
              <p className="text-xs font-semibold text-foreground">
                Attendance Status Key
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Monthly calendar cells cycle through tracked attendance statuses with
                automatic row summaries.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="attendance-present rounded-md px-2.5 py-1 text-xs font-medium">
                  Present (P)
                </span>
                <span className="attendance-late rounded-md px-2.5 py-1 text-xs font-medium">
                  Late (L)
                </span>
                <span className="attendance-absent rounded-md px-2.5 py-1 text-xs font-medium">
                  Absent (A)
                </span>
                <span className="attendance-leave rounded-md px-2.5 py-1 text-xs font-medium">
                  Leave (LV)
                </span>
                <span className="attendance-weekend rounded-md px-2.5 py-1 text-xs font-medium">
                  Weekend (W)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  useDocumentMeta({
    title: "PeopleDesk — Workforce & Project Management",
    description:
      "Manage employees, attendance, leave, projects, tasks, team collaboration, payroll records, and analytics from one role-protected workspace.",
  });

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="border-b bg-card/60">
        <div className="container py-16 text-center sm:py-24">
          <Badge variant="secondary" className="mb-5 font-medium">
            Workforce &amp; Project Management Platform
          </Badge>
          <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Manage people, attendance, and projects from one unified workspace.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            PeopleDesk brings HR operations, employee self-service, leave tracking,
            Kanban task management, team collaboration, payroll records, and analytics
            together with role-based access control.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/login">
                Sign In to Workspace
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/features">Explore Features</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Evaluating PeopleDesk for your team?{" "}
            <Link to="/contact" className="font-medium text-primary hover:underline">
              Contact us
            </Link>
          </p>

          <DashboardPreviewMock />
        </div>
      </section>

      {/* Value Proposition Section */}
      <section className="container py-16 sm:py-20">
        <SectionHeading
          eyebrow="Built for Clarity"
          title="One connected system for HR teams and project contributors"
          subtitle="Keep operational records organized, workflows transparent, and sensitive employee data scoped to the right roles."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {valuePillars.map((pillar) => (
            <FeatureCard
              key={pillar.title}
              icon={pillar.icon}
              title={pillar.title}
              description={pillar.description}
            />
          ))}
        </div>
      </section>

      {/* Core Features Overview */}
      <section className="border-y bg-card/40 py-16 sm:py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Core Modules"
            title="Everything supported inside PeopleDesk"
            subtitle="Every capability below maps directly to modules available in the platform."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {coreFeatures.map((feature) => (
              <FeatureCard
                key={feature.title}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link to="/features">
                View Detailed Features
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container py-16 sm:py-20">
        <SectionHeading
          eyebrow="How It Works"
          title="A structured workflow from onboarding to reporting"
          subtitle="Follow a straightforward operational flow designed around real Admin and Employee responsibilities."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((item) => (
            <Card key={item.step} className="h-full">
              <CardHeader className="space-y-2 pb-2">
                <span className="font-display text-sm font-bold text-primary">
                  Step {item.step}
                </span>
                <CardTitle className="font-display text-xl">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="border-y bg-card/40 py-16 sm:py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Benefits by Role"
            title="Focused tools for both administrators and employees"
            subtitle="Each role sees only the modules, actions, and records relevant to its responsibilities."
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <Badge variant="default" className="mb-2 w-fit">
                  Admin Workspace
                </Badge>
                <CardTitle className="font-display text-xl">
                  For HR &amp; Operations Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {adminBenefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Badge variant="secondary" className="mb-2 w-fit">
                  Employee Portal
                </Badge>
                <CardTitle className="font-display text-xl">
                  For Team Members
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {employeeBenefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Platform Overview / Module Views Preview */}
      <section className="container py-16 sm:py-20">
        <SectionHeading
          eyebrow="Platform Overview"
          title="Visual workflows built for daily execution"
          subtitle="Switch effortlessly between structured Kanban boards, filterable tables, monthly grids, and analytics views."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">
                Kanban Task Pipeline
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {["Todo", "In Progress", "In Review", "Completed"].map((col, i) => (
                <div key={col} className="rounded-lg border bg-background p-3">
                  <p className="text-xs font-semibold text-foreground">{col}</p>
                  <div className="mt-2.5 space-y-2">
                    <div className="h-8 rounded-md border bg-card" />
                    {i < 2 && <div className="h-8 rounded-md border bg-card" />}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">
                Collaboration &amp; Audit Context
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  title: "Task Comments & @mentions",
                  detail: "Discuss tasks in context and notify tagged teammates.",
                },
                {
                  title: "Project Discussions",
                  detail: "Keep threaded updates pinned inside each project workspace.",
                },
                {
                  title: "Unified Activity Feed",
                  detail: "Track project, task, milestone, and HR changes automatically.",
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="rounded-lg border bg-background p-3.5"
                >
                  <p className="text-sm font-medium text-foreground">{row.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{row.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ Preview Section */}
      <section className="border-t bg-card/40 py-16 sm:py-20">
        <div className="container max-w-3xl">
          <SectionHeading
            eyebrow="FAQ"
            title="Common questions about PeopleDesk"
            subtitle="Quick answers based on the current platform implementation."
          />
          <div className="mt-10">
            <FAQAccordion items={homeFaqItems} />
          </div>
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link to="/faq">
                Browse All FAQs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <CTASection />
    </div>
  );
}
