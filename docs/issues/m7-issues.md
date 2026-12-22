# Milestone 07 — GitHub Issues (`docs/issues/m7-issues.md`)

Breakdown of **Milestone 07: Project Milestones, Subtasks, Progress & Activity Feed** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m5-issues.md`](./m5-issues.md)
> **Prerequisite:** Milestone 05 (`M5-01` – `M5-09`) completed.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M7-01** | Create `project_milestones` & `task_subtasks` tables, `milestone_status` enum & link `tasks.milestone_id` | `database`, `projects`, `tasks`, `P1` | P1 | Medium | M05 |
| **M7-02** | Evolve `public.activity_log` into unified structured audit table (`actor_id`, `entity_type`, `entity_id`, `project_id`, `metadata`) | `database`, `security`, `audit`, `P1` | P1 | Medium | M03, M05 |
| **M7-03** | Add RLS policies for `project_milestones`, `task_subtasks` & scoped `activity_log` reads | `database`, `security`, `rls`, `P1` | P1 | Medium | M7-01, M7-02 |
| **M7-04** | Add database triggers logging Employee, Project, Task & Milestone events into `activity_log` | `database`, `triggers`, `audit`, `P1` | P1 | Medium | M7-02, M7-03 |
| **M7-05** | Build `useMilestones`, `useTaskSubtasks` & extend `useActivityLog` React Query hooks | `frontend`, `hooks`, `P1` | P1 | Medium | M7-01, M7-03 |
| **M7-06** | Build **Milestones** tab in `ProjectDetailPage` & optional milestone selector in `TaskFormDialog` | `frontend`, `projects`, `P1` | P1 | Medium | M7-05 |
| **M7-07** | Build **Checklist / Subtasks** section inside `TaskDetailDrawer` with completion counter | `frontend`, `tasks`, `ui`, `P1` | P1 | Low | M7-05 |
| **M7-08** | Build reusable `ActivityFeed` component & wire into `ProjectDetailPage`, `TaskDetailDrawer` & Admin `DashboardPage` | `frontend`, `audit`, `ui`, `P1` | P1 | Medium | M7-04, M7-05 |
| **M7-09** | Regenerate Supabase types, add unit tests & verify M07 acceptance criteria | `testing`, `security`, `docs`, `P1` | P1 | Low | M7-01 – M7-08 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M7-01: Milestones & Subtasks Schema"] --> I3["M7-03: Scoped RLS Policies"]
    I2["M7-02: Evolve activity_log"] --> I3
    I3 --> I4["M7-04: Activity Audit Triggers"]
    I3 --> I5["M7-05: Milestones, Subtasks & Activity Hooks"]
    I5 --> I6["M7-06: Project Milestones Tab"]
    I5 --> I7["M7-07: Task Subtasks Checklist"]
    I4 --> I8["M7-08: Reusable ActivityFeed"]
    I5 --> I8
    I6 --> I9["M7-09: Types, Tests & Verification"]
    I7 --> I9
    I8 --> I9
```

---

## Detailed Issues

### M7-01 — Create `project_milestones` & `task_subtasks` tables, `milestone_status` enum & link `tasks.milestone_id`
- **Labels:** `database`, `projects`, `tasks`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M05
- **Summary:** Add database support for project milestone tracking and lightweight task checklists without overengineering.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql`.
  - [ ] Create enum `public.milestone_status AS ENUM ('pending', 'in_progress', 'completed', 'overdue')`.
  - [ ] Create `public.project_milestones` (`id PK`, `project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `description TEXT`, `due_date DATE`, `status milestone_status NOT NULL DEFAULT 'pending'`, `completed_at TIMESTAMPTZ`, `sort_order INT NOT NULL DEFAULT 0`, `created_at`, `updated_at`).
  - [ ] `ALTER TABLE public.tasks` to add nullable `milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL`.
  - [ ] Create `public.task_subtasks` (`id PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `is_completed BOOLEAN NOT NULL DEFAULT false`, `sort_order INT NOT NULL DEFAULT 0`, `created_at`, `updated_at`).
  - [ ] Add indexes: `idx_milestones_project`, `idx_milestones_due_date`, `idx_tasks_milestone_id`, `idx_task_subtasks_task`.
  - [ ] Attach `update_updated_at_column()` triggers to `project_milestones` and `task_subtasks`.
- **Relevant Files:** `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Migration applies cleanly on top of M01–M05 migrations.
  - Deleting a milestone sets `tasks.milestone_id = NULL` (does not delete tasks).
  - Deleting a task cascades and deletes its `task_subtasks`.

---

### M7-02 — Evolve `public.activity_log` into unified structured audit table
- **Labels:** `database`, `security`, `audit`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M03, M05
- **Summary:** Extend the existing `public.activity_log` table instead of creating duplicate `task_activity_logs` / `project_activity_logs` tables so one indexed table powers Admin, Project, and Task activity feeds.
- **Tasks:**
  - [ ] `ALTER TABLE public.activity_log` to add nullable columns:
    - `actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL`
    - `entity_type TEXT` (`employee`, `project`, `task`, `milestone`, `attendance`, `leave`, `event`)
    - `entity_id UUID`
    - `project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE`
    - `metadata JSONB NOT NULL DEFAULT '{}'::jsonb`
  - [ ] Add indexes: `idx_activity_log_project_created` on `(project_id, created_at DESC)` and `idx_activity_log_entity` on `(entity_type, entity_id, created_at DESC)`.
- **Relevant Files:** `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Existing rows in `activity_log` (e.g., from `send-event-email`) remain intact and readable.
  - Queries filtered by `project_id` or `(entity_type, entity_id)` use the new indexes cleanly.

---

### M7-03 — Add RLS policies for `project_milestones`, `task_subtasks` & scoped `activity_log` reads
- **Labels:** `database`, `security`, `rls`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M7-01, M7-02
- **Summary:** Enforce membership-based read/write permissions for milestones, subtasks, and project-scoped activity logs while keeping system-wide audit logs Admin-only.
- **Tasks:**
  - [ ] Enable RLS on `public.project_milestones`:
    - `SELECT`: `public.is_project_member(project_id)`.
    - `INSERT` / `UPDATE` / `DELETE`: `public.is_project_manager(project_id)` (includes `is_admin()`).
  - [ ] Enable RLS on `public.task_subtasks`:
    - `SELECT`: `public.can_view_task(task_id)`.
    - `INSERT` / `UPDATE` / `DELETE`: `public.is_admin()`, OR `public.is_task_assignee(task_id)`, OR `is_project_manager` of parent task's project (or creator for standalone task).
  - [ ] Update RLS policies on `public.activity_log`:
    - `SELECT`: `public.is_admin()` OR (`project_id IS NOT NULL AND public.is_project_member(project_id)`).
    - `INSERT`: `public.is_admin()` only (all automated logging runs via `SECURITY DEFINER` triggers).
- **Relevant Files:** `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Employees cannot read system-wide `activity_log` entries (e.g., Employee salary changes or events).
  - Employees **can** read `activity_log` entries for projects they belong to.
  - Unassigned non-manager members can view milestones/subtasks but cannot modify them.

---

### M7-04 — Add database triggers logging Employee, Project, Task & Milestone events into `activity_log`
- **Labels:** `database`, `triggers`, `audit`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M7-02, M7-03
- **Summary:** Automatically record key mutations inside PostgreSQL (`SECURITY DEFINER`) so the activity feed is always accurate and tamper-resistant regardless of which client/RPC performs the change.
- **Tasks:**
  - [ ] Create helper `public.log_activity(p_action TEXT, p_details TEXT, p_entity_type TEXT, p_entity_id UUID, p_project_id UUID, p_metadata JSONB)` (`SECURITY DEFINER SET search_path = public`).
  - [ ] Add concise `AFTER INSERT / UPDATE / DELETE` triggers on:
    - `public.employees` (logs create/update/delete — never log raw salary numbers in `details`!).
    - `public.projects` (logs created, status changed, archived, deleted).
    - `public.tasks` (logs created, status transition `old → new`, completed, deleted).
    - `public.task_assignees` (logs employee assigned / unassigned).
    - `public.project_milestones` (logs created, status changed, completed).
- **Relevant Files:** `supabase/migrations/20260307000006_milestones_subtasks_and_activity_log.sql`
- **Acceptance Criteria:**
  - Changing a task status appends a structured entry with `entity_type = 'task'`, `entity_id`, `project_id`, `actor_id`, and `metadata`.
  - Employee update logs do **not** leak private salary amounts into `details`.

---

### M7-05 — Build `useMilestones`, `useTaskSubtasks` & extend `useActivityLog` React Query hooks
- **Labels:** `frontend`, `hooks`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M7-01, M7-03
- **Summary:** Add typed React Query hooks for milestone CRUD, task subtask toggling/reordering, and filtered activity feeds.
- **Tasks:**
  - [ ] Create `src/hooks/useMilestones.ts` (`useMilestones(projectId)`, `useCreateMilestone`, `useUpdateMilestone`, `useDeleteMilestone`).
  - [ ] Create `src/hooks/useTaskSubtasks.ts` (`useTaskSubtasks(taskId)`, `useCreateSubtask`, `useToggleSubtask`, `useDeleteSubtask`).
  - [ ] Extend `src/hooks/useActivityLog.ts` to accept optional `{ limit, projectId, entityType, entityId }` filter object while keeping existing `useActivityLog(limit)` call signature compatible.
- **Relevant Files:** `src/hooks/useMilestones.ts`, `src/hooks/useTaskSubtasks.ts`, `src/hooks/useActivityLog.ts`
- **Acceptance Criteria:**
  - Toggling a subtask updates immediately and refreshes the task checklist counter.
  - Filtered `useActivityLog` returns only matching project/entity events.

---

### M7-06 — Build **Milestones** tab in `ProjectDetailPage` & optional milestone selector in `TaskFormDialog`
- **Labels:** `frontend`, `projects`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M7-05
- **Summary:** Deliver milestone management inside each project and allow linking tasks to a milestone.
- **Tasks:**
  - [ ] Create `src/components/projects/MilestonesTab.tsx` (status badge, due date, overdue indicator, linked task progress count, Create/Edit/Delete controls for `canManageProject`).
  - [ ] Add `Milestones` tab to `src/pages/ProjectDetailPage.tsx`.
  - [ ] Add optional `Milestone` select dropdown to `src/components/tasks/TaskFormDialog.tsx` populated from `useMilestones(projectId)` when a project is selected.
- **Relevant Files:** `src/components/projects/MilestonesTab.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskFormDialog.tsx`
- **Acceptance Criteria:**
  - Admin and Project Manager can create, edit, complete, and delete milestones.
  - Regular project members see milestones read-only.
  - Tasks can be linked to milestones inside the same project.

---

### M7-07 — Build **Checklist / Subtasks** section inside `TaskDetailDrawer` with completion counter
- **Labels:** `frontend`, `tasks`, `ui`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** M7-05
- **Summary:** Replace the Checklists placeholder inside `TaskDetailDrawer` with an interactive subtask checklist.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskSubtasksSection.tsx` displaying completion progress (`e.g., 3/5 completed`), progress bar, checkbox toggle, inline "Add subtask" input, and delete button.
  - [ ] Respect permissions: editable for `admin`, `project_manager`, `assignee`, or standalone creator; read-only for other project members.
  - [ ] Mount inside `src/components/tasks/TaskDetailDrawer.tsx`.
- **Relevant Files:** `src/components/tasks/TaskSubtasksSection.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`
- **Acceptance Criteria:**
  - Adding, toggling, and deleting subtasks persists cleanly across reloads.
  - Read-only users cannot toggle or delete subtasks.

---

### M7-08 — Build reusable `ActivityFeed` component & wire into `ProjectDetailPage`, `TaskDetailDrawer` & Admin `DashboardPage`
- **Labels:** `frontend`, `audit`, `ui`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M7-04, M7-05
- **Summary:** Display live chronological activity feeds in project details, task drawers, and the admin dashboard using one reusable component.
- **Tasks:**
  - [ ] Create `src/components/ActivityFeed.tsx` accepting `{ items, isLoading, emptyMessage }` with entity-specific Lucide icons, relative timestamps, and clean formatting.
  - [ ] Add `Activity` tab in `src/pages/ProjectDetailPage.tsx` powered by `useActivityLog({ projectId, limit: 30 })`.
  - [ ] Add collapsible `Activity` section in `src/components/tasks/TaskDetailDrawer.tsx` powered by `useActivityLog({ entityType: 'task', entityId: task.id, limit: 20 })`.
  - [ ] Reuse `ActivityFeed` in `src/pages/DashboardPage.tsx` (Admin Recent Activity widget).
- **Relevant Files:** `src/components/ActivityFeed.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`, `src/pages/DashboardPage.tsx`
- **Acceptance Criteria:**
  - Changing a task status appears in both the Task drawer activity feed and the Project activity tab.
  - Empty and loading states render cleanly in all 3 locations.

---

### M7-09 — Regenerate Supabase types, add unit tests & verify M07 acceptance criteria
- **Labels:** `testing`, `security`, `docs`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** M7-01 – M7-08
- **Summary:** Sync generated database types, verify build/lint cleanly, and confirm every Milestone 07 acceptance criterion.
- **Tasks:**
  - [ ] Regenerate `src/integrations/supabase/types.ts` to include `project_milestones`, `task_subtasks`, `milestone_status`, `tasks.milestone_id`, and extended `activity_log` columns.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Manually verify with Admin + Employee accounts:
    - [ ] Task status change writes an `activity_log` row visible in Task drawer & Project Activity tab.
    - [ ] Employee cannot query `activity_log` rows for unassigned projects or global HR actions.
    - [ ] Subtask toggle persists and respects assignee/PM permissions.
    - [ ] Milestone deletion unlinks tasks cleanly without losing task rows.
- **Relevant Files:** `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - All checks, lint, and production build pass with zero errors.
  - Every Milestone 07 acceptance criterion in `docs/milestones.md` is verified.
