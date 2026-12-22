# Role Permissions & Access Control (`docs/role-permissions.md`)

This document defines the authorization model for **PeopleDesk**, enforcing **exactly two primary application account roles** (`admin` and `employee`) while handling **Project Managers** via project-level membership rather than introducing additional account roles.

> **Core Security Principle:** Frontend route guards and hidden buttons are UX conveniences only. Every permission below **must** be enforced by PostgreSQL Row Level Security (RLS), database constraints, and JWT-verified Supabase Edge Functions / `SECURITY DEFINER` RPCs.

---

## 1. Account Roles & Contextual Scopes

| Role / Scope | Where Stored | Description |
| --- | --- | --- |
| **Administrator (`admin`)** | `public.profiles.role = 'admin'` | Full system owner. Manages employees, HR operations, projects, tasks, settings, reports, and system-wide logs. |
| **Employee (`employee`)** | `public.profiles.role = 'employee'` | Standard employee account. Linked 1-to-1 to a row in `public.employees` via `employees.user_id`. Access is strictly scoped to own HR data, assigned projects, and authorized tasks. |
| **Project Manager (Contextual)** | `public.project_members.member_role = 'manager'` | Not a new account role. An `employee` assigned as manager of a specific project gains elevated project-level permissions **only within that project**. |
| **Project Member (Contextual)** | `public.project_members.member_role = 'member'` | An `employee` participating in a specific project with standard collaboration permissions. |

### Why Only Two Account Roles?
- Keeps `auth.users` / `profiles` simple and auditable.
- Allows an employee to be a Project Manager on Project A and a regular Contributor on Project B without changing their account role.
- Eliminates role-sprawl (`hr`, `team_lead`, `pm`, `manager`, `super_admin`) until a genuine business need arises.

---

## 2. Helper Functions Used by RLS

To keep RLS policies fast, readable, and non-recursive, define these SQL helper functions (`STABLE SECURITY DEFINER SET search_path = public`):

| Function | Signature | Purpose |
| --- | --- | --- |
| `current_app_role()` | `() RETURNS app_role` | Returns `profiles.role` for `auth.uid()`. |
| `is_admin()` | `() RETURNS BOOLEAN` | Returns `true` if `current_app_role() = 'admin'`. |
| `current_employee_id()` | `() RETURNS UUID` | Returns `employees.id` where `employees.user_id = auth.uid()`. |
| `is_project_member(p_project_id UUID)` | `(UUID) RETURNS BOOLEAN` | Returns `true` if `is_admin()` OR a row exists in `project_members` for `(p_project_id, current_employee_id())`. |
| `is_project_manager(p_project_id UUID)` | `(UUID) RETURNS BOOLEAN` | Returns `true` if `is_admin()` OR `project_members.member_role = 'manager'` for `(p_project_id, current_employee_id())`. |
| `is_task_assignee(p_task_id UUID)` | `(UUID) RETURNS BOOLEAN` | Returns `true` if a row exists in `task_assignees` for `(p_task_id, current_employee_id())`. |
| `can_view_task(p_task_id UUID)` | `(UUID) RETURNS BOOLEAN` | `true` if `is_admin()`, or task belongs to a project where user is a member, or (standalone task) user is an assignee or creator. |

---

## 3. Module-Level Permission Matrix

Legend: **Full** = create/read/update/delete all | **Scoped** = restricted to authorized rows | **Own** = only records belonging to `current_employee_id()` | **Read** = view only | **None** = denied.

### 3.1 Authentication & Account

| Capability | Administrator | Employee | Enforcement |
| --- | --- | --- | --- |
| Sign in / Sign out | Own | Own | Supabase Auth |
| Change own password | Own | Own | `supabase.auth.updateUser` |
| Reset forgotten password | Own | Own | Supabase Auth email flow |
| Provision / invite new Employee account | Full | None | Admin-only Edge Function (`verify_jwt = true` + `is_admin()` check) |
| Change user account role (`admin`/`employee`) | Full (except self-demotion guard) | None | RLS / RPC check (`is_admin()`) |
| Deactivate / disable Employee account | Full | None | Admin-only Edge Function + `employees.status` |

### 3.2 Employee Management & HR Data

| Capability | Administrator | Employee | Enforcement / Exceptions |
| --- | --- | --- | --- |
| View employee directory (non-private fields: name, role, dept, avatar, email, social links) | Full | Read (directory view only) | **Critical:** Never expose `salary`, bank details, personal ID, or private HR docs to other employees. Use a restricted SQL view (`employee_directory`) or column separation. |
| View full employee HR record (incl. `salary`, `status`, `join_date`) | Full | Own | RLS on `employees` (`is_admin() OR user_id = auth.uid()`). |
| Create / edit / delete employee | Full | None | RLS (`is_admin()`). |
| Update permitted personal profile fields (avatar, GitHub, LinkedIn, Discord, Facebook, phone) | Full | Own (allow-listed fields only) | RPC `update_my_profile(...)` or column-level trigger preventing employees from altering `salary`, `role`, `department_id`, `designation_id`, `employee_type`, `status`, `join_date`, or `user_id`. |
| Manage departments & designations | Full | Read | RLS: `SELECT` for authenticated; `INSERT/UPDATE/DELETE` for `is_admin()`. |
| Upload / view / delete employee documents | Full | Read own (non-admin-only docs) | Storage bucket RLS + `employee_documents` table RLS. |
| View / generate offer, appointment & confirmation letters | Full | None (or Read own if explicitly shared later) | Admin-only route + RLS. |
| Manage salary & payroll records | Full | Read own (released payslips only) | RLS on `salary_records`. |

### 3.3 Attendance, Leave, Holidays & Work Schedules

| Capability | Administrator | Employee | Enforcement |
| --- | --- | --- | --- |
| View attendance records | Full | Own | RLS on `attendance` (`is_admin() OR employee_id = current_employee_id()`). |
| Mark / edit / bulk-update attendance | Full | None | RLS (`is_admin()`). *(Optional future self-service check-in via dedicated RPC only.)* |
| View holidays & work schedules | Full | Read | RLS: `SELECT` for authenticated; write for `is_admin()`. |
| Submit leave request | Full (on behalf if needed) | Own | RLS `INSERT` with `employee_id = current_employee_id()` and initial `status = 'pending'`. |
| Cancel own pending leave request | Full | Own (`status = 'pending'` only) | RLS `UPDATE`/`DELETE` guard. |
| Approve / reject leave request | Full | None | RLS / RPC (`is_admin()`), updates `leave_balances` atomically. |
| View leave balances | Full | Own | RLS (`is_admin() OR employee_id = current_employee_id()`). |

### 3.4 Events, Announcements & Notifications

| Capability | Administrator | Employee | Enforcement |
| --- | --- | --- | --- |
| Create / edit / delete events | Full | None | RLS (`is_admin()`). |
| Send event emails (`send-event-email` Edge Function) | Full | None | Edge Function verifies JWT + `is_admin()` check. |
| View published events / announcements | Full | Read (if `send_to_all` or in `recipients`) | RLS on `events`. |
| View / mark-read own in-app notifications | Full (own notifications) | Own | RLS (`recipient_id = current_employee_id()` or `user_id = auth.uid()`). |
| Create system notifications | Edge Function / Trigger / Admin | Only via triggers/RPCs (e.g., `@mention`, comment) | Prevent arbitrary notification spoofing across users. |

### 3.5 Project Management (Project-Level Permissions)

| Capability | Administrator | Project Manager (`member_role = 'manager'`) | Project Member (`member_role = 'member'`) | Non-Member Employee |
| --- | --- | --- | --- | --- |
| View project list & details | All | Assigned only | Assigned only | **None** |
| Create new project | Yes | No | No | No |
| Edit project metadata (name, description, cover, dates, priority, status) | Yes | Yes *(except changing ownership/archiving/deleting)* | No | No |
| Archive / restore / delete project | Yes | No | No | No |
| Assign / change Project Manager | Yes | No | No | No |
| Add / remove regular project members (`member_role = 'member'`) | Yes | Yes (within own managed project) | No | No |
| Create / edit / delete project milestones | Yes | Yes | Read only | No |
| Upload project attachments & documents | Yes | Yes | Yes (if project active) | No |
| Delete project attachments | Yes | Yes | Own uploads only | No |
| Post project discussions / updates | Yes | Yes | Yes | No |
| View project activity feed | All | Assigned projects | Assigned projects | No |

### 3.6 Task Management (Task-Level Permissions)

| Capability | Administrator | Project Manager (in task's project) | Assigned Employee | Unassigned Project Member | Non-Member Employee |
| --- | --- | --- | --- | --- | --- |
| View task details | All | Yes | Yes | Yes (project visibility) | **None** |
| Create task in project | Yes | Yes | No *(unless policy enables contributor creation in later phase)* | No | No |
| Create standalone task (no project) | Yes | N/A | Own personal task (assigned to self) | N/A | Own personal task |
| Edit task title, description, priority, dates, project | Yes | Yes | No | No | No |
| Assign / unassign employees on task | Yes | Yes (within project members) | No | No | No |
| Update task `status` (Kanban drag / status change) | Yes | Yes | Yes *(permitted transitions: `todo` ↔ `in_progress` ↔ `in_review` → `completed`)* | No | No |
| Toggle / check off subtasks | Yes | Yes | Yes | No | No |
| Add / delete subtasks | Yes | Yes | Yes (on own assigned task) | No | No |
| Post task comments / `@mentions` | Yes | Yes | Yes | Yes | No |
| Edit / delete task comments | All | Own comments (delete any in project if needed) | Own comments only | Own comments only | No |
| Upload task attachments | Yes | Yes | Yes | Yes | No |
| Delete task attachments | All | Any in project | Own uploads only | Own uploads only | No |
| Delete task | Yes | Yes | No | No | No |
| View `My Tasks` page | Own assigned (or switch to All) | Own assigned | Own assigned | Own assigned | Own assigned |

### 3.7 Reports, Analytics & System Settings

| Capability | Administrator | Employee | Enforcement |
| --- | --- | --- | --- |
| View Admin Dashboard & org-wide KPIs | Full | None | Route guard + RLS scoping |
| View Employee Dashboard (own tasks, attendance, assigned projects) | Full (can preview) | Own | Scoped queries |
| View HR / Payroll / Utilization Reports | Full | None | Admin-only route + RLS |
| View system-wide `activity_logs` | Full | None | RLS (`is_admin()`) |
| Manage application settings & Mailgun config | Full | None | Admin-only route |

---

## 4. Critical Authorization & Edge-Case Rules

1. **No Frontend-Only Enforcement:** Every table in `public` must have `ENABLE ROW LEVEL SECURITY` with explicit policies. No table may keep `USING (true)` for `authenticated` once multi-user employee logins are enabled.
2. **Prevent Privilege Escalation on `employees` / `profiles`:** Employees must never be able to execute `UPDATE profiles SET role = 'admin'` or `UPDATE employees SET salary = 999999`. Enforce via `WITH CHECK` policies and/or a `BEFORE UPDATE` trigger when `NOT is_admin()`.
3. **Standalone Tasks Decision:** Standalone tasks (`tasks.project_id IS NULL`) are **supported** for internal operational work (e.g., "Prepare quarterly report" or personal employee todos). When `project_id IS NULL`, only `is_admin()`, `created_by = auth.uid()`, or assigned employees may view/interact with the task.
4. **Cross-Project Assignment Integrity:** A trigger or RPC check should ensure non-admin project assignees in `task_assignees` are members of the task's `project_id` (when `project_id IS NOT NULL`).
5. **Edge Function Security:** Flip `verify_jwt = true` for `send-event-email` and any new admin Edge Functions (e.g., `invite-employee`). Inside each function, validate the caller's JWT and confirm `is_admin()` before performing privileged operations using the service role key. Remove or restrict `seed-admin` from production deployments and eliminate hardcoded credentials.
6. **File Storage Isolation:** Supabase Storage buckets (`employee-documents`, `project-attachments`, `task-attachments`, `avatars`) must enforce path-based RLS matching the corresponding database record permissions. Use signed URLs for private HR documents.
7. **Deactivated Employees:** When `employees.status = 'inactive'` or `'terminated'`, block new project/task assignments and revoke session access via Supabase Admin API (`ban_duration`) where appropriate.
