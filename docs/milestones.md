# Implementation Milestones (`docs/milestones.md`)

Sequential, dependency-aware implementation plan for evolving **PeopleDesk** from an HR MVP into an integrated **Employee, Project, and Task Management Platform**. Complete each milestone and verify its acceptance criteria before advancing.

---

## Milestone Dependency Map

```mermaid
flowchart LR
    M1["M01: Security, Auth & RBAC Foundation"] --> M2["M02: Employee Mgmt & Self-Service"]
    M1 --> M3["M03: Projects & Member Permissions"]
    M2 --> M4["M04: Departments, Leave & Attendance"]
    M3 --> M5["M05: Task Mgmt & Assignment"]
    M5 --> M6["M06: Kanban, Views & My Tasks"]
    M5 --> M7["M07: Milestones, Progress & Activity"]
    M6 --> M8["M08: Comments, Discussions & Notifications"]
    M4 --> M9["M09: Storage, Documents & Payroll"]
    M8 --> M9
    M7 --> M10["M10: Reports, Analytics & Hardening"]
    M9 --> M10
```

| Milestone | Title | Release | Priority | Complexity |
| --- | --- | --- | --- | --- |
| **M01** | Security Hardening, Identity & RBAC Foundation | MVP (v1.0) | P0 | High |
| **M02** | Employee Management Hardening & Self-Service Portal | MVP (v1.0) | P0 | Medium |
| **M03** | Project Management Foundation & Member Permissions | MVP (v1.0) | P0 | High |
| **M04** | Departments, Designations, Leave & Attendance Enhancements | v1.1 | P1 | Medium |
| **M05** | Task Management Core & Multi-Employee Assignment | MVP (v1.0) | P0 | High |
| **M06** | Kanban Board, List Views & Employee My Tasks | MVP (v1.0) | P0 | Medium |
| **M07** | Project Milestones, Subtasks, Progress & Activity Feed | v1.1 | P1 | Medium |
| **M08** | Comments, Discussions, `@mentions` & Notifications | MVP (v1.0) / v1.2 | P0 / P2 | Medium |
| **M09** | File Storage, Employee Documents, Holidays, Shifts & Payroll | v1.2 / v2.0 | P2 / P3 | High |
| **M10** | Reports, Analytics, Testing & Production Deployment | MVP Baseline / v2.0 | P0 / P3 | High |

---

## Milestone 01 — Security Hardening, Identity & RBAC Foundation

- **Objective:** Replace the flat authenticated-only access model with secure `admin` / `employee` RBAC linked to `auth.users`, fix critical Edge Function security gaps, and add frontend role-based routing.
- **Priority:** P0 | **Complexity:** High | **Dependencies:** None (starting point)
- **Features Included:**
  - `profiles` table with `app_role` (`admin` | `employee`)
  - Link `employees.user_id` → `auth.users(id)` and add `employees.status`
  - Secure RLS helper functions (`is_admin()`, `current_app_role()`, `current_employee_id()`)
  - Replace `USING (true)` policies on `employees`, `attendance`, `events`, `activity_log`
  - Edge Function JWT verification (`verify_jwt = true`) and admin checks
  - Remove hardcoded credentials from `seed-admin`; add `invite-employee` Edge Function
  - Forgot-password / reset-password flow
  - Global React Error Boundary + `localStorage` theme persistence
  - Unify branding (`PeopleDesk`) and remove/deprecate malformed `generate-offer-letter` Edge Function
- **Detailed Development Tasks:**
  1. Write SQL migration creating `app_role`, `employee_status`, `public.profiles`, `handle_new_user()` trigger, and `ALTER TABLE public.employees` (`user_id`, `status`, `phone`, `address`, `emergency_contact`, `date_of_birth`, `employee_code`).
  2. Backfill existing `auth.users` into `public.profiles` (explicitly mark the owner account as `'admin'`).
  3. Create `employee_directory` view (excludes `salary` and private contact fields).
  4. Create RLS helper functions (`current_app_role`, `is_admin`, `current_employee_id`) and rewrite policies for all 4 existing tables.
  5. Add `enforce_employee_update_guard()` trigger preventing non-admins from changing HR-protected columns.
  6. Update `supabase/config.toml` to set `verify_jwt = true`; add caller JWT + `is_admin()` validation inside `send-event-email`; create `invite-employee` Edge Function; remove hardcoded password from `seed-admin`.
  7. Extend `useAuth` to fetch `profile` (role, `is_active`) and linked `employee_id`.
  8. Add `ProtectedRoute` / `RoleGate` components in `src/App.tsx` and update `AppSidebar.tsx` to render role-appropriate menus.
  9. Add `localStorage` persistence to `useTheme.ts`, add `ErrorBoundary.tsx`, and add Forgot/Reset password UI to `LoginPage.tsx`.
- **Frontend Implementation:** `src/hooks/useAuth.ts`, `src/hooks/useTheme.ts`, `src/components/ProtectedRoute.tsx`, `src/components/ErrorBoundary.tsx`, `src/components/AppSidebar.tsx`, `src/pages/LoginPage.tsx`, `src/App.tsx`.
- **Backend / Supabase Implementation:** `supabase/config.toml`, `supabase/functions/send-event-email/index.ts`, `supabase/functions/invite-employee/index.ts`, `supabase/functions/seed-admin/index.ts` (remove/harden).
- **Database Tables & Relationships:** `public.profiles` (1:1 `auth.users`), `public.employees` (`user_id` FK → `auth.users`), `public.employee_directory` (view).
- **Required Migrations:** `001_identity_rbac_and_rls.sql`.
- **RLS Policies & Security:** Strict `is_admin()` vs own-row policies on all tables; `enforce_employee_update_guard()` trigger; JWT verification on Edge Functions.
- **React Query Hooks:** `useCurrentProfile()`, `useInviteEmployee()`.
- **Required Pages & Components:** `ProtectedRoute`, `ErrorBoundary`, Forgot/Reset Password dialogs in `LoginPage`, Unauthorized (`403`) view.
- **Expected Deliverables:** Working Admin and Employee logins with completely isolated permissions and hardened Edge Functions.
- **Acceptance Criteria:**
  - Admin can log in and see all admin routes; Employee sees only employee routes and is redirected/blocked from admin URLs.
  - Direct Supabase query by an Employee cannot read another employee's `salary` or modify `profiles.role`.
  - Unauthenticated HTTP call to `send-event-email` returns `401 Unauthorized`.
  - Theme choice persists across browser reloads.

---

## Milestone 02 — Employee Management Hardening & Self-Service Portal

- **Objective:** Upgrade the existing Employee CRUD with proper validation, onboarding/invite workflow, consistent currency, and build the Employee Self-Service portal.
- **Priority:** P0 | **Complexity:** Medium | **Dependencies:** M01
- **Features Included:**
  - `zod` + `react-hook-form` validation on Employee create/edit form and Login/Settings forms
  - Employee status badges (`active`, `probation`, `on_leave`, `inactive`, `terminated`)
  - Show `facebook_profile` in Employee profile modal; unify currency formatting helper (`src/lib/format.ts`)
  - Admin "Invite / Create Login" button linking an `employees` row to a Supabase Auth user
  - Employee **My Profile** page (edit allow-listed personal fields via `update_my_profile` RPC)
  - Employee **My Attendance** read-only view (reusing grid/table styles)
  - **Employee Directory** read-only view backed by `employee_directory` SQL view
  - Basic **Employee Dashboard** shell (to be populated with tasks/projects in M03/M06)
- **Detailed Development Tasks:**
  1. Create `src/lib/validation/employee.ts` (`zod` schema) and `src/lib/format.ts` (configurable currency formatter).
  2. Refactor `EmployeesPage.tsx` form to use `react-hook-form` + `zodResolver` with inline error messages; add status filter and query error state.
  3. Add `update_my_profile(...)` `SECURITY DEFINER` RPC migration.
  4. Build `MyProfilePage.tsx`, `MyAttendancePage.tsx`, `DirectoryPage.tsx`, and `EmployeeDashboardPage.tsx`.
  5. Wire "Send Invite" button in `EmployeesPage.tsx` calling `invite-employee` Edge Function.
- **Frontend Implementation:** `src/pages/EmployeesPage.tsx`, `src/pages/employee/EmployeeDashboardPage.tsx`, `src/pages/employee/MyProfilePage.tsx`, `src/pages/employee/MyAttendancePage.tsx`, `src/pages/DirectoryPage.tsx`, `src/lib/validation/employee.ts`, `src/lib/format.ts`.
- **Backend / Supabase Implementation:** RPC `update_my_profile`, `invite-employee` Edge Function.
- **Database Tables & Relationships:** Uses existing `employees`, `attendance`, and `employee_directory` view.
- **Required Migrations:** `002_employee_self_service_rpc.sql`.
- **RLS Policies & Security:** Employee self-updates go strictly through `update_my_profile` allow-list.
- **React Query Hooks:** Extend `useEmployees.ts`; add `useEmployeeDirectory()`, `useUpdateMyProfile()`, `useMyAttendance(year, month)`.
- **Expected Deliverables:** Validated Admin Employee management + functional Employee Self-Service pages.
- **Acceptance Criteria:**
  - Submitting invalid email or negative salary displays inline validation errors.
  - Admin can invite an existing employee; once accepted, employee logs in and links automatically.
  - Employee can update their GitHub/LinkedIn/phone on `My Profile` but cannot view or edit salary/status.

---

## Milestone 03 — Project Management Foundation & Member Permissions

- **Objective:** Build the core internal Project Management module with strict membership-based access and contextual Project Manager permissions.
- **Priority:** P0 | **Complexity:** High | **Dependencies:** M01
- **Features Included:**
  - Project CRUD (create, edit, archive/restore, delete)
  - Project metadata (name, code, description, cover image URL, start date, deadline, status, priority, progress)
  - Assign Project Manager (`member_role = 'manager'`) and team members (`member_role = 'member'`)
  - Project listing page with search, status/priority filters, active/archived toggle, and sorting
  - Project detail page with Overview tab & Members tab
- **Detailed Development Tasks:**
  1. Write migration creating `project_status`, `priority_level`, `project_member_role` enums, `public.projects`, `public.project_members`, indexes, and `updated_at` trigger.
  2. Add RLS helpers `is_project_member(project_id)` and `is_project_manager(project_id)` and apply full RLS policies.
  3. Create `src/lib/validation/project.ts` (`zod` schema including `deadline >= start_date`).
  4. Build React Query hooks (`useProjects`, `useProject`, `useCreateProject`, `useUpdateProject`, `useDeleteProject`, `useProjectMembers`, `useAddProjectMember`, `useRemoveProjectMember`).
  5. Build `ProjectsPage.tsx` (card/table toggle, search, filters, sort), `ProjectFormDialog.tsx`, `ProjectDetailPage.tsx` (Overview + Members tabs), and `ManageMembersDialog.tsx`.
- **Frontend Implementation:** `src/pages/ProjectsPage.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/projects/ProjectFormDialog.tsx`, `src/components/projects/ProjectCard.tsx`, `src/components/projects/ManageMembersDialog.tsx`.
- **Backend / Supabase Implementation:** PostgreSQL tables, helper functions, RLS policies.
- **Database Tables & Relationships:** `projects` 1:N `project_members` N:1 `employees`.
- **Required Migrations:** `003_projects_and_members.sql`.
- **RLS Policies & Security:** Non-members cannot view projects or members. Only Admins can create/archive/delete projects or promote/demote managers. Project Managers can edit metadata and manage regular `'member'` assignments.
- **React Query Hooks:** `src/hooks/useProjects.ts`, `src/hooks/useProjectMembers.ts`.
- **Expected Deliverables:** Complete Project listing, creation, detail overview, and member assignment workflow.
- **Acceptance Criteria:**
  - Admin creates a project, assigns Employee A as Manager and Employee B as Member.
  - Employee C (non-member) sees zero records on `/projects` and gets empty/forbidden state on `/projects/:id`.
  - Employee A can edit project description and add/remove regular members, but cannot archive or delete the project.

---

## Milestone 04 — Departments, Designations, Leave & Attendance Enhancements

- **Objective:** Add structured organization hierarchy and a complete Leave application/approval workflow alongside existing attendance tracking.
- **Priority:** P1 | **Complexity:** Medium | **Dependencies:** M02
- **Features Included:**
  - Departments & Designations CRUD (Admin) + read access (Employees)
  - Link `employees.department_id` and `employees.designation_id`
  - Leave request submission (Employee), cancellation (Employee, pending only), approval/rejection (Admin)
  - Attendance page cleanup (remove unused `Select` import, add CSV export and month summary row)
  - Events CRUD completion (add Edit/Delete event actions) + Mailgun BCC & HTML email template
- **Detailed Development Tasks:**
  1. Write migration creating `leave_type`, `leave_status`, `departments`, `designations`, `leave_requests`, and adding `department_id`, `designation_id` to `employees`.
  2. Apply RLS policies on all new tables.
  3. Build `DepartmentsPage.tsx` (tabs for Departments & Designations) and update Employee form dropdowns.
  4. Build `LeaveRequestsPage.tsx` (Admin approval queue + Employee "My Leave Requests" view).
  5. Update `EventsPage.tsx` and `useEvents.ts` to support Edit & Delete; update `send-event-email` to send via `bcc` and formatted HTML body.
- **Database Tables & Relationships:** `departments`, `designations`, `leave_requests` (`employee_id` FK), `employees` FKs.
- **Required Migrations:** `004_departments_designations_and_leave.sql`.
- **React Query Hooks:** `useDepartments.ts`, `useDesignations.ts`, `useLeaveRequests.ts`, extend `useEvents.ts`.
- **Expected Deliverables:** Org structure management, working leave approval workflow, completed Events CRUD.
- **Acceptance Criteria:**
  - Employee can submit a leave request and cancel it while pending; cannot self-approve.
  - Admin can approve/reject requests with review notes.
  - Employee table filters include Department.

---

## Milestone 05 — Task Management Core & Multi-Employee Assignment

- **Objective:** Build the relational Task engine supporting project-linked and standalone tasks, multi-assignee support, authorization rules, and automatic project progress tracking.
- **Priority:** P0 | **Complexity:** High | **Dependencies:** M03
- **Features Included:**
  - Task CRUD (`title`, `description`, `priority`, `status`, `position`, `progress`, `start_date`, `due_date`, optional `project_id`)
  - Multi-employee assignment via `task_assignees`
  - Automatic `projects.progress` recalculation trigger on task changes
  - Membership integrity check (`enforce_task_assignee_membership` trigger)
  - Field-level update guard so assigned Employees can only update `status`, `position`, `progress`, `completed_at`
- **Detailed Development Tasks:**
  1. Write migration creating `task_status`, `tasks`, `task_assignees`, indexes, and constraints.
  2. Create helper functions `is_task_assignee(task_id)`, `can_view_task(task_id)`.
  3. Add triggers: `recalculate_project_progress()`, `enforce_task_assignee_membership()`, and `enforce_task_update_guard()`.
  4. Create atomic RPC `move_task_kanban(p_task_id, p_status, p_position)`.
  5. Create `src/lib/validation/task.ts` (`zod` schema) and `src/hooks/useTasks.ts`.
  6. Build `TaskFormDialog.tsx` and `TaskDetailDrawer.tsx` (status, priority, dates, multi-assignee picker, overdue badge).
- **Database Tables & Relationships:** `tasks` (optional FK `project_id`), `task_assignees` (`task_id`, `employee_id`).
- **Required Migrations:** `005_tasks_and_assignees.sql`.
- **RLS Policies & Security:** Enforces project membership visibility, PM/Admin full edit, assignee status-only edit, standalone task privacy.
- **Expected Deliverables:** Working Task CRUD, multi-assignment, and auto-updating project progress.
- **Acceptance Criteria:**
  - Assigning a non-member to a project task is rejected by the database trigger.
  - Completing 1 of 2 tasks in a project automatically updates `projects.progress` to `50`.
  - Assigned Employee can change task status from `todo` to `in_progress`, but cannot change `priority`, `due_date`, or delete the task.

---

## Milestone 06 — Kanban Board, List Views & Employee My Tasks

- **Objective:** Deliver fast, responsive visual task management views for both Admins and Employees.
- **Priority:** P0 | **Complexity:** Medium | **Dependencies:** M05
- **Features Included:**
  - Project **Kanban Board** (columns: Todo, In Progress, In Review, Completed) with drag-and-drop reordering backed by `move_task_kanban` RPC and optimistic updates
  - Project & Global **List / Table view** with search, status/priority/assignee filters, and overdue highlighting
  - Dedicated **My Tasks** page for employees (grouped by status / due date, quick status switcher, overdue filter)
  - Wire real task & project KPIs into **Admin Dashboard** and **Employee Dashboard**
- **Detailed Development Tasks:**
  1. Build reusable `KanbanBoard.tsx`, `KanbanColumn.tsx`, `TaskCard.tsx` using accessible pointer drag-and-drop (or keyboard status move fallback for accessibility).
  2. Build `TaskTableView.tsx` with search, filters, and sort.
  3. Add **Tasks** tab (Kanban / List switcher) inside `ProjectDetailPage.tsx`.
  4. Build `TasksPage.tsx` (global view for Admin + standalone tasks) and `MyTasksPage.tsx`.
  5. Update `DashboardPage.tsx` (add Active Projects, Open Tasks, Overdue Tasks cards) and `EmployeeDashboardPage.tsx` (My Tasks, Overdue, Assigned Projects).
- **Frontend Implementation:** `src/components/tasks/KanbanBoard.tsx`, `src/components/tasks/TaskTableView.tsx`, `src/components/tasks/TaskCard.tsx`, `src/pages/TasksPage.tsx`, `src/pages/MyTasksPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/employee/EmployeeDashboardPage.tsx`.
- **React Query Hooks:** `useMoveTaskKanban()` (with optimistic cache update + rollback on error), `useMyTasks()`.
- **Expected Deliverables:** Complete visual task workflow integrated into Dashboards and Projects.
- **Acceptance Criteria:**
  - Dragging a task across Kanban columns updates status & position persistently across reloads.
  - Overdue tasks (`due_date < today && status != 'completed'`) are clearly highlighted.
  - Employee's `My Tasks` page displays only tasks assigned to them.

---

## Milestone 07 — Project Milestones, Subtasks, Progress & Activity Feed

- **Objective:** Add structured milestone tracking, task checklists, and unified audit/activity history across Employees, Projects, and Tasks.
- **Priority:** P1 | **Complexity:** Medium | **Dependencies:** M05
- **Features Included:**
  - Project milestones CRUD (`pending`, `in_progress`, `completed`, `overdue`) + optional task-to-milestone link
  - Task subtasks / checklists (`task_subtasks`) with completion counter
  - Unified `activity_log` evolution (`actor_id`, `entity_type`, `entity_id`, `project_id`, `metadata`)
  - Automatic triggers logging Employee CRUD, Project changes, Task status/assignment changes
  - Activity Feed components for Project detail, Task drawer, and Admin dashboard
- **Required Migrations:** `006_milestones_subtasks_and_activity_log.sql`.
- **React Query Hooks:** `useMilestones.ts`, `useTaskSubtasks.ts`, extend `useActivityLog.ts` (filter by `project_id` / `entity_id`).
- **Expected Deliverables:** Milestones tab in Project detail, Checklist section in Task drawer, and live Project/Task/Admin activity feeds.
- **Acceptance Criteria:**
  - Changing a task status appends a structured entry visible in both the Task drawer and Project activity feed.
  - Employees only see activity entries for projects they belong to.

---

## Milestone 08 — Comments, Discussions, `@mentions` & Notifications

- **Objective:** Enable practical, non-chat collaboration with task comments, project discussions, `@mentions`, and in-app notifications.
- **Priority:** P0 *(task comments + basic assignment notifications)* / P2 *(discussions, `@mentions`, deadline reminders)* | **Complexity:** Medium | **Dependencies:** M05, M06
- **Features Included:**
  - Task comments (`task_comments`) with edit/delete own *(P0)*
  - In-app notifications (`notifications`) + header Bell dropdown with unread count & mark-all-read *(P0)*
  - Triggers creating notifications on task assignment, project member addition, and task comments *(P0)*
  - Project discussions tab (`project_discussions`) with replies & pinning *(P2)*
  - `@mention` autocomplete inside comment box + mention notifications *(P2)*
  - Scheduled Edge Function (`send-deadline-reminders`) creating reminders for tasks due within 24h *(P2)*
- **Required Migrations:** `007_comments_and_notifications.sql` (P0), `008_project_discussions.sql` (P2).
- **React Query Hooks:** `useTaskComments.ts`, `useNotifications.ts`, `useProjectDiscussions.ts`.
- **Expected Deliverables:** Working comment threads, notification bell in `DashboardLayout`, and optional discussion feed.
- **Acceptance Criteria:**
  - Assigning a task triggers an unread notification for the assignee.
  - Posting a comment notifies other assignees on the task.
  - Users can mark individual or all notifications as read; cannot view other users' notifications.

---

## Milestone 09 — File Storage, Employee Documents, Holidays, Shifts & Payroll

- **Objective:** Complete advanced HR operations and secure file attachment management using Supabase Storage.
- **Priority:** P2 *(Storage, Docs, Holidays, Shifts)* / P3 *(Payroll)* | **Complexity:** High | **Dependencies:** M04, M08
- **Features Included:**
  - Supabase Storage buckets (`avatars`, `employee-documents`, `project-attachments`, `task-attachments`) with path-based RLS and signed URLs
  - Upload avatar in `My Profile` / `EmployeesPage`
  - Project & Task file attachments UI
  - Employee private documents vault (`employee_documents`) with `is_visible_to_employee` toggle
  - Leave balances (`leave_balances`) updated atomically on leave approval
  - Holidays calendar (`holidays`) and Work Schedules (`work_schedules`)
  - Payroll / Salary records (`salary_records`) with draft → paid workflow and employee payslip view *(P3)*
- **Required Migrations:** `009_storage_documents_hr_ops.sql`, `010_salary_records_payroll.sql`.
- **Expected Deliverables:** File uploads across profiles/projects/tasks, HR document vault, holidays/schedules, and payroll ledger.
- **Acceptance Criteria:**
  - Private employee documents are served only via short-lived signed URLs and blocked for unauthorized users.
  - Employees can view only their own `paid` salary records.

---

## Milestone 10 — Reports, Analytics, Testing & Production Deployment

- **Objective:** Deliver actionable executive reports using `recharts`, comprehensive automated test coverage, performance optimization, and production deployment readiness.
- **Priority:** P0 *(baseline smoke tests & deploy checklist)* / P3 *(full analytics & E2E)* | **Complexity:** High | **Dependencies:** M06, M07, M09
- **Features Included:**
  - Reports & Analytics page (`recharts`): Attendance trends, Leave summary, Project status distribution, Task completion velocity, Employee workload by assignee
  - CSV exports for Employees, Attendance, Tasks, and Reports
  - Automated Vitest unit & component tests (validation schemas, formatters, permission helpers, core hooks)
  - Integration / RLS verification script testing `admin` vs `employee` vs non-member queries
  - Playwright E2E smoke suite (login, employee CRUD, project/task workflow, Kanban move, comment)
  - Performance audit (React Query `staleTime`, route-level code splitting with `React.lazy`, DB index review)
  - Production checklist: env vars, Edge Function secrets, `verify_jwt`, backup schedule, README update
- **Expected Deliverables:** Production-ready platform with passing build, test suite, verified RLS policies, and updated documentation.
- **Acceptance Criteria:**
  - All P0/P1 RLS test cases pass (zero unauthorized reads/writes).
  - `npm run lint`, `npm run test`, and `npm run build` pass with zero errors.
  - Reports load accurately and export clean CSVs.
