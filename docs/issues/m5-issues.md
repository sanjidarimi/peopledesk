# Milestone 05 — GitHub Issues (`docs/issues/m5-issues.md`)

Breakdown of **Milestone 05: Task Management Core & Multi-Employee Assignment** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m3-issues.md`](./m3-issues.md)
> **Prerequisite:** Milestone 03 (`M3-01` – `M3-10`) completed.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M5-01** | Create `tasks` & `task_assignees` tables, `task_status` enum, constraints & indexes | `database`, `tasks`, `P0` | P0 | Medium | M03 |
| **M5-02** | Add `is_task_assignee` / `can_view_task` helpers & RLS policies for project and standalone tasks | `database`, `security`, `rls`, `tasks`, `P0` | P0 | High | M5-01 |
| **M5-03** | Add integrity & automation triggers (`recalculate_project_progress`, membership check, update guard) | `database`, `security`, `triggers`, `tasks`, `P0` | P0 | High | M5-01, M5-02 |
| **M5-04** | Add atomic `move_task_kanban(p_task_id, p_status, p_position)` `SECURITY DEFINER` RPC | `database`, `rpc`, `tasks`, `P0` | P0 | Medium | M5-02, M5-03 |
| **M5-05** | Create `zod` task validation schema & status/priority/overdue helper utilities | `frontend`, `validation`, `tasks`, `P0` | P0 | Low | M5-01 |
| **M5-06** | Build `useTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useDeleteTask` & assignee hooks | `frontend`, `hooks`, `tasks`, `P0` | P0 | Medium | M5-01, M5-02, M5-04 |
| **M5-07** | Build `TaskFormDialog` (create/edit task with optional project & multi-assignee picker) | `frontend`, `ui`, `tasks`, `P0` | P0 | Medium | M5-05, M5-06 |
| **M5-08** | Build `TaskDetailDrawer` (metadata, status/priority, assignees, progress & overdue badge) | `frontend`, `ui`, `tasks`, `rbac`, `P0` | P0 | High | M5-06, M5-07 |
| **M5-09** | Regenerate Supabase types, add unit tests & verify M05 RLS/trigger acceptance criteria | `testing`, `security`, `docs`, `P0` | P0 | Medium | M5-01 – M5-08 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M5-01: Tasks & Assignees Schema"] --> I2["M5-02: Task RLS Policies"]
    I2 --> I3["M5-03: Triggers & Update Guard"]
    I3 --> I4["M5-04: move_task_kanban RPC"]
    I1 --> I5["M5-05: Zod Schema & Helpers"]
    I4 --> I6["M5-06: Task React Query Hooks"]
    I5 --> I7["M5-07: TaskFormDialog"]
    I6 --> I7
    I7 --> I8["M5-08: TaskDetailDrawer"]
    I8 --> I9["M5-09: Types, Tests & Verification"]
```

---

## Detailed Issues

### M5-01 — Create `tasks` & `task_assignees` tables, `task_status` enum, constraints & indexes
- **Labels:** `database`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M03
- **Summary:** Create the relational schema for tasks supporting both project-linked tasks (`project_id IS NOT NULL`) and standalone operational/personal tasks (`project_id IS NULL`), plus multi-employee assignment.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000005_tasks_and_assignees.sql`.
  - [ ] Create enum `public.task_status AS ENUM ('todo', 'in_progress', 'in_review', 'completed')`.
  - [ ] Create `public.tasks`:
    - `id UUID PK DEFAULT gen_random_uuid()`
    - `project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE` *(nullable for standalone tasks)*
    - `title TEXT NOT NULL`
    - `description TEXT`
    - `status task_status NOT NULL DEFAULT 'todo'`
    - `priority priority_level NOT NULL DEFAULT 'medium'`
    - `position DOUBLE PRECISION NOT NULL DEFAULT 0`
    - `progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100)`
    - `start_date DATE`
    - `due_date DATE`
    - `completed_at TIMESTAMPTZ`
    - `created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - [ ] Add constraint `CHECK (due_date IS NULL OR start_date IS NULL OR due_date >= start_date)`.
  - [ ] Create `public.task_assignees` (`id PK`, `task_id REFERENCES tasks(id) ON DELETE CASCADE`, `employee_id REFERENCES employees(id) ON DELETE CASCADE`, `assigned_by REFERENCES auth.users(id) ON DELETE SET NULL`, `assigned_at DEFAULT now()`, `UNIQUE(task_id, employee_id)`).
  - [ ] Add indexes: `idx_tasks_project_status` on `(project_id, status, position)`, `idx_tasks_due_date`, `idx_tasks_status`, `idx_tasks_priority`, `idx_task_assignees_employee`, `idx_task_assignees_task`.
  - [ ] Attach `update_updated_at_column()` trigger to `public.tasks`.
- **Relevant Files:** `supabase/migrations/20260307000005_tasks_and_assignees.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Migration applies cleanly on top of M01–M03 migrations.
  - Both project-linked and standalone (`project_id IS NULL`) tasks can be created.
  - Duplicate `(task_id, employee_id)` assignments, invalid `progress`, and `due_date < start_date` are rejected by PostgreSQL.

---

### M5-02 — Add `is_task_assignee` / `can_view_task` helpers & RLS policies for project and standalone tasks
- **Labels:** `database`, `security`, `rls`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M5-01
- **Summary:** Implement strict row-level security for tasks and assignees matching `docs/role-permissions.md`.
- **Tasks:**
  - [ ] Create `STABLE SECURITY DEFINER SET search_path = public` helpers:
    - `is_task_assignee(p_task_id UUID) RETURNS BOOLEAN`
    - `can_view_task(p_task_id UUID) RETURNS BOOLEAN` (`is_admin()`, OR project task where `is_project_member(project_id)`, OR standalone task where `created_by = auth.uid()` or `is_task_assignee(p_task_id)`).
  - [ ] Enable RLS on `public.tasks`:
    - `SELECT`: `public.can_view_task(id)`.
    - `INSERT`: `public.is_admin()`, OR (`project_id IS NOT NULL AND public.is_project_manager(project_id)`), OR (`project_id IS NULL AND created_by = auth.uid()`).
    - `UPDATE`: `public.is_admin()`, OR (`project_id IS NOT NULL AND public.is_project_manager(project_id)`), OR `public.is_task_assignee(id)` OR (`project_id IS NULL AND created_by = auth.uid()`).
    - `DELETE`: `public.is_admin()`, OR (`project_id IS NOT NULL AND public.is_project_manager(project_id)`), OR (`project_id IS NULL AND created_by = auth.uid()`).
  - [ ] Enable RLS on `public.task_assignees`:
    - `SELECT`: `public.can_view_task(task_id)`.
    - `INSERT` / `DELETE`: `public.is_admin()` OR project manager of the task's `project_id` (or creator for standalone personal self-assignment).
- **Relevant Files:** `supabase/migrations/20260307000005_tasks_and_assignees.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Non-member employees cannot see or modify project tasks or their assignees.
  - Standalone tasks are private to admin, creator, and assigned employees.
  - Regular project members can view tasks in their project, but cannot edit/delete unassigned tasks.

---

### M5-03 — Add integrity & automation triggers (`recalculate_project_progress`, membership check, update guard)
- **Labels:** `database`, `security`, `triggers`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M5-01, M5-02
- **Summary:** Enforce cross-project assignment integrity, field-level edit restrictions for assignees, and automatic project completion progress in PostgreSQL.
- **Tasks:**
  - [ ] Create `recalculate_project_progress()` trigger function (`AFTER INSERT OR UPDATE OF status, project_id OR DELETE` on `public.tasks`):
    - For affected non-null `project_id` (both `NEW.project_id` and `OLD.project_id` on move/delete), compute `ROUND(completed_count::numeric / total_count * 100)` (or leave unchanged / `0` when `total_count = 0`) and update `public.projects.progress`.
  - [ ] Create `enforce_task_assignee_membership()` trigger (`BEFORE INSERT` on `public.task_assignees`):
    - If the task has a non-null `project_id`, verify `NEW.employee_id` exists in `public.project_members` for that `project_id`; otherwise raise an exception.
  - [ ] Create `enforce_task_update_guard()` trigger (`BEFORE UPDATE` on `public.tasks`):
    - When caller is neither `is_admin()` nor `is_project_manager(OLD.project_id)` (and not creator of a standalone task), prevent modifying `title`, `description`, `priority`, `start_date`, `due_date`, `project_id`, or `created_by`. Allow updates only to `status`, `position`, `progress`, and `completed_at`.
    - Auto-set `completed_at = now()` when transitioning to `'completed'`, and clear `completed_at = NULL` when moving out of `'completed'`.
- **Relevant Files:** `supabase/migrations/20260307000005_tasks_and_assignees.sql`
- **Acceptance Criteria:**
  - Assigning a non-member employee to a project task is rejected by PostgreSQL.
  - Completing 1 of 2 tasks in a project automatically updates `projects.progress` to `50`.
  - Assigned employee can update `status`, `position`, and `progress`, but receives an error if attempting to alter `priority`, `due_date`, or `title`.

---

### M5-04 — Add atomic `move_task_kanban(p_task_id, p_status, p_position)` `SECURITY DEFINER` RPC
- **Labels:** `database`, `rpc`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M5-02, M5-03
- **Summary:** Provide a clean, atomic RPC for Kanban status and position updates (used by Milestone 06 drag-and-drop and quick status switchers).
- **Tasks:**
  - [ ] Define `public.move_task_kanban(p_task_id UUID, p_status task_status, p_position DOUBLE PRECISION)` in `supabase/migrations/20260307000005_tasks_and_assignees.sql`.
  - [ ] Verify caller is authorized (`is_admin()`, `is_project_manager(project_id)`, `is_task_assignee(p_task_id)`, or standalone creator). Raise `42501` insufficient privilege otherwise.
  - [ ] Update `status`, `position`, `completed_at` (set/clear based on `'completed'`), and `progress` (`100` when completed if desired) atomically and return the updated row.
  - [ ] Grant `EXECUTE` to `authenticated` (revoke from `PUBLIC`).
- **Relevant Files:** `supabase/migrations/20260307000005_tasks_and_assignees.sql`
- **Acceptance Criteria:**
  - Authorized users can move tasks across statuses and reorder positions in a single round trip.
  - Unauthorized users (unassigned project member or non-member) receive a permission error.

---

### M5-05 — Create `zod` task validation schema & status/priority/overdue helper utilities
- **Labels:** `frontend`, `validation`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M5-01
- **Summary:** Centralize task validation rules, status/priority badge styles, and overdue calculation helpers.
- **Tasks:**
  - [ ] Create `src/lib/validation/task.ts` with `taskFormSchema` (required `title`, optional `description`, nullable `project_id`, `status`, `priority`, `progress` 0–100, optional `start_date`/`due_date` with refinement `due_date >= start_date`, `assignee_ids: string[]`).
  - [ ] Create `src/lib/tasks.ts` with:
    - Ordered `TASK_STATUSES` array (`todo`, `in_progress`, `in_review`, `completed`) and display labels/colors.
    - `PRIORITY_LEVELS` labels/colors (reusing from `src/lib/projects.ts` where shared).
    - `isTaskOverdue(task)` helper (`due_date < today && status !== 'completed'`).
- **Relevant Files:** `src/lib/validation/task.ts`, `src/lib/tasks.ts`
- **Acceptance Criteria:**
  - Schema rejects empty titles, out-of-range progress, and `due_date < start_date`.
  - `isTaskOverdue` returns `false` for completed tasks or tasks with no due date.

---

### M5-06 — Build `useTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useDeleteTask` & assignee hooks
- **Labels:** `frontend`, `hooks`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M5-01, M5-02, M5-04
- **Summary:** Create typed React Query hooks for all task CRUD operations, assignee syncing, and Kanban moves.
- **Tasks:**
  - [ ] Create `src/hooks/useTasks.ts`:
    - `useTasks(filters?)` (filter by `projectId`, `status`, `priority`, `standaloneOnly`, `assigneeId`).
    - `useTask(taskId)` (includes joined assignees from `employee_directory` and project title).
    - `useCreateTask()` (inserts task + initial `task_assignees` rows).
    - `useUpdateTask()` (updates task fields).
    - `useSyncTaskAssignees()` (adds/removes `task_assignees` cleanly).
    - `useDeleteTask()`
    - `useMoveTaskKanban()` (calls `supabase.rpc("move_task_kanban", ...)`).
  - [ ] Invalidate `["tasks"]`, `["task", id]`, and `["projects"]` / `["project", projectId]` so automatic project progress stays fresh in the UI.
- **Relevant Files:** `src/hooks/useTasks.ts`
- **Acceptance Criteria:**
  - Creating/updating/deleting/moving a task updates both task queries and the parent project's `progress` value.
  - Assignee lookups read strictly from `employee_directory` (no `salary` exposure).

---

### M5-07 — Build `TaskFormDialog` (create/edit task with optional project & multi-assignee picker)
- **Labels:** `frontend`, `ui`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M5-05, M5-06
- **Summary:** Build a reusable Create/Edit Task modal supporting both project-scoped tasks and standalone tasks with constrained multi-employee assignment.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskFormDialog.tsx` using `react-hook-form` + `zodResolver(taskFormSchema)`.
  - [ ] Fields: Title, Description, Project selector (`Standalone (No project)` option), Status, Priority, Start Date, Due Date, Progress slider/input, Multi-assignee checkbox/popover list.
  - [ ] When a `project_id` is selected, populate assignee choices strictly from `useProjectMembers(project_id)` to prevent cross-project assignment errors.
  - [ ] When standalone is selected, allow Admin to pick from `employee_directory`; non-admin employee defaults to self-assignment.
- **Relevant Files:** `src/components/tasks/TaskFormDialog.tsx`, `src/hooks/useTasks.ts`, `src/hooks/useProjectMembers.ts`
- **Acceptance Criteria:**
  - Works smoothly for creating a task inside a project (pre-filled & locked `project_id` option) and creating a standalone task.
  - Displays inline validation errors and disables submit while saving.

---

### M5-08 — Build `TaskDetailDrawer` (metadata, status/priority, assignees, progress & overdue badge)
- **Labels:** `frontend`, `ui`, `tasks`, `rbac`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M5-06, M5-07
- **Summary:** Build a reusable slide-over drawer (`Sheet`) to inspect and update a task from any view (Kanban, Table, Project Detail, or My Tasks), ready for Subtasks (M07) and Comments (M08) sections.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskDetailDrawer.tsx` using shadcn `Sheet`.
  - [ ] Determine permissions: `canFullEdit = isAdmin || isProjectManager || (isStandalone && createdBy === user.id)` and `canChangeStatus = canFullEdit || isAssignedToMe`.
  - [ ] Show title, project link badge (or `Standalone`), overdue warning badge, description, status select, priority badge, start/due dates, progress bar, and assignees list.
  - [ ] Allow `canChangeStatus` users to update status/progress immediately.
  - [ ] Allow `canFullEdit` users to open `TaskFormDialog` (Edit), manage assignees, and delete the task with `AlertDialog` confirmation.
  - [ ] Include clean placeholder tabs/sections for Checklists (M07) and Comments (M08).
- **Relevant Files:** `src/components/tasks/TaskDetailDrawer.tsx`, `src/components/tasks/TaskFormDialog.tsx`
- **Acceptance Criteria:**
  - Assigned employee sees editable Status & Progress controls, but Edit/Delete/Assignee controls are hidden.
  - Admin and Project Manager see full editing and delete controls.
  - Overdue tasks display a prominent destructive badge.

---

### M5-09 — Regenerate Supabase types, add unit tests & verify M05 RLS/trigger acceptance criteria
- **Labels:** `testing`, `security`, `docs`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M5-01 – M5-08
- **Summary:** Sync generated database types, add unit tests for task validation/overdue helpers, verify build cleanly, and test every M05 security and trigger rule.
- **Tasks:**
  - [ ] Regenerate `src/integrations/supabase/types.ts` to include `tasks`, `task_assignees`, `task_status`, and `move_task_kanban`.
  - [ ] Add `src/lib/validation/task.test.ts` testing `taskFormSchema` and `isTaskOverdue`.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Verify M05 acceptance criteria with test accounts:
    - [ ] Assigning a non-member employee to a project task is rejected by the database trigger.
    - [ ] Completing 1 of 2 tasks in a project automatically updates `projects.progress` to `50`.
    - [ ] Assigned employee can change task status from `todo` → `in_progress`, but cannot change `priority`, `due_date`, or delete the task.
    - [ ] Unassigned employee cannot move/modify the task via `move_task_kanban`.
- **Relevant Files:** `src/integrations/supabase/types.ts`, `src/lib/validation/task.test.ts`
- **Acceptance Criteria:**
  - All unit tests, lint, and production build pass with zero errors.
  - Every Milestone 05 acceptance criterion in `docs/milestones.md` is verified.
