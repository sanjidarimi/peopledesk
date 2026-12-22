# PeopleDesk — Project Roadmap & Architecture (`docs/project-roadmap.md`)

Comprehensive gap analysis, product scope, technical architecture, and transformation roadmap for evolving **PeopleDesk / TechZaa HR Dashboard** into an integrated **Employee, Project, and Task Management Platform**.

> **Related Documentation:**
> - Current audit: [`completed.md`](../completed.md)
> - Role permissions matrix: [`docs/role-permissions.md`](./role-permissions.md)
> - Database schema & RLS design: [`docs/database-design.md`](./database-design.md)
> - Implementation milestones: [`docs/milestones.md`](./milestones.md)
> - MVP v1.0 scope: [`docs/mvp-scope.md`](./mvp-scope.md)

---

## 1. Executive Summary

The existing codebase is a working React + TypeScript + Vite + Supabase **single-admin HR MVP**. To transform it into a real-world multi-user **Workforce & Project Management SaaS platform** without rebuilding what already works, we will:

1. **Preserve** existing UI/UX foundations (`shadcn/ui`, Tailwind CSS, TanStack React Query, Supabase, client-side PDF generation).
2. **Harden** security first by introducing exactly **two primary account roles** (`admin`, `employee`), linking `auth.users` to `employees`, tightening RLS policies, and enabling JWT verification on Edge Functions.
3. **Layer on** Project Management, Task Management (Kanban + List + My Tasks), comments, and in-app notifications as the core MVP v1.0 expansion.
4. **Follow up** with structured HR modules (Departments, Designations, Leave, Documents, Holidays, Shifts, Payroll) and Analytics (`recharts`) in phased v1.1–v2.0 releases.

---

## 2. Phase One: Existing Project Gap Analysis

Grounded in [`completed.md`](../completed.md) and direct inspection of the repository:

| Area | Current State | Status | Improvements Required | Priority |
| --- | --- | --- | --- | --- |
| **Authentication** | Supabase email/password login, session persistence in `localStorage`, sign-out, password update (`src/hooks/useAuth.ts`, `src/pages/LoginPage.tsx`, `src/pages/SettingsPage.tsx`) | Already Implemented | Add forgot/reset password flow, admin-triggered invite/account creation, and profile hydration | P0 |
| **Authorization & RBAC** | Binary auth only (`user` vs `null`). No roles table; any authenticated user has full access | Not Implemented | Add `profiles` (`admin` \| `employee`), link `employees.user_id`, add route guards and contextual Project Manager role | P0 |
| **Database & RLS Security** | 4 tables (`employees`, `attendance`, `events`, `activity_log`) with `USING (true)` policies for `authenticated` | Requires Improvement | Replace all `USING (true)` policies with role- and membership-scoped RLS + helper functions + update guards | P0 |
| **Edge Functions** | `send-event-email` (Mailgun), `generate-offer-letter` (unused, broken xref), `seed-admin` (hardcoded creds). All have `verify_jwt = false` | Partially Implemented | Enable `verify_jwt = true`, validate `is_admin()`, remove hardcoded credentials, deprecate `generate-offer-letter` | P0 |
| **Employee Management** | Full CRUD, search, type filter, profile modal (`src/pages/EmployeesPage.tsx`, `src/hooks/useEmployees.ts`) | Partially Implemented | Add `zod` + `react-hook-form` validation, `status` field, `facebook_profile` display, login invite action, consistent currency, `employee_directory` view | P0 |
| **Employee Self-Service** | No employee-facing portal | Not Implemented | Build Employee Dashboard, My Profile (safe fields), My Attendance, Directory, My Tasks | P0 |
| **Departments & Designations** | Free-text `role` column only on `employees` | Not Implemented | Add normalized `departments` & `designations` tables while keeping existing `role` string compatible | P1 |
| **Dashboard** | 4 stat cards (Total, Present, Absent, Upcoming Events) + upcoming events & recent activity (`src/pages/DashboardPage.tsx`) | Already Implemented | Add Admin project/task KPIs and build separate scoped Employee Dashboard | P0 |
| **Attendance** | Monthly grid with click-to-cycle statuses (`present`, `late`, `absent`, `leave`, `weekend`) (`src/pages/AttendancePage.tsx`) | Already Implemented | Tighten RLS (employees read own), remove unused import, add CSV export & summary row later | P0 / P2 |
| **Leave Management** | `leave` status exists on attendance enum; no request/approval workflow | Not Implemented | Add `leave_requests` (P1) and `leave_balances` (P2) with approval workflow | P1 / P2 |
| **Offer / Confirmation Letters** | Working client-side multi-page A4 PDF export (`src/pages/OfferLettersPage.tsx`) | Already Implemented | Unify branding (`PeopleDesk`) & currency; optional DB history in v2.0 | P1 / P3 |
| **Events & Email** | Create, preview, list, invoke Mailgun Edge Function (`src/pages/EventsPage.tsx`) | Partially Implemented | Add edit/delete UI/hooks, switch Mailgun to BCC + HTML template, verify secrets | P1 |
| **Activity Log** | Table & Dashboard widget exist; only `send-event-email` writes entries | Partially Implemented | Evolve `activity_log` with `actor_id`, `entity_type`, `entity_id`, `project_id`; add DB triggers | P1 |
| **Project Management** | None | Not Implemented | Build `projects`, `project_members`, `project_milestones`, `project_attachments`, `project_discussions` | P0 / P1 |
| **Task Management** | None | Not Implemented | Build `tasks`, `task_assignees`, Kanban board, list view, detail drawer, `My Tasks`, subtasks | P0 / P1 |
| **Collaboration & Notifications** | None | Not Implemented | Build `task_comments`, in-app `notifications` bell, `@mentions`, deadline reminders | P0 / P2 |
| **File Storage & Documents** | Profile image is a raw URL text input; no Storage buckets | Not Implemented | Configure Supabase Storage buckets with path-based RLS & signed URLs | P2 |
| **Payroll & HR Ops** | Salary stored as a single numeric column on `employees` | Not Implemented | Add `holidays`, `work_schedules` (P2), `salary_records` payroll ledger (P3) | P2 / P3 |
| **Theme & Error Handling** | Theme toggle resets on reload; no Error Boundary or query error UI | Partially Implemented | Persist theme in `localStorage`; add `ErrorBoundary` and query error states | P0 |
| **Testing & Deployment** | Vitest configured; only 1 placeholder test (`src/test/example.test.ts`) | Not Implemented | Add unit tests, RLS verification tests, E2E smoke tests, and deployment checklist | P0 / P3 |

---

## 3. Product Scope & Key Architectural Decisions

1. **Two Primary Account Roles Only:** `admin` and `employee`. Project Managers are modeled contextually via `project_members.member_role = 'manager'` so an employee can manage one project while contributing normally to another.
2. **Standalone Tasks Supported:** `tasks.project_id` is nullable. Project-related tasks always link to a project (and enforce project membership for assignees); standalone tasks support internal non-project work and personal employee todos.
3. **Single Unified Activity Log:** Evolve the existing `public.activity_log` table with optional relational columns (`actor_id`, `entity_type`, `entity_id`, `project_id`, `metadata`) instead of creating separate redundant audit tables.
4. **No Real-Time Chat:** Collaboration focuses on structured task comments, `@mentions`, project updates/discussions, and in-app notifications—never Slack-like messaging.
5. **Client-side PDF Export Retained:** Keep `html2canvas` + `jsPDF` in `OfferLettersPage.tsx` and deprecate the unused, malformed `generate-offer-letter` Edge Function.
6. **Brand & Currency Unification:** Standardize app title/branding to `PeopleDesk` and centralize currency formatting in `src/lib/format.ts` instead of mixing `$`, `BDT`, and `USD`.

---

## 4. Recommended Frontend Architecture

```text
src/
├── App.tsx                       # QueryClient, ErrorBoundary, BrowserRouter, role-gated routes
├── components/
│   ├── AppSidebar.tsx            # Role-aware navigation (Admin vs Employee sections)
│   ├── DashboardLayout.tsx       # Header with SidebarTrigger, NotificationBell, user menu
│   ├── ErrorBoundary.tsx         # Global React error fallback
│   ├── ProtectedRoute.tsx        # Guards authenticated & admin-only routes
│   ├── NotificationBell.tsx      # Popover listing unread notifications + mark-all-read
│   ├── projects/                 # ProjectCard, ProjectFormDialog, ManageMembersDialog, MilestoneList
│   ├── tasks/                    # KanbanBoard, TaskCard, TaskTableView, TaskFormDialog, TaskDetailDrawer, TaskComments
│   └── ui/                       # Existing shadcn/ui primitives
├── hooks/
│   ├── useAuth.ts                # Session + profile (role, is_active) + employee_id
│   ├── useEmployees.ts           # Existing CRUD + directory & invite hooks
│   ├── useAttendance.ts          # Existing monthly attendance + my-attendance
│   ├── useEvents.ts              # Existing + edit/delete
│   ├── useActivityLog.ts         # Existing + project/entity filters
│   ├── useProjects.ts            # Projects & project_members CRUD
│   ├── useTasks.ts               # Tasks, assignees, Kanban move, My Tasks
│   ├── useTaskComments.ts        # Comments & mentions
│   ├── useNotifications.ts       # Inbox fetch & mark read
│   ├── useDepartments.ts         # v1.1
│   ├── useLeaveRequests.ts       # v1.1
│   └── useTheme.ts               # Updated with localStorage persistence
├── lib/
│   ├── format.ts                 # Currency, date, overdue helpers
│   ├── utils.ts                  # Existing cn() helper
│   └── validation/               # Zod schemas (employee, project, task, leave, event)
└── pages/
    ├── LoginPage.tsx             # Login + forgot/reset password
    ├── DashboardPage.tsx         # Admin dashboard (HR + Projects + Tasks KPIs)
    ├── EmployeesPage.tsx         # Admin employee CRUD + invite
    ├── DirectoryPage.tsx         # Safe non-private directory view
    ├── AttendancePage.tsx        # Admin monthly attendance grid
    ├── OfferLettersPage.tsx      # Existing client-side PDF generator
    ├── EventsPage.tsx            # Admin events & Mailgun dispatch
    ├── ProjectsPage.tsx          # Scoped project list (search/filter/sort)
    ├── ProjectDetailPage.tsx     # Overview, Tasks (Kanban/List), Milestones, Members, Activity, Docs
    ├── TasksPage.tsx             # Global/admin task view & standalone tasks
    ├── MyTasksPage.tsx           # Employee assigned tasks dashboard
    ├── SettingsPage.tsx          # Theme, password, Mailgun status
    └── employee/
        ├── EmployeeDashboardPage.tsx
        ├── MyProfilePage.tsx
        └── MyAttendancePage.tsx
```

---

## 5. Backend, Security & Operational Architecture

- **Database Migrations:** Sequential, version-controlled SQL migrations inside `supabase/migrations/` (`001` through `010`). Never edit the initial baseline migration.
- **Row Level Security:** Every table enforces `ENABLE ROW LEVEL SECURITY` using `SECURITY DEFINER` helper functions (`is_admin`, `current_employee_id`, `is_project_member`, `is_project_manager`, `can_view_task`).
- **Secure RPCs:** Use `SECURITY DEFINER` functions for sensitive atomic operations (`update_my_profile`, `move_task_kanban`).
- **Edge Functions:**
  - `send-event-email` — hardened with `verify_jwt = true`, `is_admin()` check, BCC, HTML template.
  - `invite-employee` — admin-only user invitation linking `auth.users` ↔ `employees`.
  - `send-deadline-reminders` *(v1.2)* — scheduled cron function creating deadline notifications.
  - `seed-admin` — remove hardcoded credentials / exclude from production.
- **Input Validation:** Mirror client-side `zod` schemas with PostgreSQL `CHECK`, `UNIQUE`, and `NOT NULL` constraints.
- **Storage:** Private buckets (`employee-documents`, `project-attachments`, `task-attachments`) served via short-lived signed URLs.

---

## 6. High-Level Release Roadmap

| Release | Target Scope | Milestones |
| --- | --- | --- |
| **MVP (v1.0)** | Secure Admin/Employee RBAC, hardened Employee CRUD & Self-Service, Projects & Members, Tasks, Kanban, List View, My Tasks, Task Comments, In-App Notifications, Dashboard integration | M01, M02, M03, M05, M06, M08 *(P0 subset)*, M10 *(baseline tests)* |
| **v1.1** | Departments & Designations, Leave Requests & Approvals, Event Edit/Delete & HTML Mailgun, Milestones, Subtasks, Unified Activity Feed | M04, M07 |
| **v1.2** | Project Discussions, `@mentions`, Deadline Reminders, File Storage Uploads, Employee Documents Vault, Holidays, Work Schedules, Leave Balances | M08 *(P2 subset)*, M09 *(P2 subset)* |
| **v2.0** | Payroll / Salary Records, Payslips, Executive `recharts` Analytics, Offer Letter History, Full Playwright E2E Suite | M09 *(P3 subset)*, M10 *(full)* |

---

## 7. Testing & Production Readiness Strategy

1. **Unit & Schema Tests (Vitest):** Validation schemas (`zod`), currency/date/overdue helpers, role/permission utility functions.
2. **Database & RLS Security Matrix Tests:** Verify every table against 4 identities: `unauthenticated`, `admin`, `employee (project member / assignee)`, and `employee (non-member)`. Confirm zero leakage of `salary`, private docs, unassigned projects, or unauthorized mutations.
3. **Functional & Integration Tests:** Auth lifecycle, employee CRUD & invite, project CRUD & PM vs member rules, task creation/assignment/membership trigger, Kanban reordering, comment posting, notification creation/read.
4. **UI & Responsiveness:** Verify desktop & mobile sidebar navigation, Kanban horizontal scrolling, modal/drawer ergonomics, loading skeletons, empty states, and error states.
5. **Production Checklist:**
   - Environment variables set (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
   - Edge Function secrets set (`MAILGUN_API_KEY`, `MAILGUN_DOMAIN`).
   - `verify_jwt = true` confirmed on all production Edge Functions.
   - `seed-admin` removed or disabled before go-live.
   - Automated daily PostgreSQL backups enabled in Supabase.
   - `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
