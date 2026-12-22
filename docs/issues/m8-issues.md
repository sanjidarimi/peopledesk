# Milestone 08 — GitHub Issues (`docs/issues/m8-issues.md`)

Breakdown of **Milestone 08: Comments, Discussions, `@mentions` & Notifications** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/mvp-scope.md`](../mvp-scope.md)
> **Prerequisite:** Milestones 05 & 06 completed. *(Note: `M8-01` – `M8-06` are **P0 / MVP v1.0**; `M8-07` – `M8-09` are **P2 / v1.2**.)*

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M8-01** | Create `task_comments` & `notifications` tables, indexes & scoped RLS policies | `database`, `security`, `rls`, `P0` | P0 | Medium | M05 |
| **M8-02** | Add notification triggers for task assignments, project membership & task comments | `database`, `triggers`, `notifications`, `P0` | P0 | Medium | M8-01 |
| **M8-03** | Build `useTaskComments` & `useNotifications` React Query hooks | `frontend`, `hooks`, `notifications`, `P0` | P0 | Low | M8-01 |
| **M8-04** | Build `TaskCommentsSection` & mount inside `TaskDetailDrawer` | `frontend`, `tasks`, `collaboration`, `P0` | P0 | Medium | M8-03 |
| **M8-05** | Build `NotificationBell` popover & wire into `DashboardLayout` header | `frontend`, `notifications`, `ui`, `P0` | P0 | Medium | M8-03 |
| **M8-06** | Verify P0 MVP comments & notifications acceptance criteria | `testing`, `security`, `P0` | P0 | Low | M8-01 – M8-05 |
| **M8-07** | Create `project_discussions` table, RLS & **Discussions** tab in `ProjectDetailPage` *(v1.2)* | `database`, `frontend`, `projects`, `P2` | P2 | Medium | M03 |
| **M8-08** | Add `@mention` autocomplete in `TaskCommentsSection` & mention notification trigger *(v1.2)* | `frontend`, `database`, `collaboration`, `P2` | P2 | Medium | M8-02, M8-04 |
| **M8-09** | Create scheduled `send-deadline-reminders` Edge Function for tasks due within 24h *(v1.2)* | `backend`, `edge-functions`, `notifications`, `P2` | P2 | Medium | M8-01 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M8-01: Comments & Notifications Schema"] --> I2["M8-02: Notification Triggers"]
    I1 --> I3["M8-03: Comments & Notifications Hooks"]
    I3 --> I4["M8-04: TaskCommentsSection"]
    I3 --> I5["M8-05: NotificationBell"]
    I2 --> I6["M8-06: P0 MVP Verification"]
    I4 --> I6
    I5 --> I6
    I6 --> I8["M8-08: @mentions (P2)"]
    I1 --> I9["M8-09: Deadline Reminders (P2)"]
    I7["M8-07: Project Discussions (P2)"]
```

---

## Detailed Issues

### M8-01 — Create `task_comments` & `notifications` tables, indexes & scoped RLS policies
- **Labels:** `database`, `security`, `rls`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M05
- **Summary:** Create the database tables for task comment threads and the in-app notification inbox with strict user-scoped RLS policies.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000007_comments_and_notifications.sql`.
  - [ ] Create `public.task_comments` (`id PK`, `task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE`, `author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `body TEXT NOT NULL`, `mentioned_employee_ids UUID[] NOT NULL DEFAULT '{}'`, `created_at`, `updated_at`).
  - [ ] Create `public.notifications` (`id PK`, `recipient_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `type TEXT NOT NULL`, `title TEXT NOT NULL`, `body TEXT`, `entity_type TEXT`, `entity_id UUID`, `is_read BOOLEAN NOT NULL DEFAULT false`, `read_at TIMESTAMPTZ`, `created_at`).
  - [ ] Add indexes: `idx_task_comments_task_created` on `(task_id, created_at ASC)`, `idx_notifications_recipient_unread` on `(recipient_user_id, is_read, created_at DESC)`.
  - [ ] Attach `update_updated_at_column()` trigger to `public.task_comments`.
  - [ ] Enable RLS:
    - `task_comments`: `SELECT`/`INSERT` where `public.can_view_task(task_id)`; `UPDATE`/`DELETE` where `author_id = auth.uid()` OR `public.is_admin()`.
    - `notifications`: `SELECT` where `recipient_user_id = auth.uid()`; `UPDATE` (`is_read`, `read_at` only) where `recipient_user_id = auth.uid()`; no open client `INSERT` (notifications created strictly by `SECURITY DEFINER` triggers / Edge Functions).
- **Relevant Files:** `supabase/migrations/20260307000007_comments_and_notifications.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Users can only read/mark-read their own notifications.
  - Non-members cannot read or post comments on unassigned project tasks.
  - Clients cannot spoof/insert arbitrary notifications for other users.

---

### M8-02 — Add notification triggers for task assignments, project membership & task comments
- **Labels:** `database`, `triggers`, `notifications`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M8-01
- **Summary:** Automatically generate in-app notifications when users are added to a project, assigned to a task, or when a new comment is posted on a task they are assigned to.
- **Tasks:**
  - [ ] Create `notify_on_task_assignment()` trigger (`AFTER INSERT` on `public.task_assignees`): looks up employee's `user_id` and inserts a `task_assigned` notification (skips notifying the actor themselves).
  - [ ] Create `notify_on_project_member_added()` trigger (`AFTER INSERT` on `public.project_members`): inserts a `project_added` notification for the added employee's `user_id`.
  - [ ] Create `notify_on_task_comment()` trigger (`AFTER INSERT` on `public.task_comments`): notifies all other task assignees (excluding `NEW.author_id`) with `type = 'task_comment'`.
  - [ ] Ensure all triggers run as `SECURITY DEFINER SET search_path = public`.
- **Relevant Files:** `supabase/migrations/20260307000007_comments_and_notifications.sql`
- **Acceptance Criteria:**
  - Assigning an employee with a linked login account creates an unread `task_assigned` notification.
  - Adding a comment notifies other assignees on the task but never the commenter themselves.
  - Unlinked employees (`user_id IS NULL`) are skipped cleanly without errors.

---

### M8-03 — Build `useTaskComments` & `useNotifications` React Query hooks
- **Labels:** `frontend`, `hooks`, `notifications`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M8-01
- **Summary:** Create typed React Query hooks for comment CRUD and notification inbox management.
- **Tasks:**
  - [ ] Create `src/hooks/useTaskComments.ts`:
    - `useTaskComments(taskId)` (joins author display name/avatar via `profiles` or `employee_directory`)
    - `useCreateTaskComment()`
    - `useUpdateTaskComment()`
    - `useDeleteTaskComment()`
  - [ ] Create `src/hooks/useNotifications.ts`:
    - `useNotifications(limit = 30)` (with lightweight periodic polling `refetchInterval: 60_000` — no WebSocket bloat required)
    - `useUnreadNotificationCount()`
    - `useMarkNotificationRead()`
    - `useMarkAllNotificationsRead()`
- **Relevant Files:** `src/hooks/useTaskComments.ts`, `src/hooks/useNotifications.ts`
- **Acceptance Criteria:**
  - Posting/editing/deleting a comment refreshes the thread cleanly.
  - Marking one or all notifications read updates the unread badge immediately.

---

### M8-04 — Build `TaskCommentsSection` & mount inside `TaskDetailDrawer`
- **Labels:** `frontend`, `tasks`, `collaboration`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M8-03
- **Summary:** Replace the Comments placeholder in `TaskDetailDrawer` with a clean comment thread supporting creating, editing own, and deleting own comments.
- **Tasks:**
  - [ ] Create `src/components/tasks/TaskCommentsSection.tsx`.
  - [ ] Render chronological comments with author avatar, name, relative timestamp, and body.
  - [ ] Show Edit / Delete actions strictly for `comment.author_id === user.id` (or `isAdmin`).
  - [ ] Add comment composer textarea + Submit button (supports `Ctrl/Cmd + Enter` shortcut).
  - [ ] Mount inside `src/components/tasks/TaskDetailDrawer.tsx`.
- **Relevant Files:** `src/components/tasks/TaskCommentsSection.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`
- **Acceptance Criteria:**
  - Authorized users can post comments and edit/delete their own comments.
  - Comments persist across reloads and render cleanly in both light and dark modes.

---

### M8-05 — Build `NotificationBell` popover & wire into `DashboardLayout` header
- **Labels:** `frontend`, `notifications`, `ui`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M8-03
- **Summary:** Add an in-app notification bell with unread count badge to the top header bar so both Admins and Employees receive immediate updates.
- **Tasks:**
  - [ ] Create `src/components/NotificationBell.tsx` using shadcn `Popover` + `ScrollArea`.
  - [ ] Display unread count badge on bell icon (hidden when 0; caps at `9+` or `99+`).
  - [ ] Clicking a notification marks it read and navigates to the linked entity (`/projects/:id` or opens relevant task view).
  - [ ] Add "Mark all as read" button and clean empty state.
  - [ ] Mount in `src/components/DashboardLayout.tsx` header beside the user email.
- **Relevant Files:** `src/components/NotificationBell.tsx`, `src/components/DashboardLayout.tsx`
- **Acceptance Criteria:**
  - Unread badge updates accurately when new notifications arrive or are marked read.
  - Clicking a project/task notification navigates directly to the right page.

---

### M8-06 — Verify P0 MVP comments & notifications acceptance criteria
- **Labels:** `testing`, `security`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M8-01 – M8-05
- **Summary:** Sync Supabase types and verify the P0 collaboration features needed for the v1.0 MVP release.
- **Tasks:**
  - [ ] Regenerate `src/integrations/supabase/types.ts` to include `task_comments` and `notifications`.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Manually verify with Admin + Employee accounts:
    - [ ] Assigning a task generates an unread notification for the employee.
    - [ ] Posting a comment notifies the other assignee(s) on the task.
    - [ ] Users cannot read or mark-read another user's notifications.
- **Relevant Files:** `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - All P0 M08 acceptance criteria pass cleanly.

---

### M8-07 — Create `project_discussions` table, RLS & **Discussions** tab in `ProjectDetailPage` *(v1.2 / P2)*
- **Labels:** `database`, `frontend`, `projects`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M03
- **Summary:** Add lightweight project-scoped discussion posts and replies (not real-time chat) so project teams can share announcements and updates in context.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000008_project_discussions.sql` creating `public.project_discussions` (`id PK`, `project_id`, `author_id`, `title`, `body`, `is_pinned DEFAULT false`, `parent_id REFERENCES project_discussions(id) ON DELETE CASCADE`, `created_at`, `updated_at`).
  - [ ] Enable RLS: `SELECT`/`INSERT` where `is_project_member(project_id)`; `UPDATE`/`DELETE` own or `is_project_manager(project_id)`.
  - [ ] Create `src/hooks/useProjectDiscussions.ts` and `src/components/projects/ProjectDiscussionsTab.tsx` (pin/unpin for PM/Admin, threaded replies).
  - [ ] Mount `Discussions` tab in `src/pages/ProjectDetailPage.tsx`.
- **Relevant Files:** `supabase/migrations/20260307000008_project_discussions.sql`, `src/hooks/useProjectDiscussions.ts`, `src/components/projects/ProjectDiscussionsTab.tsx`, `src/pages/ProjectDetailPage.tsx`
- **Acceptance Criteria:**
  - Project members can post discussions and replies; PM/Admin can pin updates.
  - Non-members cannot view project discussions.

---

### M8-08 — Add `@mention` autocomplete in `TaskCommentsSection` & mention notification trigger *(v1.2 / P2)*
- **Labels:** `frontend`, `database`, `collaboration`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M8-02, M8-04
- **Summary:** Allow users to `@mention` authorized teammates inside task comments and automatically notify mentioned employees.
- **Tasks:**
  - [ ] Add `@` trigger dropdown inside `TaskCommentsSection.tsx` populated from project members (or `employee_directory` for admin standalone tasks).
  - [ ] Store selected employee UUIDs in `task_comments.mentioned_employee_ids`.
  - [ ] Update `notify_on_task_comment()` trigger to emit `type = 'mention'` notifications for mentioned employees (deduplicated against regular `task_comment` notification).
  - [ ] Highlight `@Name` tokens inside rendered comment text.
- **Relevant Files:** `src/components/tasks/TaskCommentsSection.tsx`, `supabase/migrations/20260307000008_project_discussions.sql`
- **Acceptance Criteria:**
  - Typing `@` opens a filtered teammate picker; submitting stores `mentioned_employee_ids` and notifies mentioned users.

---

### M8-09 — Create scheduled `send-deadline-reminders` Edge Function for tasks due within 24h *(v1.2 / P2)*
- **Labels:** `backend`, `edge-functions`, `notifications`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M8-01
- **Summary:** Periodically notify assignees about incomplete tasks whose `due_date` is within the next 24 hours without creating duplicate reminders.
- **Tasks:**
  - [ ] Create `supabase/functions/send-deadline-reminders/index.ts` protected by a secret cron header / service role.
  - [ ] Query incomplete tasks (`status != 'completed'`) with `due_date = tomorrow` (or today) and their linked assignees (`user_id IS NOT NULL`).
  - [ ] Insert `deadline_reminder` rows into `public.notifications` only if no reminder for `(recipient_user_id, entity_id, type = 'deadline_reminder')` was created in the last 24 hours.
  - [ ] Document cron scheduling via Supabase Cron / `pg_cron`.
- **Relevant Files:** `supabase/functions/send-deadline-reminders/index.ts`, `supabase/config.toml`
- **Acceptance Criteria:**
  - Running the function twice within 24 hours does not produce duplicate reminder notifications.
  - Completed tasks never trigger deadline reminders.
