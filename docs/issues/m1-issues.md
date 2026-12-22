# Milestone 01 — GitHub Issues (`docs/issues/m1-issues.md`)

Breakdown of **Milestone 01: Security Hardening, Identity & RBAC Foundation** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`completed.md`](../../completed.md)

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M1-01** | Create `profiles` table, RBAC enums & link `employees` to `auth.users` | `database`, `security`, `rbac`, `P0` | P0 | Medium | — |
| **M1-02** | Add RLS helper functions, `employee_directory` view & replace permissive policies | `database`, `security`, `rls`, `P0` | P0 | High | M1-01 |
| **M1-03** | Add `enforce_employee_update_guard()` trigger to prevent privilege escalation | `database`, `security`, `P0` | P0 | Low | M1-01, M1-02 |
| **M1-04** | Enable JWT verification & admin check on `send-event-email` Edge Function | `backend`, `security`, `edge-functions`, `P0` | P0 | Medium | M1-02 |
| **M1-05** | Create admin-only `invite-employee` Edge Function & remove hardcoded `seed-admin` credentials | `backend`, `security`, `edge-functions`, `P0` | P0 | Medium | M1-01, M1-04 |
| **M1-06** | Deprecate/remove unused malformed `generate-offer-letter` Edge Function | `backend`, `cleanup`, `P1` | P1 | Low | — |
| **M1-07** | Extend `useAuth` hook to hydrate `profile` (`role`, `is_active`) and `employee_id` | `frontend`, `auth`, `rbac`, `P0` | P0 | Medium | M1-01 |
| **M1-08** | Implement `ProtectedRoute`, role-aware `AppSidebar` & `403` Unauthorized page | `frontend`, `rbac`, `routing`, `P0` | P0 | Medium | M1-07 |
| **M1-09** | Add Forgot / Reset Password flow to `LoginPage` | `frontend`, `auth`, `P0` | P0 | Low | M1-07 |
| **M1-10** | Add global `ErrorBoundary`, `localStorage` theme persistence & unify `PeopleDesk` branding | `frontend`, `ux`, `cleanup`, `P0` | P0 | Low | — |
| **M1-11** | Regenerate Supabase TypeScript types & add M1 RLS security verification checklist | `testing`, `security`, `docs`, `P0` | P0 | Medium | M1-01 – M1-10 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M1-01: Schema & Profiles"] --> I2["M1-02: RLS & Directory View"]
    I2 --> I3["M1-03: Employee Update Guard"]
    I2 --> I4["M1-04: Harden send-event-email"]
    I4 --> I5["M1-05: invite-employee & seed-admin"]
    I1 --> I7["M1-07: Extend useAuth"]
    I7 --> I8["M1-08: Role Routes & Sidebar"]
    I7 --> I9["M1-09: Forgot/Reset Password"]
    I6["M1-06: Deprecate generate-offer-letter"]
    I10["M1-10: ErrorBoundary, Theme & Branding"]
    I3 --> I11["M1-11: Types & Security Verification"]
    I5 --> I11
    I8 --> I11
    I9 --> I11
    I10 --> I11
```

---

## Detailed Issues

### M1-01 — Create `profiles` table, RBAC enums & link `employees` to `auth.users`
- **Labels:** `database`, `security`, `rbac`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** None
- **Summary:** Establish the identity and role foundation in PostgreSQL using exactly two application account roles (`admin`, `employee`) and link employee HR records to Supabase Auth users.
- **Tasks:**
  - [x] Create new migration `supabase/migrations/20260307000001_identity_rbac_and_rls.sql` (do not edit baseline migration).
  - [x] Create enums `public.app_role AS ENUM ('admin', 'employee')` and `public.employee_status AS ENUM ('active', 'on_leave', 'probation', 'inactive', 'terminated')`.
  - [x] Create `public.profiles` (`id PK REFERENCES auth.users(id) ON DELETE CASCADE`, `email`, `role DEFAULT 'employee'`, `full_name`, `avatar_url`, `is_active DEFAULT true`, `created_at`, `updated_at`) with index on `(role)`.
  - [x] Add `handle_new_user()` trigger on `auth.users` (`AFTER INSERT`) to automatically insert a `profiles` row with default role `'employee'`.
  - [x] Attach `update_updated_at_column()` trigger to `public.profiles`.
  - [x] `ALTER TABLE public.employees` to add: `user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL`, `status employee_status NOT NULL DEFAULT 'active'`, `phone TEXT`, `address TEXT`, `emergency_contact TEXT`, `date_of_birth DATE`, `employee_code TEXT UNIQUE`.
  - [x] Add indexes `idx_employees_user_id` and `idx_employees_status`.
  - [x] Backfill existing `auth.users` into `public.profiles` (explicitly mark the existing owner/admin account as `'admin'`).
  - *Note: Migration SQL is complete; applying it against the live Supabase database is pending (no Supabase CLI or live DB connection in this environment).*
- **Relevant Files:** `supabase/migrations/20260307000001_identity_rbac_and_rls.sql`, `supabase/migrations/20260306152000_57bffc48-d1b2-416d-a4af-e37fc0596a15.sql`
- **Acceptance Criteria:**
  - Migration applies cleanly on a fresh database and on an existing database with data.
  - Creating a new user in Supabase Auth automatically creates a `profiles` row with `role = 'employee'`.
  - Existing admin account has `profiles.role = 'admin'`.
  - No extra account roles beyond `admin` and `employee` exist.

---

### M1-02 — Add RLS helper functions, `employee_directory` view & replace permissive policies
- **Labels:** `database`, `security`, `rls`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M1-01
- **Summary:** Replace all existing `USING (true)` policies across `employees`, `attendance`, `events`, and `activity_log` with strict role-based and own-row policies backed by reusable SQL helper functions.
- **Tasks:**
  - [x] Create `STABLE SECURITY DEFINER SET search_path = public` helper functions: `current_app_role()`, `is_admin()`, `current_employee_id()`.
  - [x] Create `public.employee_directory` view exposing only non-private columns (`id`, `full_name`, `role`, `email`, `profile_image_url`, `github_link`, `linkedin_link`, `discord_username`, `employee_type`, `status`) — excluding `salary`, `phone`, `address`, `emergency_contact`, `date_of_birth`.
  - [x] Add RLS policies on `public.profiles`: users `SELECT` own; `admin` `SELECT`/`UPDATE` all; prevent non-admins from changing `role` or `is_active`.
  - [x] Drop existing permissive policies and add scoped policies for:
    - `public.employees`: `admin` full; `employee` `SELECT` own (`user_id = auth.uid()`).
    - `public.attendance`: `admin` full; `employee` `SELECT` own (`employee_id = current_employee_id()`).
    - `public.events`: `admin` full; `employee` `SELECT` where `send_to_all = true OR current_employee_id() = ANY(recipients)`.
    - `public.activity_log`: `admin` `SELECT`/`INSERT` only (employees cannot read system-wide audit logs).
  - [x] Grant `SELECT` on `public.employee_directory` to `authenticated`.
  - *Note: Migration SQL is complete; applying it against the live Supabase database and verifying runtime RLS behavior is pending (no Supabase CLI or live DB connection in this environment).*
- **Relevant Files:** `supabase/migrations/20260307000001_identity_rbac_and_rls.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Zero `USING (true)` or `WITH CHECK (true)` policies remain on any table.
  - An authenticated `employee` cannot query another employee's `salary`, `attendance`, or system `activity_log`.
  - An authenticated `employee` can query `employee_directory` without seeing `salary` or private contact fields.
  - An authenticated `admin` retains full access to all tables.

---

### M1-03 — Add `enforce_employee_update_guard()` trigger to prevent privilege escalation
- **Labels:** `database`, `security`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M1-01, M1-02
- **Summary:** Enforce column-level protection on `public.employees` at the database layer so non-admins can never modify HR-protected fields even if an `UPDATE` policy is later added for self-service.
- **Tasks:**
  - [x] Create `public.enforce_employee_update_guard()` (`BEFORE UPDATE` trigger function on `public.employees`).
  - [x] When `NOT public.is_admin()`, raise an exception if any of these columns change: `salary`, `role`, `employee_type`, `status`, `join_date`, `user_id`, `employee_code`.
  - [x] Attach trigger `trg_employees_update_guard` to `public.employees`.
  - *Note: Migration SQL is complete (also allows `service_role` / privileged DB owners so `invite-employee` and migrations work cleanly). Runtime DB apply & trigger verification pending.*
- **Relevant Files:** `supabase/migrations/20260307000001_identity_rbac_and_rls.sql`
- **Acceptance Criteria:**
  - Non-admin attempting to update `salary`, `status`, `role`, `join_date`, or `user_id` receives a database error.
  - Admin updates to all columns continue to succeed normally.

---

### M1-04 — Enable JWT verification & admin check on `send-event-email` Edge Function
- **Labels:** `backend`, `security`, `edge-functions`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M1-02
- **Summary:** Lock down `send-event-email` so unauthenticated callers and non-admin employees cannot trigger bulk Mailgun emails.
- **Tasks:**
  - [x] In `supabase/config.toml`, change `verify_jwt = false` to `verify_jwt = true` for `[functions.send-event-email]`.
  - [x] In `supabase/functions/send-event-email/index.ts`, extract the caller's `Authorization` header, create a user-scoped Supabase client, call `supabaseUser.auth.getUser()`, and verify `profiles.role === 'admin'`. Return `401` if unauthenticated and `403` if not admin.
  - [x] Validate `event_id` is a non-empty string before querying.
  - [x] Switch Mailgun recipients from `to` to `bcc` (with a neutral `to` address) to avoid exposing employee emails to each other.
  - *Note: Code complete; deployed runtime test (`401`/`403`/Mailgun delivery) is pending Supabase Edge Function deployment and secrets.*
- **Relevant Files:** `supabase/config.toml`, `supabase/functions/send-event-email/index.ts`
- **Acceptance Criteria:**
  - Calling `send-event-email` without a JWT returns `401 Unauthorized`.
  - Calling `send-event-email` as an `employee` returns `403 Forbidden`.
  - Calling `send-event-email` as an `admin` succeeds (when Mailgun secrets are configured).

---

### M1-05 — Create admin-only `invite-employee` Edge Function & remove hardcoded `seed-admin` credentials
- **Labels:** `backend`, `security`, `edge-functions`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M1-01, M1-04
- **Summary:** Eliminate the hardcoded password/email risk in `seed-admin` and add a secure admin-only Edge Function to invite employees and link their `auth.users` account to `employees.user_id`.
- **Tasks:**
  - [ ] Remove hardcoded email/password from `supabase/functions/seed-admin/index.ts` (or delete the function file and its `[functions.seed-admin]` block from `supabase/config.toml` if no longer needed; document bootstrap steps in `README.md`).
  - [ ] Create `supabase/functions/invite-employee/index.ts` with `verify_jwt = true` in `supabase/config.toml`.
  - [ ] Verify caller JWT and `profiles.role === 'admin'` (`401`/`403` otherwise).
  - [ ] Accept `{ employee_id, email, full_name }`, verify employee exists and is not already linked, call `supabaseAdmin.auth.admin.inviteUserByEmail(email, { data: { full_name } })`, ensure `profiles.role = 'employee'`, and update `employees.user_id`.
  - [ ] Return clear errors (`400`/`409`) for missing fields, invalid email, or already-linked employee.
- **Relevant Files:** `supabase/config.toml`, `supabase/functions/seed-admin/index.ts`, `supabase/functions/invite-employee/index.ts`
- **Acceptance Criteria:**
  - Zero hardcoded passwords or personal emails remain in `supabase/functions/`.
  - Only authenticated admins can invoke `invite-employee`.
  - Inviting an employee links `employees.user_id` and creates a `profiles` row with `role = 'employee'`.

---

### M1-06 — Deprecate/remove unused malformed `generate-offer-letter` Edge Function
- **Labels:** `backend`, `cleanup`, `P1`
- **Priority:** P1 | **Complexity:** Low | **Depends On:** None
- **Summary:** Clean up the unused server-side PDF Edge Function that has conflicting `Softvence`/`USD` branding and a malformed PDF `xref` table (client-side PDF generation in `OfferLettersPage.tsx` is already complete and working).
- **Tasks:**
  - [x] Confirm zero frontend references to `generate-offer-letter`.
  - [x] Remove `supabase/functions/generate-offer-letter/` and its `[functions.generate-offer-letter]` entry from `supabase/config.toml`.
  - [x] Note deprecation in `completed.md` or commit message.
- **Relevant Files:** `supabase/functions/generate-offer-letter/index.ts`, `supabase/config.toml`
- **Acceptance Criteria:**
  - No unverified `verify_jwt = false` entry for `generate-offer-letter` remains in `supabase/config.toml`.
  - `OfferLettersPage.tsx` client-side PDF export continues to work unaffected.

---

### M1-07 — Extend `useAuth` hook to hydrate `profile` (`role`, `is_active`) and `employee_id`
- **Labels:** `frontend`, `auth`, `rbac`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M1-01
- **Summary:** Update authentication state so the frontend knows whether the signed-in user is an `admin` or `employee`, whether the account is active, and their linked `employee_id`.
- **Tasks:**
  - [x] Create `src/hooks/useAuth.ts` updates (or `AuthProvider` context in `src/contexts/AuthContext.tsx` so profile is fetched once instead of per-component).
  - [x] Fetch `public.profiles` row (`role`, `is_active`, `full_name`, `avatar_url`) and linked `public.employees.id` (`user_id = user.id`).
  - [x] Expose `{ user, session, profile, role, isAdmin, isEmployee, employeeId, loading, signOut }`.
  - [x] If `profile.is_active === false`, sign out the user and display an "Account disabled" toast message.
  - [x] Clear React Query cache (`queryClient.clear()`) on sign-out to prevent stale cross-user data.
  - *Note: Frontend code builds cleanly; end-to-end hydration against live `public.profiles` / `employees.user_id` awaits M1-01/M1-02 DB migration apply and M1-11 type regeneration.*
- **Relevant Files:** `src/hooks/useAuth.ts`, `src/App.tsx`, `src/integrations/supabase/types.ts`
- **Acceptance Criteria:**
  - Signing in as Admin exposes `isAdmin === true`, `role === 'admin'`.
  - Signing in as Employee exposes `isEmployee === true`, `role === 'employee'`, and linked `employeeId`.
  - Signing out clears React Query cache cleanly.
  - Disabled accounts cannot remain logged in.

---

### M1-08 — Implement `ProtectedRoute`, role-aware `AppSidebar` & `403` Unauthorized page
- **Labels:** `frontend`, `rbac`, `routing`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M1-07
- **Summary:** Enforce role-based routing in React Router and display tailored navigation menus for Administrator vs Employee accounts.
- **Tasks:**
  - [x] Create `src/components/ProtectedRoute.tsx` accepting `allowedRoles?: ("admin" | "employee")[]` and rendering `UnauthorizedPage` (or redirecting) if unauthorized.
  - [x] Create `src/pages/UnauthorizedPage.tsx` with clear 403 messaging and a link back to the user's home dashboard.
  - [x] Update `src/App.tsx` to wrap admin-only routes (`/employees`, `/attendance`, `/offer-letters`, `/events`, `/settings` email config) in `<ProtectedRoute allowedRoles={["admin"]}>`.
  - [x] Update `src/components/AppSidebar.tsx` to render Admin navigation items only for admins and show a clean Employee navigation placeholder (`Dashboard`, `Settings`) ready for M02/M06 pages.
  - [x] Replace hardcoded collapsed sidebar `"S"` fallback with `"P"` (for `PeopleDesk`).
- **Relevant Files:** `src/components/ProtectedRoute.tsx`, `src/pages/UnauthorizedPage.tsx`, `src/App.tsx`, `src/components/AppSidebar.tsx`
- **Acceptance Criteria:**
  - Employee navigating directly to `/employees`, `/attendance`, `/offer-letters`, or `/events` sees the `403` Unauthorized view (never admin data).
  - Admin can access all existing routes normally.
  - Sidebar displays the signed-in user's role badge/label and hides admin-only links from employees.

---

### M1-09 — Add Forgot / Reset Password flow to `LoginPage`
- **Labels:** `frontend`, `auth`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M1-07
- **Summary:** Allow users (especially newly invited employees) to request a password reset email and set a new password via Supabase Auth recovery links.
- **Tasks:**
  - [x] Add "Forgot password?" toggle/dialog in `src/pages/LoginPage.tsx` calling `supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' })`.
  - [x] Create `src/pages/ResetPasswordPage.tsx` and `/reset-password` route handling `PASSWORD_RECOVERY` auth event and updating password with validation (`>= 6` chars, matching confirmation).
  - [x] Show clear success/error toasts via `sonner`.
- **Relevant Files:** `src/pages/LoginPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/App.tsx`
- **Acceptance Criteria:**
  - Users can request a password reset email from `LoginPage`.
  - Opening the recovery route lets the user set a new password and sign in.

---

### M1-10 — Add global `ErrorBoundary`, `localStorage` theme persistence & unify `PeopleDesk` branding
- **Labels:** `frontend`, `ux`, `cleanup`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** None
- **Summary:** Improve baseline reliability and fix small cross-cutting inconsistencies discovered in the `completed.md` audit before expanding the platform.
- **Tasks:**
  - [x] Create `src/components/ErrorBoundary.tsx` and wrap `<App />` (or route outlet) in `src/App.tsx`.
  - [x] Update `src/hooks/useTheme.ts` to read/write theme preference in `localStorage` (`peopledesk-theme`) and default to `prefers-color-scheme`.
  - [x] Clean up branding in `index.html` (remove `TODO` comments, set proper meta description) and `src/components/AppSidebar.tsx` (`"P"` collapsed logo mark).
  - [x] Remove unused `Select` imports in `src/pages/AttendancePage.tsx`.
- **Relevant Files:** `src/components/ErrorBoundary.tsx`, `src/hooks/useTheme.ts`, `src/App.tsx`, `index.html`, `src/components/AppSidebar.tsx`, `src/pages/AttendancePage.tsx`
- **Acceptance Criteria:**
  - Theme preference persists across full browser refreshes.
  - Unexpected render errors show a friendly fallback UI with a "Reload" button instead of a blank screen.
  - No stray `TODO` meta comments or `"S"` branding remain in the app shell.

---

### M1-11 — Regenerate Supabase TypeScript types & add M1 RLS security verification checklist
- **Labels:** `testing`, `security`, `docs`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M1-01, M1-02, M1-03, M1-04, M1-05, M1-06, M1-07, M1-08, M1-09, M1-10
- **Summary:** Sync generated database types, verify the build/lint passes cleanly, and confirm every M01 acceptance criterion and RLS boundary against real Admin and Employee test accounts.
- **Tasks:**
  - [x] Sync `src/integrations/supabase/types.ts` manually to include `profiles`, `app_role`, `employee_status`, new `employees` columns, `employee_directory` view, and RLS helper function signatures (re-run `supabase gen types typescript` after applying migrations to live Supabase).
  - [x] Verify `npm run test`, `npx tsc --noEmit`, and `npm run build` succeed with zero errors.
  - [ ] Test with 2 real accounts (`admin` + `employee`) *(pending live Supabase DB migration apply & `M1-05`)*:
    - [ ] Admin can access all pages, view all employees, attendance, events, and activity log.
    - [ ] Employee is blocked from `/employees`, `/attendance`, `/offer-letters`, `/events`.
    - [ ] Employee query on `employees` returns only own row; query on `employee_directory` omits `salary`.
    - [ ] Employee attempt to `UPDATE profiles SET role = 'admin'` fails.
    - [ ] Employee attempt to `UPDATE employees SET salary = 999999` fails.
    - [ ] Unauthenticated call to `send-event-email` returns `401`; employee call returns `403`.
    - [ ] Theme persists across reload; `ErrorBoundary` renders on forced error.
- **Relevant Files:** `src/integrations/supabase/types.ts`, `docs/milestones.md`
- **Acceptance Criteria:**
  - All M01 checklist items pass and TypeScript builds cleanly with updated Supabase types.
  - Repository is ready to start **Milestone 02** and **Milestone 03**.
