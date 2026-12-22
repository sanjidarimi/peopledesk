# Milestone 06 — GitHub Issues (`docs/issues/m6-issues.md`)

Breakdown of **Milestone 06: Kanban Board, List Views & Employee My Tasks** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m5-issues.md`](./m5-issues.md)
> **Prerequisite:** Milestone 05 (`M5-01` – `M5-09`) completed.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M6-01** | Add `useMyTasks` hook & optimistic cache updates to `useMoveTaskKanban` | `frontend`, `hooks`, `tasks`, `P0` | P0 | Medium | M05 |
| **M6-02** | Build reusable `TaskCard` component (priority, due date, overdue badge, assignee avatars) | `frontend`, `ui`, `tasks`, `P0` | P0 | Low | M05 |
| **M6-03** | Build `KanbanBoard` & `KanbanColumn` with drag-and-drop + accessible keyboard move fallback | `frontend`, `kanban`, `tasks`, `P0` | P0 | High | M6-01, M6-02 |
| **M6-04** | Build `TaskTableView` with search, status/priority/assignee filters, sort & overdue highlight | `frontend`, `ui`, `tasks`, `P0` | P0 | Medium | M05, M6-01 |
| **M6-05** | Wire **Tasks** tab (Kanban / List toggle + filters + Add Task) into `ProjectDetailPage` | `frontend`, `projects`, `tasks`, `P0` | P0 | Medium | M6-03, M6-04 |
| **M6-06** | Build global `TasksPage` (`/tasks`) for Admin overview & standalone tasks | `frontend`, `tasks`, `admin`, `P0` | P0 | Medium | M6-03, M6-04 |
| **M6-07** | Build dedicated `MyTasksPage` (`/my-tasks`) for employees with quick status switcher & overdue filter | `frontend`, `tasks`, `self-service`, `P0` | P0 | Medium | M6-01, M6-02, M6-04 |
| **M6-08** | Wire live task & project KPIs into Admin `DashboardPage` & `EmployeeDashboardPage` | `frontend`, `dashboard`, `tasks`, `P0` | P0 | Low | M6-01 |
| **M6-09** | Register `/tasks` & `/my-tasks` routes/sidebar links & verify M06 acceptance criteria | `frontend`, `routing`, `testing`, `P0` | P0 | Low | M6-05 – M6-08 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M6-01: useMyTasks & Optimistic Move"] --> I3["M6-03: KanbanBoard"]
    I2["M6-02: TaskCard"] --> I3
    I1 --> I4["M6-04: TaskTableView"]
    I3 --> I5["M6-05: ProjectDetail Tasks Tab"]
    I4 --> I5
    I3 --> I6["M6-06: Global TasksPage"]
    I4 --> I6
    I1 --> I7["M6-07: MyTasksPage"]
    I2 --> I7
    I4 --> I7
    I1 --> I8["M6-08: Dashboard KPIs"]
    I5 --> I9["M6-09: Routes & M6 Verification"]
    I6 --> I9
    I7 --> I9
    I8 --> I9
```

---

## Detailed Issues

### M6-01 — Add `useMyTasks` hook & optimistic cache updates to `useMoveTaskKanban`
- **Labels:** `frontend`, `hooks`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M05
- **Summary:** Enable instant drag-and-drop Kanban responsiveness with rollback on failure, and provide a dedicated query hook for the signed-in user's assigned tasks.
- **Tasks:**
  - [ ] Add `useMyTasks(filters?)` in `src/hooks/useTasks.ts` returning tasks where the current `employeeId` exists in `task_assignees`, ordered by `due_date ASC NULLS LAST`, then `priority`.
  - [ ] Upgrade `useMoveTaskKanban()` with:
    - `onMutate`: cancel outgoing `["tasks"]` queries, snapshot previous cache, optimistically update the task's `status` and `position`.
    - `onError`: roll back cache to snapshot and display `sonner` error toast.
    - `onSettled`: invalidate `["tasks"]`, `["my-tasks"]`, and parent `["projects"]` / `["project", projectId]` so progress bars stay synced.
  - [ ] Add `computeKanbanPosition(prevPos, nextPos)` helper in `src/lib/tasks.ts` (midpoint insertion with gap fallback).
- **Relevant Files:** `src/hooks/useTasks.ts`, `src/lib/tasks.ts`
- **Acceptance Criteria:**
  - Dragging a card updates the UI immediately without waiting for network latency.
  - If the backend rejects the move (e.g., unauthorized), the card snaps back to its original column with an error toast.

---

### M6-02 — Build reusable `TaskCard` component (priority, due date, overdue badge, assignee avatars)
- **Labels:** `frontend`, `ui`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M05
- **Summary:** Create a compact, scannable card component used across Kanban columns and mobile/card lists.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskCard.tsx`.
  - [ ] Display task title, priority badge, optional project code badge (for global / My Tasks views), due date with destructive overdue indicator (`isTaskOverdue`), progress indicator bar (when `progress > 0 && status !== 'completed'`), and stacked assignee avatar initials (`max 3 + overflow count`).
  - [ ] Support click callback to open `TaskDetailDrawer`.
- **Relevant Files:** `src/components/tasks/TaskCard.tsx`, `src/lib/tasks.ts`
- **Acceptance Criteria:**
  - Renders cleanly in both light and dark modes without overflowing narrow Kanban columns.
  - Clearly distinguishes overdue tasks from upcoming or completed tasks.

---

### M6-03 — Build `KanbanBoard` & `KanbanColumn` with drag-and-drop + accessible keyboard move fallback
- **Labels:** `frontend`, `kanban`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M6-01, M6-02
- **Summary:** Build a responsive 4-column Kanban board (`Todo`, `In Progress`, `In Review`, `Completed`) with smooth drag-and-drop reordering and role-aware permissions.
- **Tasks:**
  - [ ] Create `src/components/tasks/KanbanColumn.tsx` showing column header, status dot, task count badge, drop zone highlight, and optional `+ Add task` button (when `canCreate`).
  - [ ] Create `src/components/tasks/KanbanBoard.tsx` supporting HTML5/pointer drag-and-drop across columns and within a column to reorder `position`.
  - [ ] Determine per-card drag eligibility (`isAdmin || isProjectManager || isAssignedToMe || isStandaloneCreator`); disable drag on read-only tasks for unassigned members with subtle visual feedback.
  - [ ] Provide an accessible fallback menu (`Move to →` status dropdown) on cards for keyboard/mobile users.
  - [ ] Ensure smooth horizontal scrolling on mobile/tablet viewports.
- **Relevant Files:** `src/components/tasks/KanbanBoard.tsx`, `src/components/tasks/KanbanColumn.tsx`, `src/components/tasks/TaskCard.tsx`
- **Acceptance Criteria:**
  - Authorized users can drag cards between any of the 4 columns and reorder within a column; positions persist across page reloads.
  - Keyboard/touch users can move tasks using the quick `Move to` action.
  - Unassigned project members see the board in read-only mode.

---

### M6-04 — Build `TaskTableView` with search, status/priority/assignee filters, sort & overdue highlight
- **Labels:** `frontend`, `ui`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M05, M6-01
- **Summary:** Deliver a dense, filterable List/Table view for tasks as an alternative to the Kanban board.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskTableView.tsx`.
  - [ ] Columns: Title (with optional Project badge), Status (inline quick-select if permitted), Priority badge, Assignees (stacked avatars), Due Date (overdue highlighted), Progress bar, Actions (open drawer).
  - [ ] Filter toolbar: Search input (title/description), Status select, Priority select, Assignee filter (optional), "Overdue Only" toggle, and Sort select (due date, priority, status, updated).
  - [ ] Include loading skeletons, empty state, and query error state.
- **Relevant Files:** `src/components/tasks/TaskTableView.tsx`, `src/lib/tasks.ts`
- **Acceptance Criteria:**
  - Combining search, filters, and sorting accurately narrows the task rows.
  - Clicking a row opens `TaskDetailDrawer` for that task.

---

### M6-05 — Wire **Tasks** tab (Kanban / List toggle + filters + Add Task) into `ProjectDetailPage`
- **Labels:** `frontend`, `projects`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M6-03, M6-04
- **Summary:** Replace the Tasks tab placeholder inside `ProjectDetailPage` with the live project-scoped Kanban board and List view.
- **Tasks:**
  - [ ] Add `Tasks` tab in `src/pages/ProjectDetailPage.tsx` with a `Kanban` / `List` view switcher (persisted in URL query param or local state).
  - [ ] Add "Add Task" button visible to `canManageProject` (`isAdmin || isProjectManager`) opening `TaskFormDialog` pre-bound to `project.id`.
  - [ ] Wire `TaskDetailDrawer` so clicking any task card/row opens the drawer without leaving the project page.
  - [ ] Show total vs. completed task counts synced with the project header progress bar.
- **Relevant Files:** `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/KanbanBoard.tsx`, `src/components/tasks/TaskTableView.tsx`
- **Acceptance Criteria:**
  - Creating a task from the project page immediately appears in the `Todo` column and recalculates project progress.
  - Dragging a task to `Completed` updates the project header progress bar live.

---

### M6-06 — Build global `TasksPage` (`/tasks`) for Admin overview & standalone tasks
- **Labels:** `frontend`, `tasks`, `admin`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M6-03, M6-04
- **Summary:** Provide a central workspace to monitor all tasks across projects as well as create/manage standalone tasks.
- **Tasks:**
  - [ ] Create `src/pages/TasksPage.tsx`.
  - [ ] Add scope filter tabs: `All Tasks`, `Project Tasks`, `Standalone`.
  - [ ] Add Project filter dropdown (when viewing all/project tasks) and `Kanban` / `List` view toggle.
  - [ ] Show summary strip: Total Open, In Progress, In Review, Overdue, Completed.
  - [ ] Provide "New Task" button opening `TaskFormDialog` (with project or standalone selection).
- **Relevant Files:** `src/pages/TasksPage.tsx`, `src/components/tasks/KanbanBoard.tsx`, `src/components/tasks/TaskTableView.tsx`
- **Acceptance Criteria:**
  - Admin can monitor and filter tasks across all projects and standalone tasks.
  - Standalone tasks created here stay private to admin, creator, and assignees.

---

### M6-07 — Build dedicated `MyTasksPage` (`/my-tasks`) for employees with quick status switcher & overdue filter
- **Labels:** `frontend`, `tasks`, `self-service`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M6-01, M6-02, M6-04
- **Summary:** Give employees (and admins checking personal work) a focused page listing only tasks assigned to them, with fast status updates and deadline awareness.
- **Tasks:**
  - [ ] Create `src/pages/MyTasksPage.tsx` powered by `useMyTasks()`.
  - [ ] Add summary cards: Assigned Total, Due Today / Soon, Overdue, Completed.
  - [ ] Add view toggle: `Kanban` / `List`, plus `Overdue Only` toggle and search input.
  - [ ] Add "Add Personal Task" button creating a standalone task assigned to self.
  - [ ] Wire `TaskDetailDrawer` on card/row click.
- **Relevant Files:** `src/pages/MyTasksPage.tsx`, `src/hooks/useTasks.ts`
- **Acceptance Criteria:**
  - `My Tasks` displays strictly tasks assigned to the signed-in employee.
  - Employee can update task status directly via Kanban drag, quick-select dropdown, or `TaskDetailDrawer`.

---

### M6-08 — Wire live task & project KPIs into Admin `DashboardPage` & `EmployeeDashboardPage`
- **Labels:** `frontend`, `dashboard`, `tasks`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M6-01
- **Summary:** Replace remaining dashboard placeholders with live project and task metrics.
- **Tasks:**
  - [ ] Update `src/pages/DashboardPage.tsx` (Admin) to show: Active Projects, Open Tasks, Overdue Tasks alongside existing HR stat cards.
  - [ ] Update `src/pages/employee/EmployeeDashboardPage.tsx` to show: My Open Tasks count, Overdue Tasks count, Assigned Projects list, and top 5 upcoming due tasks linking to `/my-tasks`.
- **Relevant Files:** `src/pages/DashboardPage.tsx`, `src/pages/employee/EmployeeDashboardPage.tsx`
- **Acceptance Criteria:**
  - KPI numbers update accurately when tasks are created, completed, or overdue.
  - Both dashboards show clean loading skeletons and empty states.

---

### M6-09 — Register `/tasks` & `/my-tasks` routes/sidebar links & verify M06 acceptance criteria
- **Labels:** `frontend`, `routing`, `testing`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M6-05 – M6-08
- **Summary:** Expose the new task routes in the router and sidebar, add tests for `computeKanbanPosition`, and verify all Milestone 06 acceptance criteria.
- **Tasks:**
  - [ ] Add `/tasks` (admin-only via `ProtectedRoute`) and `/my-tasks` (both roles) routes to `src/App.tsx`.
  - [ ] Update `src/components/AppSidebar.tsx` with `Tasks` (admin) and `My Tasks` (employee & admin) links.
  - [ ] Add unit tests in `src/lib/tasks.test.ts` covering `computeKanbanPosition` and `isTaskOverdue`.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Manually verify with Admin + Employee accounts:
    - [ ] Dragging a task across Kanban columns persists status & position across reloads.
    - [ ] Overdue tasks are clearly highlighted in Kanban, List, and `My Tasks`.
    - [ ] Employee `My Tasks` shows only assigned tasks and cannot access `/tasks` (admin global view).
- **Relevant Files:** `src/App.tsx`, `src/components/AppSidebar.tsx`, `src/lib/tasks.test.ts`
- **Acceptance Criteria:**
  - All unit tests, lint, and production build pass with zero errors.
  - Every Milestone 06 acceptance criterion in `docs/milestones.md` is verified.
