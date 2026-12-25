# M11-01: Project Analysis, Architecture & Routing Audit

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Audit Scope:** Static inspection of routing, authentication, authorization, layouts, theme system, reusable UI primitives, and verified feature inventory.
- **Application Code Changes:** None (audit-only task per `M11-01`).

---

## 1. Current Architecture Overview

- **Stack:** React 18, TypeScript, Vite 5, React Router v6 (`^6.30.1`), Tailwind CSS (`^3.4.17`), shadcn/ui (Radix UI), Lucide React (`^0.462.0`), TanStack React Query v5, Supabase JS (`^2.98.0`), `react-hook-form` + `zod`.
- **Entry & Providers (`src/App.tsx`):**
  ```text
  ErrorBoundary
   └── QueryClientProvider (staleTime: 60s, retry: 1, refetchOnWindowFocus: false)
        └── AuthProvider (src/contexts/AuthContext.tsx)
             └── TooltipProvider (+ Toaster & Sonner)
                  └── BrowserRouter
                       └── AppRoutes
  ```
- **Code Splitting:** Heavy routes (`ProjectDetailPage`, `TasksPage`, `PayrollPage`, `ReportsPage`, `OfferLettersPage`) are lazy-loaded via `React.lazy` inside a `<Suspense fallback={<PageLoader />}>`.
- **Backend / Edge Functions (`supabase/functions/`):** Only 3 functions exist:
  - `send-event-email` (Mailgun, admin-only, `verify_jwt = true`)
  - `send-deadline-reminders` (cron/service-role)
  - `seed-admin` (`verify_jwt = false`, hardcoded credentials — flagged in `docs/completed.md`)
  - **Contact Form Status:** No public contact-submission Edge Function or `contact_messages` table exists.

---

## 2. Authentication & Theme System

### Auth Context (`src/contexts/AuthContext.tsx` & `src/hooks/useAuth.ts`)
- Hydrates `session`, `user`, `profile` (`id`, `email`, `role`, `full_name`, `avatar_url`, `is_active` from `public.profiles`), and `employeeId` (from `public.employees`).
- Automatically signs out and clears React Query cache if `profile.is_active === false`.
- Exposes `{ user, session, profile, role, isAdmin, isEmployee, employeeId, loading, signOut }`.
- `isAdmin` is `role === "admin"`; `isEmployee` is `role === "employee"`.

### `ProtectedRoute` (`src/components/ProtectedRoute.tsx`)
- Renders a spinner while `loading` is `true`.
- Renders `<UnauthorizedPage />` (`403`) if `!user`.
- Renders `<UnauthorizedPage />` (`403`) if `allowedRoles` is provided and `!role || !allowedRoles.includes(role)`.
- **Note for M11-02:** Today `!user` never hits `ProtectedRoute` because `AppRoutes` short-circuits to `<LoginPage />`. Once public routes are introduced, `ProtectedRoute` should redirect unauthenticated users to `/login` (preserving `location` for deep-link return) while keeping `403` `UnauthorizedPage` for authenticated users lacking the required role.

### Theme System (`src/hooks/useTheme.ts`, `src/index.css`, `tailwind.config.ts`)
- Class-based dark mode (`darkMode: ["class"]`).
- Persists preference in `localStorage` under key `peopledesk-theme`, defaulting to OS `prefers-color-scheme: dark`.
- CSS custom properties defined for both `:root` (light) and `.dark`:
  - Core surfaces: `--background`, `--foreground`, `--card`, `--popover`, `--border`, `--input`, `--ring`, `--radius` (`0.75rem`)
  - Brand & states: `--primary` (`230 80% 56%`), `--secondary`, `--muted`, `--accent`, `--destructive`, `--success`, `--warning`, `--info`
  - Sidebar tokens: `--sidebar-background`, `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-accent`, `--sidebar-border`, `--sidebar-ring`
  - Attendance tokens: `--attendance-present`, `--attendance-late`, `--attendance-absent`, `--attendance-leave`, `--attendance-weekend`
- Typography: `Inter` (`font-sans`, body) and `Space Grotesk` (`font-display`, headings).
- Animations: `animate-fade-in`, `accordion-down`, `accordion-up`.
- Utility class: `.stat-card`.

---

## 3. Current Routing Audit (`src/App.tsx`)

### Root & Auth Gating Behavior (Current)
1. `if (location.pathname === "/reset-password")` → renders `<ResetPasswordPage />` (bypasses auth loading and user checks).
2. `if (loading)` → full-screen `<Loader2 />` spinner.
3. `if (!user)` → renders `<LoginPage />` unconditionally for **all** paths (no dedicated `/login` route).
4. When authenticated (`user !== null`), renders `<DashboardLayout>` wrapping all `<Routes>`:

| Route | Component | Allowed Roles | Notes |
| --- | --- | --- | --- |
| `/` | `isAdmin ? DashboardPage : EmployeeDashboardPage` | Both (role-branched) | Admin & Employee root dashboard |
| `/reset-password` | `ResetPasswordPage` | Public (recovery) | Handled before `<Routes>` |
| `/my-profile` | `MyProfilePage` | Authenticated | Self-service profile |
| `/my-attendance` | `MyAttendancePage` | Authenticated | Read-only attendance calendar |
| `/directory` | `DirectoryPage` | Authenticated | Uses `employee_directory` view |
| `/projects` | `ProjectsPage` | Authenticated | Member-scoped via RLS |
| `/projects/:id` | `ProjectDetailPage` (lazy) | Authenticated | Member-scoped via RLS |
| `/tasks` | `TasksPage` (lazy) | `admin` | Global task view |
| `/my-tasks` | `MyTasksPage` | Authenticated | Assigned/personal tasks |
| `/employees` | `EmployeesPage` | `admin` | Employee CRUD |
| `/departments` | `DepartmentsPage` | `admin` | Departments & designations |
| `/leave` | `LeaveRequestsPage` | Both | Role-aware queue / apply |
| `/holidays` | `HolidaysSchedulesPage` | Both | Admin CRUD / Employee read-only |
| `/payroll` | `PayrollPage` (lazy) | Both | Admin payroll / Employee paid payslips |
| `/reports` | `ReportsPage` (lazy) | `admin` | Recharts analytics |
| `/attendance` | `AttendancePage` | `admin` | Monthly attendance grid |
| `/offer-letters` | `OfferLettersPage` (lazy) | `admin` | Client-side PDF generator |
| `/events` | `EventsPage` | `admin` | Events & Mailgun email |
| `/settings` | `SettingsPage` | Authenticated | Password, theme, admin Mailgun info |
| `*` | `NotFound` | Authenticated only | Uses `<a href="/">` (full reload) |

---

## 4. Route Conflicts & Potential Regressions for M11

| # | Conflict / Risk | Impact | Recommendation for `M11-02` |
| --- | --- | --- | --- |
| 1 | **Public `/` vs. Authenticated Dashboard `/`** | Currently `/` serves `DashboardPage` (Admin) or `EmployeeDashboardPage` (Employee). Public website also requires `/` for `HomePage`. | Keep authenticated dashboard clearly reachable: either render dashboard when authenticated on `/` (or redirect authenticated users from `/` to `/dashboard` / role home). Note that `AppSidebar.tsx`, `UnauthorizedPage.tsx`, `ResetPasswordPage.tsx`, and `NotFound.tsx` all link/navigate to `/`. |
| 2 | **Missing `/login` route** | `LoginPage` is currently rendered as a fallback when `!user`, with no dedicated URL. | Add explicit `/login` route. Redirect authenticated users visiting `/login` to their dashboard. Update `ResetPasswordPage.tsx` "Back to Sign In" button to navigate to `/login` instead of `/`. |
| 3 | **`ProtectedRoute` returns `403` for `!user`** | If an unauthenticated visitor opens `/employees` or `/projects/:id` directly after public routing is enabled, they would see `UnauthorizedPage` instead of `LoginPage`. | In `ProtectedRoute`, redirect `!user` to `/login` (with `state={{ from: location }}`), and return `403` `UnauthorizedPage` only when authenticated without a required role. |
| 4 | **Deep links & post-login redirect** | Currently logging in from a deep link automatically reveals that route because `LoginPage` renders in-place. Changing to `/login` redirect could drop the target URL. | Pass `state={{ from: location }}` to `/login` and redirect back after sign-in (with fallback to `/` / dashboard). |
| 5 | **Catch-all `*` (`NotFound`)** | Currently inside `<DashboardLayout>`, so unknown public URLs would be gated behind auth. Also uses `<a href="/">`. | Place public `*` fallback in the public layout (or standalone) using React Router `<Link to="/">`. |
| 6 | **`/reset-password` preservation** | Currently handled via `location.pathname === "/reset-password"` early return. | Keep it accessible as a public route outside auth guards so email recovery links never break. |
| 7 | **Branding consistency** | `index.html` and `docs/milestone2.md` use **PeopleDesk**; `src/assets/techzaa-logo.webp` is a TechZaa logo used across `AppSidebar`, `DashboardLayout`, `LoginPage`, `ResetPasswordPage`, and `OfferLettersPage`. | Use consistent **PeopleDesk** branding in public copy and decide/document whether to keep the existing logo asset or introduce a PeopleDesk wordmark. |
| 8 | **Admin vs. Employee edge case** | If `profile` fails to load or is `null` while `user` is non-null, `isAdmin` defaults to `false`. | Preserve existing behavior; do not weaken `ProtectedRoute` or RLS. |

---

## 5. Reusable Components & Assets

### Existing Layout / Navigation Helpers
- `src/components/NavLink.tsx` — wraps React Router `NavLink` with `activeClassName` and `pendingClassName`.
- `src/hooks/useTheme.ts` — reuse directly in `PublicNavbar` / `MobileNavigation` so light/dark preference stays synced between public and dashboard views.
- `src/hooks/useAuth.ts` — reuse for conditional Login / Dashboard CTAs and root-route behavior.

### Reusable shadcn/ui Primitives (`src/components/ui/` — 49 files total)
Directly relevant to M11 public pages:
- `accordion.tsx` (`FAQAccordion`)
- `button.tsx`, `badge.tsx`, `card.tsx`, `separator.tsx`, `alert.tsx`
- `sheet.tsx` (`MobileNavigation` drawer)
- `navigation-menu.tsx` (optional desktop nav)
- `form.tsx`, `input.tsx`, `textarea.tsx`, `label.tsx` (`ContactPage` with `react-hook-form` + `zod`)
- `skeleton.tsx`, `tooltip.tsx`, `sonner.tsx`, `toaster.tsx`

### Icons & Libraries
- `lucide-react` (`^0.462.0`) — already used throughout the app.
- `react-hook-form` + `@hookform/resolvers` + `zod` — already installed and tested in `src/lib/validation/`.

---

## 6. Verified Feature Inventory (Cross-Checked Against `docs/completed.md`)

Only capabilities backed by implemented code should be advertised on public pages (Home, Features, FAQ). Note that several Supabase SQL migrations are written in `supabase/migrations/` with **live DB apply unverified** in `docs/completed.md`.

| Feature Category (`docs/milestone2.md`) | Actual Implementation Evidence | Status |
| --- | --- | --- |
| **Human Resource Management** | `EmployeesPage`, `DepartmentsPage`, `DirectoryPage`, `EmployeeDocumentsDialog`, `OfferLettersPage` (client-side PDF) | Implemented (some migrations unverified live) |
| **Employee Self-Service** | `EmployeeDashboardPage`, `MyProfilePage` (edit allow-listed fields via RPC), `MyAttendancePage`, `MyTasksPage`, `LeaveRequestsPage`, `PayrollPage` (paid payslips) | Implemented |
| **Attendance & Leave** | `AttendancePage` (monthly grid, CSV export), `MyAttendancePage`, `LeaveRequestsPage` (balances + approval workflow), `HolidaysSchedulesPage` | Implemented (DB triggers/migrations unverified live) |
| **Project & Task Management** | `ProjectsPage`, `ProjectDetailPage` (overview, members, milestones, tasks, files), `TasksPage`, `MyTasksPage`, `KanbanBoard`, `TaskTableView`, `TaskDetailDrawer`, subtasks | Implemented (migrations unverified live) |
| **Team Collaboration** | `TaskCommentsSection` (with `@mentions`), `ProjectDiscussionsTab`, `NotificationBell` (in-app notifications), `ActivityFeed`, `EventsPage` (Mailgun email dispatch) | Implemented (Mailgun & cron Edge Function unverified live) |
| **Payroll & Documents** | `PayrollPage` (draft/paid workflow, CSV export, PDF payslips), `OfferLettersPage` (Appointment & Confirmation PDFs), `AttachmentsList`, `EmployeeDocumentsDialog` | Implemented (storage buckets & `salary_records` migration unverified live) |
| **Reports & Analytics** | `ReportsPage` (`recharts` charts + date filter), shared RFC-4180 CSV export (`src/lib/csv.ts`) | Implemented |
| **Public Contact Submission** | None (no Edge Function or DB table) | **Not implemented** (do not simulate success) |
| **Public Self-Signup / Pricing / Testimonials** | None (accounts are Admin-invited / seeded) | **Not implemented** (do not fabricate) |

---

## 7. Audit Conclusion & Readiness for `M11-02`

- The project is cleanly structured with reusable shadcn/ui components, consistent theme tokens, lazy-loaded heavy routes, and strict role-based guards.
- Before adding public routes in `M11-02`, the routing split in `src/App.tsx` must carefully separate public routes (`/`, `/about`, `/features`, `/contact`, `/faq`, `/privacy`, `/terms`, `/login`, `/reset-password`) from `<DashboardLayout>` routes, update `ProtectedRoute` to redirect unauthenticated users to `/login` with return-path state, and preserve Admin/Employee dashboard routing and all deep links.
