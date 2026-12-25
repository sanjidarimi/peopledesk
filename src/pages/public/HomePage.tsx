import type { FAQItem } from "@/components/public/FAQAccordion";
import { FAQAccordion } from "@/components/public/FAQAccordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  Download,
  FileText,
  FolderKanban,
  Layers,
  ListTodo,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";

type RoleMode = "admin" | "employee";

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const tickerModules = [
  "Employee Directory",
  "Departments & Designations",
  "Monthly Attendance Grid",
  "Leave Approvals & Balances",
  "Holidays & Work Schedules",
  "Project Milestones",
  "tasks & Table Views",
  "Subtasks & Checklists",
  "Task Comments & @mentions",
  "Project Discussions",
  "In-App Notifications",
  "Payroll & PDF Payslips",
  "Document Vault",
  "Offer & Confirmation PDFs",
  "Recharts Analytics",
  "Safe CSV Export",
];

const steps = [
  {
    step: "01",
    title: "Structure Your Organization",
    description:
      "Set up departments, designations, work schedules, holidays, and employee records with clear Admin and Employee role scopes.",
    icon: Layers,
  },
  {
    step: "02",
    title: "Run Daily Ops & Projects",
    description:
      "Track attendance on a monthly grid, review leave requests, organize projects with milestones, and move tasks across tasks boards.",
    icon: FolderKanban,
  },
  {
    step: "03",
    title: "Payroll, Docs & Analytics",
    description:
      "Manage draft-to-paid salary records, share signed HR documents, export safe CSVs, and review trends inside Reports.",
    icon: BarChart3,
  },
];

const roleContent: Record<
  RoleMode,
  {
    badge: string;
    title: string;
    subtitle: string;
    items: string[];
    scopeLabel: string;
    modules: string[];
  }
> = {
  admin: {
    badge: "Full Organization Scope",
    title: "Built for HR & Operations Leads",
    subtitle:
      "Manage people, approvals, projects, payroll ledgers, and executive analytics from a centralized control center.",
    scopeLabel: "role: admin",
    modules: [
      "Employees",
      "Departments",
      "Attendance",
      "Payroll",
      "Reports",
      "Events",
    ],
    items: [
      "Centralized employee CRUD, department hierarchy, and document visibility toggles",
      "Monthly attendance grid with sticky summary totals and one-click CSV export",
      "Leave approval queue with review notes and balance synchronization",
      "Global task visibility, project archive controls, and manager role assignments",
      "Draft-to-paid payroll ledger, event announcements, and Recharts analytics",
    ],
  },
  employee: {
    badge: "Scoped Self-Service",
    title: "Built for Focused Team Members",
    subtitle:
      "Give employees a calm, clutter-free portal showing only their own records, schedules, assigned projects, and tasks.",
    scopeLabel: "role: employee",
    modules: [
      "My Profile",
      "My Attendance",
      "My Tasks",
      "Leave",
      "Holidays",
      "My Payslips",
    ],
    items: [
      "Personal dashboard with attendance stats, assigned projects, and upcoming tasks",
      "Self-service profile editor limited to allow-listed personal and social fields",
      "Read-only monthly attendance calendar and non-private team directory",
      "tasks and list views for My Tasks with subtasks, comments, and @mentions",
      "Direct access to leave requests, company holidays, and paid PDF payslips",
    ],
  },
};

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
      "Yes. Alongside employee records, attendance, leave, and payroll, teams can organize projects, milestones, subtasks, multi-assignee tasks, tasks boards, comments with @mentions, and activity logs.",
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

function HeroFloatingCards() {
  return (
    <div
      className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2 lg:hidden"
      aria-label="Illustrative PeopleDesk UI preview cards"
    >
      <motion.div
        whileHover={{ rotate: 0, y: -4 }}
        className="rounded-2xl border bg-card/95 p-4 text-left shadow-lg backdrop-blur sm:-rotate-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <ListTodo className="h-4 w-4" aria-hidden="true" />
          </span>
          <Badge variant="secondary" className="text-[10px]">
            In Progress
          </Badge>
        </div>
        <p className="mt-3 font-display text-sm font-semibold text-foreground">
          Q2 Milestone Plan
        </p>
        <Progress value={68} className="mt-2.5 h-1.5" />
      </motion.div>

      <motion.div
        whileHover={{ rotate: 0, y: -4 }}
        className="rounded-2xl border bg-card/95 p-4 text-left shadow-lg backdrop-blur sm:rotate-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <Badge variant="outline" className="text-[10px]">
            Monthly Grid
          </Badge>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {["P", "P", "L", "LV", "W"].map((code, idx) => (
            <span
              key={`${code}-${idx}`}
              className={`${getAttendanceCellClass(code)} rounded py-1 text-center text-[10px] font-semibold`}
            >
              {code}
            </span>
          ))}
        </div>
      </motion.div>

      <motion.div
        whileHover={{ rotate: 0, y: -4 }}
        className="rounded-2xl border bg-card/95 p-4 text-left shadow-lg backdrop-blur sm:rotate-1"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Bell className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
          <span>New @mention in task thread</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Keep comments, discussions, and notifications attached to work.
        </p>
      </motion.div>

      <motion.div
        whileHover={{ rotate: 0, y: -4 }}
        className="rounded-2xl border bg-card/95 p-4 text-left shadow-lg backdrop-blur sm:-rotate-1"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            Role-Protected
          </span>
          <Badge variant="outline" className="text-[10px]">
            RBAC
          </Badge>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Separate Admin &amp; Employee scopes across records, payroll, and
          docs.
        </p>
      </motion.div>
    </div>
  );
}

function FloatingOrbitCards() {
  const orbitRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: orbitRef,
    offset: ["start start", "end start"],
  });

  const leftDrift = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const rightDrift = useTransform(scrollYProgress, [0, 1], [0, 34]);

  return (
    <div
      ref={orbitRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 mx-auto hidden max-w-[1440px] lg:block"
    >
      {/* Top-Left: Team Directory & RBAC */}
      <motion.div
        style={{ y: leftDrift }}
        initial={{ opacity: 0, x: -32, y: -12, rotate: -7 }}
        animate={{ opacity: 1, x: 0, y: [0, -7, 0], rotate: -6 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.15 },
          x: { duration: 0.65, delay: 0.15, ease: easeOutExpo },
          y: { duration: 5.2, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 0.65, delay: 0.15, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04, y: -6 }}
        className="pointer-events-auto absolute left-6 top-14 w-56 rounded-2xl border bg-card/95 p-4 text-left shadow-xl shadow-primary/10 backdrop-blur xl:left-12 xl:w-60"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Users className="h-4 w-4" />
          </span>
          <Badge variant="outline" className="text-[10px]">
            <Lock className="mr-1 h-2.5 w-2.5" />
            Non-Private
          </Badge>
        </div>
        <p className="mt-3 font-display text-xs font-semibold text-foreground">
          Team Directory
        </p>
        <div className="mt-2.5 flex items-center gap-1.5">
          {["AR", "MK", "SN", "JD"].map((initials, idx) => (
            <span
              key={initials}
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-card text-[10px] font-semibold ${
                idx % 2 === 0
                  ? "bg-primary/15 text-primary"
                  : "bg-accent text-accent-foreground"
              }`}
            >
              {initials}
            </span>
          ))}
        </div>
      </motion.div>

      {/* Mid-Left: Monthly Attendance Matrix */}
      <motion.div
        style={{ y: leftDrift }}
        initial={{ opacity: 0, x: -40, rotate: 4 }}
        animate={{ opacity: 1, x: 0, y: [0, 8, 0], rotate: 3 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.28 },
          x: { duration: 0.65, delay: 0.28, ease: easeOutExpo },
          y: { duration: 5.8, repeat: Infinity, ease: "easeInOut", delay: 0.5 },
          rotate: { duration: 0.65, delay: 0.28, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04, y: -4 }}
        className="pointer-events-auto absolute left-3 top-[46%] w-52 -translate-y-1/2 rounded-2xl border bg-card/95 p-3.5 text-left shadow-xl shadow-primary/10 backdrop-blur xl:left-8 xl:w-60"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-foreground">
            Attendance Grid
          </span>
          <CalendarCheck className="h-3.5 w-3.5 text-success" />
        </div>
        <div className="mt-2.5 grid grid-cols-5 gap-1">
          {["P", "P", "L", "P", "W", "P", "LV", "P", "A", "W"].map(
            (code, idx) => (
              <span
                key={`${code}-${idx}`}
                className={`${getAttendanceCellClass(code)} rounded py-1 text-center text-[10px] font-semibold`}
              >
                {code}
              </span>
            ),
          )}
        </div>
      </motion.div>

      {/* Bottom-Left: Leave Approval Chip */}
      <motion.div
        style={{ y: leftDrift }}
        initial={{ opacity: 0, x: -24, y: 18, rotate: -4 }}
        animate={{ opacity: 1, x: 0, y: [0, -6, 0], rotate: -3 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.4 },
          x: { duration: 0.65, delay: 0.4, ease: easeOutExpo },
          y: { duration: 4.9, repeat: Infinity, ease: "easeInOut", delay: 0.9 },
          rotate: { duration: 0.65, delay: 0.4, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        className="pointer-events-auto absolute bottom-14 left-10 w-56 rounded-2xl border bg-card/95 p-3.5 text-left shadow-xl shadow-primary/10 backdrop-blur xl:left-20"
      >
        <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
          <CalendarOff className="h-3.5 w-3.5 text-primary" />
          <span>Leave Workflow</span>
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px]">
            Pending
          </Badge>
          <ArrowRight className="h-3 w-3 text-muted-foreground" />
          <Badge className="bg-success text-[10px] text-success-foreground hover:bg-success/90">
            Approved
          </Badge>
        </div>
      </motion.div>

      {/* Top-Right: Kanban Task Progress */}
      <motion.div
        style={{ y: rightDrift }}
        initial={{ opacity: 0, x: 32, y: -12, rotate: 7 }}
        animate={{ opacity: 1, x: 0, y: [0, -8, 0], rotate: 5 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.2 },
          x: { duration: 0.65, delay: 0.2, ease: easeOutExpo },
          y: { duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 },
          rotate: { duration: 0.65, delay: 0.2, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04, y: -6 }}
        className="pointer-events-auto absolute right-6 top-16 w-56 rounded-2xl border bg-card/95 p-4 text-left shadow-xl shadow-primary/10 backdrop-blur xl:right-12 xl:w-64"
      >
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary" className="text-[10px]">
            In Progress
          </Badge>
          <span className="h-2 w-2 rounded-full bg-primary" />
        </div>
        <p className="mt-3 font-display text-xs font-semibold text-foreground">
          Project Milestone Plan
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Kanban · Subtasks · Due Tracking
        </p>
        <Progress value={68} className="mt-3 h-1.5" />
      </motion.div>

      {/* Mid-Right: Collaboration @mention & Bell */}
      <motion.div
        style={{ y: rightDrift }}
        initial={{ opacity: 0, x: 40, rotate: -4 }}
        animate={{ opacity: 1, x: 0, y: [0, 7, 0], rotate: -3 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.32 },
          x: { duration: 0.65, delay: 0.32, ease: easeOutExpo },
          y: { duration: 5.1, repeat: Infinity, ease: "easeInOut", delay: 0.7 },
          rotate: { duration: 0.65, delay: 0.32, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        className="pointer-events-auto absolute right-4 top-[47%] w-56 -translate-y-1/2 rounded-2xl border bg-card/95 p-3.5 text-left shadow-xl shadow-primary/10 backdrop-blur xl:right-10 xl:w-60"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
            <Bell className="h-3.5 w-3.5 text-warning" />
            Notifications
          </span>
          <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            @mention
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border bg-background px-2.5 py-2 text-[11px] text-muted-foreground">
          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">Comment added to task</span>
        </div>
      </motion.div>

      {/* Bottom-Right: Payslip & Analytics */}
      <motion.div
        style={{ y: rightDrift }}
        initial={{ opacity: 0, x: 24, y: 18, rotate: 4 }}
        animate={{ opacity: 1, x: 0, y: [0, -6, 0], rotate: 3 }}
        transition={{
          opacity: { duration: 0.55, delay: 0.44 },
          x: { duration: 0.65, delay: 0.44, ease: easeOutExpo },
          y: { duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 1.1 },
          rotate: { duration: 0.65, delay: 0.44, ease: easeOutExpo },
        }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        className="pointer-events-auto absolute bottom-14 right-10 w-56 rounded-2xl border bg-card/95 p-3.5 text-left shadow-xl shadow-primary/10 backdrop-blur xl:right-20"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
            <FileText className="h-3.5 w-3.5 text-primary" />
            Payslip &amp; CSV
          </span>
          <Download className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <div className="mt-3 flex h-7 items-end gap-1.5">
          {[42, 65, 52, 84, 70, 95].map((h, idx) => (
            <span
              key={idx}
              style={{ height: `${h}%` }}
              className={`flex-1 rounded-t-sm ${
                idx % 2 === 0 ? "bg-primary/75" : "bg-primary/30"
              }`}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export default function HomePage() {
  const [roleMode, setRoleMode] = useState<RoleMode>("admin");

  useDocumentMeta({
    title: "PeopleDesk — Workforce & Project Management",
    description:
      "Manage employees, attendance, leave, projects, tasks, team collaboration, payroll records, and analytics from one role-protected workspace.",
  });

  const activeRole = roleContent[roleMode];

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          {/* Subtle architectural grid background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_55%,transparent_100%)]"
          />
          {/* Ambient radial glow orbs */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.5, 0.35] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          <div className="container relative py-20 text-center sm:py-28 lg:py-36">
            <FloatingOrbitCards />

            <div className="relative z-10 mx-auto max-w-2xl xl:max-w-3xl">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: easeOutExpo }}
                className="inline-flex items-center gap-2 rounded-full border bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
              >
                <Sparkles
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                <span>Unified HR Operations &amp; Project Management</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
                className="mx-auto mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              >
                Where{" "}
                <span className="bg-primary animate-pulse bg-clip-text text-transparent">
                  people operations
                </span>{" "}
                and project delivery move in sync.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
                className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              >
                PeopleDesk brings employee records, attendance grids, leave
                workflows, tasks boards, team collaboration, payroll ledgers,
                and analytics into a single role-protected workspace.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: easeOutExpo }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-7 shadow-lg shadow-primary/20"
                >
                  <Link to="/login">
                    Sign In to Workspace
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full px-7"
                >
                  <Link to="/features">Explore Features</Link>
                </Button>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.34 }}
                className="mt-4 text-xs text-muted-foreground"
              >
                Evaluating PeopleDesk for your organization?{" "}
                <Link
                  to="/contact"
                  className="font-medium text-primary hover:underline"
                >
                  Get in touch
                </Link>
              </motion.p>
            </div>

            <HeroFloatingCards />
          </div>
        </section>

        {/* ================= MODULE MARQUEE ================= */}
        <section
          className="relative overflow-hidden border-b bg-card/40 py-5"
          aria-label="Supported PeopleDesk modules"
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-background to-transparent" />
          <motion.div
            className="flex w-max items-center gap-8"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
          >
            {[...tickerModules, ...tickerModules].map((label, idx) => (
              <span
                key={`${label}-${idx}`}
                className="flex items-center gap-2 whitespace-nowrap text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-primary/60"
                  aria-hidden="true"
                />
                {label}
              </span>
            ))}
          </motion.div>
        </section>

        {/* ================= BENTO GRID CAPABILITIES ================= */}
        <section className="container py-20 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: easeOutExpo }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Core Capabilities
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything your team runs on, thoughtfully connected.
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Every module below maps directly to real features implemented
              across PeopleDesk&apos;s Admin and Employee portals.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-5 lg:grid-cols-12">
            {/* Bento 1: Projects & tasks (7 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="group relative overflow-hidden rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <ListTodo className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold text-foreground">
                    Projects, Milestones &amp; tasks Tasks
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                    Organize active and archived projects with member roles,
                    milestones, subtask checklists, overdue alerts,
                    multi-assignee tasks, drag-and-drop tasks boards, and
                    sortable tables.
                  </p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {["Todo", "In Progress", "In Review", "Completed"].map(
                  (col, idx) => (
                    <div
                      key={col}
                      className="rounded-xl border bg-background p-2.5 transition-transform duration-300 group-hover:-translate-y-0.5"
                    >
                      <p className="text-[11px] font-semibold text-foreground">
                        {col}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        <div className="h-7 rounded-md border bg-card" />
                        {idx < 2 && (
                          <div className="h-7 rounded-md border bg-card/70" />
                        )}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </motion.div>

            {/* Bento 2: Attendance (5 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.06, ease: easeOutExpo }}
              className="group relative overflow-hidden rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-5"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold text-foreground">
                Monthly Attendance Grid
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Track present, late, absent, leave, and weekend statuses with
                sticky monthly summaries and one-click CSV export.
              </p>
              <div className="mt-5 grid grid-cols-7 gap-1.5">
                {[
                  "P",
                  "P",
                  "L",
                  "P",
                  "P",
                  "W",
                  "W",
                  "P",
                  "A",
                  "P",
                  "LV",
                  "P",
                  "W",
                  "W",
                ].map((code, idx) => (
                  <span
                    key={`${code}-${idx}`}
                    className={`${getAttendanceCellClass(code)} rounded-md py-1.5 text-center text-[11px] font-semibold transition-transform duration-200 group-hover:scale-[1.03]`}
                  >
                    {code}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Bento 3: Employee Directory & RBAC (4 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.1, ease: easeOutExpo }}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-4"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                Employees &amp; Safe Directory
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Manage records, departments, and designations while keeping
                salary and private contact fields excluded from the team
                directory.
              </p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-[11px]">
                  <ShieldCheck className="mr-1 h-3 w-3 text-success" />
                  RBAC
                </Badge>
                <Badge variant="outline" className="text-[11px]">
                  Departments
                </Badge>
                <Badge variant="outline" className="text-[11px]">
                  Directory View
                </Badge>
              </div>
            </motion.div>

            {/* Bento 4: Leave & Holidays (4 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.14, ease: easeOutExpo }}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-4"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <CalendarOff className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                Leave, Holidays &amp; Shifts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Submit leave requests with auto-calculated days, cancel pending
                items, approve with notes, and manage balances and work
                schedules.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs">
                <Badge variant="secondary">Pending</Badge>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                <Badge className="bg-success text-success-foreground hover:bg-success/90">
                  Approved
                </Badge>
              </div>
            </motion.div>

            {/* Bento 5: Team Collaboration (4 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.18, ease: easeOutExpo }}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-4"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                Comments, @mentions &amp; Alerts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Keep conversations tied to tasks and projects with threaded
                discussions, in-app bell notifications, and unified activity
                feeds.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 font-medium text-primary">
                  @mention
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1">
                  <Bell className="h-3 w-3 text-warning" />
                  In-app bell
                </span>
              </div>
            </motion.div>

            {/* Bento 6: Payroll & Documents (6 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.2, ease: easeOutExpo }}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <Wallet className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="pt-2 font-display text-xl font-semibold text-foreground">
                    Payroll, Payslips &amp; Document Vault
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                    Draft-to-paid salary records, employee PDF payslips,
                    appointment and confirmation letter PDFs, and private file
                    vaults served through short-lived signed URLs.
                  </p>
                </div>
                <Badge variant="outline" className="w-fit shrink-0 text-[11px]">
                  <Lock className="mr-1 h-3 w-3" />
                  Signed URLs
                </Badge>
              </div>
            </motion.div>

            {/* Bento 7: Reports & Analytics (6 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.24, ease: easeOutExpo }}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg lg:col-span-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <BarChart3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold text-foreground">
                    Executive Reports &amp; CSV Exports
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Explore attendance trends, leave breakdowns, project status,
                    and team workload with Recharts visualizations and
                    formula-safe CSV exports.
                  </p>
                </div>
              </div>
              <div
                className="mt-5 flex h-12 items-end gap-2"
                aria-hidden="true"
              >
                {[38, 62, 48, 78, 56, 88, 72, 95].map((height, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.55,
                      delay: idx * 0.05,
                      ease: easeOutExpo,
                    }}
                    style={{ height: `${height}%`, transformOrigin: "bottom" }}
                    className={`flex-1 rounded-t-md ${
                      idx % 3 === 0 ? "bg-primary/80" : "bg-primary/35"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </div>

          <div className="mt-10 text-center">
            <Button asChild variant="outline" className="rounded-full px-6">
              <Link to="/features">
                Explore All Seven Feature Categories
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>

        {/* ================= INTERACTIVE ROLE SWITCHER ================= */}
        <section className="border-y bg-card/40 py-20 sm:py-24">
          <div className="container max-w-5xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Designed Around Roles
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                One workspace, two distinct experiences.
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Switch between views to see how PeopleDesk tailors tools and
                data access for Admins and Employees.
              </p>

              <div
                className="mx-auto mt-8 inline-flex rounded-full border bg-background p-1.5 shadow-sm"
                role="tablist"
                aria-label="Workspace role comparison"
              >
                {(
                  [
                    {
                      id: "admin",
                      label: "Admin Workspace",
                      icon: ShieldCheck,
                    },
                    {
                      id: "employee",
                      label: "Employee Portal",
                      icon: UserCheck,
                    },
                  ] as const
                ).map((tab) => {
                  const isActive = roleMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setRoleMode(tab.id)}
                      className={`relative inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${
                        isActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="role-switcher-pill"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-full bg-primary shadow-sm"
                        />
                      )}
                      <tab.icon
                        className="relative z-10 h-4 w-4"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={roleMode}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: easeOutExpo }}
                  className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm sm:p-8 lg:grid-cols-12"
                >
                  <div className="space-y-4 lg:col-span-5">
                    <Badge variant="secondary">{activeRole.badge}</Badge>
                    <h3 className="font-display text-2xl font-bold text-foreground">
                      {activeRole.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {activeRole.subtitle}
                    </p>
                    <div className="rounded-xl border bg-background p-4">
                      <p className="font-mono text-[11px] font-medium text-primary">
                        {activeRole.scopeLabel}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {activeRole.modules.map((mod) => (
                          <Badge
                            key={mod}
                            variant="outline"
                            className="text-xs"
                          >
                            {mod}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center lg:col-span-7">
                    <ul className="w-full space-y-3.5">
                      {activeRole.items.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-3 rounded-xl border bg-background/70 p-3.5 text-sm text-foreground"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-success"
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ================= HOW IT WORKS ================= */}
        <section className="container py-20 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              From team setup to executive insight
            </h2>
          </div>

          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            {/* Connector line on desktop */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: easeOutExpo }}
              className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-px origin-left bg-gradient-to-r from-primary/20 via-primary to-primary/20 md:block"
            />

            {steps.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.48,
                  delay: idx * 0.1,
                  ease: easeOutExpo,
                }}
                whileHover={{ y: -4 }}
                className="relative rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/20">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-2xl font-bold text-muted-foreground/40">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ================= FAQ ================= */}
        <section className="border-t bg-card/40 py-20 sm:py-24">
          <div className="container grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                FAQ
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Quick answers before you dive in.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Every answer reflects the current PeopleDesk implementation and
                role model.
              </p>
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/faq">
                  Browse All FAQs
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="lg:col-span-8">
              <FAQAccordion items={homeFaqItems} />
            </div>
          </div>
        </section>

        {/* ================= FINAL CTA ================= */}
        <section className="container py-20 sm:py-24">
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
                Start With Your Workspace
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Bring HR operations and project delivery under one roof.
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Sign in with your organization account or reach out with
                questions about deployment and configuration.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-7 shadow-lg shadow-primary/20"
                >
                  <Link to="/login">
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full px-7"
                >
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
