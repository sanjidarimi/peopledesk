import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { MotionConfig, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  FileSignature,
  KeyRound,
  RefreshCw,
  Server,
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
  { label: "Governing Law & Jurisdiction", status: "Requires confirmation" },
  { label: "Dispute Resolution Procedures", status: "Requires confirmation" },
  { label: "Account Suspension & Termination Terms", status: "Requires confirmation" },
  { label: "Liability & Warranty Clauses", status: "Requires legal review" },
  { label: "Effective Date & Version Approval", status: "Requires legal review" },
];

const tocItems: TocItem[] = [
  { id: "account-usage", number: "01", label: "Account Usage & Auth", icon: KeyRound },
  { id: "user-responsibilities", number: "02", label: "User Responsibilities", icon: UserCheck },
  { id: "access-permissions", number: "03", label: "Access Permissions", icon: ShieldCheck },
  { id: "acceptable-use", number: "04", label: "Acceptable Usage", icon: Ban },
  { id: "availability", number: "05", label: "Availability & Limits", icon: Server },
  { id: "changes", number: "06", label: "Changes to Terms", icon: RefreshCw },
];

export default function TermsPage() {
  useDocumentMeta({
    title: "Terms & Conditions (Draft) — PeopleDesk",
    description:
      "Draft platform terms covering account usage, user responsibilities, role-based access, and acceptable use in PeopleDesk pending legal confirmation.",
  });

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
              Terms &amp;{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                Conditions
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Draft usage terms outlining account access, responsibilities, role-based
              permissions, and acceptable platform usage rules for PeopleDesk.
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
                <FileSignature className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Aligned With Role Model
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
                  <nav className="space-y-1" aria-label="Terms and conditions sections">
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
                    Review how data is handled or reach out regarding deployment.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm" className="rounded-full">
                      <Link to="/privacy">
                        Privacy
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
                    This page is a draft outline aligned with PeopleDesk&apos;s actual
                    role and access model. It is <strong>not</strong> a legally binding
                    or approved agreement. Legal entity details, governing law,
                    jurisdiction, liability, and termination provisions must be confirmed
                    by qualified counsel prior to publication.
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
                  id="account-usage"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <KeyRound className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 01
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Account Usage &amp; Authentication
                      </h2>
                    </div>
                  </div>
                  <p>
                    PeopleDesk accounts are provisioned and managed by an
                    organization&apos;s administrator rather than through public
                    self-registration. Users must sign in using their assigned
                    credentials via{" "}
                    <Link
                      to="/login"
                      className="font-medium text-primary hover:underline"
                    >
                      /login
                    </Link>{" "}
                    and may request password resets via{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                      /reset-password
                    </code>
                    .
                  </p>
                  <p>
                    Accounts marked inactive (
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                      is_active = false
                    </code>
                    ) are automatically signed out and denied access until reactivated
                    by an administrator.
                  </p>
                </motion.section>

                <motion.section
                  id="user-responsibilities"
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
                        Section 02
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        User Responsibilities
                      </h2>
                    </div>
                  </div>
                  <ul className="list-disc space-y-2 pl-6">
                    <li>Keep login credentials confidential and do not share accounts.</li>
                    <li>
                      Ensure submitted information (such as profile fields, leave
                      requests, project updates, and comments) is accurate and
                      appropriate for internal business use.
                    </li>
                    <li>
                      Promptly notify an administrator if unauthorized account access or
                      data exposure is suspected.
                    </li>
                    <li>
                      Respect the confidentiality of employee records, documents, payroll
                      information, and internal project discussions accessible through
                      your role.
                    </li>
                  </ul>
                </motion.section>

                <motion.section
                  id="access-permissions"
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
                        Access Permissions &amp; Role-Based Usage
                      </h2>
                    </div>
                  </div>
                  <p>
                    PeopleDesk enforces separate access scopes for two application roles:
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border bg-background p-4">
                      <Badge variant="default" className="mb-2 text-[11px]">
                        admin
                      </Badge>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        Authorized to manage employee records, departments, designations,
                        attendance, leave approvals, holidays, work schedules, payroll,
                        document visibility, events, reports, and global project/task
                        controls.
                      </p>
                    </div>
                    <div className="rounded-2xl border bg-background p-4">
                      <Badge variant="secondary" className="mb-2 text-[11px]">
                        employee
                      </Badge>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        Limited to allow-listed profile updates, read-only personal
                        attendance and holidays, own leave requests, paid payslips, the
                        non-private directory, assigned projects, and assigned or
                        personal tasks.
                      </p>
                    </div>
                  </div>
                  <p>
                    Users may not attempt to bypass role-based guards, access records
                    belonging to other users outside granted permissions, or alter
                    restricted HR/payroll fields.
                  </p>
                </motion.section>

                <motion.section
                  id="acceptable-use"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Ban className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 04
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Acceptable Platform Usage Rules
                      </h2>
                    </div>
                  </div>
                  <p>When using PeopleDesk, users must not:</p>
                  <ul className="list-disc space-y-2 pl-6">
                    <li>
                      Attempt to probe, bypass, or weaken authentication, route guards,
                      Row Level Security policies, or signed download controls.
                    </li>
                    <li>
                      Upload unlawful, malicious, or unauthorized files to avatars,
                      document vaults, or project/task attachment buckets.
                    </li>
                    <li>
                      Export, redistribute, or misuse sensitive HR, payroll, or colleague
                      data obtained through the platform.
                    </li>
                    <li>
                      Interfere with platform availability, API endpoints, or scheduled
                      background workflows.
                    </li>
                  </ul>
                </motion.section>

                <motion.section
                  id="availability"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Server className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 05
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Service Availability &amp; Limitations
                      </h2>
                    </div>
                  </div>
                  <p>
                    Certain features depend on external runtime services and deployment
                    configuration—including Supabase database migrations, Storage
                    buckets, Edge Functions, and Mailgun email delivery. PeopleDesk does
                    not process bank transfers, direct deposits, or government tax
                    filings.
                  </p>
                  <p>
                    Specific uptime commitments, warranty disclaimers, liability limits,
                    and termination rights are{" "}
                    <strong className="text-foreground">pending legal confirmation</strong>{" "}
                    for the deploying organization.
                  </p>
                </motion.section>

                <motion.section
                  id="changes"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="scroll-mt-24 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <RefreshCw className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Section 06
                      </span>
                      <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                        Changes to Terms
                      </h2>
                    </div>
                  </div>
                  <p>
                    These draft terms may be revised as platform capabilities,
                    operational policies, or legal requirements evolve. Deploying
                    organizations should publish an approved effective date and notify
                    users through an appropriate internal channel when finalized terms
                    change.
                  </p>
                  <p>
                    Please also review the{" "}
                    <Link
                      to="/privacy"
                      className="font-medium text-primary hover:underline"
                    >
                      Privacy Policy
                    </Link>{" "}
                    draft or visit the{" "}
                    <Link
                      to="/contact"
                      className="font-medium text-primary hover:underline"
                    >
                      Contact
                    </Link>{" "}
                    page with questions.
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
