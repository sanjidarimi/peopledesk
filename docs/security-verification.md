# RLS & Edge Function Security Verification (`docs/security-verification.md`)

Repeatable checklist and script guide confirming every database table, Storage bucket, RPC, and Edge Function enforces [`docs/role-permissions.md`](./role-permissions.md).

## 1. Security Personas

| Persona | Auth Context | Expected Access |
| --- | --- | --- |
| **Unauthenticated** | No JWT / `anon` key only | Denied on all tables, views, RPCs, private Storage buckets, and JWT-verified Edge Functions (`401`). |
| **Admin** | `profiles.role = 'admin'`, `is_active = true` | Full read/write across HRMS, Departments, Designations, Leave, Holidays, Shifts, Payroll, Projects, Tasks, Milestones, Discussions, Notifications, Activity Log, and Edge Functions. |
| **Employee (Member / Assignee)** | `profiles.role = 'employee'`, linked via `employees.user_id` | Reads own HR row, `employee_directory` (no `salary`), own attendance/leave/balances/paid payslips, assigned projects & tasks, project discussions/activity log. Updates only `status`/`position`/`progress` on assigned tasks. Cannot modify `salary`, `role`, `department_id`, `designation_id`, `priority`, or delete tasks. |
| **Employee (Non-Member)** | `profiles.role = 'employee'`, not in target project/task | Sees zero rows for unassigned projects, tasks, comments, attachments, discussions, and project activity logs. Gets `403` calling `send-event-email` or `invite-employee`. |

## 2. Verification Matrix

### Database & RLS
- [ ] **Employees (`public.employees`)**
  - Non-member employee cannot `SELECT` another employee's row.
  - Employee updating own `salary`, `role`, `department_id`, `designation_id`, `status`, or `employee_code` raises `42501` via `trg_employees_update_guard`.
  - `public.employee_directory` returns non-private columns only (no `salary`, `phone`, `address`, `emergency_contact`, `date_of_birth`).
- [ ] **Departments, Designations & Leave (`M4-02`)**
  - Employee can `SELECT` departments/designations, cannot `INSERT`/`UPDATE`/`DELETE`.
  - Employee can `SELECT`/`INSERT` own `'pending'` leave request and cancel it (`status = 'cancelled'`).
  - Employee cannot self-approve a request or view another employee's leave request.
- [ ] **Projects & Tasks (`M3-02`, `M5-02`–`M5-04`)**
  - Non-member employee sees 0 rows in `projects`, `project_members`, `tasks`, `task_assignees`.
  - Assigning a non-member to a project task is rejected by `trg_task_assignees_membership`.
  - Assignee can change `status` / `position` / `progress` via `UPDATE` or `move_task_kanban`, but receives `42501` altering `title`, `priority`, or `due_date`.
  - Unassigned member calling `move_task_kanban` receives `42501`.
- [ ] **Milestones, Subtasks & Activity Log (`M7-03`)**
  - Regular member can `SELECT` milestones and project-scoped `activity_log` rows, but cannot modify milestones or read global HR `activity_log` entries (`project_id IS NULL`).
- [ ] **Comments, Discussions & Notifications (`M8-01`, `M8-07`)**
  - Users can `SELECT`/`UPDATE` (`is_read`, `read_at` only) their own `notifications`; client `INSERT` is rejected.
  - Non-members cannot view or post in `project_discussions` or `task_comments`.
- [ ] **Storage & Payroll (`M9-01`, `M9-02`, `M9-08`)**
  - Private buckets (`employee-documents`, `project-attachments`, `task-attachments`) deny raw public URL access.
  - Employee cannot view `employee_documents` where `is_visible_to_employee = false`.
  - Employee cannot view `salary_records` where `status = 'draft'`, or any other employee's payslips.

### Edge Functions
- [ ] `POST /functions/v1/send-event-email` without JWT → `401`.
- [ ] `POST /functions/v1/send-event-email` with Employee JWT → `403`.
- [ ] `POST /functions/v1/send-deadline-reminders` without `CRON_SECRET` / service-role key → `401`.
- [ ] Confirm `seed-admin` is removed or disabled in production.

## 3. Running the Automated Script

Set environment variables pointing to a **local or staging** Supabase project (never run destructive checks against production):

```bash
VITE_SUPABASE_URL="https://<ref>.supabase.co" \
VITE_SUPABASE_PUBLISHABLE_KEY="<anon-key>" \
TEST_ADMIN_EMAIL="admin@example.com" \
TEST_ADMIN_PASSWORD="..." \
TEST_EMPLOYEE_EMAIL="employee@example.com" \
TEST_EMPLOYEE_PASSWORD="..." \
npx tsx scripts/verify-rls.ts
```

The script exits with code `0` when all executed security assertions pass and non-zero if any check fails.
