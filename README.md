# PeopleDesk — HRMS, Project & Task Management Platform

PeopleDesk is a full-stack internal operations platform built with React, TypeScript, Tailwind CSS, shadcn/ui, TanStack React Query, and Supabase. It combines Human Resource Management (HRMS), project collaboration, task management (Kanban & List), notifications, document storage, payroll, and analytics under a strict two-role RBAC model.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 5, React Router v6, Tailwind CSS, shadcn/ui (Radix UI), Lucide Icons
- **State & Forms:** TanStack React Query v5, React Hook Form, Zod
- **Data Viz & PDF:** Recharts, jsPDF, html2canvas
- **Backend / Database:** Supabase (PostgreSQL, Auth, Row Level Security, Storage, Deno Edge Functions)
- **Testing:** Vitest, Testing Library (`jsdom`), Playwright (E2E smoke specs)

---

## Role Model

PeopleDesk enforces **two primary application roles** in `public.profiles.role`, plus contextual project-level membership in `public.project_members`:

| Role | Scope |
| --- | --- |
| **`admin`** | Full access across employees, departments, designations, attendance, leave approvals, holidays/shifts, payroll, events, projects, tasks, reports, and system activity logs. |
| **`employee`** | Scoped self-service access to own HR profile, attendance, leave requests/balances, released (`paid`) payslips, shared documents, team directory (`employee_directory` view without private fields), assigned projects, and authorized tasks. |
| **Project Manager** *(contextual)* | An `employee` with `member_role = 'manager'` on a specific project can manage that project's metadata, regular members, milestones, and tasks. |

See [`docs/role-permissions.md`](./docs/role-permissions.md) and [`docs/database-design.md`](./docs/database-design.md) for the complete matrix and schema.

---

## Key Features

- **HRMS:** Employees CRUD (with department/designation/shift assignment), Employee Directory (`employee_directory` view), Departments & Designations, Monthly Attendance Grid (sticky totals + CSV export), Leave Requests & auto-deducted Leave Balances, Holidays & Work Schedules, Appointment/Confirmation Letter PDF generator, Events & Mailgun BCC HTML email dispatch.
- **Projects & Tasks:** Projects listing & detail views (Overview, Members, Tasks Kanban/List, Milestones, Discussions, Documents, Activity), multi-employee task assignment, standalone tasks, atomic `move_task_kanban` RPC, subtasks/checklists, `@mention` comments, and employee `My Tasks` page.
- **Collaboration & Files:** In-app `NotificationBell` with unread badge & polling, private Supabase Storage buckets with short-lived signed URLs, Employee Documents vault with `is_visible_to_employee` toggle, and avatar uploads.
- **Payroll & Analytics:** Monthly `salary_records` ledger (generated `net_salary`, Draft/Paid workflow, CSV export, PDF payslips), Admin `ReportsPage` (`recharts`), and formula-injection-safe CSV export utility (`src/lib/csv.ts`).

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase project values:
   ```bash
   cp .env.example .env.local
   ```
   Required frontend variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Vite serves the app at `http://localhost:8080`.

---

## Supabase Migrations & Edge Functions

Apply migrations in chronological order (`supabase/migrations/`) via the Supabase CLI or SQL Editor:

1. `20260306152000_57bffc48-d1b2-416d-a4af-e37fc0596a15.sql` — Baseline HR schema
2. `20260307000001_identity_rbac_and_rls.sql` — Profiles, RBAC helpers, `employee_directory`, scoped RLS, update guard
3. `20260307000002_employee_self_service_rpc.sql` — `update_my_profile` RPC
4. `20260307000003_projects_and_members.sql` — Projects, members & RLS
5. `20260307000004_departments_designations_and_leave.sql` — Departments, designations, leave requests & RLS
6. `20260307000005_tasks_and_assignees.sql` — Tasks, assignees, RLS, progress/guard triggers & `move_task_kanban` RPC
7. `20260307000006_milestones_subtasks_and_activity_log.sql` — Milestones, subtasks, unified `activity_log` & audit triggers
8. `20260307000007_comments_and_notifications.sql` — Task comments, notifications & triggers
9. `20260307000008_project_discussions.sql` — Project discussions & `@mention` trigger upgrade
10. `20260307000009_storage_documents_hr_ops.sql` — Storage buckets, path-based RLS, documents, leave balances, holidays & shifts
11. `20260307000010_salary_records_payroll.sql` — Payroll ledger, RLS & `mark_payroll_paid` RPC

**Edge Function Secrets** (`supabase secrets set`):
- `MAILGUN_API_KEY` & `MAILGUN_DOMAIN` (for `send-event-email`)
- `CRON_SECRET` (for `send-deadline-reminders`)

After applying migrations to a live project, regenerate TypeScript types:
```bash
supabase gen types typescript --project-id <project-id> > src/integrations/supabase/types.ts
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build production bundle (with `React.lazy` code splitting) |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run test` | Run Vitest unit & component tests |
| `npx tsx scripts/verify-rls.ts` | Run automated RLS & Edge Function checks (staging/local) |

---

## Production Deployment Checklist

- [ ] `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` configured in hosting environment
- [ ] All 11 SQL migrations applied cleanly in order and `types.ts` regenerated
- [ ] Edge Function secrets set (`MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `CRON_SECRET`)
- [ ] `verify_jwt = true` confirmed on user-facing production Edge Functions (`send-event-email`)
- [ ] `seed-admin` removed or disabled before production go-live
- [ ] Automated daily PostgreSQL backups & PITR policy reviewed in Supabase Dashboard
- [ ] `pg_cron` schedule configured for `send-deadline-reminders` (optional)
- [ ] `docs/security-verification.md` / `scripts/verify-rls.ts` passed against staging
- [ ] CI workflow (`.github/workflows/ci.yml`) green on `main`
