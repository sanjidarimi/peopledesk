import { useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Eye,
  FolderKanban,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface ValueItem {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

interface ProblemItem {
  id: string;
  icon: LucideIcon;
  title: string;
  before: string;
  after: string;
  modules: string[];
}

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const heroPillars = [
  { icon: ShieldCheck, label: "Role-Based" },
  { icon: Layers, label: "Connected" },
  { icon: Eye, label: "Transparent" },
  { icon: Compass, label: "Self-Service" },
];

const coreValues: ValueItem[] = [
  {
    number: "01",
    icon: ShieldCheck,
    title: "Access Control First",
    description:
      "Sensitive employee, payroll, and organizational records belong strictly to authorized roles, reinforced by role-based views and row-level security.",
  },
  {
    number: "02",
    icon: Layers,
    title: "Connected Simplicity",
    description:
      "HR operations and project execution belong together so teams spend less time switching between disconnected spreadsheets and trackers.",
  },
  {
    number: "03",
    icon: Eye,
    title: "Operational Transparency",
    description:
      "Clear attendance calendars, leave approval notes, task progress, milestones, and activity feeds keep everyone aligned on what matters.",
  },
  {
    number: "04",
    icon: Compass,
    title: "Practical Self-Service",
    description:
      "Employees should be able to view their schedules, update allowed profile fields, submit leave requests, and access paid payslips without friction.",
  },
];

const problemsAddressed: ProblemItem[] = [
  {
    id: "records",
    icon: Users,
    title: "Fragmented Employee Records",
    before:
      "Employee profiles, department lists, designations, and HR letters scattered across local folders, emails, and disconnected spreadsheets.",
    after:
      "One structured employee registry with department and designation links, employment statuses, searchable team directory, and controlled document vaults.",
    modules: ["Employees", "Departments", "Directory", "Document Vault"],
  },
  {
    id: "exposure",
    icon: Lock,
    title: "Over-Exposed Internal Data",
    before:
      "Shared files and flat tools risk exposing salary numbers, emergency contacts, private documents, or admin settings to the wrong people.",
    after:
      "Dedicated Admin and Employee roles backed by route guards, a non-private directory view, allow-listed profile editing, and signed download URLs.",
    modules: ["RBAC", "ProtectedRoute", "Row Level Security", "Signed URLs"],
  },
  {
    id: "projects",
    icon: FolderKanban,
    title: "Disconnected HR & Project Work",
    before:
      "Attendance, leave approvals, and holidays live completely separately from project deadlines, task assignments, and team discussions.",
    after:
      "Unified operational context linking team rosters and schedules directly with project membership, milestones, Kanban boards, subtasks, and @mentions.",
    modules: ["Projects", "Milestones", "Kanban Tasks", "Discussions"],
  },
  {
    id: "reporting",
    icon: BarChart3,
    title: "Manual Reporting & Tracking",
    before:
      "Hours spent manually counting monthly attendance statuses, rolling up task completion, or preparing CSV summaries and payslip documents.",
    after:
      "Sticky monthly attendance totals, draft-to-paid payroll records, PDF payslips, Recharts analytics dashboards, and formula-safe CSV exports.",
    modules: ["Attendance Grid", "Payroll", "Reports", "CSV Export"],
  },
];

const organizationBenefits = [
  "Consolidates core HR operations, self-service tools, and project tracking in a single web workspace.",
  "Maintains clear separation between Admin management workflows and Employee self-service views.",
  "Reduces back-and-forth on routine requests with structured leave approvals, balances, and notifications.",
  "Keeps project progress visible through milestones, task statuses, overdue indicators, and activity logs.",
  "Supports exporting attendance, employee, task, payroll, and report data to CSV when offline records are needed.",
  "Adapts cleanly to desktop, tablet, and mobile screens with Light and Dark theme support.",
];

export default function AboutPage() {
  const [activeProblemId, setActiveProblemId] = useState<string>(problemsAddressed[0].id);

  useDocumentMeta({
    title: "About PeopleDesk — Workforce & Project Management",
    description:
      "Learn about PeopleDesk's purpose, mission, vision, core values, and the HR and project workflows it unifies.",
  });

  const activeProblem =
    problemsAddressed.find((item) => item.id === activeProblemId) ?? problemsAddressed[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_50%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.45, 0.3] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-28 left-1/2 h-[360px] w-[620px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          <div className="container relative py-16 text-center sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: easeOutExpo }}
              className="inline-flex items-center gap-2 rounded-full border bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>About PeopleDesk</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Designed to bring{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                calm structure
              </span>{" "}
              to everyday team operations.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              PeopleDesk is an integrated employee, attendance, leave, project, task,
              payroll, and reporting platform built to help teams stay organized with
              clear role-based boundaries.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: easeOutExpo }}
              className="mx-auto mt-9 flex flex-wrap items-center justify-center gap-2.5"
            >
              {heroPillars.map((pillar) => (
                <span
                  key={pillar.label}
                  className="inline-flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-xs font-medium text-foreground shadow-sm"
                >
                  <pillar.icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {pillar.label}
                </span>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ================= WHY PEOPLEDESK EXISTS ================= */}
        <section className="container py-20 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="space-y-5 lg:col-span-6"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Purpose
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Why PeopleDesk Exists
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Growing teams frequently end up tracking employee records in one place,
                attendance and leave in spreadsheets, project tasks in separate boards,
                and payroll or appointment documents across local folders. That split
                makes routine administration harder and increases the risk of inconsistent
                records or accidental data exposure.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                PeopleDesk brings these everyday workflows into a single workspace where
                administrators manage organizational structure and records, while
                employees access clear self-service tools, assigned projects, and task
                boards tailored to their role.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="grid gap-4 sm:grid-cols-2 lg:col-span-6"
            >
              <div className="rounded-2xl border border-dashed bg-muted/30 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                  <span>Without Unity</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {[
                    "Separate attendance spreadsheets",
                    "Local folders for HR letters",
                    "Email threads for leave requests",
                    "Disconnected project trackers",
                    "Manual monthly rollups",
                  ].map((item) => (
                    <li key={item} className="rounded-lg border bg-background/70 px-3 py-2 text-xs">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border bg-card p-5 shadow-lg shadow-primary/5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>With PeopleDesk</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-foreground">
                  {[
                    "Monthly grid + CSV export",
                    "Signed document vault & PDFs",
                    "Structured leave approval queue",
                    "Member-scoped Kanban projects",
                    "Live Reports & KPI views",
                  ].map((item) => (
                    <li
                      key={item}
                      className="rounded-lg border border-primary/20 bg-accent/50 px-3 py-2 text-xs font-medium"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ================= MISSION & VISION ================= */}
        <section className="border-y bg-card/40 py-20 sm:py-24">
          <div className="container grid gap-6 md:grid-cols-2">
            {[
              {
                eyebrow: "Mission",
                icon: Target,
                title: "Our Mission",
                copy: "To provide organizations with a straightforward, role-aware platform that unifies human resource administration and project execution without unnecessary complexity.",
              },
              {
                eyebrow: "Vision",
                icon: Eye,
                title: "Our Vision",
                copy: "A calm, well-structured operational workspace where administrators have reliable visibility into people and delivery, and employees have clear access to the tools and records relevant to their daily work.",
              },
            ].map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.1, ease: easeOutExpo }}
                whileHover={{ y: -4 }}
                className="relative overflow-hidden rounded-3xl border bg-card p-8 shadow-sm transition-shadow hover:shadow-lg sm:p-10"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/10 blur-3xl"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <card.icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <Badge variant="outline" className="text-[11px] uppercase tracking-wider">
                    {card.eyebrow}
                  </Badge>
                </div>
                <h2 className="relative z-10 mt-6 font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {card.title}
                </h2>
                <p className="relative z-10 mt-3 text-base leading-relaxed text-muted-foreground">
                  {card.copy}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ================= CORE VALUES ================= */}
        <section className="container py-20 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: easeOutExpo }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Core Values
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Principles guiding the platform
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Every module in PeopleDesk is shaped around clarity, security, and
              practical day-to-day usability.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {coreValues.map((value, idx) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.48, delay: idx * 0.08, ease: easeOutExpo }}
                whileHover={{ y: -4 }}
                className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <value.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-xl font-bold text-muted-foreground/35">
                    {value.number}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-foreground">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ================= PROBLEMS ADDRESSED (INTERACTIVE) ================= */}
        <section className="border-y bg-card/40 py-20 sm:py-24">
          <div className="container max-w-5xl">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="mx-auto max-w-2xl text-center"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Problems Addressed
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Operational friction PeopleDesk helps eliminate
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Select a challenge below to inspect how the platform addresses it today.
              </p>
            </motion.div>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              <div
                className="flex flex-col gap-2 lg:col-span-5"
                role="tablist"
                aria-label="Operational challenges"
              >
                {problemsAddressed.map((item) => {
                  const isActive = item.id === activeProblem.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveProblemId(item.id)}
                      className={`relative flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isActive
                          ? "border-primary/40 text-foreground"
                          : "border-transparent bg-transparent text-muted-foreground hover:bg-card hover:text-foreground"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="about-problem-active"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-xl border border-primary/30 bg-card shadow-sm"
                        />
                      )}
                      <span className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <item.icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="relative z-10 font-display text-sm font-semibold">
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeProblem.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: easeOutExpo }}
                    className="h-full space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-8"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <activeProblem.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-xl font-bold text-foreground">
                        {activeProblem.title}
                      </h3>
                    </div>

                    <div className="rounded-xl border border-dashed bg-muted/40 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        The Challenge
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {activeProblem.before}
                      </p>
                    </div>

                    <div className="rounded-xl border border-primary/25 bg-accent/40 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                        PeopleDesk Approach
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                        {activeProblem.after}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeProblem.modules.map((mod) => (
                        <Badge key={mod} variant="secondary" className="text-xs">
                          {mod}
                        </Badge>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ORGANIZATIONAL BENEFITS ================= */}
        <section className="container py-20 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: easeOutExpo }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Organizational Benefits
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Why teams benefit from PeopleDesk
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Practical advantages grounded strictly in the platform&apos;s existing
              capabilities.
            </p>
          </motion.div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2">
            {organizationBenefits.map((benefit, idx) => (
              <motion.div
                key={benefit}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: easeOutExpo }}
                className="flex items-start gap-3 rounded-2xl border bg-card p-5 shadow-sm"
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {benefit}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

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
                Built for Real Workflows
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Explore what PeopleDesk includes today.
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Browse the full feature overview or reach out with questions about how
                the platform fits your organization.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="rounded-full px-7 shadow-lg shadow-primary/20">
                  <Link to="/features">
                    Explore Features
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
