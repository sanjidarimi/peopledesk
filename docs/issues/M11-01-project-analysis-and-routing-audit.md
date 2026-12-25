# [M11-01] Audit Existing Architecture, Auth & Routing Behavior

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`, `type:security`
- **Dependencies:** `M01`, `M10`

## Objective

Inspect the existing project structure, authentication flow, route guards, layouts, theme system, and reusable UI components, and document the current Admin and Employee dashboard routing behavior before introducing public website routes.

## Detailed Task Description

Review how the app currently gates unauthenticated users in `src/App.tsx` (currently rendering `<LoginPage />` whenever `!user`, with no dedicated `/login` route). Identify existing route conflicts, reusable shadcn/ui components, CSS variables/theme tokens, and potential regressions when separating public marketing routes from authenticated dashboard routes.

## Relevant File Paths

- `docs/completed.md`
- `docs/milestones.md`
- `src/App.tsx`
- `src/contexts/AuthContext.tsx`
- `src/hooks/useAuth.ts`
- `src/hooks/useTheme.ts`
- `src/components/ProtectedRoute.tsx`
- `src/components/DashboardLayout.tsx`
- `src/components/AppSidebar.tsx`
- `src/pages/LoginPage.tsx`
- `src/pages/ResetPasswordPage.tsx`
- `src/pages/NotFound.tsx`
- `src/index.css`
- `tailwind.config.ts`

## Implementation Scope & Expected Behavior

- Audit existing routes (`/`, `/reset-password`, `/my-profile`, `/my-attendance`, `/directory`, `/projects`, `/projects/:id`, `/tasks`, `/my-tasks`, `/employees`, `/departments`, `/leave`, `/holidays`, `/payroll`, `/reports`, `/attendance`, `/offer-letters`, `/events`, `/settings`, `*`).
- Verify which features listed in `docs/milestone2.md` are backed by actual implementation in `docs/completed.md`.
- Identify existing UI primitives in `src/components/ui/` and theme tokens in `src/index.css` / `tailwind.config.ts` to reuse without duplication.
- Document current Admin vs. Employee dashboard routing behavior and note any conflict with the new public `/` route.
- Do not modify application source code during this audit task.

## Acceptance Criteria

- [x] Complete project structure, auth context, `ProtectedRoute`, layouts, and theme system reviewed.
- [x] Current Admin (`DashboardPage`) and Employee (`EmployeeDashboardPage`) root-route behavior documented.
- [x] Existing route conflicts (including adding `/login` and public `/`) identified.
- [x] List of reusable components, icons (`lucide-react`), and theme tokens prepared.
- [x] Potential RBAC/deep-link regressions identified and documented.
- [x] Verified feature inventory cross-checked against `docs/completed.md`.
