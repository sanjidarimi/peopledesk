# Milestone 09 — GitHub Issues (`docs/issues/m9-issues.md`)

Breakdown of **Milestone 09: File Storage, Employee Documents, Holidays, Shifts & Payroll** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/mvp-scope.md`](../mvp-scope.md)
> **Prerequisite:** Milestones 04 & 08 completed. *(Note: `M9-01` – `M9-07` are **P2 / v1.2**; `M9-08` – `M9-09` are **P3 / v2.0**.)*

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M9-01** | Provision Supabase Storage buckets (`avatars`, `employee-documents`, `project-attachments`, `task-attachments`) & path-based RLS | `storage`, `security`, `rls`, `P2` | P2 | High | M03, M05 |
| **M9-02** | Create tables for `employee_documents`, `project_attachments`, `task_attachments`, `leave_balances`, `holidays` & `work_schedules` | `database`, `hrms`, `projects`, `P2` | P2 | High | M04, M9-01 |
| **M9-03** | Build avatar upload helper & wire into `MyProfilePage` and `EmployeesPage` | `frontend`, `storage`, `hrms`, `P2` | P2 | Low | M9-01 |
| **M9-04** | Build Project & Task file attachment upload/download/delete UI (signed URLs) | `frontend`, `storage`, `projects`, `tasks`, `P2` | P2 | Medium | M9-01, M9-02 |
| **M9-05** | Build private **Employee Documents** vault UI with `is_visible_to_employee` toggle | `frontend`, `storage`, `hrms`, `security`, `P2` | P2 | Medium | M9-01, M9-02 |
| **M9-06** | Add atomic leave balance deduction on leave approval & display balances on `LeaveRequestsPage` | `database`, `frontend`, `leave`, `P2` | P2 | Medium | M9-02 |
| **M9-07** | Build **Holidays** calendar & **Work Schedules / Shifts** management UI | `frontend`, `hrms`, `P2` | P2 | Medium | M9-02 |
| **M9-08** | Create `salary_records` payroll table, RLS & atomic `mark_payroll_paid` flow *(v2.0)* | `database`, `payroll`, `security`, `P3` | P3 | Medium | M02 |
| **M9-09** | Build **PayrollPage** (Admin ledger + Employee released payslips view) & verify M09 criteria *(v2.0)* | `frontend`, `payroll`, `testing`, `P3` | P3 | High | M9-08 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M9-01: Storage Buckets & RLS"] --> I2["M9-02: Docs, Balances, Holidays & Shifts Schema"]
    I1 --> I3["M9-03: Avatar Upload"]
    I2 --> I4["M9-04: Project & Task Attachments"]
    I2 --> I5["M9-05: Employee Documents Vault"]
    I2 --> I6["M9-06: Leave Balances & Auto-Deduct"]
    I2 --> I7["M9-07: Holidays & Work Schedules"]
    I8["M9-08: salary_records Schema & RLS"] --> I9["M9-09: PayrollPage & Verification"]
```

---

## Detailed Issues

### M9-01 — Provision Supabase Storage buckets & path-based RLS
- **Labels:** `storage`, `security`, `rls`, `P2`
- **Priority:** P2 | **Complexity:** High | **Depends On:** M03, M05
- **Summary:** Configure the 4 storage buckets defined in `docs/database-design.md` with strict path-based RLS policies matching database permissions and file size/type safety.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000009_storage_documents_hr_ops.sql` inserting buckets into `storage.buckets`:
    - `avatars` (`public = true`)
    - `employee-documents` (`public = false`)
    - `project-attachments` (`public = false`)
    - `task-attachments` (`public = false`)
  - [ ] Add `storage.objects` RLS policies:
    - `avatars`: public read; authenticated users upload/update/delete only under `{auth.uid()}/`; admins manage all.
    - `employee-documents`: admin full; employees read `{employee_id}/...` only when matching row has `is_visible_to_employee = true`.
    - `project-attachments`: `is_project_member(project_id)` for read/insert; `is_project_manager(project_id)` or uploader for delete.
    - `task-attachments`: `can_view_task(task_id)` for read/insert; admin, project manager, or uploader for delete.
- **Relevant Files:** `supabase/migrations/20260307000009_storage_documents_hr_ops.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Private buckets cannot be accessed via raw public URLs.
  - Non-members cannot download or upload files under another project's or task's path.

---

### M9-02 — Create tables for `employee_documents`, `project_attachments`, `task_attachments`, `leave_balances`, `holidays` & `work_schedules`
- **Labels:** `database`, `hrms`, `projects`, `P2`
- **Priority:** P2 | **Complexity:** High | **Depends On:** M04, M9-01
- **Summary:** Add metadata tables for uploaded files and operational HR entities (`leave_balances`, `holidays`, `work_schedules`).
- **Tasks:**
  - [ ] Add to migration `20260307000009_storage_documents_hr_ops.sql`:
    - `public.employee_documents` (`id PK`, `employee_id FK`, `title`, `doc_type`, `storage_path`, `file_size`, `mime_type`, `is_visible_to_employee DEFAULT false`, `uploaded_by`, `created_at`).
    - `public.project_attachments` (`id PK`, `project_id FK`, `file_name`, `storage_path`, `file_size`, `mime_type`, `uploaded_by`, `created_at`).
    - `public.task_attachments` (`id PK`, `task_id FK`, `file_name`, `storage_path`, `file_size`, `mime_type`, `uploaded_by`, `created_at`).
    - `public.leave_balances` (`id PK`, `employee_id FK`, `year INT`, `leave_type`, `allocated_days`, `used_days`, `updated_at`, `UNIQUE(employee_id, year, leave_type)`).
    - `public.holidays` (`id PK`, `name`, `holiday_date DATE UNIQUE`, `description`, `is_recurring DEFAULT false`, `created_at`).
    - `public.work_schedules` (`id PK`, `name UNIQUE`, `start_time TIME`, `end_time TIME`, `working_days SMALLINT[] DEFAULT '{0,1,2,3,4}'`, `is_default DEFAULT false`, `created_at`, `updated_at`).
  - [ ] `ALTER TABLE public.employees` to add nullable `work_schedule_id UUID REFERENCES public.work_schedules(id) ON DELETE SET NULL`.
  - [ ] Enable scoped RLS on all 6 tables matching `docs/role-permissions.md`.
- **Relevant Files:** `supabase/migrations/20260307000009_storage_documents_hr_ops.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Migration applies cleanly on top of previous migrations.
  - RLS prevents employees from viewing other employees' documents or leave balances.

---

### M9-03 — Build avatar upload helper & wire into `MyProfilePage` and `EmployeesPage`
- **Labels:** `frontend`, `storage`, `hrms`, `P2`
- **Priority:** P2 | **Complexity:** Low | **Depends On:** M9-01
- **Summary:** Replace manual avatar URL text entry with optional direct image upload to the `avatars` bucket (with client-side file type/size validation).
- **Tasks:**
  - [ ] Create `src/lib/storage.ts` with `validateFile(file, { maxMB, allowedTypes })`, `uploadAvatar(userId, file)`, and `createSignedFileUrl(bucket, path, expiresIn = 300)`.
  - [ ] Add avatar upload picker (`PNG/JPG/WEBP`, max 2 MB) to `src/pages/employee/MyProfilePage.tsx` and `src/pages/EmployeesPage.tsx`.
- **Relevant Files:** `src/lib/storage.ts`, `src/pages/employee/MyProfilePage.tsx`, `src/pages/EmployeesPage.tsx`
- **Acceptance Criteria:**
  - Uploading a valid image updates the preview and persists across reloads.
  - Oversized or unsupported file types are rejected with a clear toast error.

---

### M9-04 — Build Project & Task file attachment upload/download/delete UI (signed URLs)
- **Labels:** `frontend`, `storage`, `projects`, `tasks`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M9-01, M9-02
- **Summary:** Allow authorized team members to share documents inside projects and tasks using private Storage buckets and short-lived signed URLs.
- **Tasks:**
  - [ ] Create `src/hooks/useAttachments.ts` (`useProjectAttachments`, `useTaskAttachments`, upload & delete mutations handling both Storage object and DB row).
  - [ ] Create reusable `src/components/AttachmentsList.tsx` (file icon, name, formatted size, Download via signed URL, Delete if authorized, drag/select upload button).
  - [ ] Mount `Documents` tab in `src/pages/ProjectDetailPage.tsx`.
  - [ ] Mount `Attachments` section in `src/components/tasks/TaskDetailDrawer.tsx`.
- **Relevant Files:** `src/hooks/useAttachments.ts`, `src/components/AttachmentsList.tsx`, `src/pages/ProjectDetailPage.tsx`, `src/components/tasks/TaskDetailDrawer.tsx`
- **Acceptance Criteria:**
  - Authorized members can upload and download files via temporary signed URLs.
  - Regular members can delete only their own uploads; PM/Admin can delete any.

---

### M9-05 — Build private **Employee Documents** vault UI with `is_visible_to_employee` toggle
- **Labels:** `frontend`, `storage`, `hrms`, `security`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M9-01, M9-02
- **Summary:** Give Admins a secure document vault per employee (contracts, ID proofs, offer/confirmation PDFs) with explicit visibility control before sharing with the employee.
- **Tasks:**
  - [ ] Create `src/hooks/useEmployeeDocuments.ts` (list, upload, toggle `is_visible_to_employee`, delete).
  - [ ] Create `src/components/employees/EmployeeDocumentsDialog.tsx` (or tab in profile view) for Admins.
  - [ ] Add read-only "My Documents" section on `src/pages/employee/MyProfilePage.tsx` showing only documents with `is_visible_to_employee = true`.
- **Relevant Files:** `src/hooks/useEmployeeDocuments.ts`, `src/components/employees/EmployeeDocumentsDialog.tsx`, `src/pages/employee/MyProfilePage.tsx`
- **Acceptance Criteria:**
  - Documents with `is_visible_to_employee = false` are completely hidden and inaccessible to the employee.
  - Toggling visibility on allows the employee to download the document via a short-lived signed URL.

---

### M9-06 — Add atomic leave balance deduction on leave approval & display balances on `LeaveRequestsPage`
- **Labels:** `database`, `frontend`, `leave`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M9-02
- **Summary:** Automatically track annual/sick/casual leave consumption when an Admin approves a leave request.
- **Tasks:**
  - [ ] Add PostgreSQL trigger/RPC updating `leave_balances.used_days` atomically when `leave_requests.status` transitions to `'approved'` (and restoring if reverted).
  - [ ] Build `src/hooks/useLeaveBalances.ts` (`useLeaveBalances(employeeId?, year)`, `useUpsertLeaveBalance()`).
  - [ ] Display balance progress cards on `src/pages/LeaveRequestsPage.tsx` and allow Admins to configure employee yearly allocations.
- **Relevant Files:** `supabase/migrations/20260307000009_storage_documents_hr_ops.sql`, `src/hooks/useLeaveBalances.ts`, `src/pages/LeaveRequestsPage.tsx`
- **Acceptance Criteria:**
  - Approving a 3-day annual leave request increments `used_days` by `3` for the corresponding year.
  - Employees see only their own remaining leave balances.

---

### M9-07 — Build **Holidays** calendar & **Work Schedules / Shifts** management UI
- **Labels:** `frontend`, `hrms`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M9-02
- **Summary:** Let Admins configure company holidays and standard working shifts (default Sun–Thu) visible read-only to Employees.
- **Tasks:**
  - [ ] Create `src/hooks/useHolidays.ts` and `src/hooks/useWorkSchedules.ts`.
  - [ ] Create `src/pages/HolidaysSchedulesPage.tsx` (two tabs: Holidays & Work Schedules; Admin CRUD, Employee read-only Holidays).
  - [ ] Add optional Work Schedule selector to `EmployeesPage.tsx` form.
  - [ ] Add route `/holidays` and sidebar link.
- **Relevant Files:** `src/hooks/useHolidays.ts`, `src/hooks/useWorkSchedules.ts`, `src/pages/HolidaysSchedulesPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx`
- **Acceptance Criteria:**
  - Admin can manage holidays and shifts; Employees can view the upcoming holidays list.

---

### M9-08 — Create `salary_records` payroll table, RLS & atomic `mark_payroll_paid` flow *(v2.0 / P3)*
- **Labels:** `database`, `payroll`, `security`, `P3`
- **Priority:** P3 | **Complexity:** Medium | **Depends On:** M02
- **Summary:** Add the monthly payroll ledger table with generated `net_salary`, draft/paid workflow, and strict RLS keeping unpublished drafts Admin-only.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000010_salary_records_payroll.sql`.
  - [ ] Create `public.salary_records` (`id PK`, `employee_id FK`, `period_month DATE NOT NULL`, `base_salary`, `allowances DEFAULT 0`, `deductions DEFAULT 0`, `net_salary GENERATED ALWAYS AS (base_salary + allowances - deductions) STORED`, `status CHECK (status IN ('draft','paid')) DEFAULT 'draft'`, `paid_at TIMESTAMPTZ`, `notes`, `created_at`, `updated_at`, `UNIQUE(employee_id, period_month)`).
  - [ ] Enable RLS: `admin` full access; `employee` `SELECT` own rows **only** where `status = 'paid'`.
- **Relevant Files:** `supabase/migrations/20260307000010_salary_records_payroll.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - `net_salary` calculates accurately in PostgreSQL.
  - Employees cannot see `draft` payroll records or any other employee's salary records.

---

### M9-09 — Build **PayrollPage** (Admin ledger + Employee released payslips view) & verify M09 criteria *(v2.0 / P3)*
- **Labels:** `frontend`, `payroll`, `testing`, `P3`
- **Priority:** P3 | **Complexity:** High | **Depends On:** M9-08
- **Summary:** Deliver the monthly payroll UI for Admins and a read-only payslips list for Employees, then regenerate Supabase types and verify all M09 criteria.
- **Tasks:**
  - [ ] Create `src/hooks/usePayroll.ts` (`useSalaryRecords`, `useGenerateMonthlyPayroll`, `useUpdateSalaryRecord`, `useMarkPayrollPaid`).
  - [ ] Create `src/pages/PayrollPage.tsx`:
    - **Admin:** month selector, "Generate Drafts" button from active employees' base `salary`, inline allowances/deductions edit, "Mark Paid" action, totals bar using `formatCurrency`, CSV export.
    - **Employee:** read-only "My Payslips" list showing only `paid` records (with printable/PDF view option reusing existing `jsPDF`).
  - [ ] Add `/payroll` route and sidebar link.
  - [ ] Regenerate `src/integrations/supabase/types.ts` and verify `npm run lint`, `npm run test`, and `npm run build`.
- **Relevant Files:** `src/hooks/usePayroll.ts`, `src/pages/PayrollPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx`, `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - Private documents and `draft` payroll rows are completely blocked for employees.
  - Admin can generate monthly drafts, adjust allowances/deductions, mark paid, and export CSV.
  - Employee sees only their own `paid` salary records.
