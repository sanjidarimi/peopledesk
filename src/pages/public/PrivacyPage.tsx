import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/public/PageHeader";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface LegalItem {
  label: string;
  status: string;
}

const confirmationItems: LegalItem[] = [
  { label: "Legal Entity / Operator Name", status: "Requires confirmation" },
  { label: "Registered Business Address", status: "Requires confirmation" },
  { label: "Privacy / DPO Contact Email", status: "Requires confirmation" },
  { label: "Governing Jurisdiction & Applicable Laws", status: "Requires confirmation" },
  { label: "Data Retention & Deletion Periods", status: "Requires confirmation" },
  { label: "Effective Date & Version Approval", status: "Requires legal review" },
];

export default function PrivacyPage() {
  useDocumentMeta({
    title: "Privacy Policy (Draft) — PeopleDesk",
    description:
      "Draft overview of data collection, usage, access control, storage, and privacy practices in PeopleDesk pending legal confirmation.",
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Legal · Draft Notice"
        title="Privacy Policy"
        description="Overview of how PeopleDesk handles data collection, usage, access control, storage, and user privacy based on the platform's implemented architecture."
      />

      <div className="container max-w-4xl py-12 sm:py-16 space-y-10">
        <Alert>
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Draft Document — Legal Review Required</AlertTitle>
          <AlertDescription>
            This page describes PeopleDesk&apos;s technical data-handling design and is{" "}
            <strong>not</strong> a legally approved privacy policy. Legal entity
            details, jurisdiction, retention schedules, and privacy contact
            information must be reviewed and confirmed by qualified counsel before
            public reliance.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="font-display text-lg">
              Items Requiring Legal &amp; Company Confirmation
            </CardTitle>
            <Badge variant="outline" className="text-[11px]">
              Pending Approval
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {confirmationItems.map((item) => (
              <div
                key={item.label}
                className="flex flex-col rounded-lg border bg-background p-3"
              >
                <span className="text-xs font-semibold text-foreground">
                  {item.label}
                </span>
                <span className="text-xs text-muted-foreground">{item.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <article className="space-y-10 text-sm leading-relaxed text-muted-foreground sm:text-base">
          <section id="data-collection" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              1. Data Collection
            </h2>
            <p>
              PeopleDesk processes operational and account data entered by an
              organization&apos;s administrators and authorized employees, including:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong className="text-foreground">Account &amp; identity data:</strong>{" "}
                email address, authentication credentials managed by Supabase Auth,
                user role (<code>admin</code> or <code>employee</code>), display name,
                avatar URL, and account active status.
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
                Light/Dark theme preference stored locally in the browser
                (<code>peopledesk-theme</code>).
              </li>
            </ul>
          </section>

          <section id="data-usage" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              2. How Data Is Used
            </h2>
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
          </section>

          <section id="access-control" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              3. Access Control &amp; Role-Based Permissions
            </h2>
            <p>
              Access inside PeopleDesk is separated by role (<code>admin</code> and{" "}
              <code>employee</code>) using frontend route guards and database-level
              authorization designs:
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
          </section>

          <section id="storage-security" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              4. Data Storage &amp; Security
            </h2>
            <p>
              The platform uses Supabase (PostgreSQL, Auth, Storage, and Edge
              Functions). Security controls defined in the repository include Row
              Level Security (RLS) policies, column update guard triggers,
              JWT-verified admin email dispatch, and short-lived signed URLs for
              private file buckets (<code>employee-documents</code>,{" "}
              <code>project-attachments</code>, and <code>task-attachments</code>).
            </p>
            <p>
              Because live database deployments, migration application, storage bucket
              configuration, and environment secrets vary per deployment, operators
              must verify all security policies against their production environment
              before onboarding users.
            </p>
          </section>

          <section id="user-privacy" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              5. User Privacy &amp; Data Requests
            </h2>
            <p>
              Employees can review and update allow-listed personal fields via{" "}
              <strong className="text-foreground">My Profile</strong>, inspect their
              attendance and paid payslips, and manage their password in{" "}
              <strong className="text-foreground">Settings</strong>. Requests to
              correct HR-managed records, export personal data, or delete an account
              should be directed to the deploying organization&apos;s administrator or
              privacy contact (once confirmed).
            </p>
          </section>

          <section id="retention-updates" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              6. Retention &amp; Policy Updates
            </h2>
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
          </section>
        </article>
      </div>
    </div>
  );
}
