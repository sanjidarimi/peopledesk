# [M11-02] Implement Public Routing & Layout Foundation

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`, `type:security`
- **Dependencies:** `M11-01`

## Objective

Introduce a separate public website layout and configure public routes (`/`, `/about`, `/features`, `/contact`, `/faq`, `/privacy`, `/terms`) alongside `/login` while keeping all existing authenticated Admin and Employee routes protected and unchanged.

## Detailed Task Description

Refactor route configuration in `src/App.tsx` so unauthenticated visitors can access all marketing pages and `/login` without authentication, while authenticated users visiting `/` are redirected to their role-based dashboard (`DashboardPage` for Admin, `EmployeeDashboardPage` for Employee). Preserve `DashboardLayout`, `ProtectedRoute`, `ErrorBoundary`, `AuthProvider`, `/reset-password`, and all existing deep links.

## Relevant File Paths

**Existing files to modify/reuse:**
- `src/App.tsx`
- `src/contexts/AuthContext.tsx`
- `src/hooks/useAuth.ts`
- `src/components/ProtectedRoute.tsx`
- `src/components/DashboardLayout.tsx`
- `src/pages/LoginPage.tsx`
- `src/pages/ResetPasswordPage.tsx`
- `src/pages/NotFound.tsx`

**New files (suggested structure from `docs/milestone2.md`):**
- Public layout wrapper under `src/components/public/` (using `PublicNavbar`, `PublicFooter`, and route outlet/children)

## Implementation Scope & Expected Behavior

- Create a dedicated public layout without modifying the existing authenticated `DashboardLayout`.
- Configure public routes: `/`, `/about`, `/features`, `/contact`, `/faq`, `/privacy`, `/terms`.
- Add/preserve `/login` route for authentication and preserve `/reset-password`.
- When an authenticated user visits `/`, redirect them to their appropriate role-based dashboard (`admin` vs. `employee`).
- Preserve all existing protected routes and deep links (e.g. `/employees`, `/projects/:id`, `/tasks`, `/my-tasks`, `/payroll`, `/reports`, `/settings`).
- Ensure unauthenticated requests to protected routes redirect to `/login` without weakening `ProtectedRoute` or RBAC.
- Never use TypeScript `any`.

## Acceptance Criteria

- [x] Separate public layout implemented without altering `DashboardLayout`.
- [x] All seven public routes (`/`, `/about`, `/features`, `/contact`, `/faq`, `/privacy`, `/terms`) are accessible without authentication.
- [x] `/login` and `/reset-password` remain functional.
- [x] Authenticated users accessing `/` are redirected to their appropriate role-based dashboard.
- [x] Admin and Employee protected routes remain protected by `ProtectedRoute`.
- [x] Existing deep links continue to work as expected.
- [x] No private employee, payroll, project, or organizational data is exposed on public routes.
