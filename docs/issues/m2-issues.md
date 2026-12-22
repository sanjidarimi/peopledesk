# Milestone 02 — GitHub Issues (`docs/issues/m2-issues.md`)

Breakdown of **Milestone 02: Employee Management Hardening & Self-Service Portal** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m1-issues.md`](./m1-issues.md)
> **Prerequisite:** Milestone 01 (`M1-01` – `M1-11`) completed.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M2-01** | Add `update_my_profile(...)` `SECURITY DEFINER` RPC for safe employee self-service updates | `database`, `security`, `rpc`, `P0` | P0 | Medium | M01 |
| **M2-02** | Create shared `zod` employee validation schemas & currency/date formatting utility | `frontend`, `validation`, `utils`, `P0` | P0 | Low | — |
| **M2-03** | Refactor `EmployeesPage` form to `react-hook-form` + `zod` with status badges & query error state | `frontend`, `hrms`, `validation`, `P0` | P0 | Medium | M2-02 |
| **M2-04** | Wire Admin "Invite / Create Login" action in `EmployeesPage` to `invite-employee` Edge Function | `frontend`, `auth`, `hrms`, `P0` | P0 | Low | M01 (`M1-05`), M2-03 |
| **M2-05** | Build `useEmployeeDirectory`, `useUpdateMyProfile` & `useMyAttendance` React Query hooks | `frontend`, `hooks`, `hrms`, `P0` | P0 | Low | M01, M2-01 |
| **M2-06** | Build Employee **My Profile** page (`src/pages/employee/MyProfilePage.tsx`) | `frontend`, `self-service`, `hrms`, `P0` | P0 | Medium | M2-02, M2-05 |
| **M2-07** | Build Employee **My Attendance** read-only page (`src/pages/employee/MyAttendancePage.tsx`) | `frontend`, `self-service`, `attendance`, `P0` | P0 | Low | M2-05 |
| **M2-08** | Build safe **Employee Directory** page (`src/pages/DirectoryPage.tsx`) backed by `employee_directory` view | `frontend`, `hrms`, `security`, `P0` | P0 | Low | M2-05 |
| **M2-09** | Build **Employee Dashboard** shell & wire self-service routes into `App.tsx` and `AppSidebar.tsx` | `frontend`, `routing`, `self-service`, `P0` | P0 | Medium | M2-06, M2-07, M2-08 |
| **M2-10** | Update unit tests for validation/formatters & verify M02 acceptance criteria | `testing`, `security`, `docs`, `P0` | P0 | Low | M2-01 – M2-09 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M2-01: update_my_profile RPC"] --> I5["M2-05: Self-Service Hooks"]
    I2["M2-02: Zod Schema & Formatters"] --> I3["M2-03: Refactor EmployeesPage"]
    I3 --> I4["M2-04: Admin Invite Action"]
    I2 --> I6["M2-06: My Profile Page"]
    I5 --> I6
    I5 --> I7["M2-07: My Attendance Page"]
    I5 --> I8["M2-08: Directory Page"]
    I6 --> I9["M2-09: Employee Dashboard & Routes"]
    I7 --> I9
    I8 --> I9
    I4 --> I10["M2-10: Tests & M2 Verification"]
    I9 --> I10
```

---

## Detailed Issues

### M2-01 — Add `update_my_profile(...)` `SECURITY DEFINER` RPC for safe employee self-service updates
- **Labels:** `database`, `security`, `rpc`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M01
- **Summary:** Provide a tightly scoped PostgreSQL RPC so authenticated employees can update only allow-listed personal fields on their own `employees` row without opening broad client `UPDATE` access.
- **Tasks:**
  - [x] Create migration `supabase/migrations/20260307000002_employee_self_service_rpc.sql`.
  - [x] Define `public.update_my_profile(p_phone TEXT, p_address TEXT, p_emergency_contact TEXT, p_date_of_birth DATE, p_profile_image_url TEXT, p_github_link TEXT, p_linkedin_link TEXT, p_discord_username TEXT, p_facebook_profile TEXT)` as `SECURITY DEFINER SET search_path = public`.
  - [x] Resolve the target row strictly via `WHERE user_id = auth.uid()`; raise an exception if no linked employee row exists or if caller is unauthenticated.
  - [x] Sync `avatar_url` on `public.profiles` when `p_profile_image_url` is updated.
  - [x] Return the updated employee record.
  - [x] `REVOKE ALL ON FUNCTION public.update_my_profile(...) FROM PUBLIC;` and `GRANT EXECUTE ... TO authenticated;`.
  - *Note: Migration SQL & TypeScript signature complete; live DB apply & runtime verification pending.*
- **Relevant Files:** `supabase/migrations/20260307000002_employee_self_service_rpc.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Linked employee can update allow-listed personal fields via `supabase.rpc('update_my_profile', ...)`.
  - Function cannot modify `salary`, `role`, `employee_type`, `status`, `join_date`, `user_id`, or `employee_code`.
  - Unlinked user receives a clear error.

---

### M2-02 — Create shared `zod` employee validation schemas & currency/date formatting utility
- **Labels:** `frontend`, `validation`, `utils`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** None
- **Summary:** Centralize form validation rules using the already-installed `zod` package and unify currency formatting (`$` vs `BDT` vs `USD`) across the app.
- **Tasks:**
  - [x] Create `src/lib/validation/employee.ts` with:
    - `employeeFormSchema` (required `full_name`, `role`, valid `email`, `employee_type`, `status`, non-negative `salary`, valid `join_date`, optional valid URLs for `profile_image_url`, `github_link`, `linkedin_link`, `facebook_profile`, optional `discord_username`, `phone`, `address`, `emergency_contact`, `date_of_birth`, `employee_code`).
    - `myProfileSchema` (allow-listed fields for employee self-service).
  - [x] Create `src/lib/format.ts` with `formatCurrency(amount, currency)` (configurable default matching org preference, e.g., `BDT`), `formatDate(value)`, and `getInitials(name)`.
  - [x] Update `src/pages/OfferLettersPage.tsx` and `src/pages/EmployeesPage.tsx` to use `formatCurrency` so currency display is consistent.
- **Relevant Files:** `src/lib/validation/employee.ts`, `src/lib/format.ts`, `src/pages/EmployeesPage.tsx`, `src/pages/OfferLettersPage.tsx`
- **Acceptance Criteria:**
  - Invalid emails, malformed URLs, and negative salaries fail `zod` validation.
  - All currency labels across `EmployeesPage` and `OfferLettersPage` come from `formatCurrency`.

---

### M2-03 — Refactor `EmployeesPage` form to `react-hook-form` + `zod` with status badges & query error state
- **Labels:** `frontend`, `hrms`, `validation`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M2-02
- **Summary:** Upgrade the existing Employee management page with inline form validation, `status` column/filter, missing `facebook_profile` display in the profile modal, and proper query error handling.
- **Tasks:**
  - [x] Refactor the Add/Edit Employee dialog in `src/pages/EmployeesPage.tsx` to use `useForm` + `zodResolver(employeeFormSchema)` with inline error messages.
  - [x] Add `status` (`active`, `probation`, `on_leave`, `inactive`, `terminated`) select field to the form, badge column in the table, and status filter dropdown next to the type filter.
  - [x] Add `phone`, `employee_code`, and `facebook_profile` link display to the Employee Profile modal (fixing the missing Facebook link gap from `completed.md`).
  - [x] Add account login status badge (`Linked` / `Not Invited`) based on `emp.user_id`.
  - [x] Add explicit error alert UI when `useEmployees()` fails.
  - [x] Add optional client-side sorting (name, join date, status).
- **Relevant Files:** `src/pages/EmployeesPage.tsx`, `src/hooks/useEmployees.ts`, `src/lib/validation/employee.ts`
- **Acceptance Criteria:**
  - Submitting empty required fields, bad email, or negative salary displays inline validation errors instead of failing silently.
  - Profile modal renders GitHub, LinkedIn, Discord, and Facebook links when populated.
  - Filtering by `employee_type` and `status` works together with search.

---

### M2-04 — Wire Admin "Invite / Create Login" action in `EmployeesPage` to `invite-employee` Edge Function
- **Labels:** `frontend`, `auth`, `hrms`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M01 (`M1-05`), M2-03
- **Summary:** Allow administrators to send an account invitation directly from an unlinked employee row so employees can sign in and access their self-service portal.
- **Tasks:**
  - [x] Add `useInviteEmployee()` mutation hook in `src/hooks/useEmployees.ts` invoking `supabase.functions.invoke("invite-employee", { body: { employee_id, email, full_name } })`.
  - [x] Add "Invite Login" button (with loading spinner & confirmation dialog) on rows where `emp.user_id === null`.
  - [x] Invalidate `["employees"]` on success and show success/error toast notifications.
  - [x] Handle `409 Conflict` (already linked) cleanly.
  - *Note: Frontend wiring complete; backend `invite-employee` Edge Function is tracked in `M1-05`.*
- **Relevant Files:** `src/hooks/useEmployees.ts`, `src/pages/EmployeesPage.tsx`
- **Acceptance Criteria:**
  - Clicking "Invite Login" invokes `invite-employee`, displays feedback, and updates the row badge to `Linked` on success.
  - Already-linked employees do not show the invite action.

---

### M2-05 — Build `useEmployeeDirectory`, `useUpdateMyProfile` & `useMyAttendance` React Query hooks
- **Labels:** `frontend`, `hooks`, `hrms`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M01, M2-01
- **Summary:** Add typed React Query hooks for the Employee Self-Service portal backed by the restricted `employee_directory` view, `update_my_profile` RPC, and own-row attendance query.
- **Tasks:**
  - [x] Add `useEmployeeDirectory()` querying `public.employee_directory` ordered by `full_name`.
  - [x] Add `useMyEmployeeRecord()` fetching the signed-in user's linked row (`user_id = user.id`).
  - [x] Add `useUpdateMyProfile()` mutation calling `supabase.rpc("update_my_profile", payload)` and invalidating `["my-employee"]` and `["employee-directory"]`.
  - [x] Add `useMyAttendance(year, month)` in `src/hooks/useAttendance.ts` filtering by `employee_id = employeeId` and month date range.
- **Relevant Files:** `src/hooks/useEmployees.ts`, `src/hooks/useAttendance.ts`, `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - All hooks are properly typed with generated Supabase types and handle loading/error states cleanly.
  - `useEmployeeDirectory()` never selects or returns `salary` or private contact fields.

---

### M2-06 — Build Employee **My Profile** page (`src/pages/employee/MyProfilePage.tsx`)
- **Labels:** `frontend`, `self-service`, `hrms`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M2-02, M2-05
- **Summary:** Give employees a clean self-service page to view their read-only employment details and update permitted personal/social information.
- **Tasks:**
  - [x] Display read-only HR summary card (Avatar, Name, Employee Code, Designation/Role, Employment Type, Status badge, Join Date, Email).
  - [x] Build editable form using `react-hook-form` + `zodResolver(myProfileSchema)` for: phone, address, emergency contact, date of birth, profile image URL, GitHub, LinkedIn, Discord, Facebook.
  - [x] Submit via `useUpdateMyProfile()` with loading state and success/error toasts.
  - [x] Handle unlinked account edge case cleanly (e.g., an admin user without an `employees` row).
- **Relevant Files:** `src/pages/employee/MyProfilePage.tsx`, `src/hooks/useEmployees.ts`, `src/lib/validation/employee.ts`
- **Acceptance Criteria:**
  - Employee can edit and save personal/social fields; changes persist after page refresh.
  - Protected HR fields (`role`, `employee_type`, `status`, `join_date`, `salary`) are strictly read-only or hidden.

---

### M2-07 — Build Employee **My Attendance** read-only page (`src/pages/employee/MyAttendancePage.tsx`)
- **Labels:** `frontend`, `self-service`, `attendance`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M2-05
- **Summary:** Allow employees to inspect their own monthly attendance history with summary counts without seeing any other employee's records.
- **Tasks:**
  - [x] Add previous/next month navigation (consistent with `AttendancePage.tsx`).
  - [x] Display summary cards for the selected month: Present, Late, Absent, Leave, Weekend.
  - [x] Render read-only calendar/table view color-coded with existing `.attendance-*` CSS classes from `src/index.css`.
  - [x] Include loading skeleton, empty state, and error state.
- **Relevant Files:** `src/pages/employee/MyAttendancePage.tsx`, `src/hooks/useAttendance.ts`, `src/index.css`
- **Acceptance Criteria:**
  - Employee sees only their own attendance records for the selected month.
  - No click-to-edit controls are shown or permitted.

---

### M2-08 — Build safe **Employee Directory** page (`src/pages/DirectoryPage.tsx`) backed by `employee_directory` view
- **Labels:** `frontend`, `hrms`, `security`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M2-05
- **Summary:** Provide a searchable team directory for all authenticated users without exposing private HR fields such as `salary`, `address`, `phone`, or `emergency_contact`.
- **Tasks:**
  - [x] Fetch rows strictly via `useEmployeeDirectory()` (`public.employee_directory`).
  - [x] Add search input (name, role, email) and `employee_type` / `status` filters.
  - [x] Render responsive card grid showing avatar, name, role, type/status badges, email, and public social links (GitHub, LinkedIn, Discord).
  - [x] Add loading skeletons, empty state, and error state.
- **Relevant Files:** `src/pages/DirectoryPage.tsx`, `src/hooks/useEmployees.ts`
- **Acceptance Criteria:**
  - Both Admins and Employees can browse/search the directory.
  - Network response payload contains zero private fields (`salary`, `phone`, `address`, `emergency_contact`, `date_of_birth`).

---

### M2-09 — Build **Employee Dashboard** shell & wire self-service routes into `App.tsx` and `AppSidebar.tsx`
- **Labels:** `frontend`, `routing`, `self-service`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M2-06, M2-07, M2-08
- **Summary:** Create the landing dashboard for Employee accounts and register all self-service routes and sidebar navigation links.
- **Tasks:**
  - [x] Create `src/pages/employee/EmployeeDashboardPage.tsx` showing:
    - Welcome greeting with signed-in employee name.
    - Quick stats: This Month Present Days, Late Days, Absent Days, Leave Days (from `useMyAttendance`).
    - Placeholder cards ready for `Assigned Projects` (M03) and `My Tasks` (M06).
    - Quick links to `My Profile`, `My Attendance`, and `Directory`.
  - [x] Update `src/App.tsx`:
    - Route `/` renders `DashboardPage` for `admin` and `EmployeeDashboardPage` for `employee`.
    - Add routes: `/my-profile`, `/my-attendance`, `/directory` (protected for authenticated users).
  - [x] Update `src/components/AppSidebar.tsx` with Employee menu items (`Dashboard`, `Directory`, `My Attendance`, `My Profile`, `Settings`).
- **Relevant Files:** `src/pages/employee/EmployeeDashboardPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx`
- **Acceptance Criteria:**
  - Logging in as an Employee lands on `EmployeeDashboardPage` with working links to `My Profile`, `My Attendance`, `Directory`, and `Settings`.
  - Logging in as an Admin continues to land on the Admin `DashboardPage` with all admin links.

---

### M2-10 — Update unit tests for validation/formatters & verify M02 acceptance criteria
- **Labels:** `testing`, `security`, `docs`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M2-01 – M2-09
- **Summary:** Add real Vitest unit tests covering the new validation schemas and formatters, regenerate Supabase types for `update_my_profile`, and verify all Milestone 02 acceptance criteria.
- **Tasks:**
  - [x] Sync `src/integrations/supabase/types.ts` to include `update_my_profile` *(completed in `M2-01`)*.
  - [x] Add `src/lib/validation/employee.test.ts` testing `employeeFormSchema` and `myProfileSchema` (valid inputs, invalid email, bad URLs, negative salary).
  - [x] Add `src/lib/format.test.ts` testing `formatCurrency`, `formatDate`, and `getInitials`.
  - [x] Verify `npm run test`, `npx tsc --noEmit`, and `npm run build` pass cleanly.
  - [ ] Manually verify with Admin + Employee test accounts *(pending live Supabase migration apply & `M1-05`)*:
    - [ ] Admin invites an unlinked employee and sees `Linked` status after invite.
    - [ ] Employee updates personal fields on `My Profile` and sees changes persist.
    - [ ] Employee sees only own records on `My Attendance`.
    - [ ] Employee browsing `Directory` sees no `salary` or private contact info in UI or network payload.
- **Relevant Files:** `src/lib/validation/employee.test.ts`, `src/lib/format.test.ts`, `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - All unit tests, lint, and production build pass with zero errors.
  - Every Milestone 02 acceptance criterion in `docs/milestones.md` is verified.
