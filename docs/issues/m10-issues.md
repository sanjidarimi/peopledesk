# Milestone 10 — GitHub Issues (`docs/issues/m10-issues.md`)

Breakdown of **Milestone 10: Reports, Analytics, Testing & Production Deployment** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/mvp-scope.md`](../mvp-scope.md)
> **Prerequisite:** Milestones 06, 07 & 09 completed for full analytics; `M10-03`, `M10-04`, `M10-06` & `M10-07` baseline checks apply to **MVP v1.0**.

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M10-01** | Build `ReportsPage` with `recharts` analytics (attendance, leave, projects, tasks, workload) *(v2.0)* | `frontend`, `analytics`, `admin`, `P3` | P3 | High | M06, M07, M09 |
| **M10-02** | Add reusable CSV export utility & export actions for Employees, Attendance, Tasks & Reports *(v2.0)* | `frontend`, `utils`, `analytics`, `P3` | P3 | Low | M10-01 |
| **M10-03** | Add comprehensive Vitest unit & component test suite (schemas, helpers, permissions) | `testing`, `frontend`, `P0` | P0 | Medium | M01 – M06 |
| **M10-04** | Create RLS & Edge Function security verification script (Admin / PM / Member / Non-Member) | `testing`, `security`, `rls`, `P0` | P0 | High | M01 – M08 |
| **M10-05** | Add Playwright E2E smoke test suite covering core Admin & Employee flows *(v2.0)* | `testing`, `e2e`, `P3` | P3 | High | M06, M08 |
| **M10-06** | Optimize performance (`React.lazy` code splitting, React Query `staleTime`, DB index check) | `performance`, `frontend`, `database`, `P2` | P2 | Medium | M06 |
| **M10-07** | Finalize production deployment checklist, CI workflow, backup policy & rewrite `README.md` | `devops`, `docs`, `security`, `P0` | P0 | Medium | M10-03, M10-04 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M10-01: ReportsPage (recharts)"] --> I2["M10-02: CSV Exports"]
    I3["M10-03: Vitest Unit Tests"] --> I7["M10-07: Deploy Checklist & README"]
    I4["M10-04: RLS Security Tests"] --> I7
    I5["M10-05: Playwright E2E"] --> I7
    I6["M10-06: Perf & Code Splitting"] --> I7
    I2 --> I7
```

---

## Detailed Issues

### M10-01 — Build `ReportsPage` with `recharts` analytics *(v2.0 / P3)*
- **Labels:** `frontend`, `analytics`, `admin`, `P3`
- **Priority:** P3 | **Complexity:** High | **Depends On:** M06, M07, M09
- **Summary:** Turn the already-installed `recharts` package into an actionable Admin-only Reports & Analytics dashboard covering both HRMS and Project/Task metrics.
- **Tasks:**
  - [ ] Create `src/hooks/useReports.ts` aggregating attendance trends, leave status/type breakdown, project status distribution, task completion velocity, and workload by assignee (scoped to selected date range).
  - [ ] Create `src/pages/ReportsPage.tsx` wrapped in `<ProtectedRoute allowedRoles={["admin"]}>` with date-range filter and responsive `recharts` charts:
    - Attendance trend (bar/area chart: present, late, absent, leave)
    - Leave requests summary (pie/bar by type & status)
    - Project status distribution (donut/bar)
    - Task completion & overdue counts by status/priority
    - Employee task workload (horizontal bar showing active assigned tasks)
  - [ ] Add `/reports` route in `src/App.tsx` and Admin sidebar link in `src/components/AppSidebar.tsx`.
- **Relevant Files:** `src/hooks/useReports.ts`, `src/pages/ReportsPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx`
- **Acceptance Criteria:**
  - Charts render accurately in both light and dark modes with empty-state fallbacks.
  - Non-admin employees receive `403` when navigating directly to `/reports`.

---

### M10-02 — Add reusable CSV export utility & export actions *(v2.0 / P3)*
- **Labels:** `frontend`, `utils`, `analytics`, `P3`
- **Priority:** P3 | **Complexity:** Low | **Depends On:** M10-01
- **Summary:** Centralize RFC-4180-safe CSV generation (preventing CSV formula injection) and wire export buttons across key Admin tables and reports.
- **Tasks:**
  - [ ] Create `src/lib/csv.ts` (`escapeCsvCell`, `downloadCsv(filename, headers, rows)`) guarding against leading `=`, `+`, `-`, `@` formula injection.
  - [ ] Wire CSV export into `EmployeesPage.tsx`, `TasksPage.tsx`, `ReportsPage.tsx`, and refactor `AttendancePage.tsx` to reuse the shared utility.
- **Relevant Files:** `src/lib/csv.ts`, `src/pages/EmployeesPage.tsx`, `src/pages/AttendancePage.tsx`, `src/pages/TasksPage.tsx`, `src/pages/ReportsPage.tsx`
- **Acceptance Criteria:**
  - All exported CSVs open cleanly in Excel / Google Sheets and properly escape quotes, commas, newlines, and formula prefixes.

---

### M10-03 — Add comprehensive Vitest unit & component test suite
- **Labels:** `testing`, `frontend`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M01 – M06
- **Summary:** Replace the placeholder test (`src/test/example.test.ts`) with real unit and component tests covering critical logic across the app.
- **Tasks:**
  - [ ] Remove/replace placeholder `src/test/example.test.ts`.
  - [ ] Add unit tests for:
    - All `zod` schemas (`employee`, `project`, `task`, `leave`, `event`, `organization`)
    - Utility helpers (`formatCurrency`, `formatDate`, `isTaskOverdue`, `computeKanbanPosition`, `csv`)
  - [ ] Add React Testing Library component tests for:
    - `ProtectedRoute` (admin allowed, employee blocked with 403, loading state)
    - `ErrorBoundary` (renders fallback UI when child throws)
    - `TaskCard` (overdue badge, priority badge, assignee initials)
- **Relevant Files:** `src/lib/**/*.test.ts`, `src/components/**/*.test.tsx`
- **Acceptance Criteria:**
  - `npm run test` runs real assertions and passes with zero failures.

---

### M10-04 — Create RLS & Edge Function security verification script
- **Labels:** `testing`, `security`, `rls`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M01 – M08
- **Summary:** Build a repeatable verification suite confirming every database table and Edge Function enforces `docs/role-permissions.md` across all 4 security personas.
- **Tasks:**
  - [ ] Document/script automated tests against a local or staging Supabase instance verifying:
    - **Unauthenticated:** denied on all tables and Edge Functions (`401`).
    - **Admin:** full read/write across HRMS, Projects, Tasks, Notifications, Logs, and Edge Functions.
    - **Employee (Project Member / Assignee):** reads own HR row, `employee_directory` (no `salary`), assigned project & tasks, project activity log; updates only `status`/`position`/`progress` on assigned tasks; cannot change `salary`, `role`, `priority`, or delete tasks.
    - **Employee (Non-Member):** sees zero rows for unassigned projects, tasks, comments, attachments, and activity logs; gets `403` calling `send-event-email` or `invite-employee`.
  - [ ] Store checklist/script in `docs/security-verification.md` (and optional `scripts/verify-rls.ts`).
- **Relevant Files:** `docs/security-verification.md`, `scripts/verify-rls.ts`
- **Acceptance Criteria:**
  - Zero unauthorized reads or writes occur across any table, Storage bucket, or Edge Function.

---

### M10-05 — Add Playwright E2E smoke test suite *(v2.0 / P3)*
- **Labels:** `testing`, `e2e`, `P3`
- **Priority:** P3 | **Complexity:** High | **Depends On:** M06, M08
- **Summary:** Automate browser-level smoke tests verifying the primary end-to-end user journeys for Admins and Employees.
- **Tasks:**
  - [ ] Install and configure Playwright (`playwright.config.ts`).
  - [ ] Add core smoke specs:
    - Admin login → create employee → create project → assign member → create task → move on Kanban → post comment.
    - Employee login → verify blocked from `/employees` → view `My Tasks` → update task status → read notification.
    - Verify responsive layout at mobile (`390x844`) and desktop (`1280x800`) viewports.
- **Relevant Files:** `playwright.config.ts`, `e2e/*.spec.ts`, `package.json`
- **Acceptance Criteria:**
  - E2E smoke suite passes reliably against staging/local environment.

---

### M10-06 — Optimize performance (`React.lazy` code splitting, React Query `staleTime`, DB index check)
- **Labels:** `performance`, `frontend`, `database`, `P2`
- **Priority:** P2 | **Complexity:** Medium | **Depends On:** M06
- **Summary:** Keep initial bundle size lean and prevent redundant Supabase network requests as the app grows.
- **Tasks:**
  - [ ] Configure sensible `QueryClient` defaults in `src/App.tsx` (`staleTime: 60_000`, `retry: 1`, `refetchOnWindowFocus: false` where appropriate).
  - [ ] Convert heavy route pages (`OfferLettersPage`, `ReportsPage`, `ProjectDetailPage`, `TasksPage`, `PayrollPage`) to `React.lazy` + `<Suspense>` loading fallback.
  - [ ] Inspect `npm run build` chunk sizes and ensure `html2canvas`/`jspdf`/`recharts` are split out of the initial entry bundle.
  - [ ] Confirm composite indexes exist for high-frequency queries (`tasks`, `attendance`, `notifications`, `activity_log`).
- **Relevant Files:** `src/App.tsx`, `vite.config.ts`, `supabase/migrations/`
- **Acceptance Criteria:**
  - Heavy libraries (`jspdf`, `html2canvas`, `recharts`) load lazily only on routes that need them.
  - Initial page load shows no redundant duplicate queries.

---

### M10-07 — Finalize production deployment checklist, CI workflow, backup policy & rewrite `README.md`
- **Labels:** `devops`, `docs`, `security`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M10-03, M10-04
- **Summary:** Replace the default Lovable `README.md`, add a minimal CI check running lint/test/build, and finalize the production release checklist.
- **Tasks:**
  - [ ] Rewrite `README.md` with accurate **PeopleDesk** overview, stack, local setup (`.env.example`), Supabase migrations/Edge Functions setup, role model (`admin` / `employee`), and scripts.
  - [ ] Add GitHub Actions workflow `.github/workflows/ci.yml` running `npm ci`, `npm run lint`, `npm run test`, and `npm run build` on PRs and pushes to `main`.
  - [ ] Verify production checklist:
    - [ ] Environment variables configured (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
    - [ ] Edge Function secrets set (`MAILGUN_API_KEY`, `MAILGUN_DOMAIN`).
    - [ ] `verify_jwt = true` confirmed on all production Edge Functions.
    - [ ] `seed-admin` removed/disabled in production.
    - [ ] Automated daily PostgreSQL backups & PITR policy reviewed in Supabase Dashboard.
    - [ ] `npm run lint`, `npm run test`, and `npm run build` pass with zero errors.
- **Relevant Files:** `README.md`, `.github/workflows/ci.yml`, `docs/mvp-scope.md`
- **Acceptance Criteria:**
  - CI passes green on `main`.
  - A new developer can clone the repo and run it locally using only `README.md` and `.env.example`.
  - All production security and backup items are checked off prior to go-live.
