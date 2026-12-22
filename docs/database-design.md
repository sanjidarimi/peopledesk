# Database & Technical Architecture (`docs/database-design.md`)

This document defines the scalable PostgreSQL schema for **PeopleDesk**, evolving the existing Supabase migration (`supabase/migrations/20260306152000_57bffc48-d1b2-416d-a4af-e37fc0596a15.sql`) without rebuilding or losing existing data.

---

## 1. Existing Schema Summary (Baseline)

Already implemented in `supabase/migrations/20260306152000_57bffc48-d1b2-416d-a4af-e37fc0596a15.sql`:
- **Enums:** `public.employee_type` (`internship`, `part-time`, `full-time`), `public.attendance_status` (`present`, `late`, `absent`, `leave`, `weekend`).
- **Tables:**
  - `public.employees` (PK `id`, `full_name`, `role`, `email` UNIQUE, social links, `profile_image_url`, `join_date`, `employee_type`, `salary`, timestamps)
  - `public.attendance` (PK `id`, FK `employee_id → employees(id) ON DELETE CASCADE`, `date`, `status`, `UNIQUE(employee_id, date)`, timestamps)
  - `public.events` (PK `id`, `title`, `description`, `event_date`, `recipients UUID[]`, `send_to_all`, `email_sent`, timestamps)
  - `public.activity_log` (PK `id`, `action`, `details`, `created_at`) — *Note: kept and evolved into structured audit logging.*
- **Trigger Function:** `public.update_updated_at_column()`
- **Critical Gap:** No link between `auth.users` and `employees`, no `profiles` role table, and overly permissive RLS (`USING (true)` for any `authenticated` user).

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o| EMPLOYEES : "optional 1:1 (admin may not have HR row)"
    DEPARTMENTS ||--o{ EMPLOYEES : "has"
    DESIGNATIONS ||--o{ EMPLOYEES : "has"
    WORK_SCHEDULES ||--o{ EMPLOYEES : "assigned to"
    EMPLOYEES ||--o{ ATTENDANCE : "logs"
    EMPLOYEES ||--o{ LEAVE_REQUESTS : "submits"
    EMPLOYEES ||--o{ LEAVE_BALANCES : "holds"
    EMPLOYEES ||--o{ SALARY_RECORDS : "receives"
    EMPLOYEES ||--o{ EMPLOYEE_DOCUMENTS : "owns"
    EMPLOYEES ||--o{ PROJECT_MEMBERS : "joins"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has"
    PROJECTS ||--o{ PROJECT_MILESTONES : "tracks"
    PROJECTS ||--o{ PROJECT_ATTACHMENTS : "stores"
    PROJECTS ||--o{ PROJECT_DISCUSSIONS : "hosts"
    PROJECTS ||--o{ TASKS : "contains (optional)"
    TASKS ||--o{ TASK_ASSIGNEES : "assigned to"
    EMPLOYEES ||--o{ TASK_ASSIGNEES : "works on"
    TASKS ||--o{ TASK_SUBTASKS : "breaks into"
    TASKS ||--o{ TASK_COMMENTS : "discusses"
    TASKS ||--o{ TASK_ATTACHMENTS : "stores"
    TASKS ||--o{ TASK_ACTIVITY_LOGS : "audits"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
```

---

## 3. New & Evolved Enums

```sql
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');
CREATE TYPE public.employee_status AS ENUM ('active', 'on_leave', 'probation', 'inactive', 'terminated');
CREATE TYPE public.leave_type AS ENUM ('annual', 'sick', 'casual', 'unpaid', 'other');
CREATE TYPE public.leave_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE public.project_status AS ENUM ('planning', 'active', 'on_hold', 'completed', 'cancelled');
CREATE TYPE public.priority_level AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE public.project_member_role AS ENUM ('manager', 'member');
CREATE TYPE public.milestone_status AS ENUM ('pending', 'in_progress', 'completed', 'overdue');
CREATE TYPE public.task_status AS ENUM ('todo', 'in_progress', 'in_review', 'completed');
```

> **Note:** `project_status`, `priority_level`, `task_status`, etc. use clean `snake_case` values matching the existing `attendance_status` and `employee_type` conventions.

---

## 4. Detailed Table Design

### 4.1 Identity & Core Access

#### `public.profiles` *(New — P0)*
Links every authenticated `auth.users` account to an application role (`admin` or `employee`).
- **Columns:** `id UUID PK REFERENCES auth.users(id) ON DELETE CASCADE`, `email TEXT NOT NULL`, `role app_role NOT NULL DEFAULT 'employee'`, `full_name TEXT`, `avatar_url TEXT`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.
- **Relationships:** 1:1 with `auth.users`.
- **Indexes:** `idx_profiles_role` on `(role)`.
- **Unique Constraints:** `id` (PK), `email` (optional unique if synced).
- **RLS:** Users can `SELECT` own profile; `admin` can `SELECT`/`UPDATE` all. Only `admin` (via RPC/Edge Function) can modify `role`. Auto-created via trigger `on_auth_user_created` with default role `'employee'`.

### 4.2 HRMS Tables

#### `public.employees` *(Evolved — P0)*
Keep all existing columns to avoid breaking current UI; add relational columns via `ALTER TABLE`.
- **New Columns:**
  - `user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL` (links employee record to login account)
  - `department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL` *(Phase 2 / P1)*
  - `designation_id UUID REFERENCES public.designations(id) ON DELETE SET NULL` *(Phase 2 / P1)*
  - `work_schedule_id UUID REFERENCES public.work_schedules(id) ON DELETE SET NULL` *(Phase 3 / P2)*
  - `status employee_status NOT NULL DEFAULT 'active'`
  - `phone TEXT`, `address TEXT`, `emergency_contact TEXT`, `date_of_birth DATE`
  - `employee_code TEXT UNIQUE` (optional human-readable ID, e.g., `EMP-001`)
- **Indexes:** `idx_employees_user_id` on `(user_id)`, `idx_employees_department_id` on `(department_id)`, `idx_employees_status` on `(status)`.
- **Security View:** `public.employee_directory` exposing only non-private columns (`id`, `full_name`, `role`, `department_id`, `designation_id`, `email`, `profile_image_url`, `github_link`, `linkedin_link`, `discord_username`, `employee_type`, `status`) so employees can see teammates without exposing `salary` or personal contact info.
- **RLS:** `admin` has full access. `employee` can `SELECT` own full row and `UPDATE` only allow-listed personal fields (enforced by trigger/RPC).

#### `public.departments` *(New — P1)*
- **Columns:** `id UUID PK`, `name TEXT NOT NULL UNIQUE`, `description TEXT`, `head_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL`, `created_at`, `updated_at`.
- **RLS:** `SELECT` for authenticated; write for `admin` only.

#### `public.designations` *(New — P1)*
- **Columns:** `id UUID PK`, `title TEXT NOT NULL`, `department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL`, `description TEXT`, `created_at`, `updated_at`.
- **Unique Constraints:** `UNIQUE(title, department_id)`.
- **RLS:** `SELECT` for authenticated; write for `admin` only.

#### `public.attendance` *(Existing — keep as-is, tighten RLS)*
- **Columns:** unchanged (`id`, `employee_id`, `date`, `status`, `created_at`, `updated_at`).
- **Optional P2 additions:** `check_in_at TIMESTAMPTZ`, `check_out_at TIMESTAMPTZ`, `notes TEXT`.
- **RLS:** `admin` full access; `employee` `SELECT` where `employee_id = current_employee_id()`.

#### `public.leave_requests` *(New — P1)*
- **Columns:** `id UUID PK`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `leave_type leave_type NOT NULL`, `start_date DATE NOT NULL`, `end_date DATE NOT NULL`, `total_days NUMERIC(4,1) NOT NULL`, `reason TEXT`, `status leave_status NOT NULL DEFAULT 'pending'`, `reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `reviewed_at TIMESTAMPTZ`, `review_notes TEXT`, `created_at`, `updated_at`.
- **Constraints:** `CHECK (end_date >= start_date)`, `CHECK (total_days > 0)`.
- **Indexes:** `idx_leave_requests_employee`, `idx_leave_requests_status`, `idx_leave_requests_dates`.
- **RLS:** `admin` full; `employee` can `SELECT`/`INSERT` own (status must be `'pending'`), and `UPDATE` status to `'cancelled'` only while `'pending'`.

#### `public.leave_balances` *(New — P2)*
- **Columns:** `id UUID PK`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `year INT NOT NULL`, `leave_type leave_type NOT NULL`, `allocated_days NUMERIC(4,1) NOT NULL DEFAULT 0`, `used_days NUMERIC(4,1) NOT NULL DEFAULT 0`, `updated_at`.
- **Unique Constraints:** `UNIQUE(employee_id, year, leave_type)`.
- **RLS:** `admin` full; `employee` `SELECT` own.

#### `public.holidays` *(New — P2)*
- **Columns:** `id UUID PK`, `name TEXT NOT NULL`, `holiday_date DATE NOT NULL UNIQUE`, `description TEXT`, `is_recurring BOOLEAN DEFAULT false`, `created_at`.
- **RLS:** `SELECT` for authenticated; write for `admin`.

#### `public.work_schedules` *(New — P2)*
- **Columns:** `id UUID PK`, `name TEXT NOT NULL UNIQUE`, `start_time TIME NOT NULL`, `end_time TIME NOT NULL`, `working_days SMALLINT[] NOT NULL DEFAULT '{0,1,2,3,4}'`, `is_default BOOLEAN DEFAULT false`, `created_at`, `updated_at`.
- **Note:** Default `{0,1,2,3,4}` matches Sunday–Thursday working week referenced in `OfferLettersPage.tsx` Annexure A.
- **RLS:** `SELECT` for authenticated; write for `admin`.

#### `public.salary_records` *(New — P3)*
- **Columns:** `id UUID PK`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `period_month DATE NOT NULL` (first of month), `base_salary NUMERIC(12,2) NOT NULL`, `allowances NUMERIC(12,2) DEFAULT 0`, `deductions NUMERIC(12,2) DEFAULT 0`, `net_salary NUMERIC(12,2) GENERATED ALWAYS AS (base_salary + allowances - deductions) STORED`, `status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','paid'))`, `paid_at TIMESTAMPTZ`, `notes TEXT`, `created_at`, `updated_at`.
- **Unique Constraints:** `UNIQUE(employee_id, period_month)`.
- **RLS:** `admin` full; `employee` `SELECT` own where `status = 'paid'`.

#### `public.employee_documents` *(New — P2)*
- **Columns:** `id UUID PK`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `doc_type TEXT NOT NULL` (`contract`, `id_proof`, `appointment`, `confirmation`, `other`), `storage_path TEXT NOT NULL`, `file_size INT`, `mime_type TEXT`, `is_visible_to_employee BOOLEAN NOT NULL DEFAULT false`, `uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `created_at`.
- **RLS:** `admin` full; `employee` `SELECT` own where `is_visible_to_employee = true`.

### 4.3 Project Management Tables

#### `public.projects` *(New — P0)*
- **Columns:**
  - `id UUID PK DEFAULT gen_random_uuid()`
  - `name TEXT NOT NULL`
  - `code TEXT UNIQUE` *(optional short key, e.g., `WEB-01`)*
  - `description TEXT`
  - `cover_image_url TEXT`
  - `status project_status NOT NULL DEFAULT 'planning'`
  - `priority priority_level NOT NULL DEFAULT 'medium'`
  - `start_date DATE`
  - `deadline DATE`
  - `progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100)`
  - `is_archived BOOLEAN NOT NULL DEFAULT false`
  - `created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints:** `CHECK (deadline IS NULL OR start_date IS NULL OR deadline >= start_date)`.
- **Indexes:** `idx_projects_status`, `idx_projects_priority`, `idx_projects_deadline`, `idx_projects_archived`.
- **Progress Calculation:** Automatically recalculated via trigger or RPC when tasks in the project change status (`completed_tasks / total_tasks * 100`), while allowing manual override when a project has 0 tasks.
- **RLS:** `SELECT` where `is_project_member(id)`. `INSERT`/`DELETE`/archive for `is_admin()`. `UPDATE` metadata for `is_project_manager(id)`.

#### `public.project_members` *(New — P0)*
Links `employees` to `projects` and stores contextual **Project Manager** assignment.
- **Columns:** `id UUID PK`, `project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `member_role project_member_role NOT NULL DEFAULT 'member'`, `added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `joined_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Unique Constraints:** `UNIQUE(project_id, employee_id)`.
- **Indexes:** `idx_project_members_project`, `idx_project_members_employee`.
- **RLS:** `SELECT` where `is_project_member(project_id)`. `INSERT`/`DELETE` regular `'member'` rows allowed for `is_admin()` or `is_project_manager(project_id)`. Assigning/removing `'manager'` role restricted to `is_admin()`.

#### `public.project_milestones` *(New — P1)*
- **Columns:** `id UUID PK`, `project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `description TEXT`, `due_date DATE`, `status milestone_status NOT NULL DEFAULT 'pending'`, `completed_at TIMESTAMPTZ`, `sort_order INT NOT NULL DEFAULT 0`, `created_at`, `updated_at`.
- **Indexes:** `idx_milestones_project`, `idx_milestones_due_date`.
- **RLS:** `SELECT` where `is_project_member(project_id)`; write where `is_project_manager(project_id)`.

#### `public.project_attachments` *(New — P2)*
- **Columns:** `id UUID PK`, `project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE`, `file_name TEXT NOT NULL`, `storage_path TEXT NOT NULL`, `file_size INT`, `mime_type TEXT`, `uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `created_at`.
- **RLS:** `SELECT`/`INSERT` where `is_project_member(project_id)`; `DELETE` where `is_project_manager(project_id)` or `uploaded_by = auth.uid()`.

#### `public.project_discussions` *(New — P2)*
Lightweight project-scoped discussion feed (not real-time chat).
- **Columns:** `id UUID PK`, `project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE`, `author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `title TEXT`, `body TEXT NOT NULL`, `is_pinned BOOLEAN DEFAULT false`, `parent_id UUID REFERENCES public.project_discussions(id) ON DELETE CASCADE`, `created_at`, `updated_at`.
- **Indexes:** `idx_project_discussions_project_created`.
- **RLS:** `SELECT`/`INSERT` where `is_project_member(project_id)`; `UPDATE`/`DELETE` own or `is_project_manager(project_id)`.

### 4.4 Task Management Tables

#### `public.tasks` *(New — P0)*
Supports both **project-scoped tasks** (`project_id IS NOT NULL`) and **standalone tasks** (`project_id IS NULL`).
- **Columns:**
  - `id UUID PK DEFAULT gen_random_uuid()`
  - `project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE` *(nullable for standalone tasks)*
  - `milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL`
  - `title TEXT NOT NULL`
  - `description TEXT`
  - `status task_status NOT NULL DEFAULT 'todo'`
  - `priority priority_level NOT NULL DEFAULT 'medium'`
  - `position DOUBLE PRECISION NOT NULL DEFAULT 0` *(supports drag-and-drop Kanban ordering without rewriting whole column)*
  - `progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100)`
  - `start_date DATE`
  - `due_date DATE`
  - `completed_at TIMESTAMPTZ`
  - `created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints:** `CHECK (due_date IS NULL OR start_date IS NULL OR due_date >= start_date)`.
- **Indexes:** `idx_tasks_project_status` on `(project_id, status, position)`, `idx_tasks_due_date` on `(due_date)`, `idx_tasks_status` on `(status)`, `idx_tasks_priority` on `(priority)`.
- **RLS:**
  - `SELECT`: `can_view_task(id)`.
  - `INSERT`: `is_admin()`, or `is_project_manager(project_id)` for project tasks, or standalone task created by `auth.uid()`.
  - `UPDATE`: Full edit for `is_admin()` or `is_project_manager(project_id)`. Assigned employees (`is_task_assignee(id)`) may update only `status`, `position`, `progress`, and `completed_at` (enforced via `BEFORE UPDATE` trigger when caller is neither admin nor project manager).
  - `DELETE`: `is_admin()` or `is_project_manager(project_id)` (or creator for standalone task).

#### `public.task_assignees` *(New — P0)*
Supports multi-employee assignment per task.
- **Columns:** `id UUID PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Unique Constraints:** `UNIQUE(task_id, employee_id)`.
- **Indexes:** `idx_task_assignees_employee`, `idx_task_assignees_task`.
- **Integrity Trigger:** If the task belongs to a project, verify `employee_id` is in `project_members` for that project.
- **RLS:** `SELECT` where `can_view_task(task_id)`; write where `is_admin()` or `is_project_manager(task.project_id)`.

#### `public.task_subtasks` *(New — P1)*
Lightweight checklist items inside a task.
- **Columns:** `id UUID PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `is_completed BOOLEAN NOT NULL DEFAULT false`, `sort_order INT NOT NULL DEFAULT 0`, `created_at`, `updated_at`.
- **Indexes:** `idx_task_subtasks_task`.
- **RLS:** `SELECT` where `can_view_task(task_id)`; write where `is_admin()`, `is_project_manager(task.project_id)`, or `is_task_assignee(task_id)`.

#### `public.task_comments` *(New — P0)*
Supports task discussions and `@mentions`.
- **Columns:** `id UUID PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `body TEXT NOT NULL`, `mentioned_employee_ids UUID[] DEFAULT '{}'`, `created_at`, `updated_at`.
- **Indexes:** `idx_task_comments_task_created`.
- **RLS:** `SELECT`/`INSERT` where `can_view_task(task_id)`; `UPDATE`/`DELETE` own comments (or `is_admin()`).

#### `public.task_attachments` *(New — P2)*
- **Columns:** `id UUID PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `file_name TEXT NOT NULL`, `storage_path TEXT NOT NULL`, `file_size INT`, `mime_type TEXT`, `uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `created_at`.
- **RLS:** `SELECT`/`INSERT` where `can_view_task(task_id)`; `DELETE` own or `is_admin()` / `is_project_manager(task.project_id)`.

### 4.5 Shared Infrastructure

#### `public.notifications` *(New — P0)*
In-app notification inbox.
- **Columns:** `id UUID PK`, `recipient_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `type TEXT NOT NULL` (`task_assigned`, `task_status`, `task_comment`, `mention`, `deadline_reminder`, `project_added`, `leave_status`, `event`), `title TEXT NOT NULL`, `body TEXT`, `entity_type TEXT` (`project`, `task`, `leave`, `event`), `entity_id UUID`, `is_read BOOLEAN NOT NULL DEFAULT false`, `read_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Indexes:** `idx_notifications_recipient_unread` on `(recipient_user_id, is_read, created_at DESC)`.
- **RLS:** `SELECT`/`UPDATE` (`is_read`, `read_at` only) where `recipient_user_id = auth.uid()`. `INSERT` performed via database triggers / `SECURITY DEFINER` RPCs / Edge Functions (not open client inserts).

#### `public.activity_log` *(Evolved — P1)*
Rather than creating a duplicate `task_activity_logs` table unnecessarily, evolve the existing `public.activity_log` table with optional relational columns so it powers **system-wide**, **project**, and **task** activity feeds from a single source of truth.
- **Existing Columns:** `id`, `action`, `details`, `created_at`.
- **New Columns:** `actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `entity_type TEXT` (`employee`, `project`, `task`, `attendance`, `leave`, `event`), `entity_id UUID`, `project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE`, `metadata JSONB DEFAULT '{}'`.
- **Indexes:** `idx_activity_log_project_created` on `(project_id, created_at DESC)`, `idx_activity_log_entity` on `(entity_type, entity_id, created_at DESC)`.
- **RLS:** `admin` can `SELECT` all. `employee` can `SELECT` rows where `project_id IS NOT NULL AND is_project_member(project_id)`. Inserts restricted to triggers / `SECURITY DEFINER` RPCs / Edge Functions.

> **Decision — Avoid Table Duplication:** A single indexed `activity_log` table with `entity_type`, `entity_id`, and `project_id` cleanly replaces separate `task_activity_logs` and `project_activity_logs` tables, keeping queries simple and migrations lightweight.

---

## 5. Supabase Storage Buckets

| Bucket | Visibility | Path Convention | Access Rule |
| --- | --- | --- | --- |
| `avatars` | Public read / Auth write | `{user_id}/{filename}` | Users upload own avatar; admins upload any |
| `employee-documents` | Private (signed URLs) | `{employee_id}/{doc_id}-{filename}` | Admin full; employee read if `is_visible_to_employee = true` |
| `project-attachments` | Private (signed URLs) | `{project_id}/{filename}` | `is_project_member(project_id)` |
| `task-attachments` | Private (signed URLs) | `{task_id}/{filename}` | `can_view_task(task_id)` |

---

## 6. Key Database Triggers & RPCs

1. **`handle_new_user()`** — Trigger on `auth.users` insert → creates `public.profiles` row with default `'employee'` role.
2. **`recalculate_project_progress()`** — Trigger on `tasks` (`INSERT`, `UPDATE OF status, project_id`, `DELETE`) → updates `projects.progress` percentage.
3. **`enforce_employee_update_guard()`** — `BEFORE UPDATE` trigger on `employees` preventing non-admins from modifying HR-protected columns (`salary`, `role`, `employee_type`, `department_id`, `designation_id`, `status`, `join_date`, `user_id`).
4. **`enforce_task_assignee_membership()`** — `BEFORE INSERT` trigger on `task_assignees` ensuring assigned employee belongs to the task's project when `project_id IS NOT NULL`.
5. **`notify_on_task_assignment()`** — Trigger on `task_assignees` insert → inserts row into `public.notifications` for the assigned employee's `user_id`.
6. **`update_my_profile(...)`** — `SECURITY DEFINER` RPC allowing employees to safely update allow-listed personal fields.
7. **`move_task_kanban(p_task_id, p_status, p_position)`** — `SECURITY DEFINER` RPC handling atomic Kanban status + position updates with role/assignee authorization checks and activity logging.
