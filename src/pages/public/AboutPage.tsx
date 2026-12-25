import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CheckCircle2,
  Compass,
  Eye,
  FolderKanban,
  Layers,
  Lock,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/public/PageHeader";
import { SectionHeading } from "@/components/public/SectionHeading";
import { FeatureCard } from "@/components/public/FeatureCard";
import { CTASection } from "@/components/public/CTASection";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface ValueItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

const coreValues: ValueItem[] = [
  {
    icon: ShieldCheck,
    title: "Access Control First",
    description:
      "Sensitive employee, payroll, and organizational records belong strictly to authorized roles, reinforced by role-based views and row-level security.",
  },
  {
    icon: Layers,
    title: "Connected Simplicity",
    description:
      "HR operations and project execution belong together so teams spend less time switching between disconnected spreadsheets and trackers.",
  },
  {
    icon: Eye,
    title: "Operational Transparency",
    description:
      "Clear attendance calendars, leave approval notes, task progress, milestones, and activity feeds keep everyone aligned on what matters.",
  },
  {
    icon: Compass,
    title: "Practical Self-Service",
    description:
      "Employees should be able to view their schedules, update allowed profile fields, submit leave requests, and access paid payslips without friction.",
  },
];

const problemsAddressed: ValueItem[] = [
  {
    icon: Users,
    title: "Fragmented Employee Records",
    description:
      "Replacing scattered files with structured employee profiles, departments, designations, statuses, searchable directories, and controlled document vaults.",
  },
  {
    icon: Lock,
    title: "Over-Exposed Internal Data",
    description:
      "Separating Admin and Employee access so compensation, private documents, and administrative settings are not exposed across the organization.",
  },
  {
    icon: FolderKanban,
    title: "Disconnected HR & Project Work",
    description:
      "Linking attendance, leave, and holidays with project membership, task assignments, subtasks, Kanban workflows, and threaded discussions.",
  },
  {
    icon: BarChart3,
    title: "Manual Reporting & Tracking",
    description:
      "Providing monthly attendance summaries, draft-to-paid payroll records, executive analytics charts, and safe CSV exports in one place.",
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
  useDocumentMeta({
    title: "About PeopleDesk — Workforce & Project Management",
    description:
      "Learn about PeopleDesk's purpose, mission, vision, core values, and the HR and project workflows it unifies.",
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="About PeopleDesk"
        title="One structured platform for workforce and project operations."
        description="PeopleDesk is an integrated employee, attendance, leave, project, task, payroll, and reporting platform built to help teams keep everyday operations organized and role-appropriate."
      />

      {/* Introduction */}
      <section className="container py-16 sm:py-20">
        <div className="mx-auto max-w-3xl space-y-5 text-base leading-relaxed text-muted-foreground">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Why PeopleDesk Exists
          </h2>
          <p>
            Growing teams frequently end up tracking employee records in one place,
            attendance and leave in spreadsheets, project tasks in separate boards,
            and payroll or appointment documents across local folders. That split
            makes routine administration harder and increases the risk of inconsistent
            records or accidental data exposure.
          </p>
          <p>
            PeopleDesk brings these everyday workflows into a single workspace where
            administrators manage organizational structure and records, while
            employees access clear self-service tools, assigned projects, and task
            boards tailored to their role.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-y bg-card/40 py-16 sm:py-20">
        <div className="container grid gap-6 md:grid-cols-2">
          <Card className="h-full">
            <CardHeader className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Target className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                To provide organizations with a straightforward, role-aware platform
                that unifies human resource administration and project execution
                without unnecessary complexity.
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">Our Vision</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                A calm, well-structured operational workspace where administrators have
                reliable visibility into people and delivery, and employees have clear
                access to the tools and records relevant to their daily work.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Core Values */}
      <section className="container py-16 sm:py-20">
        <SectionHeading
          eyebrow="Core Values"
          title="Principles guiding the platform"
          subtitle="Every module in PeopleDesk is shaped around clarity, security, and practical day-to-day usability."
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {coreValues.map((value) => (
            <FeatureCard
              key={value.title}
              icon={value.icon}
              title={value.title}
              description={value.description}
            />
          ))}
        </div>
      </section>

      {/* Problems Addressed */}
      <section className="border-y bg-card/40 py-16 sm:py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Problems Addressed"
            title="Operational friction PeopleDesk helps eliminate"
            subtitle="Designed directly around the workflows implemented across the Admin and Employee portals."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {problemsAddressed.map((item) => (
              <FeatureCard
                key={item.title}
                icon={item.icon}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="container py-16 sm:py-20">
        <SectionHeading
          eyebrow="Organizational Benefits"
          title="Why teams benefit from PeopleDesk"
          subtitle="Practical advantages rooted in the platform's existing capabilities."
        />
        <Card className="mx-auto mt-10 max-w-3xl">
          <CardContent className="p-6 sm:p-8">
            <ul className="space-y-4">
              {organizationBenefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      <CTASection
        title="Explore what PeopleDesk includes today"
        description="Browse the full feature overview or reach out with questions about how the platform fits your organization."
        primaryLabel="Explore Features"
        primaryTo="/features"
        secondaryLabel="Contact Us"
        secondaryTo="/contact"
      />
    </div>
  );
}
