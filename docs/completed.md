# Project Implementation Audit (`completed.md`)

> Audit generated from direct inspection of the codebase. Every status below is based solely on implemented code evidence. Features that depend on external runtime services (live Supabase project, Mailgun credentials, deployed Edge Functions) are marked as unverified where runtime execution could not be confirmed from static source inspection.

---

## 1. Project Overview

- **Project Name:** PeopleDesk / TechZaa HR Dashboard (package name: `vite_react_shadcn_ts`)
- **Type:** Full-stack HR & Employee Management Dashboard (SPA + Supabase BaaS)
- **Tech Stack:**
  - **Frontend:** React 18, TypeScript, Vite 5, React Router v6, Tailwind CSS, shadcn/ui (Radix UI), Lucide Icons
  - **Data / State:** TanStack React Query v5, local React `useState` / `useEffect` / `useMemo`
  - **Backend / Database:** Supabase (PostgreSQL, Auth, Row Level Security, Deno Edge Functions)
  - **Client-side PDF Export:** `html2canvas` + `jsPDF`
  - **Notifications:** `sonner` (and Radix Toaster mounted in `App.tsx`)
  - **Testing Setup:** Vitest + Testing Library (`jsdom`)
- **Note on Branding:** Multiple brand names appear across the codebase: `PeopleDesk` (`index.html`), `TechZaa` (`src/pages/OfferLettersPage.tsx`, `src/assets/techzaa-logo.webp`), and `Softvence` (`supabase/functions/generate-offer-letter/index.ts`, collapsed sidebar initial `S` in `src/components/AppSidebar.tsx`). `README.md` remains the default Lovable template.

---

## 2. Implemented Features

| Feature Name                                                    | What Has Been Implemented                                                                                                                                                                                                             | Relevant File Paths                                                                                                                                                                         | Status                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| **RBAC Identity, Scoped RLS & Guard (`M1-01`–`M1-03`)**          | SQL migration adds `app_role` (`admin` \| `employee`) and `employee_status` enums, `public.profiles` linked 1:1 to `auth.users`, `handle_new_user()` trigger, `employees.user_id` + `status` + personal/code columns, backfill, RLS helper functions (`current_app_role`, `is_admin`, `current_employee_id`), `employee_directory` view, scoped RLS policies replacing all `USING (true)` policies, and `enforce_employee_update_guard()` trigger (SQL written; runtime DB apply unverified) | `supabase/migrations/20260307000001_identity_rbac_and_rls.sql` | 🟡 Partially Completed |
| **Admin Authentication (Login / Logout / Session Persistence)** | Email/password sign-in via Supabase Auth, persistent session via `localStorage` with auto token refresh, `AuthProvider` context hydrating `profile` (`role`, `is_active`, `full_name`, `avatar_url`) and `employeeId`, disabled-account auto-sign-out, React Query cache clear on sign-out (`M1-07`) | `src/pages/LoginPage.tsx`, `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/App.tsx`, `src/integrations/supabase/client.ts` | ✅ Completed |
| **Password Update**                                             | Authenticated user can change their password from Settings (`supabase.auth.updateUser`) with length (>=6) and confirmation checks                                                                                                     | `src/pages/SettingsPage.tsx`                                                                                                                                                                | ✅ Completed           |
| **Validation & Formatting Utilities (`M2-02`, `M3-03`, `M4-03`, `M5-05`)** | Shared `zod` schemas (`employeeFormSchema`, `myProfileSchema`, `projectFormSchema`, `departmentSchema`, `designationSchema`, `leaveRequestSchema`, `leaveReviewSchema`, `eventFormSchema`, `taskFormSchema`), task/leave/project status & priority badge/label/overdue helpers, and `formatCurrency` (`BDT` default) / `formatDate` / `getInitials` utilities | `src/lib/validation/employee.ts`, `src/lib/validation/project.ts`, `src/lib/validation/organization.ts`, `src/lib/validation/leave.ts`, `src/lib/validation/event.ts`, `src/lib/validation/task.ts`, `src/lib/projects.ts`, `src/lib/tasks.ts`, `src/lib/format.ts` | ✅ Completed |
| **Forgot / Reset Password Flow (`M1-09`)**                      | "Forgot password?" mode in `LoginPage` calls `supabase.auth.resetPasswordForEmail`; dedicated `/reset-password` route handles `PASSWORD_RECOVERY` session and updates password with validation | `src/pages/LoginPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/App.tsx` | ✅ Completed |
| **Protected App Shell & Role-Based Routing (`M1-08`)**          | Unauthenticated users are gated to `LoginPage`. Admin routes (`/employees`, `/attendance`, `/offer-letters`, `/events`, Settings Mailgun card) are wrapped in `ProtectedRoute` (`403` `UnauthorizedPage`). `AppSidebar` renders role-aware menus and role badge | `src/App.tsx`, `src/components/ProtectedRoute.tsx`, `src/pages/UnauthorizedPage.tsx`, `src/components/DashboardLayout.tsx`, `src/components/AppSidebar.tsx`, `src/components/NavLink.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/NotFound.tsx` | ✅ Completed |
| **Light / Dark Theme Toggle (`M1-10`)**                         | Toggles `.dark` class on `document.documentElement` via sidebar footer and Settings page; persists to `localStorage` (`peopledesk-theme`) and respects `prefers-color-scheme` | `src/hooks/useTheme.ts`, `src/components/AppSidebar.tsx`, `src/pages/SettingsPage.tsx`, `src/index.css` | ✅ Completed |
| **Global Error Boundary (`M1-10`)**                             | React class `ErrorBoundary` wraps the root app and renders a friendly fallback card with reload action on uncaught render errors | `src/components/ErrorBoundary.tsx`, `src/App.tsx` | ✅ Completed |
| **Employee Dashboard Shell (`M2-09`, `M6-08`)**                  | Landing dashboard for Employee role at `/` with monthly attendance stats, quick links, Assigned Projects, and live My Tasks card (open/overdue counts + top 5 upcoming tasks linking to `/my-tasks`) | `src/pages/employee/EmployeeDashboardPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Employee My Profile Page (`M2-06`)**                          | Self-service profile page with read-only HR summary card and `react-hook-form` + `zod` form editing allow-listed personal/social fields via `update_my_profile` RPC (routed at `/my-profile`) | `src/pages/employee/MyProfilePage.tsx`, `src/App.tsx` | ✅ Completed |
| **Employee My Attendance Page (`M2-07`)**                       | Read-only monthly attendance calendar with month navigation, 5 status summary cards, loading/empty/error states (routed at `/my-attendance`) | `src/pages/employee/MyAttendancePage.tsx`, `src/App.tsx` | ✅ Completed |
| **Employee Directory Page (`M2-08`, `M4-06`)**                  | Searchable, filterable team card grid backed strictly by `public.employee_directory` view with Department badge & filter (zero private HR fields exposed; routed at `/directory`) | `src/pages/DirectoryPage.tsx`, `src/App.tsx` | ✅ Completed |
| **Projects & Members Schema + RLS (`M3-01`, `M3-02`)**          | SQL migration creates `project_status`, `priority_level`, `project_member_role` enums, `public.projects` & `public.project_members` tables, `is_project_member()` / `is_project_manager()` helpers, `enforce_project_update_guard()` trigger, and scoped RLS policies (SQL written; DB apply unverified) | `supabase/migrations/20260307000003_projects_and_members.sql` | 🟡 Partially Completed |
| **Tasks & Assignees Schema + RLS + Triggers + RPC (`M5-01`–`M5-04`)** | SQL migration creates `task_status` enum, `public.tasks` (project-linked & standalone) and `public.task_assignees` tables, constraints, indexes, `updated_at` trigger, `is_task_assignee()` / `can_view_task()` helpers, scoped RLS policies, `recalculate_project_progress()`, `enforce_task_assignee_membership()`, `enforce_task_update_guard()` triggers, and atomic `move_task_kanban()` RPC (SQL written; DB apply unverified) | `supabase/migrations/20260307000005_tasks_and_assignees.sql` | 🟡 Partially Completed |
| **Milestones, Subtasks & Unified Activity Log (`M7-01`–`M7-04`)** | SQL migration creates `milestone_status` enum, `public.project_milestones`, `public.task_subtasks`, adds `tasks.milestone_id` FK, evolves `public.activity_log` with structured audit columns/indexes, scoped RLS policies, and `log_activity()` + automated audit triggers for employees (salary-safe), projects, tasks, assignees & milestones (SQL written; DB apply unverified) | `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql` | 🟡 Partially Completed |
| **Comments & Notifications Schema + RLS + Triggers (`M8-01`, `M8-02`)** | SQL migration creates `public.task_comments` & `public.notifications`, indexes, update guard ensuring clients only toggle `is_read`/`read_at`, scoped RLS policies, and `SECURITY DEFINER` triggers (`notify_on_task_assignment`, `notify_on_project_member_added`, `notify_on_task_comment`) (SQL written; DB apply unverified) | `supabase/migrations/20260307000007_comments_and_notifications.sql` | 🟡 Partially Completed |
| **In-App Notification Bell (`M8-05`)**                          | `NotificationBell` popover with unread badge (caps at `99+`), mark read on click + entity navigation, "Mark all read" action, and empty/loading states mounted in `DashboardLayout` header | `src/components/NotificationBell.tsx`, `src/components/DashboardLayout.tsx` | ✅ Completed |
| **Project Discussions & `@mentions` (`M8-07`, `M8-08`)**          | SQL migration creates `public.project_discussions` with RLS and upgrades `notify_on_task_comment()` for deduplicated `'mention'` notifications; `useProjectDiscussions` hook, `ProjectDiscussionsTab`, and `@mention` autocomplete in `TaskCommentsSection` (SQL apply unverified) | `supabase/migrations/20260307000008_project_discussions.sql`, `src/hooks/useProjectDiscussions.ts`, `src/components/projects/ProjectDiscussionsTab.tsx`, `src/components/tasks/TaskCommentsSection.tsx` | 🟡 Partially Completed |
| **Deadline Reminders Edge Function (`M8-09`)**                  | Scheduled Edge Function protected by `CRON_SECRET` / service role querying incomplete tasks due today/tomorrow and inserting deduplicated 24h `deadline_reminder` notifications (deployment & cron schedule pending) | `supabase/functions/send-deadline-reminders/index.ts`, `supabase/config.toml` | 🟡 Partially Completed |
| **Storage Buckets, Documents & HR Ops Schema (`M9-01`, `M9-02`)** | SQL migration provisions 4 Storage buckets (`avatars`, `employee-documents`, `project-attachments`, `task-attachments`) with path-based RLS, creates `employee_documents`, `project_attachments`, `task_attachments`, `leave_balances`, `holidays`, and `work_schedules` tables with scoped RLS, and adds `employees.work_schedule_id` FK (SQL written; DB apply unverified) | `supabase/migrations/20260307000009_storage_documents_hr_ops.sql` | 🟡 Partially Completed |
| **Avatar Upload Helper & Pickers (`M9-03`)**                     | `src/lib/storage.ts` (`validateFile`, `uploadAvatar`, `createSignedFileUrl`, `formatFileSize`) wired into `MyProfilePage` and `EmployeesPage` (`PNG/JPG/WEBP`, max 2 MB; live upload depends on applied `avatars` bucket) | `src/lib/storage.ts`, `src/pages/employee/MyProfilePage.tsx`, `src/pages/EmployeesPage.tsx` | ✅ Completed |
| **Project & Task Attachments (`M9-04`)**                         | `useAttachments` hook + reusable `AttachmentsList` (upload, signed URL download, role-aware delete) wired into `ProjectDetailPage` Documents tab and `TaskDetailDrawer` Files tab | `src/hooks/useAttachments.ts`, `src/components/AttachmentsList.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskDetailDrawer.tsx` | ✅ Completed |
| **Employee Documents Vault (`M9-05`)**                           | `useEmployeeDocuments` hook, Admin `EmployeeDocumentsDialog` (upload, `is_visible_to_employee` toggle, signed URL download, delete), and read-only My Documents card on `MyProfilePage` | `src/hooks/useEmployeeDocuments.ts`, `src/components/employees/EmployeeDocumentsDialog.tsx`, `src/pages/EmployeesPage.tsx`, `src/pages/employee/MyProfilePage.tsx` | ✅ Completed |
| **Leave Balances & Auto-Deduction (`M9-06`)**                    | Atomic `sync_leave_balance_on_status_change()` DB trigger, `useLeaveBalances` hook, balance progress cards on `LeaveRequestsPage`, and Admin allocation dialog | `supabase/migrations/20260307000009_storage_documents_hr_ops.sql`, `src/hooks/useLeaveBalances.ts`, `src/pages/LeaveRequestsPage.tsx` | 🟡 Partially Completed |
| **Holidays & Work Schedules (`M9-07`)**                          | `useHolidays` & `useWorkSchedules` hooks, `HolidaysSchedulesPage` (Admin CRUD, Employee read-only Holidays), Work Schedule selector on `EmployeesPage`, routed at `/holidays` with sidebar link | `src/hooks/useHolidays.ts`, `src/hooks/useWorkSchedules.ts`, `src/pages/HolidaysSchedulesPage.tsx`, `src/pages/EmployeesPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Payroll Ledger & Payslips (`M9-08`, `M9-09`)**                 | SQL migration creates `public.salary_records` (generated `net_salary`, `UNIQUE(employee_id, period_month)`), scoped RLS (drafts Admin-only; Employees see own `paid`), and `mark_payroll_paid()` RPC; `usePayroll` hook and `PayrollPage` (Admin generate/adjust/mark-paid/CSV export + Employee PDF payslips) routed at `/payroll` (DB apply unverified) | `supabase/migrations/20260307000010_salary_records_payroll.sql`, `src/hooks/usePayroll.ts`, `src/pages/PayrollPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | 🟡 Partially Completed |
| **Reports & Analytics Dashboard (`M10-01`)**                     | Admin-only `ReportsPage` at `/reports` with date-range filter, KPI strip, and `recharts` visualizations (attendance trend, leave by type, project status, tasks by status, team workload) | `src/hooks/useReports.ts`, `src/pages/ReportsPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Shared CSV Export Utility (`M10-02`)**                         | RFC-4180 + formula-injection-safe `src/lib/csv.ts` (`escapeCsvCell`, `buildCsvContent`, `downloadCsv`) wired into `AttendancePage`, `EmployeesPage`, `TasksPage`, and `ReportsPage` | `src/lib/csv.ts`, `src/pages/AttendancePage.tsx`, `src/pages/EmployeesPage.tsx`, `src/pages/TasksPage.tsx`, `src/pages/ReportsPage.tsx` | ✅ Completed |
| **RLS Security Verification (`M10-04`)**                         | Verification matrix & repeatable script checking unauthenticated, employee, and admin isolation across tables, `employee_directory`, Edge Functions, and `salary_records` (runtime run against staging DB pending) | `docs/security-verification.md`, `scripts/verify-rls.ts` | 🟡 Partially Completed |
| **Playwright E2E Smoke Specs (`M10-05`)**                        | Desktop (`1280x800`) & mobile (`390x844`) Playwright config + smoke specs for login, Admin flows, and Employee RBAC (requires `@playwright/test` install to execute) | `playwright.config.ts`, `e2e/smoke.spec.ts` | 🟡 Partially Completed |
| **Performance & Code Splitting (`M10-06`)**                      | Configured React Query defaults (`staleTime: 60s`, `retry: 1`, `refetchOnWindowFocus: false`) and converted heavy routes (`ProjectDetailPage`, `TasksPage`, `PayrollPage`, `ReportsPage`, `OfferLettersPage`) to `React.lazy` + `<Suspense>` | `src/App.tsx` | ✅ Completed |
| **CI Workflow, Production Checklist & README (`M10-07`)**        | Rewrote `README.md` with accurate PeopleDesk setup, migrations, role model & production deployment checklist; added GitHub Actions CI workflow (`.github/workflows/ci.yml`) | `README.md`, `.github/workflows/ci.yml` | ✅ Completed |
| **Project Milestones Tab (`M7-06`)**                            | Live `MilestonesTab` inside `ProjectDetailPage` (status/overdue badges, linked task progress counts, Create/Edit/Complete/Delete for `canManageProject`) and optional Milestone selector in `TaskFormDialog` | `src/components/projects/MilestonesTab.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskFormDialog.tsx` | ✅ Completed |
| **Task Management Components (`M5-07`, `M5-08`, `M7-07`, `M7-08`, `M8-04`, `M8-08`)** | Reusable `TaskFormDialog` (`react-hook-form` + `zod`, optional/locked project & milestone selectors, member-scoped multi-assignee picker) and `TaskDetailDrawer` (`Sheet` with role-aware controls, overdue badge, assignees, live `TaskSubtasksSection`, `TaskCommentsSection` with `@mention` autocomplete/highlight, and collapsible `ActivityFeed`) | `src/components/tasks/TaskFormDialog.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`, `src/components/tasks/TaskSubtasksSection.tsx`, `src/components/tasks/TaskCommentsSection.tsx`, `src/components/ActivityFeed.tsx` | ✅ Completed |
| **Kanban Board & TaskCard (`M6-02`, `M6-03`)**                  | Reusable `TaskCard` (priority, optional project badge, overdue due date, progress bar, stacked avatars + overflow), `KanbanColumn`, and 4-column `KanbanBoard` with HTML5 drag-and-drop reordering, role-aware move locks, accessible `Move to` menu fallback, and responsive horizontal scroll | `src/components/tasks/TaskCard.tsx`, `src/components/tasks/KanbanColumn.tsx`, `src/components/tasks/KanbanBoard.tsx` | ✅ Completed |
| **Task Table View & Global Tasks Page (`M6-04`, `M6-06`, `M6-09`)** | Filterable/sortable `TaskTableView` (search, status/priority/assignee filters, Overdue Only toggle, inline status quick-select, overdue highlight) and Admin-only `TasksPage` at `/tasks` (scope tabs: All/Project/Standalone, project filter, Kanban/List toggle, KPI strip) | `src/components/tasks/TaskTableView.tsx`, `src/pages/TasksPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Employee My Tasks Page (`M6-07`, `M6-09`)**                    | Dedicated `/my-tasks` view for both roles powered by `useMyTasks()`, KPI cards (Assigned Total, Due Today/Soon, Overdue, Completed), Kanban/List toggle, Overdue Only & search filters, Add Personal Task button, and `TaskDetailDrawer` | `src/pages/MyTasksPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Departments, Designations & Leave Schema + RLS (`M4-01`, `M4-02`)** | SQL migration creates `leave_type` & `leave_status` enums, `public.departments`, `public.designations` & `public.leave_requests` tables, adds `department_id` / `designation_id` FKs & index to `public.employees`, appends both columns to `public.employee_directory`, adds check constraints/indexes/`updated_at` triggers, scoped RLS policies on all three tables, and updates `enforce_employee_update_guard()` to protect `department_id` & `designation_id` (SQL written; DB apply unverified) | `supabase/migrations/20260307000004_departments_designations_and_leave.sql` | 🟡 Partially Completed |
| **Departments & Designations Admin Page (`M4-05`, `M4-10`)**    | Admin-only `DepartmentsPage` wrapped in `ProtectedRoute` with Departments & Designations tabs, Create/Edit `react-hook-form` + `zod` dialogs, Delete confirmation dialogs, member counts, loading skeletons, empty states, and query error alerts (routed at `/departments`, sidebar link for Admin) | `src/pages/DepartmentsPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Leave Requests Page (`M4-07`, `M4-10`)**                      | Role-aware `LeaveRequestsPage` with KPI strip (Pending, Approved This Month, Rejected), status filter tabs, Apply for Leave dialog with auto-calculated `total_days` & manual override, Employee cancel confirmation on `pending` rows, and Admin Approve/Reject review dialog with optional `review_notes` (routed at `/leave`, sidebar link for both roles) | `src/pages/LeaveRequestsPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Projects Listing Page (`M3-06`, `M3-09`)**                    | `/projects` view with search, status/priority filters, sort, Grid/Table toggle, Admin-only archived switch & Create button, skeletons/empty/error states | `src/pages/ProjectsPage.tsx`, `src/components/projects/ProjectCard.tsx`, `src/components/projects/ProjectFormDialog.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx` | ✅ Completed |
| **Project Detail Page (`M3-08`, `M3-09`, `M6-05`, `M7-06`, `M7-08`, `M8-07`)** | `/projects/:id` view with cover banner, role-aware Edit/Archive/Delete & Manage Members controls, Overview, Members, **Tasks** tab (Kanban/List toggle, Add Task & `TaskDetailDrawer`), **Milestones** tab, **Discussions** tab (threaded replies & pin/unpin), and scoped **Activity** tab | `src/pages/ProjectDetailPage.tsx`, `src/components/projects/ManageMembersDialog.tsx`, `src/components/projects/MilestonesTab.tsx`, `src/components/projects/ProjectDiscussionsTab.tsx`, `src/components/ActivityFeed.tsx`, `src/App.tsx` | ✅ Completed |
| **Dashboard Overview (`M6-08`)**                                 | Displays 7 stat cards (Total Employees, Present Today including late, Absent Today, Active Projects, Open Tasks, Overdue Tasks, Upcoming Events), top 5 upcoming events list, and top 5 recent activity entries with loading skeletons | `src/pages/DashboardPage.tsx`, `src/hooks/useEmployees.ts`, `src/hooks/useAttendance.ts`, `src/hooks/useEvents.ts`, `src/hooks/useActivityLog.ts`, `src/hooks/useProjects.ts`, `src/hooks/useTasks.ts` | ✅ Completed |
| **Employee Management (CRUD + Search/Filter/Sort + Profile Modal, `M4-06`)** | List employees, search (name/email/role/code), filter by `employee_type`, `status` & `department`, sort, `react-hook-form` + `zod` validated create/edit modal with Department & filtered Designation selects, delete confirmation, Department column, status & account-link badges, `"Invite Login"` button (`M2-04`, awaiting `M1-05` Edge Function), query error alert, and profile modal with Department/Designation & social links (`M2-03`) | `src/pages/EmployeesPage.tsx`, `src/hooks/useEmployees.ts`, `src/lib/validation/employee.ts` | ✅ Completed |
| **Attendance Tracking Grid (`M4-08`)**                          | Monthly calendar grid per employee, previous/next month navigation, weekend highlighting, legend, click-to-cycle status upsert, sticky right-edge monthly summary columns (`P`, `L`, `A`, `LV`, `W`), one-click CSV export (`attendance-YYYY-MM.csv`), empty state, and query error alert | `src/pages/AttendancePage.tsx`, `src/hooks/useAttendance.ts` | ✅ Completed |
| **Appointment & Confirmation Letter PDF Generator**             | Two-tab client-side preview (Appointment Letter with Annexure A terms; Confirmation Letter with customizable Basic/House Rent/Medical/Increment % salary breakdown table) exported to multi-page A4 PDF via `html2canvas` and `jsPDF` | `src/pages/OfferLettersPage.tsx`                                                                                                                                                            | ✅ Completed           |
| **Events Creation, Edit, Delete, Preview & Listing (`M4-09`)**  | `react-hook-form` + `zodResolver(eventFormSchema)` validated create/edit modal (blocks `send_to_all = false` with zero recipients), email preview modal, Delete `AlertDialog`, loading skeletons, query error alert, and card grid showing Draft/Sent status & recipient counts | `src/pages/EventsPage.tsx`, `src/hooks/useEvents.ts`, `src/lib/validation/event.ts` | ✅ Completed |
| **Event Email Dispatch (Mailgun, `M1-04`, `M4-09`)**            | Edge Function verifies caller JWT + active `admin` role, fetches event + recipients, sends escaped HTML + plain-text email (with event date when present) via Mailgun using `bcc`, updates `email_sent = true`, and logs to `activity_log` (code complete; live Mailgun delivery unverified) | `src/pages/EventsPage.tsx`, `supabase/functions/send-event-email/index.ts` | 🟡 Partially Completed |
| **Activity Log & Feed (`M7-02`–`M7-05`, `M7-08`)**              | Unified `activity_log` table with structured columns, scoped RLS, automated DB audit triggers, filtered `useActivityLog`, and reusable `ActivityFeed` component wired into Admin `DashboardPage`, `ProjectDetailPage` Activity tab, and `TaskDetailDrawer` | `src/components/ActivityFeed.tsx`, `src/hooks/useActivityLog.ts`, `src/pages/DashboardPage.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`, `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql` | 🟡 Partially Completed |
| **Server-side Offer Letter Edge Function**                      | Deprecated & removed (`M1-06`); had zero frontend references, conflicting `Softvence`/`USD` branding, and a malformed PDF xref table. Client-side PDF export in `OfferLettersPage.tsx` remains active | *(removed `supabase/functions/generate-offer-letter/`)*                                                                                                                                      | ✅ Completed           |
| **Admin Account Seeding Edge Function**                         | Deno Edge Function that deletes any existing matching admin account and recreates it with hardcoded credentials                                                                                                                       | `supabase/functions/seed-admin/index.ts`                                                                                                                                                    | 🟡 Partially Completed |

---

## 3. Frontend Implementation

### Routes & Pages

| Route                | Component          | File Path                        | Status                 |
| -------------------- | ------------------ | -------------------------------- | ---------------------- |
| Unauthenticated Gate | `LoginPage`        | `src/pages/LoginPage.tsx`        | ✅ Completed           |
| `/`                  | `DashboardPage`    | `src/pages/DashboardPage.tsx`    | ✅ Completed           |
| `/employees`         | `EmployeesPage`    | `src/pages/EmployeesPage.tsx`    | ✅ Completed           |
| `/attendance`        | `AttendancePage`   | `src/pages/AttendancePage.tsx`   | ✅ Completed           |
| `/offer-letters`     | `OfferLettersPage` | `src/pages/OfferLettersPage.tsx` | ✅ Completed           |
| `/events`            | `EventsPage`       | `src/pages/EventsPage.tsx`       | ✅ Completed           |
| `/settings`          | `SettingsPage`     | `src/pages/SettingsPage.tsx`     | 🟡 Partially Completed |
| `*`                  | `NotFound`         | `src/pages/NotFound.tsx`         | ✅ Completed           |

### Custom Layout & Navigation Components

- `src/components/DashboardLayout.tsx`: Wraps pages with `SidebarProvider`, collapsible `AppSidebar`, sticky top header with `SidebarTrigger`, logo, and signed-in user email.
- `src/components/AppSidebar.tsx`: Navigation menu (`Dashboard`, `Employees`, `Attendance`, `Offer Letters`, `Events / Emails`, `Settings`), theme toggle, and sign-out button.
- `src/components/NavLink.tsx`: Wrapper around `react-router-dom` `NavLink` supporting `activeClassName` and `pendingClassName`.
- `src/components/ui/`: Standard shadcn/ui Radix primitive components (49 files generated from scaffold; a subset is actively imported by pages).
- `src/components/projects/` (`M3-05`, `M3-07`): `ProjectFormDialog.tsx` (`react-hook-form` + `zod` create/edit modal), `ProjectCard.tsx` (cover/gradient fallback, status/priority badges, progress bar, overdue warning), and `ManageMembersDialog.tsx` (searchable directory picker, role-aware Manager/Member controls).

### State Management & Custom Hooks

- **Server State:** TanStack React Query v5 (`QueryClient` instantiated in `src/App.tsx`). Mutations invalidate relevant query keys (`["employees"]`, `["attendance"]`, `["events"]`).
- **Hooks:**
  - `src/contexts/AuthContext.tsx` & `src/hooks/useAuth.ts`: `AuthProvider` context fetching `profiles` + linked `employees.id` once per session; exposes `{ user, session, profile, role, isAdmin, isEmployee, employeeId, loading, signOut }`, enforces disabled-account sign-out, and clears React Query cache on sign-out (`M1-07`).
  - `src/hooks/useEmployees.ts`: `useEmployees`, `useCreateEmployee`, `useUpdateEmployee`, `useDeleteEmployee`, `useInviteEmployee` (`M2-04`), `useEmployeeDirectory`, `useMyEmployeeRecord`, `useUpdateMyProfile` (`M2-05`).
  - `src/hooks/useAttendance.ts`: `useAttendance(year, month)`, `useUpsertAttendance`, `useMyAttendance(year, month)` (`M2-05`).
  - `src/hooks/useProjects.ts` & `src/hooks/useProjectMembers.ts` (`M3-04`): `useProjects`, `useProject`, `useCreateProject`, `useUpdateProject`, `useArchiveProject`, `useDeleteProject`, `useProjectMembers` (reads safe info via `employee_directory`), `useAddProjectMember`, `useUpdateProjectMemberRole`, `useRemoveProjectMember`.
  - `src/hooks/useTasks.ts` (`M5-06`, `M6-01`): `useTasks`, `useMyTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useSyncTaskAssignees`, `useDeleteTask`, `useMoveTaskKanban` (with optimistic cache updates & rollback on error; reads assignee info strictly from `employee_directory` and invalidates parent project queries).
  - `src/hooks/useDepartments.ts`, `src/hooks/useDesignations.ts` & `src/hooks/useLeaveRequests.ts` (`M4-04`): `useDepartments`, `useCreateDepartment`, `useUpdateDepartment`, `useDeleteDepartment`, `useDesignations`, `useCreateDesignation`, `useUpdateDesignation`, `useDeleteDesignation`, `useLeaveRequests`, `useCreateLeaveRequest`, `useCancelLeaveRequest`, `useReviewLeaveRequest`.
  - `src/hooks/useEvents.ts`: `useEvents`, `useCreateEvent`, `useUpdateEvent`, `useDeleteEvent` (`M4-04`).
  - `src/hooks/useMilestones.ts`, `src/hooks/useTaskSubtasks.ts` (`M7-05`): `useMilestones`, `useCreateMilestone`, `useUpdateMilestone`, `useDeleteMilestone`, `useTaskSubtasks`, `useCreateSubtask`, `useToggleSubtask`, `useDeleteSubtask`.
  - `src/hooks/useTaskComments.ts` & `src/hooks/useNotifications.ts` (`M8-03`): `useTaskComments`, `useCreateTaskComment`, `useUpdateTaskComment`, `useDeleteTaskComment`, `useNotifications` (60s polling), `useUnreadNotificationCount`, `useMarkNotificationRead`, `useMarkAllNotificationsRead`.
  - `src/hooks/useActivityLog.ts` (`M7-05`): `useActivityLog(limit | { limit, projectId, entityType, entityId })` (filtered unified audit log hook; preserves numeric call signature).
  - `src/hooks/useTheme.ts`: Local `useState` toggling `dark` class on `<html>` (not persisted across reloads).
  - `src/hooks/use-mobile.tsx` & `src/hooks/use-toast.ts`: Scaffold utility hooks.

### Form Validation & Error Handling

- **Validation:** `react-hook-form`, `@hookform/resolvers`, and `zod` are installed in `package.json` but **not used** in any page. Forms rely on minimal manual checks:
  - `LoginPage.tsx`: Checks `!email || !password` and shows a toast error.
  - `SettingsPage.tsx`: Checks password length (`< 6`) and match with confirmation input.
  - `EmployeesPage.tsx`: Silently returns if `!form.full_name || !form.email || !form.role` (no inline error messages or email/URL/salary format validation).
  - `EventsPage.tsx`: Silently returns if `!title` and disables submit button.
  - `OfferLettersPage.tsx`: Percentage inputs accept arbitrary strings without numeric/sum-to-100 validation.
- **Error Handling:**
  - Mutations surface errors via `sonner` toast notifications (`onError`).
  - Query hooks throw errors, but pages (`DashboardPage`, `EmployeesPage`, `AttendancePage`, `EventsPage`) do not render dedicated error states when fetches fail.
  - No global React Error Boundary is implemented.

### Styling & Configuration

- `src/index.css`: Defines Google Fonts (`Space Grotesk`, `Inter`), light/dark CSS variables, `.stat-card`, and `.attendance-*` status badge classes.
- `tailwind.config.ts`: Configures class-based dark mode, theme colors, fonts, and `fade-in` / accordion animations.
- `vite.config.ts`: Vite dev server on port `8080`, `@` alias to `./src`, `lovable-tagger` in development.
- `vitest.config.ts`: Configured with `jsdom` environment and `./src/test/setup.ts`.

---

## 4. Backend Implementation

The backend consists of Supabase Edge Functions (Deno runtime) configured in `supabase/config.toml` (project ID: `fthexbhqbrjwxdzjhvty`).

| Function                | File Path                                           | Purpose                                                                                                                                                      | JWT Verification                | Status                                                                                                  |
| ----------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `send-event-email`      | `supabase/functions/send-event-email/index.ts`      | Verifies caller JWT + active `admin` role, reads event & recipients, sends plain-text email via Mailgun using `bcc`, sets `email_sent = true`, logs to `activity_log` | Enabled (`verify_jwt = true`) | 🟡 Partially Completed (`M1-04` code done; runtime & Mailgun secrets unverified) |
| `seed-admin`            | `supabase/functions/seed-admin/index.ts`            | Deletes existing user matching hardcoded email and recreates with hardcoded password via `auth.admin.createUser`                                             | Disabled (`verify_jwt = false`) | 🟡 Partially Completed (security risk if deployed publicly with hardcoded credentials and no JWT check) |

---

## 5. API Implementation

There is no traditional Express/REST backend server. All API interactions occur through:

1. **Supabase PostgREST Auto-generated API** (via `src/integrations/supabase/client.ts`):
   - `employees`: `SELECT` (ordered by `full_name`), `INSERT`, `UPDATE` (by `id`), `DELETE` (by `id`)
   - `attendance`: `SELECT` (filtered by `date` range for selected month), `UPSERT` (conflict on `employee_id,date`)
   - `events`: `SELECT` (ordered by `created_at DESC`), `INSERT`
   - `activity_log`: `SELECT` (ordered by `created_at DESC`, limited)
2. **Supabase Auth API**:
   - `supabase.auth.signInWithPassword` (`src/pages/LoginPage.tsx`)
   - `supabase.auth.getSession` / `onAuthStateChange` / `signOut` (`src/hooks/useAuth.ts`)
   - `supabase.auth.updateUser` (`src/pages/SettingsPage.tsx`)
3. **Supabase Edge Function Invocation**:
   - `supabase.functions.invoke("send-event-email", { body: { event_id } })` (`src/pages/EventsPage.tsx`)
4. **External HTTP API (inside Edge Function)**:
   - `POST https://api.mailgun.net/v3/${MAILGUN_DOMAIN}/messages` with HTTP Basic Auth (`supabase/functions/send-event-email/index.ts`)

_Note: All live API endpoints and database connectivity are **unverified** at runtime during this static audit._

---

## 6. Database Implementation

Defined in `supabase/migrations/20260306152000_57bffc48-d1b2-416d-a4af-e37fc0596a15.sql` (baseline) and `supabase/migrations/20260307000001_identity_rbac_and_rls.sql` (`M1-01`–`M1-03` — written, **not yet applied to a live DB**). TypeScript types in `src/integrations/supabase/types.ts` have been manually synced (`M1-11`; re-run `supabase gen types typescript` once migrations are applied).

### Enums

- `public.employee_type`: `'internship' | 'part-time' | 'full-time'`
- `public.attendance_status`: `'present' | 'late' | 'absent' | 'leave' | 'weekend'`
- `public.app_role` *(M1-01 migration)*: `'admin' | 'employee'`
- `public.employee_status` *(M1-01 migration)*: `'active' | 'on_leave' | 'probation' | 'inactive' | 'terminated'`
- `public.leave_type` *(M4-01 migration)*: `'annual' | 'sick' | 'casual' | 'unpaid' | 'other'`
- `public.leave_status` *(M4-01 migration)*: `'pending' | 'approved' | 'rejected' | 'cancelled'`
- `public.task_status` *(M5-01 migration)*: `'todo' | 'in_progress' | 'in_review' | 'completed'`
- `public.milestone_status` *(M7-01 migration)*: `'pending' | 'in_progress' | 'completed' | 'overdue'`

### Tables & Relationships

| Table                 | Key Columns                                                                                                                                                                                                                              | Constraints & Relationships                                                                           | Indexes                                               | RLS Policies                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `public.profiles` *(M1-01, M1-02)* | `id` (PK UUID → `auth.users(id) ON DELETE CASCADE`), `email`, `role` (`app_role`, default `'employee'`), `full_name`, `avatar_url`, `is_active`, `created_at`, `updated_at` | `on_auth_user_created` trigger (`handle_new_user()`); `update_profiles_updated_at` trigger; backfill existing `auth.users` | `idx_profiles_role` | `SELECT` own; `admin` `SELECT`/`UPDATE` all |
| `public.employees`    | `id` (PK UUID), `full_name`, `role`, `email` (UNIQUE), `github_link`, `linkedin_link`, `discord_username`, `facebook_profile`, `profile_image_url`, `join_date`, `employee_type`, `salary` (`NUMERIC(12,2)`), `created_at`, `updated_at` — *plus M1-01:* `user_id` (UNIQUE FK → `auth.users(id)`), `status` (`employee_status`), `phone`, `address`, `emergency_contact`, `date_of_birth`, `employee_code` (UNIQUE) — *plus M4-01:* `department_id` (FK → `departments(id)`), `designation_id` (FK → `designations(id)`) | `updated_at` trigger (`update_employees_updated_at`)                                                  | Primary key, `email` unique, `idx_employees_user_id`, `idx_employees_status`, `idx_employees_department_id` | *(M1-02)* `admin` full; `employee` `SELECT` own (`user_id = auth.uid()`) |
| `public.departments` *(M4-01, M4-02)* | `id` (PK UUID), `name` (UNIQUE), `description`, `head_employee_id` (FK → `employees(id)`), `created_at`, `updated_at` | `ON DELETE SET NULL` on `head_employee_id`; `update_departments_updated_at` trigger | Primary key, `name` unique | `SELECT`: `authenticated`; `INSERT`/`UPDATE`/`DELETE`: `is_admin()` |
| `public.designations` *(M4-01, M4-02)* | `id` (PK UUID), `title`, `department_id` (FK → `departments(id)`), `description`, `created_at`, `updated_at` | `ON DELETE SET NULL` on `department_id`; `UNIQUE(title, department_id)`; `update_designations_updated_at` trigger | Primary key, `(title, department_id)` unique | `SELECT`: `authenticated`; `INSERT`/`UPDATE`/`DELETE`: `is_admin()` |
| `public.leave_requests` *(M4-01, M4-02)* | `id` (PK UUID), `employee_id` (FK → `employees(id)`), `leave_type`, `start_date`, `end_date`, `total_days` (`NUMERIC(4,1)`), `reason`, `status` (default `'pending'`), `reviewed_by` (FK → `auth.users(id)`), `reviewed_at`, `review_notes`, `created_at`, `updated_at` | `ON DELETE CASCADE` on `employee_id`; `ON DELETE SET NULL` on `reviewed_by`; `CHECK (end_date >= start_date)`; `CHECK (total_days > 0)`; `update_leave_requests_updated_at` trigger | `idx_leave_requests_employee`, `idx_leave_requests_status`, `idx_leave_requests_dates` | `SELECT`: admin/own; `INSERT`: admin or own `'pending'`; `UPDATE`: admin or own `'pending'` → `'cancelled'`; `DELETE`: `is_admin()` |
| `public.attendance`   | `id` (PK UUID), `employee_id` (FK), `date`, `status`, `created_at`, `updated_at`                                                                                                                                                         | FK `employee_id → employees(id) ON DELETE CASCADE`; `UNIQUE(employee_id, date)`; `updated_at` trigger | `idx_attendance_employee_date`, `idx_attendance_date` | *(M1-02)* `admin` full; `employee` `SELECT` own (`employee_id = current_employee_id()`) |
| `public.events`       | `id` (PK UUID), `title`, `description`, `event_date` (`TIMESTAMPTZ`), `recipients` (`UUID[]`), `send_to_all` (`BOOLEAN`), `email_sent` (`BOOLEAN`), `created_at`, `updated_at`                                                           | `updated_at` trigger (no FK constraint on `recipients[]` elements)                                    | `idx_events_date`                                     | *(M1-02)* `admin` full; `employee` `SELECT` targeted (`send_to_all` or in `recipients`) |
| `public.projects` *(M3-01, M3-02)* | `id` (PK UUID), `name`, `code` (UNIQUE), `description`, `cover_image_url`, `status`, `priority`, `start_date`, `deadline`, `progress` (0–100), `is_archived`, `created_by` (FK → `auth.users`), `created_at`, `updated_at` | `CHECK (deadline >= start_date)`; `CHECK (progress BETWEEN 0 AND 100)`; `update_projects_updated_at` & `trg_projects_update_guard` triggers | `idx_projects_status`, `idx_projects_priority`, `idx_projects_deadline`, `idx_projects_archived` | `SELECT` members; `INSERT`/`DELETE` admin; `UPDATE` admin or PM (no archive/owner change) |
| `public.project_members` *(M3-01, M3-02)* | `id` (PK UUID), `project_id` (FK → `projects`), `employee_id` (FK → `employees`), `member_role`, `added_by`, `joined_at` | `ON DELETE CASCADE` on both FKs; `UNIQUE(project_id, employee_id)` | `idx_project_members_project`, `idx_project_members_employee` | `SELECT` members; `INSERT`/`DELETE` admin or PM (regular `'member'` only); `UPDATE` admin only |
| `public.tasks` *(M5-01, M5-02)* | `id` (PK UUID), `project_id` (nullable FK → `projects`), `title`, `description`, `status` (`task_status`), `priority` (`priority_level`), `position` (`DOUBLE PRECISION`), `progress` (0–100), `start_date`, `due_date`, `completed_at`, `created_by` (FK → `auth.users`), `created_at`, `updated_at` | `ON DELETE CASCADE` on `project_id`; `CHECK (progress BETWEEN 0 AND 100)`; `CHECK (due_date >= start_date)`; `update_tasks_updated_at` trigger | `idx_tasks_project_status`, `idx_tasks_due_date`, `idx_tasks_status`, `idx_tasks_priority` | `SELECT`: `can_view_task()`; `INSERT`: admin/PM/own standalone; `UPDATE`: admin/PM/assignee/own standalone; `DELETE`: admin/PM/own standalone |
| `public.task_assignees` *(M5-01, M5-02)* | `id` (PK UUID), `task_id` (FK → `tasks`), `employee_id` (FK → `employees`), `assigned_by` (FK → `auth.users`), `assigned_at` | `ON DELETE CASCADE` on both FKs; `UNIQUE(task_id, employee_id)` | `idx_task_assignees_employee`, `idx_task_assignees_task` | `SELECT`: `can_view_task()`; `INSERT`/`DELETE`: admin/PM or standalone creator self-assignment |
| `public.project_milestones` *(M7-01, M7-03)* | `id` (PK UUID), `project_id` (FK → `projects`), `title`, `description`, `due_date`, `status` (`milestone_status`), `completed_at`, `sort_order`, `created_at`, `updated_at` | `ON DELETE CASCADE` on `project_id`; `update_project_milestones_updated_at` trigger | `idx_milestones_project`, `idx_milestones_due_date` | `SELECT`: `is_project_member()`; write: `is_project_manager()` |
| `public.task_subtasks` *(M7-01, M7-03)* | `id` (PK UUID), `task_id` (FK → `tasks`), `title`, `is_completed`, `sort_order`, `created_at`, `updated_at` | `ON DELETE CASCADE` on `task_id`; `update_task_subtasks_updated_at` trigger | `idx_task_subtasks_task` | `SELECT`: `can_view_task()`; write: admin/assignee/PM/own standalone |
| `public.task_comments` *(M8-01)* | `id` (PK UUID), `task_id` (FK → `tasks`), `author_id` (FK → `auth.users`), `body`, `mentioned_employee_ids` (`UUID[]`), `created_at`, `updated_at` | `ON DELETE CASCADE` on both FKs; `update_task_comments_updated_at` trigger | `idx_task_comments_task_created` | `SELECT`/`INSERT`: `can_view_task()`; `UPDATE`/`DELETE`: author or `is_admin()` |
| `public.notifications` *(M8-01)* | `id` (PK UUID), `recipient_user_id` (FK → `auth.users`), `type`, `title`, `body`, `entity_type`, `entity_id`, `is_read`, `read_at`, `created_at` | `ON DELETE CASCADE` on `recipient_user_id`; `trg_notifications_update_guard` (read status only) | `idx_notifications_recipient_unread` | `SELECT`/`UPDATE`: own only; no open client `INSERT` |
| `public.activity_log` | `id` (PK UUID), `action`, `details`, `created_at` — *plus M7-02:* `actor_id` (FK → `auth.users`), `entity_type`, `entity_id`, `project_id` (FK → `projects`), `metadata` (`JSONB`) | Evolved unified audit table (`ON DELETE CASCADE` on `project_id`) | `idx_activity_log_created`, `idx_activity_log_project_created`, `idx_activity_log_entity` | *(M7-03)* `SELECT`: `is_admin()` OR (`project_id IS NOT NULL` & `is_project_member()`); `INSERT`: `is_admin()` only |

### Views & Helper Functions *(M1-02)*

- `public.employee_directory`: Non-private view exposing `id`, `full_name`, `role`, `email`, `profile_image_url`, `github_link`, `linkedin_link`, `discord_username`, `employee_type`, `status`, plus *(M4-01)* `department_id`, `designation_id` (revoked from `PUBLIC`/`anon`, `SELECT` granted to `authenticated`).
- `public.current_app_role()`, `public.is_admin()`, `public.current_employee_id()`: `STABLE SECURITY DEFINER SET search_path = public` helper functions used by RLS policies.
- `public.enforce_employee_update_guard()` *(M1-03, updated M4-02)*: `BEFORE UPDATE` trigger (`trg_employees_update_guard`) on `public.employees` preventing non-admins from changing `salary`, `role`, `employee_type`, `status`, `join_date`, `user_id`, `employee_code`, `department_id`, or `designation_id`.
- `public.update_my_profile(...)` *(M2-01)*: `SECURITY DEFINER` RPC allowing linked employees to update only allow-listed personal/social fields on their own `employees` row and syncing `profiles.avatar_url` (SQL written; runtime DB apply unverified).

### Database Trigger Function

- `public.update_updated_at_column()`: Automatically sets `NEW.updated_at = now()` on updates for `employees`, `attendance`, and `events`.

---

## 7. Authentication & Authorization

| Aspect                                    | Implementation Details                                                                                                          | Status             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Authentication**                        | Supabase Auth email/password sign-in, session persistence in `localStorage`, automatic token refresh, sign-out, password update | ✅ Completed       |
| **Frontend Route Guard**                  | `AppRoutes` in `src/App.tsx` checks `useAuth()` and renders `LoginPage` whenever `user` is `null`                               | ✅ Completed       |
| **Database Row Level Security (RLS)**     | Enabled on all 4 tables, restricted to `TO authenticated`                                                                       | ✅ Completed       |
| **Role-Based Access Control (RBAC)**      | `app_role` enum & `profiles` schema (`M1-01`), RLS policies (`M1-02`), update guard (`M1-03`), `useAuth`/`AuthProvider` role hydration (`M1-07`), and frontend route guards/role-aware sidebar (`M1-08`) implemented; DB apply & runtime verification pending (`M1-11`) | 🟡 Partially Completed |
| **Edge Function Auth (JWT Verification)** | `send-event-email` now enforces `verify_jwt = true` and active `admin` check (`M1-04`); `generate-offer-letter` removed (`M1-06`); `seed-admin` (`M1-05`) still has `verify_jwt = false` | 🟡 Partially Completed |
| **User Registration / Password Reset**    | Forgot/reset password flow implemented (`M1-09`); public sign-up/invite UI still pending (`M1-05` / `M2-04`) | 🟡 Partially Completed |

---

## 8. Integrations

| Integration                                   | Usage & Files                                                                                          | Configuration Requirements                                                          | Status                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **Supabase JS (`@supabase/supabase-js`)**     | Auth, PostgreSQL CRUD, Edge Function invocation (`src/integrations/supabase/client.ts`)                | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (documented in `.env.example`) | 🟡 Partially Completed (live connection unverified)    |
| **Mailgun Email API**                         | Used inside `supabase/functions/send-event-email/index.ts` to send event emails                        | `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` Edge Function secrets                           | 🟡 Partially Completed (secrets & delivery unverified) |
| **Client-side PDF (`html2canvas` + `jsPDF`)** | Renders HTML letter preview to canvas and exports multi-page A4 PDF (`src/pages/OfferLettersPage.tsx`) | None (runs in browser)                                                              | ✅ Completed                                           |
| **Google Fonts**                              | Loads `Space Grotesk` and `Inter` in `src/index.css`                                                   | Internet access at runtime                                                          | ✅ Completed                                           |

---

## 9. Partially Completed Features

1. **Theme Toggle (`M1-10`):** Now completed — persists to `localStorage` (`peopledesk-theme`) and defaults to OS `prefers-color-scheme`.
2. **Employee Management (`M2-03`):** `zod` + `react-hook-form` validation, inline errors, `status` & `Linked`/`Not Invited` badges, sorting, query error alert, and `facebook_profile` display are now implemented. Remaining gaps: avatar file upload (`M9-03`), pagination, and activity log entries (`M7-04`).
3. **Events & Emails (`src/pages/EventsPage.tsx`):** Create, list, preview, and send-email actions exist, but there is no edit or delete UI/hooks for events, no validation error feedback when fields are empty, and no guard against accidentally creating an event with `send_to_all = false` and zero recipients.
4. **Event Email Sending (`supabase/functions/send-event-email/index.ts`):** Implemented and wired to Mailgun, but sends plain text only (no HTML template), passes all recipients in the `To` header (exposing addresses to each other), requires `verify_jwt = false` to be hardened, and depends on unverified Mailgun secrets.
5. **Activity Log (`src/hooks/useActivityLog.ts`):** Only records email-sent events from `send-event-email`. Employee create/update/delete, attendance changes, event creation, and offer letter generation are not logged.
6. **Settings Page (`src/pages/SettingsPage.tsx`):** Theme toggle and password change work; the "Email Configuration" card only renders static instructions for Mailgun secrets with no status check or config form.
7. **Server-side Offer Letter Function (`M1-06`):** Removed (`supabase/functions/generate-offer-letter/` deleted and entry removed from `supabase/config.toml`). Client-side PDF generation in `src/pages/OfferLettersPage.tsx` is unaffected.
8. **Admin Seeding Function (`supabase/functions/seed-admin/index.ts`):** Contains hardcoded credentials, lacks authentication (`verify_jwt = false`), and destructively deletes/recreates an existing user on every call.
9. **Currency & Branding Consistency:** Currency formatting is now unified via `formatCurrency()` (`BDT` default) in `EmployeesPage.tsx` and `OfferLettersPage.tsx` (`M2-02`). Branding cleanup for `index.html` and `AppSidebar.tsx` completed in `M1-08`/`M1-10` (note: `OfferLettersPage.tsx` intentionally retains the TechZaa letterhead asset).
10. **Settings & Test Suite (`M10-03`):** Placeholder `example.test.ts` removed and replaced with real Vitest unit + React Testing Library component tests covering all `zod` schemas (`employee`, `project`, `task`, `leave`, `event`, `organization`), `format`, `tasks`, `csv`, `ProtectedRoute`, `ErrorBoundary`, and `TaskCard`. RLS/E2E verification remain pending (`M10-04`, `M10-05`).

---

## 10. Not Implemented Features

- **Role-Based Access Control (RBAC)** (admin vs. HR vs. employee roles/permissions)
- **User Sign-up, Invite Flow, and Forgot/Reset Password**
- **Event Edit & Delete UI/Hooks**
- **Attendance Export (CSV/PDF), Bulk Marking, & Summary Reports/Charts** (note: `recharts` is installed but unused)
- **Employee Profile Image Upload** (Supabase Storage bucket/upload logic not present)
- **Pagination / Sorting** on Employees table and Events list
- **Form Validation Schema Integration** (`zod` and `react-hook-form` are installed but unused)
- **Global Error Boundary & Query Error States**
- **Edge Function JWT Verification** (currently `verify_jwt = false` on all 3 functions)
- **Offer Letter History / Database Persistence** (letters are generated ephemerally in the browser)
- **Unit / Integration / E2E Tests** beyond the placeholder test file

---

## 11. Overall Implementation Summary

| Category                      | Status Overview                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Core Frontend Pages (6/6)** | All 6 main pages plus Login and 404 exist and are wired to Supabase / React Query                            |
| **Database Schema**           | 4 tables, 2 enums, foreign key cascade, indexes, `updated_at` triggers, and RLS enabled                      |
| **Authentication**            | Functional email/password login, session persistence, sign-out, and password update                          |
| **Authorization / Security**  | Needs hardening (no RBAC, `verify_jwt = false` on all Edge Functions, hardcoded credentials in `seed-admin`) |
| **PDF Generation**            | Working client-side via `html2canvas` + `jsPDF`; legacy Edge Function is unused and malformed                |
| **Email Integration**         | Wired to Mailgun via Edge Function; runtime delivery and secrets are **unverified**                          |
| **Automated Tests**           | Scaffolded with Vitest, but only 1 placeholder test exists                                                   |

### Audit Verdict

The project is a **functional MVP HR dashboard** covering authentication, employee CRUD, monthly attendance tracking, client-side offer/confirmation letter PDF export, basic event announcements with Mailgun email dispatch, and a dashboard overview. Before production use, the highest-priority gaps to address are: securing Edge Functions (`verify_jwt` and removing hardcoded credentials from `seed-admin`), adding RBAC/proper RLS scoping if multiple user types will exist, unifying branding/currency, completing activity logging and event edit/delete, adding proper form validation and query error states, and writing real tests.

---

## 12. Milestone 2 (`M11` / `v2.1`) — Public Website & Marketing Pages

See [m11-final-implementation-report.md](./m11-final-implementation-report.md) for the complete 8-part Final Implementation Report.

| Area | Implemented Files | Status |
| --- | --- | --- |
| **Routing & Public Layout (`M11-02`)** | `src/App.tsx`, `src/lib/routing.ts`, `src/components/ProtectedRoute.tsx`, `src/components/public/PublicLayout.tsx` | ✅ Completed |
| **Shared Public Components (`M11-03`)** | `src/components/public/{PublicNavbar,MobileNavigation,PublicFooter,PageHeader,SectionHeading,FeatureCard,CTASection,FAQAccordion}.tsx` | ✅ Completed |
| **Public Pages (`M11-04`–`M11-06`, `M11-08`)** | `src/pages/public/{HomePage,AboutPage,FeaturesPage,FAQPage}.tsx` | ✅ Completed |
| **Contact Page (`M11-07`)** | `src/pages/public/ContactPage.tsx`, `src/lib/validation/contact.ts` | 🟡 Partially Completed (validated UI & honest unconfigured notice; backend endpoint pending) |
| **Legal Drafts (`M11-09`, `M11-10`)** | `src/pages/public/{PrivacyPage,TermsPage}.tsx` | 🟡 Partially Completed (drafts complete; legal/company confirmation pending) |
| **SEO, Accessibility & Lazy Loading (`M11-11`)** | `src/hooks/useDocumentMeta.ts`, `index.html`, `src/index.css`, `src/App.tsx`, `src/components/public/PublicLayout.tsx` | ✅ Completed |
| **Tests & Verification (`M11-12`)** | `ContactPage.test.tsx`, `PublicNavbar.test.tsx`, `useDocumentMeta.test.ts`, `routing.test.ts`, `ProtectedRoute.test.tsx`, `e2e/smoke.spec.ts` | ✅ Completed (`84/84` unit tests, `tsc`, build pass; live Playwright & 5 pre-existing lint errors outside M11 noted) |
