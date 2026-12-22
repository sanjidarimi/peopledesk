# Milestone 04 — GitHub Issues (`docs/issues/04-issues.md`)

Breakdown of **Milestone 04: Departments, Designations, Leave & Attendance Enhancements** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m2-issues.md`](./m2-issues.md)
> **Prerequisite:** Milestone 02 (`M2-01` – `M2-10`) completed.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M4-01** | Create `departments`, `designations` & `leave_requests` tables, enums & `employees` FKs | `database`, `hrms`, `leave`, `P1` | P1 | Medium | M02 |
| **M4-02** | Add RLS policies & update guards for `departments`, `designations` & `leave_requests` | `database`, `security`, `rls`, `P1` | P1 | Medium | M4-01 |
| **M4-03** | Create `zod` validation schemas for departments, designations, leave requests & events | `frontend`, `validation`, `hrms`, `P1` | P1 | Low | M4-01 |
| **M4-04** | Build `useDepartments`, `useDesignations` & `useLeaveRequests` React Query hooks | `frontend`, `hooks`, `hrms`, `P1` | P1 | Medium | M4-01, M4-02 |
| **M4-05** | Build `DepartmentsPage` (Departments & Designations tabs) for Admin CRUD | `frontend`, `hrms`, `admin`, `P1` | P1 | Medium | M4-03, M4-04 |
| **M4-06** | Integrate Department & Designation dropdowns/filters into `EmployeesPage` & `DirectoryPage` | `frontend`, `hrms`, `P1` | P1 | Low | M4-04, M4-05 |
| **M4-07** | Build `LeaveRequestsPage` (Admin approval queue + Employee self-service submission/cancel) | `frontend`, `leave`, `self-service`, `P1` | P1 | Medium | M4-03, M4-04 |
| **M4-08** | Enhance `AttendancePage` with month summary totals & CSV export | `frontend`, `attendance`, `P2` | P2 | Low | M01 |
| **M4-09** | Complete `EventsPage` Edit/Delete CRUD & upgrade `send-event-email` to BCC + HTML template | `frontend`, `backend`, `events`, `P1` | P1 | Medium | M01 (`M1-04`), M4-03 |
| **M4-10** | Wire routes/sidebar links, regenerate Supabase types, add unit tests & verify M04 criteria | `testing`, `routing`, `docs`, `P1` | P1 | Low | M4-01 – M4-09 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M4-01: Schema & FKs"] --> I2["M4-02: RLS & Leave Guards"]
    I1 --> I3["M4-03: Zod Schemas"]
    I2 --> I4["M4-04: Org & Leave Hooks"]
    I3 --> I5["M4-05: DepartmentsPage"]
    I4 --> I5
    I5 --> I6["M4-06: Employees & Directory Filters"]
    I3 --> I7["M4-07: LeaveRequestsPage"]
    I4 --> I7
    I8["M4-08: Attendance Summary & CSV"]
    I3 --> I9["M4-09: Events CRUD & Mailgun HTML"]
    I6 --> I10["M4-10: Routes, Types & Verification"]
    I7 --> I10
    I8 --> I10
    I9 --> I10
```

---

## Detailed Issues

### M4-01 — Create `departments`, `designations` & `leave_requests` tables, enums & `employees` FKs
- **Labels:** `database`, `hrms`, `leave`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M02
- **Summary:** Add normalized organizational hierarchy tables and a complete leave request/approval table while preserving existing `employees.role` text compatibility.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000004_departments_designations_and_leave.sql`.
  - [ ] Create enums:
    - `public.leave_type AS ENUM ('annual', 'sick', 'casual', 'unpaid', 'other')`
    - `public.leave_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled')`
  - [ ] Create `public.departments` (`id PK`, `name NOT NULL UNIQUE`, `description`, `head_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL`, `created_at`, `updated_at`).
  - [ ] Create `public.designations` (`id PK`, `title NOT NULL`, `department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL`, `description`, `created_at`, `updated_at`, `UNIQUE(title, department_id)`).
  - [ ] `ALTER TABLE public.employees` to add nullable `department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL` and `designation_id UUID REFERENCES public.designations(id) ON DELETE SET NULL` with index `idx_employees_department_id`.
  - [ ] Update `public.employee_directory` view to include `department_id` and `designation_id` (still excluding `salary` and private fields).
  - [ ] Create `public.leave_requests` (`id PK`, `employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE`, `leave_type`, `start_date DATE NOT NULL`, `end_date DATE NOT NULL`, `total_days NUMERIC(4,1) NOT NULL`, `reason TEXT`, `status leave_status NOT NULL DEFAULT 'pending'`, `reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL`, `reviewed_at TIMESTAMPTZ`, `review_notes TEXT`, `created_at`, `updated_at`).
  - [ ] Add constraints `CHECK (end_date >= start_date)` and `CHECK (total_days > 0)`.
  - [ ] Add indexes: `idx_leave_requests_employee`, `idx_leave_requests_status`, `idx_leave_requests_dates`.
  - [ ] Attach `update_updated_at_column()` triggers to `departments`, `designations`, and `leave_requests`.
- **Relevant Files:** `supabase/migrations/20260307000004_departments_designations_and_leave.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Migration applies cleanly on top of M01/M02/M03 migrations without dropping existing employee data.
  - `end_date < start_date`, `total_days <= 0`, and duplicate department names are rejected by PostgreSQL.

---

### M4-02 — Add RLS policies & update guards for `departments`, `designations` & `leave_requests`
- **Labels:** `database`, `security`, `rls`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M4-01
- **Summary:** Enforce strict role-based access so employees can browse org structure, submit/cancel their own pending leave requests, and never self-approve or view other employees' leave requests.
- **Tasks:**
  - [ ] Enable RLS on `public.departments` and `public.designations`:
    - `SELECT`: any `authenticated` user.
    - `INSERT` / `UPDATE` / `DELETE`: `public.is_admin()` only.
  - [ ] Enable RLS on `public.leave_requests`:
    - `SELECT`: `public.is_admin()` OR `employee_id = public.current_employee_id()`.
    - `INSERT`: `public.is_admin()` OR (`employee_id = public.current_employee_id()` AND `status = 'pending'`).
    - `UPDATE`: `public.is_admin()` OR (`employee_id = public.current_employee_id()` AND `status = 'pending'`), with `WITH CHECK` restricting employee updates to `status = 'cancelled'` only.
    - `DELETE`: `public.is_admin()` only.
  - [ ] Update `enforce_employee_update_guard()` trigger to also protect `department_id` and `designation_id` from non-admin modification.
- **Relevant Files:** `supabase/migrations/20260307000004_departments_designations_and_leave.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Employee cannot create/edit/delete departments or designations.
  - Employee cannot view another employee's leave requests or self-approve a pending request.
  - Employee can cancel their own `pending` leave request, but cannot modify an `approved` or `rejected` request.

---

### M4-03 — Create `zod` validation schemas for departments, designations, leave requests & events
- **Labels:** `frontend`, `validation`, `hrms`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** M4-01
- **Summary:** Define reusable `zod` schemas and badge/label helpers for the new HRMS forms and updated Events form.
- **Tasks:**
  - [ ] Create `src/lib/validation/organization.ts` (`departmentSchema`, `designationSchema`).
  - [ ] Create `src/lib/validation/leave.ts` (`leaveRequestSchema` checking `end_date >= start_date`, positive `total_days`, valid `leave_type`, optional `reason`; `leaveReviewSchema`).
  - [ ] Create `src/lib/validation/event.ts` (`eventFormSchema` ensuring `title` is required and at least 1 recipient is selected when `send_to_all === false`).
  - [ ] Extend `employeeFormSchema` in `src/lib/validation/employee.ts` with optional `department_id` and `designation_id`.
- **Relevant Files:** `src/lib/validation/organization.ts`, `src/lib/validation/leave.ts`, `src/lib/validation/event.ts`, `src/lib/validation/employee.ts`
- **Acceptance Criteria:**
  - Invalid date ranges, empty titles, and zero-recipient targeted events fail validation with clear messages.

---

### M4-04 — Build `useDepartments`, `useDesignations` & `useLeaveRequests` React Query hooks
- **Labels:** `frontend`, `hooks`, `hrms`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M4-01, M4-02
- **Summary:** Create typed React Query hooks for org hierarchy CRUD and leave request lifecycle operations.
- **Tasks:**
  - [ ] Create `src/hooks/useDepartments.ts` (`useDepartments`, `useCreateDepartment`, `useUpdateDepartment`, `useDeleteDepartment`).
  - [ ] Create `src/hooks/useDesignations.ts` (`useDesignations`, `useCreateDesignation`, `useUpdateDesignation`, `useDeleteDesignation`).
  - [ ] Create `src/hooks/useLeaveRequests.ts`:
    - `useLeaveRequests(statusFilter?)` (Admin sees all joined with employee summary; Employee sees own).
    - `useCreateLeaveRequest()`
    - `useCancelLeaveRequest()`
    - `useReviewLeaveRequest()` (Admin approves/rejects with `review_notes`, sets `reviewed_by` and `reviewed_at`).
  - [ ] Extend `src/hooks/useEvents.ts` with `useUpdateEvent()` and `useDeleteEvent()`.
- **Relevant Files:** `src/hooks/useDepartments.ts`, `src/hooks/useDesignations.ts`, `src/hooks/useLeaveRequests.ts`, `src/hooks/useEvents.ts`
- **Acceptance Criteria:**
  - All mutations invalidate the appropriate React Query keys and display `sonner` toast feedback on success/error.

---

### M4-05 — Build `DepartmentsPage` (Departments & Designations tabs) for Admin CRUD
- **Labels:** `frontend`, `hrms`, `admin`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M4-03, M4-04
- **Summary:** Provide an admin management page with two tabs for managing company Departments (with optional Department Head) and Designations.
- **Tasks:**
  - [ ] Create `src/pages/DepartmentsPage.tsx` wrapped in `<ProtectedRoute allowedRoles={["admin"]}>`.
  - [ ] **Departments tab:** table showing name, description, department head, member count, plus Create/Edit modal and Delete confirmation dialog.
  - [ ] **Designations tab:** table showing title, linked department, description, plus Create/Edit modal and Delete confirmation dialog.
  - [ ] Use `react-hook-form` + `zodResolver` with inline errors, loading skeletons, empty states, and query error states.
- **Relevant Files:** `src/pages/DepartmentsPage.tsx`, `src/hooks/useDepartments.ts`, `src/hooks/useDesignations.ts`
- **Acceptance Criteria:**
  - Admin can create, edit, and delete departments and designations cleanly.
  - Deleting a department safely unlinks employees (`ON DELETE SET NULL`) rather than deleting employees.

---

### M4-06 — Integrate Department & Designation dropdowns/filters into `EmployeesPage` & `DirectoryPage`
- **Labels:** `frontend`, `hrms`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** M4-04, M4-05
- **Summary:** Connect existing employee creation/editing and directory browsing to the new `departments` and `designations` tables.
- **Tasks:**
  - [ ] Add optional Department and Designation `Select` fields to `src/pages/EmployeesPage.tsx` form (filtering designations by selected department when set).
  - [ ] Display Department column and Department filter dropdown on `EmployeesPage.tsx`.
  - [ ] Add Department badge/filter to `src/pages/DirectoryPage.tsx`.
- **Relevant Files:** `src/pages/EmployeesPage.tsx`, `src/pages/DirectoryPage.tsx`
- **Acceptance Criteria:**
  - Admin can assign employees to departments/designations and filter the table by department.
  - Employee directory filters accurately by department without exposing private HR fields.

---

### M4-07 — Build `LeaveRequestsPage` (Admin approval queue + Employee self-service submission/cancel)
- **Labels:** `frontend`, `leave`, `self-service`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M4-03, M4-04
- **Summary:** Deliver a unified Leave Requests page tailored to the signed-in role: Admins review and approve/reject org requests, while Employees submit and track their own requests.
- **Tasks:**
  - [ ] Create `src/pages/LeaveRequestsPage.tsx`.
  - [ ] Add "Apply for Leave" dialog using `react-hook-form` + `zodResolver(leaveRequestSchema)` (auto-calculates `total_days` from `start_date` and `end_date`, allows manual override for half-days).
  - [ ] Add status filter tabs (`All`, `Pending`, `Approved`, `Rejected`, `Cancelled`).
  - [ ] For **Employees:** show own requests with "Cancel" button on `pending` rows.
  - [ ] For **Admins:** show employee name column, "Approve" / "Reject" buttons opening a review modal with optional `review_notes`.
  - [ ] Add summary KPI strip (Pending count, Approved this month, Rejected).
- **Relevant Files:** `src/pages/LeaveRequestsPage.tsx`, `src/hooks/useLeaveRequests.ts`, `src/lib/validation/leave.ts`
- **Acceptance Criteria:**
  - Employee can submit a leave request and cancel it while `pending`, and cannot see other employees' requests.
  - Admin can approve/reject requests with review notes; status updates immediately across views.

---

### M4-08 — Enhance `AttendancePage` with month summary totals & CSV export
- **Labels:** `frontend`, `attendance`, `P2`
- **Priority:** P2 | **Complexity:** Low | **Depends On:** M01
- **Summary:** Polish the existing attendance grid with per-employee monthly totals (`P`, `L`, `A`, `LV`, `W`) and one-click CSV export.
- **Tasks:**
  - [ ] Add sticky summary columns at the right edge of `src/pages/AttendancePage.tsx` counting `present`, `late`, `absent`, `leave`, and `weekend` per employee for the selected month.
  - [ ] Add an "Export CSV" button generating and downloading `attendance-YYYY-MM.csv` cleanly (properly escaping CSV values).
  - [ ] Ensure any leftover unused imports are removed and add query error handling.
- **Relevant Files:** `src/pages/AttendancePage.tsx`
- **Acceptance Criteria:**
  - Summary counts match the grid cells for every employee.
  - Exported CSV opens cleanly in Excel / Google Sheets for the selected month.

---

### M4-09 — Complete `EventsPage` Edit/Delete CRUD & upgrade `send-event-email` to BCC + HTML template
- **Labels:** `frontend`, `backend`, `events`, `P1`
- **Priority:** P1 | **Complexity:** Medium | **Depends On:** M01 (`M1-04`), M4-03
- **Summary:** Finish the partially implemented Events module from `completed.md` by adding edit/delete actions, proper validation, and formatted Mailgun HTML emails sent via `bcc`.
- **Tasks:**
  - [ ] Update `src/pages/EventsPage.tsx` to use `react-hook-form` + `zodResolver(eventFormSchema)` (preventing `send_to_all = false` with 0 selected recipients).
  - [ ] Add Edit button (reusing the event dialog) and Delete button with `AlertDialog` confirmation on unsent (or any) events.
  - [ ] Update `supabase/functions/send-event-email/index.ts` to:
    - Send recipient list via `bcc` (with `noreply@${MAILGUN_DOMAIN}` in `to`) so addresses remain private.
    - Send both plain-text (`text`) and formatted HTML (`html`) bodies including event date when present.
    - Safely escape HTML in `event.title` and `event.description`.
- **Relevant Files:** `src/pages/EventsPage.tsx`, `src/hooks/useEvents.ts`, `supabase/functions/send-event-email/index.ts`
- **Acceptance Criteria:**
  - Admin can edit and delete events from the UI.
  - Form blocks creating a targeted event with zero recipients and shows an inline error.
  - `send-event-email` sends HTML + plain text using `bcc`.

---

### M4-10 — Wire routes/sidebar links, regenerate Supabase types, add unit tests & verify M04 criteria
- **Labels:** `testing`, `routing`, `docs`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** M4-01 – M4-09
- **Summary:** Register new routes in the app shell, sync generated database types, add unit tests for the new validation schemas, and verify all Milestone 04 acceptance criteria.
- **Tasks:**
  - [ ] Add `/departments` (admin-only) and `/leave` (both roles) routes to `src/App.tsx`.
  - [ ] Update `src/components/AppSidebar.tsx` with `Departments` (admin) and `Leave Requests` (admin + employee) links.
  - [ ] Regenerate `src/integrations/supabase/types.ts`.
  - [ ] Add Vitest unit tests in `src/lib/validation/organization.test.ts`, `src/lib/validation/leave.test.ts`, and `src/lib/validation/event.test.ts`.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Manually verify with Admin + Employee accounts:
    - [ ] Admin manages departments/designations and filters employees by department.
    - [ ] Employee submits and cancels a pending leave request; Admin approves/rejects another request.
    - [ ] Attendance CSV exports accurately for the selected month.
    - [ ] Events edit/delete works smoothly.
- **Relevant Files:** `src/App.tsx`, `src/components/AppSidebar.tsx`, `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - All unit tests, lint, and production build pass with zero errors.
  - Every Milestone 04 acceptance criterion in `docs/milestones.md` is verified.
