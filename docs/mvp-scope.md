# MVP Scope & Release Planning (`docs/mvp-scope.md`)

This document defines the realistic **First Release (MVP / v1.0)** scope for transforming **PeopleDesk** into an integrated Employee, Project, and Task Management platform, clearly separating what ships in v1.0 from what is postponed to later releases.

---

## 1. Priority Classification

| Priority | Meaning |
| --- | --- |
| **P0** | Critical security, database foundation, RBAC, and core MVP workflows |
| **P1** | Essential business functionality for complete daily operations |
| **P2** | Important collaboration, UX, and HR workflow improvements |
| **P3** | Advanced analytics, payroll, automation, and future enhancements |

---

## 2. MVP Release (v1.0) — Included Scope

Everything required for a real team to securely run HR basics + internal Project & Task Management:

### A. Security, Auth & RBAC (Foundation)
- [P0] Unified `profiles` table (`admin` / `employee` roles) linked to `auth.users`
- [P0] Link `employees.user_id` → `auth.users(id)` and add `employees.status`
- [P0] Replace permissive `USING (true)` RLS policies with role-based and membership-based RLS
- [P0] Enable `verify_jwt = true` on Edge Functions; add `is_admin()` check inside `send-event-email`
- [P0] Remove hardcoded credentials from `seed-admin` (replace with secure invite-employee flow)
- [P0] Role-based route guards in React Router (separate Admin and Employee navigation/views)
- [P0] Password reset / forgot-password flow
- [P0] Fix branding consistency (`PeopleDesk`) and currency display inconsistency

### B. Existing HRMS (Retained & Hardened)
- [P0] Employee CRUD, search, type filter, and profile modal *(already built — add `zod` + `react-hook-form` validation, fix missing `facebook_profile` display, add status badge)*
- [P0] Employee account linking / invite action for Admins
- [P0] Monthly attendance tracking grid *(already built — enforce RLS so employees only view own records)*
- [P0] Offer / Appointment / Confirmation letter client-side PDF export *(already built — unify branding/currency; deprecate broken `generate-offer-letter` Edge Function)*
- [P1] Events & Mailgun email dispatch *(already built — add event edit/delete, BCC recipients, HTML template, JWT guard)*
- [P0] Employee Self-Service basics: own profile view/edit (safe fields only), own attendance read-only view

### C. Project Management (Core)
- [P0] Project CRUD (create, edit, archive, delete)
- [P0] Project metadata: name, description, cover image URL, start date, deadline, status, priority
- [P0] Project Manager (`project_members.member_role = 'manager'`) and member assignment
- [P0] Project list page with search, status/priority filter, and sorting
- [P0] Project detail page with overview stats, member roster, and automatic progress bar
- [P0] Strict membership-based visibility (employees only see assigned projects)

### D. Task Management (Core)
- [P0] Task CRUD (both project-linked and standalone tasks)
- [P0] Multi-employee task assignment (constrained to project members)
- [P0] Task priority (`low`, `medium`, `high`, `urgent`) & status (`todo`, `in_progress`, `in_review`, `completed`)
- [P0] Start date, due date, overdue visual indicators
- [P0] Kanban Board with status columns & drag/move updates
- [P0] List / Table view with filtering and searching
- [P0] Task Detail Drawer / Modal (edit fields, assignees, status, comments)
- [P0] **My Tasks** page for employees (and Admins viewing personal assignments)
- [P0] Automatic project progress recalculation from task completion ratio

### E. Collaboration & Notifications (Essential)
- [P0] Task comments (create, edit/delete own)
- [P0] In-app notification bell + notifications list (task assigned, added to project, comment added)
- [P0] Mark notification as read / mark all as read
- [P0] Employee Dashboard (My Tasks summary, Assigned Projects, Overdue count, Own Attendance summary)
- [P0] Admin Dashboard (existing HR cards + Active Projects, Open/Overdue Tasks, Activity feed)

### F. Quality & Deployment Readiness (MVP Baseline)
- [P0] Global React Error Boundary + query error states
- [P0] `localStorage` persistence for light/dark theme
- [P0] Automated Vitest unit tests for core utilities/validation schemas
- [P0] Manual RLS verification checklist confirming Employee cannot access Admin/other-project data

---

## 3. Postponed to Post-MVP Releases

### v1.1 — Structured HR & Richer Project Tracking (P1)
- Departments & Designations management tables + UI
- Leave application, approval/rejection workflow, and basic leave requests page
- Task subtasks & checklists
- Project milestones with due dates and completion tracking
- Unified activity feed across Employees, Projects, and Tasks (evolving `activity_log`)
- Event edit/delete UI & Mailgun BCC + HTML templates

### v1.2 — Collaboration, Documents & HR Operations (P2)
- Project-specific discussions / updates tab
- Employee `@mentions` in task comments with automatic mention notifications
- Scheduled deadline reminder notifications (cron Edge Function)
- Supabase Storage uploads for avatars, project attachments, task attachments, and employee documents
- Leave balances, holidays calendar, and work schedules / shifts
- Attendance check-in/check-out timestamps & CSV export

### v2.0 — Payroll, Analytics & Advanced Scale (P3)
- Salary & payroll records (`salary_records`) with payslip generation & employee release control
- Executive HR & Project analytics dashboards using `recharts` (utilization, velocity, attendance trends, leave summaries)
- Offer letter database history & versioning
- End-to-end automated testing (Playwright) and CI/CD pipeline
- Advanced audit log filtering & export

---

## 4. Explicit Non-Goals (Out of Scope)

- Real-time Slack-like chat / direct messaging
- Additional account roles beyond **Administrator** and **Employee**
- External client portal / multi-tenant SaaS billing
- Time-tracking stopwatch / automated screenshot monitoring
- Native mobile apps (responsive web UI only)

---

## 5. MVP Release Exit Criteria

The v1.0 MVP is ready to ship when:
1. An Admin can invite/create an Employee account, assign them to a Project, and assign Tasks.
2. An Employee can log in, see **only** their own HR data, assigned Projects, and assigned Tasks, update task statuses on the Kanban board, post comments, and receive in-app notifications.
3. Database RLS tests prove that an Employee **cannot** read another employee's `salary`, modify `role`/`salary`, view unassigned projects, or call admin-only Edge Functions.
4. No broken placeholder pages, hardcoded admin passwords, or unguarded `verify_jwt = false` production endpoints remain.
5. `npm run build` succeeds cleanly with zero TypeScript errors and core smoke tests pass.
