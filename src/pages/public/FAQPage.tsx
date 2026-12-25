import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck,
  FolderKanban,
  HelpCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FAQAccordion } from "@/components/public/FAQAccordion";
import type { FAQItem } from "@/components/public/FAQAccordion";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

interface FAQCategory {
  id: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  items: FAQItem[];
}

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const faqCategories: FAQCategory[] = [
  {
    id: "general",
    label: "General Questions",
    shortLabel: "General",
    icon: HelpCircle,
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
    shortLabel: "Employees",
    icon: Users,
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
    shortLabel: "Auth & Security",
    icon: ShieldCheck,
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
    shortLabel: "Projects & Tasks",
    icon: FolderKanban,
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
    shortLabel: "Attendance & Leave",
    icon: CalendarCheck,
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
    shortLabel: "Payroll",
    icon: Wallet,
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

const totalQuestions = faqCategories.reduce((sum, cat) => sum + cat.items.length, 0);

export default function FAQPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useDocumentMeta({
    title: "FAQ — PeopleDesk",
    description:
      "Answers to frequently asked questions about PeopleDesk, roles, security, employee management, projects, tasks, attendance, leave, and payroll.",
  });

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return faqCategories
      .filter((cat) => selectedCategory === "all" || cat.id === selectedCategory)
      .map((cat) => {
        if (!trimmedQuery) return cat;
        return {
          ...cat,
          items: cat.items.filter(
            (item) =>
              item.question.toLowerCase().includes(trimmedQuery) ||
              item.answer.toLowerCase().includes(trimmedQuery),
          ),
        };
      })
      .filter((cat) => cat.items.length > 0);
  }, [selectedCategory, trimmedQuery]);

  const matchingCount = filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO + SEARCH ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_50%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.07, 1], opacity: [0.3, 0.45, 0.3] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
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
              <span>Help Center · {totalQuestions} Verified Answers</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Frequently asked{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                questions
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Straightforward answers about PeopleDesk based directly on its
              implemented features, roles, and architecture.
            </motion.p>

            {/* Live Search */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: easeOutExpo }}
              className="mx-auto mt-9 max-w-xl"
            >
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search questions (e.g. payroll, RLS, Kanban, leave)..."
                  aria-label="Search frequently asked questions"
                  className="h-12 rounded-full border bg-card/95 pl-11 pr-11 text-sm shadow-lg shadow-primary/5 backdrop-blur"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{matchingCount}</span>{" "}
                of {totalQuestions} questions
              </p>
            </motion.div>
          </div>
        </section>

        {/* ================= MAIN 2-COLUMN FAQ ================= */}
        <section className="container py-14 sm:py-20">
          {/* Mobile/Tablet horizontal pills */}
          <div
            className="mb-8 flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
            role="tablist"
            aria-label="Filter FAQ categories"
          >
            {[
              { id: "all", label: "All", count: totalQuestions },
              ...faqCategories.map((c) => ({
                id: c.id,
                label: c.shortLabel,
                count: c.items.length,
              })),
            ].map((tab) => {
              const isActive = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isActive
                      ? "text-primary-foreground"
                      : "border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="faq-mobile-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Desktop Sticky Sidebar */}
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24 space-y-5">
                <div className="rounded-3xl border bg-card p-4 shadow-sm">
                  <p className="px-3 pb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Categories
                  </p>
                  <nav className="space-y-1" aria-label="FAQ categories">
                    {[
                      {
                        id: "all",
                        label: "All Questions",
                        icon: Sparkles,
                        count: totalQuestions,
                      },
                      ...faqCategories.map((c) => ({
                        id: c.id,
                        label: c.label,
                        icon: c.icon,
                        count: c.items.length,
                      })),
                    ].map((tab) => {
                      const isActive = selectedCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSelectedCategory(tab.id)}
                          className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="faq-sidebar-active"
                              transition={{ type: "spring", stiffness: 400, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-accent"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-2.5">
                            <tab.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                            <span>{tab.label}</span>
                          </span>
                          <Badge
                            variant={isActive ? "default" : "secondary"}
                            className="relative z-10 h-5 px-1.5 text-[10px]"
                          >
                            {tab.count}
                          </Badge>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="rounded-3xl border bg-card p-5 shadow-sm">
                  <p className="font-display text-base font-semibold text-foreground">
                    Need more clarity?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Explore the full module breakdown or reach out via our contact page.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild size="sm" className="rounded-full">
                      <Link to="/contact">
                        Contact Us
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm" className="rounded-full">
                      <Link to="/features">Features</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Accordion Column */}
            <div className="space-y-6 lg:col-span-8">
              <AnimatePresence mode="popLayout">
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <motion.section
                      layout
                      key={category.id}
                      id={category.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.28, ease: easeOutExpo }}
                      className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
                    >
                      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                            <category.icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                              {category.title}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {category.subtitle}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[11px]">
                          {category.items.length}{" "}
                          {category.items.length === 1 ? "item" : "items"}
                        </Badge>
                      </div>

                      <FAQAccordion items={category.items} className="border-0 bg-background/60 px-4 sm:px-5" />
                    </motion.section>
                  ))
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-3xl border border-dashed bg-card p-12 text-center"
                  >
                    <HelpCircle
                      className="mx-auto h-10 w-10 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                    <h2 className="mt-4 font-display text-xl font-semibold text-foreground">
                      No matching questions
                    </h2>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Try a different keyword or reset the category filter.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                      className="mt-6 rounded-full"
                    >
                      Clear Search &amp; Filters
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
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
                Still Have Questions?
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Reach out or sign in to your workspace.
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Use our validated contact page for inquiries or jump directly into
                PeopleDesk if your organization already has an account.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="rounded-full px-7 shadow-lg shadow-primary/20">
                  <Link to="/contact">
                    Contact Us
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full px-7">
                  <Link to="/login">Sign In</Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
