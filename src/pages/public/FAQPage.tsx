import { PageHeader } from "@/components/public/PageHeader";
import { SectionHeading } from "@/components/public/SectionHeading";
import { FAQAccordion } from "@/components/public/FAQAccordion";
import type { FAQItem } from "@/components/public/FAQAccordion";
import { CTASection } from "@/components/public/CTASection";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface FAQCategory {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  items: FAQItem[];
}

const faqCategories: FAQCategory[] = [
  {
    id: "general",
    label: "General Questions",
    title: "General Questions",
    subtitle: "Overview of what PeopleDesk includes and how the workspace is organized.",
    items: [
      {
        id: "gen-what-is",
        question: "What is PeopleDesk?",
        answer:
          "PeopleDesk is an integrated workforce and project management web application built for managing employees, departments, attendance, leave requests, holidays, projects, tasks, team collaboration, payroll records, documents, and executive reports.",
      },
      {
        id: "gen-roles",
        question: "Which user roles are supported?",
        answer:
          "PeopleDesk currently supports two roles: admin and employee. Admins have access to organization-wide HR, payroll, event, settings, and reporting modules, while employees see self-service pages, assigned projects, and their own tasks, attendance, leave requests, and paid payslips.",
      },
      {
        id: "gen-themes",
        question: "Does PeopleDesk support Light and Dark modes?",
        answer:
          "Yes. Both the public website and authenticated dashboard support Light and Dark themes, persisted in the browser's local storage and respecting your operating system preference by default.",
      },
      {
        id: "gen-responsive",
        question: "Can PeopleDesk be used on mobile and tablet devices?",
        answer:
          "Yes. Public pages include a responsive navigation drawer, and the dashboard uses responsive layouts and a collapsible sidebar across desktop, tablet, and mobile viewports.",
      },
    ],
  },
  {
    id: "employees",
    label: "Employee Management",
    title: "Employee Management",
    subtitle: "How employee profiles, directories, departments, and documents work.",
    items: [
      {
        id: "emp-records",
        question: "What employee information can Admins manage?",
        answer:
          "Admins can create, edit, search, filter, sort, and delete employee records including role, department, designation, employment type (internship, part-time, full-time), status, join date, salary, work schedule, and social links.",
      },
      {
        id: "emp-directory",
        question: "What can colleagues see in the Team Directory?",
        answer:
          "The Team Directory reads strictly from a non-private employee directory view that exposes work-safe details such as name, role, email, avatar, department, designation, status, and social links. Private fields like salary, address, and emergency contacts are excluded.",
      },
      {
        id: "emp-self-edit",
        question: "Can employees edit their own profile details?",
        answer:
          "Yes. Through My Profile, employees can update allow-listed personal and social fields and upload an avatar. HR-protected fields such as salary, role, status, join date, department, and designation can only be changed by Admins.",
      },
      {
        id: "emp-documents",
        question: "How are private employee documents shared?",
        answer:
          "Admins can upload files to the employee document vault and control whether each file is visible to the employee. Downloads use short-lived signed URLs rather than public links.",
      },
    ],
  },
  {
    id: "auth-security",
    label: "Authentication & Security",
    title: "Authentication & Security",
    subtitle: "Sign-in, account provisioning, password resets, and data isolation.",
    items: [
      {
        id: "auth-signup",
        question: "Can users sign up for an account themselves?",
        answer:
          "No. Public self-registration is not enabled. User accounts are managed by organization administrators. Note that while the Employees UI includes an 'Invite Login' action, the backend invite Edge Function is documented as pending implementation.",
      },
      {
        id: "auth-reset",
        question: "How do password resets and updates work?",
        answer:
          "Users can request a password reset email from the Forgot Password view on the login page and set a new password via /reset-password. Signed-in users can also update their password from Settings.",
      },
      {
        id: "auth-isolation",
        question: "How is data isolated between Admins and Employees?",
        answer:
          "Frontend routes are protected by role-aware route guards (ProtectedRoute), and database access is designed around Supabase Row Level Security (RLS) policies, security helper functions, and update guard triggers. Several SQL migrations should be verified as applied in your live Supabase environment.",
      },
      {
        id: "auth-disabled",
        question: "What happens if an account is disabled?",
        answer:
          "If a user profile has is_active set to false, the app automatically signs the user out, clears cached queries, and displays a disabled-account notice.",
      },
    ],
  },
  {
    id: "projects-tasks",
    label: "Projects & Tasks",
    title: "Projects & Tasks",
    subtitle: "Project membership, milestones, Kanban boards, subtasks, and comments.",
    items: [
      {
        id: "proj-access",
        question: "Who can view a project?",
        answer:
          "Projects are member-scoped. Admins can view and manage all projects, while employees can only view projects they belong to. Project managers can edit metadata and manage regular members, while archiving, deleting, and manager promotion are Admin-only.",
      },
      {
        id: "proj-kanban",
        question: "What views are available for managing tasks?",
        answer:
          "Tasks can be managed on a 4-column Kanban board (Todo, In Progress, In Review, Completed) with drag-and-drop and keyboard-accessible move menus, or in a filterable, sortable table view. Standalone personal tasks are also supported.",
      },
      {
        id: "proj-progress",
        question: "How are milestones and subtasks tracked?",
        answer:
          "Each project includes a Milestones tab with status and overdue indicators, and each task supports checklist subtasks inside the Task Detail Drawer. Database triggers also recalculate project progress based on tasks.",
      },
      {
        id: "proj-collab",
        question: "How do teams collaborate on projects and tasks?",
        answer:
          "Teams can post task comments with @mentions, participate in pinned project discussions, receive in-app notifications via the header bell popover, and inspect unified project/task activity feeds.",
      },
    ],
  },
  {
    id: "attendance-leave",
    label: "Attendance & Leave",
    title: "Attendance & Leave",
    subtitle: "Monthly calendars, CSV export, leave approvals, balances, and schedules.",
    items: [
      {
        id: "att-statuses",
        question: "Which attendance statuses are tracked?",
        answer:
          "The monthly attendance calendar supports five statuses: Present (P), Late (L), Absent (A), Leave (LV), and Weekend (W). Admins can click cells to update statuses and export monthly sheets to CSV.",
      },
      {
        id: "att-employee-view",
        question: "Can employees mark their own attendance?",
        answer:
          "No. Employees have read-only access to their own monthly attendance calendar and summary cards through My Attendance.",
      },
      {
        id: "att-leave-workflow",
        question: "How does the leave request workflow work?",
        answer:
          "Employees submit leave requests (with automatic total day calculation) and can cancel requests while they remain pending. Admins review requests to approve or reject them with optional review notes.",
      },
      {
        id: "att-holidays",
        question: "Are company holidays and work schedules included?",
        answer:
          "Yes. Admins can create and manage holidays and employee work schedules, and assign schedules on employee records. Employees have read-only access to view company holidays.",
      },
    ],
  },
  {
    id: "payroll",
    label: "Payroll",
    title: "Payroll",
    subtitle: "Salary records, draft-to-paid workflow, CSV export, and payslip PDFs.",
    items: [
      {
        id: "pay-workflow",
        question: "How does payroll processing work in PeopleDesk?",
        answer:
          "Admins can generate monthly salary records, adjust line items, mark draft records as paid, and export payroll data to CSV. Net salary is calculated automatically in the database schema.",
      },
      {
        id: "pay-visibility",
        question: "When can employees see their payslips?",
        answer:
          "Employees can only view and download PDF payslips for their own records once those records are marked as paid. Draft payroll records remain visible exclusively to Admins.",
      },
      {
        id: "pay-letters",
        question: "Does PeopleDesk generate appointment and confirmation letters?",
        answer:
          "Yes. Admins can use the Offer Letters page to preview appointment and confirmation letters (including customizable salary breakdowns) and export them as multi-page A4 PDFs directly in the browser.",
      },
      {
        id: "pay-tax",
        question: "Does PeopleDesk automatically file taxes or process bank transfers?",
        answer:
          "No. PeopleDesk tracks internal salary records and generates payslip PDFs; it does not execute bank transfers, direct deposits, or government tax filings.",
      },
    ],
  },
];

export default function FAQPage() {
  useDocumentMeta({
    title: "FAQ — PeopleDesk",
    description:
      "Answers to frequently asked questions about PeopleDesk, roles, security, employee management, projects, tasks, attendance, leave, and payroll.",
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="FAQ"
        title="Frequently Asked Questions"
        description="Straightforward answers about PeopleDesk based directly on its implemented features, roles, and architecture."
      >
        <nav
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="FAQ categories"
        >
          {faqCategories.map((category) => (
            <a
              key={category.id}
              href={`#${category.id}`}
              className="rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {category.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="container max-w-4xl divide-y">
        {faqCategories.map((category) => (
          <section
            key={category.id}
            id={category.id}
            className="scroll-mt-20 py-14 sm:py-16"
          >
            <SectionHeading
              title={category.title}
              subtitle={category.subtitle}
              align="left"
            />
            <div className="mt-8">
              <FAQAccordion items={category.items} />
            </div>
          </section>
        ))}
      </div>

      <CTASection
        title="Still have a question?"
        description="Reach out through our contact page or sign in if your organization already uses PeopleDesk."
        primaryLabel="Contact Us"
        primaryTo="/contact"
        secondaryLabel="Sign In"
        secondaryTo="/login"
      />
    </div>
  );
}
