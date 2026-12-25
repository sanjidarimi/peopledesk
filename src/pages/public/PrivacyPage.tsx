import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { MotionConfig, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Database,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface LegalItem {
  label: string;
  status: string;
}

interface TocItem {
  id: string;
  number: string;
  label: string;
  icon: LucideIcon;
}

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const confirmationItems: LegalItem[] = [
  { label: "Legal Entity / Operator Name", status: "Requires confirmation" },
  { label: "Registered Business Address", status: "Requires confirmation" },
  { label: "Privacy / DPO Contact Email", status: "Requires confirmation" },
  { label: "Governing Jurisdiction & Applicable Laws", status: "Requires confirmation" },
  { label: "Data Retention & Deletion Periods", status: "Requires confirmation" },
  { label: "Effective Date & Version Approval", status: "Requires legal review" },
];

const tocItems: TocItem[] = [
  { id: "data-collection", number: "01", label: "Data Collection", icon: Database },
  { id: "data-usage", number: "02", label: "How Data Is Used", icon: FileCheck2 },
  { id: "access-control", number: "03", label: "Access Control & RBAC", icon: ShieldCheck },
  { id: "storage-security", number: "04", label: "Storage & Security", icon: Lock },
  { id: "user-privacy", number: "05", label: "User Privacy & Requests", icon: UserCheck },
  { id: "retention-updates", number: "06", label: "Retention & Updates", icon: Clock },
];

export default function PrivacyPage() {
  useDocumentMeta({
    title: "Privacy Policy (Draft) — PeopleDesk",
    description:
      "Draft overview of data collection, usage, access control, storage, and privacy practices in PeopleDesk pending legal confirmation.",
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_55%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.07, 1], opacity: [0.28, 0.42, 0.28] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-28 left-1/2 h-[340px] w-[620px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          <div className="container relative py-16 text-center sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: easeOutExpo }}
              className="inline-flex items-center gap-2 rounded-full border bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Legal · Draft Notice</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Privacy{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                Policy
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              A transparent overview of how PeopleDesk handles data collection, usage,
              access control, storage, and user privacy based on the platform&apos;s
              implemented architecture.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: easeOutExpo }}
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs">
                <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                Draft — Legal Review Required
              </Badge>
              <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Aligned With Actual Architecture
              </Badge>
            </motion.div>
          </div>
        </section>

        {/* ================= MAIN 2-COLUMN READER ================= */}
        <section className="container py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Sticky Table of Contents */}
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24 space-y-5">
                <div className="rounded-3xl border bg-card p-5 shadow-sm">
                  <p className="px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    On This Page
                  </p>
                  <nav className="space-y-1" aria-label="Privacy policy sections">
                    {tocItems.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {item.number}
                        </span>
                        <item.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </nav>
                </div>

                <div className="rounded-3xl border bg-card p-5 shadow-sm">
                  <p className="font-display text-base font-semibold text-foreground">
                    Related Legal Drafts
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Review platform usage rules or reach out regarding deployment.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm" className="rounded-full">
                      <Link to="/terms">
                        Terms
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" className="rounded-full">
                      <Link to="/contact">Contact</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Reading Column */}
            <div className="space-y-6 lg:col-span-8">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: easeOutExpo }}
              >
                <Alert className="rounded-2xl border-dashed bg-muted/40">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <AlertTitle>Draft Document — Legal Review Required</AlertTitle>
                  <AlertDescription>
                    This page describes PeopleDesk&apos;s technical data-handling design
                    and is <strong>not</strong> a legally approved privacy policy. Legal
                    entity details, jurisdiction, retention schedules, and privacy contact
                    information must be reviewed and confirmed by qualified counsel before
                    public reliance.
                  </AlertDescription>
                </Alert>
              </motion.div>

              {/* Confirmation Checklist */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.06, ease: easeOutExpo }}
                className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-5">
                  <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">
                    Items Requiring Legal &amp; Company Confirmation
                  </h2>
                  <Badge variant="outline" className="text-[11px]">
                    Pending Approval
                  </Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {confirmationItems.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border bg-background p-4"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.status}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>

              <article className="space-y-6 text-sm leading-relaxed text-muted-foreground sm:text-base">
                <motion.section
                  id="data-collection"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Database className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 01
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Data Collection
                      </h2>
                    </div>
                  </div>
                  <p>
                    PeopleDesk processes operational and account data entered by an
                    organization&apos;s administrators and authorized employees, including:
                  </p>
                  <ul className="list-disc space-y-2 pl-6">
                    <li>
                      <strong className="text-foreground">Account &amp; identity data:</strong>{" "}
                      email address, authentication credentials managed by Supabase Auth,
                      user role (<code className="rounded bg-muted px-1 py-0.5 text-xs">admin</code>{" "}
                      or <code className="rounded bg-muted px-1 py-0.5 text-xs">employee</code>),
                      display name, avatar URL, and account active status.
                    </li>
                    <li>
                      <strong className="text-foreground">HR &amp; profile records:</strong>{" "}
                      employee code, department, designation, employment type, status, join
                      date, phone, address, emergency contact, date of birth, social links,
                      and salary records managed by Admins.
                    </li>
                    <li>
                      <strong className="text-foreground">Attendance, leave &amp; payroll:</strong>{" "}
                      daily attendance statuses, leave requests and review notes, leave
                      balances, holidays, work schedules, and monthly salary records.
                    </li>
                    <li>
                      <strong className="text-foreground">Project &amp; collaboration data:</strong>{" "}
                      projects, member roles, milestones, tasks, subtasks, comments,
                      @mentions, discussions, notifications, uploaded attachments, and
                      activity audit entries.
                    </li>
                    <li>
                      <strong className="text-foreground">Client preferences:</strong>{" "}
                      Light/Dark theme preference stored locally in the browser (
                      <code className="rounded bg-muted px-1 py-0.5 text-xs">peopledesk-theme</code>).
                    </li>
                  </ul>
                </motion.section>

                <motion.section
                  id="data-usage"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 02
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        How Data Is Used
                      </h2>
                    </div>
                  </div>
                  <p>Data stored in PeopleDesk is used strictly to support internal operations:</p>
                  <ul className="list-disc space-y-2 pl-6">
                    <li>Authenticating users and enforcing role-based application access.</li>
                    <li>Maintaining employee records, organizational directories, and HR documents.</li>
                    <li>Tracking monthly attendance, leave approvals, holidays, and work schedules.</li>
                    <li>Coordinating projects, tasks, milestones, comments, and in-app notifications.</li>
                    <li>Generating payroll ledgers, employee payslips, HR letters, and internal reports.</li>
                    <li>
                      Sending targeted event emails through Mailgun when triggered by an
                      Admin (subject to live Mailgun configuration).
                    </li>
                  </ul>
                </motion.section>

                <motion.section
                  id="access-control"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 03
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Access Control &amp; Role-Based Permissions
                      </h2>
                    </div>
                  </div>
                  <p>
                    Access inside PeopleDesk is separated by role (
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">admin</code> and{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">employee</code>)
                    using frontend route guards and database-level authorization designs:
                  </p>
                  <ul className="list-disc space-y-2 pl-6">
                    <li>
                      Employees view only their own attendance, leave requests, paid
                      payslips, and HR documents marked visible to them.
                    </li>
                    <li>
                      The team directory exposes a non-private view excluding salary,
                      address, emergency contacts, and private HR fields.
                    </li>
                    <li>
                      Project and task records are scoped to project members, managers,
                      assignees, and Admins.
                    </li>
                    <li>
                      Draft payroll records and organization-wide reports remain Admin-only.
                    </li>
                  </ul>
                </motion.section>

                <motion.section
                  id="storage-security"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 04
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Data Storage &amp; Security
                      </h2>
                    </div>
                  </div>
                  <p>
                    The platform uses Supabase (PostgreSQL, Auth, Storage, and Edge
                    Functions). Security controls defined in the repository include Row
                    Level Security (RLS) policies, column update guard triggers,
                    JWT-verified admin email dispatch, and short-lived signed URLs for
                    private file buckets (
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">employee-documents</code>,{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">project-attachments</code>,
                    and{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">task-attachments</code>).
                  </p>
                  <p>
                    Because live database deployments, migration application, storage bucket
                    configuration, and environment secrets vary per deployment, operators
                    must verify all security policies against their production environment
                    before onboarding users.
                  </p>
                </motion.section>

                <motion.section
                  id="user-privacy"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <UserCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 05
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        User Privacy &amp; Data Requests
                      </h2>
                    </div>
                  </div>
                  <p>
                    Employees can review and update allow-listed personal fields via{" "}
                    <strong className="text-foreground">My Profile</strong>, inspect their
                    attendance and paid payslips, and manage their password in{" "}
                    <strong className="text-foreground">Settings</strong>. Requests to
                    correct HR-managed records, export personal data, or delete an account
                    should be directed to the deploying organization&apos;s administrator or
                    privacy contact (once confirmed).
                  </p>
                </motion.section>

                <motion.section
                  id="retention-updates"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 06
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Retention &amp; Policy Updates
                      </h2>
                    </div>
                  </div>
                  <p>
                    Specific data-retention periods, backup lifecycles, and legal deletion
                    obligations are{" "}
                    <strong className="text-foreground">pending confirmation</strong> by the
                    deploying organization. This draft policy should be updated with an
                    effective date, approved contact details, and jurisdiction-specific
                    disclosures before production publication.
                  </p>
                  <p>
                    For questions about this draft or to see related usage terms, visit the{" "}
                    <Link to="/terms" className="font-medium text-primary hover:underline">
                      Terms &amp; Conditions
                    </Link>{" "}
                    or{" "}
                    <Link to="/contact" className="font-medium text-primary hover:underline">
                      Contact
                    </Link>{" "}
                    page.
                  </p>
                </motion.section>
              </article>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
