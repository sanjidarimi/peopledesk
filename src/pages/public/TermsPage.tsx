import { PageHeader } from "@/components/public/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";

interface LegalItem {
  label: string;
  status: string;
}

const confirmationItems: LegalItem[] = [
  { label: "Legal Entity / Operator Name", status: "Requires confirmation" },
  { label: "Governing Law & Jurisdiction", status: "Requires confirmation" },
  { label: "Dispute Resolution Procedures", status: "Requires confirmation" },
  {
    label: "Account Suspension & Termination Terms",
    status: "Requires confirmation",
  },
  { label: "Liability & Warranty Clauses", status: "Requires legal review" },
  {
    label: "Effective Date & Version Approval",
    status: "Requires legal review",
  },
];

export default function TermsPage() {
  useDocumentMeta({
    title: "Terms & Conditions (Draft) — PeopleDesk",
    description:
      "Draft platform terms covering account usage, user responsibilities, role-based access, and acceptable use in PeopleDesk pending legal confirmation.",
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Legal · Draft Notice"
        title="Terms & Conditions"
        description="Draft usage terms outlining account access, responsibilities, role-based permissions, and platform rules for PeopleDesk."
      />

      <div className="container max-w-4xl py-12 sm:py-16 space-y-10">
        <Alert>
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Draft Document — Legal Review Required</AlertTitle>
          <AlertDescription>
            This page is a draft outline aligned with PeopleDesk&apos;s actual
            role and access model. It is <strong>not</strong> a legally binding
            or approved agreement. Legal entity details, governing law,
            jurisdiction, liability, and termination provisions must be
            confirmed by qualified counsel prior to publication.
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
                <span className="text-xs text-muted-foreground">
                  {item.status}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <article className="space-y-10 text-sm leading-relaxed text-muted-foreground sm:text-base">
          <section id="account-usage" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              1. Account Usage &amp; Authentication
            </h2>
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
              and may request password resets via <code>/reset-password</code>.
            </p>
            <p>
              Accounts marked inactive (<code>is_active = false</code>) are
              automatically signed out and denied access until reactivated by an
              administrator.
            </p>
          </section>

          <section id="user-responsibilities" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              2. User Responsibilities
            </h2>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                Keep login credentials confidential and do not share accounts.
              </li>
              <li>
                Ensure submitted information (such as profile fields, leave
                requests, project updates, and comments) is accurate and
                appropriate for internal business use.
              </li>
              <li>
                Promptly notify an administrator if unauthorized account access
                or data exposure is suspected.
              </li>
              <li>
                Respect the confidentiality of employee records, documents,
                payroll information, and internal project discussions accessible
                through your role.
              </li>
            </ul>
          </section>

          <section id="access-permissions" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              3. Access Permissions &amp; Role-Based Usage
            </h2>
            <p>
              PeopleDesk enforces separate access scopes for two application
              roles:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong className="text-foreground">
                  Admin (<code>admin</code>):
                </strong>{" "}
                Authorized to manage employee records, departments,
                designations, attendance, leave approvals, holidays, work
                schedules, payroll, document visibility, events, reports, and
                global project/task controls.
              </li>
              <li>
                <strong className="text-foreground">
                  Employee (<code>employee</code>):
                </strong>{" "}
                Limited to self-service profile updates (allow-listed fields
                only), read-only personal attendance and company holidays, own
                leave requests, paid payslips, the non-private team directory,
                assigned projects, and assigned or personal tasks.
              </li>
            </ul>
            <p>
              Users may not attempt to bypass role-based guards, access records
              belonging to other users outside granted permissions, or alter
              restricted HR/payroll fields.
            </p>
          </section>

          <section id="acceptable-use" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              4. Acceptable Platform Usage Rules
            </h2>
            <p>When using PeopleDesk, users must not:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                Attempt to probe, bypass, or weaken authentication, route
                guards, Row Level Security policies, or signed download
                controls.
              </li>
              <li>
                Upload unlawful, malicious, or unauthorized files to avatars,
                document vaults, or project/task attachment buckets.
              </li>
              <li>
                Export, redistribute, or misuse sensitive HR, payroll, or
                colleague data obtained through the platform.
              </li>
              <li>
                Interfere with platform availability, API endpoints, or
                scheduled background workflows.
              </li>
            </ul>
          </section>

          <section id="availability" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              5. Service Availability &amp; Limitations
            </h2>
            <p>
              Certain features depend on external runtime services and
              deployment configuration—including Supabase database migrations,
              Storage buckets, Edge Functions, and Mailgun email delivery.
              PeopleDesk does not process bank transfers, direct deposits, or
              government tax filings.
            </p>
            <p>
              Specific uptime commitments, warranty disclaimers, liability
              limits, and termination rights are{" "}
              <strong className="text-foreground">
                pending legal confirmation
              </strong>{" "}
              for the deploying organization.
            </p>
          </section>

          <section id="changes" className="space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              6. Changes to Terms
            </h2>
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
          </section>
        </article>
      </div>
    </div>
  );
}
