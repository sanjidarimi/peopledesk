# [M11-12] Verify Public Routes, Auth Integration, Build & Tests

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:testing`
- **Dependencies:** `M11-11`

## Objective

Verify all public routes, responsive navigation, contact form validation/states, authenticated and unauthenticated root-route behavior, RBAC protection, deep links, and run lint, typecheck, tests, and production build.

## Detailed Task Description

Perform targeted manual and automated verification covering every acceptance criterion in `docs/milestone2.md`. Add focused Vitest/Testing Library tests following existing test conventions (e.g. `ProtectedRoute.test.tsx`, `ErrorBoundary.test.tsx`, `TaskCard.test.tsx`).

## Relevant File Paths

**Existing files/scripts to check & run:**
- `package.json`
- `src/App.tsx`
- `src/components/ProtectedRoute.test.tsx`
- `src/components/ErrorBoundary.test.tsx`
- `src/test/setup.ts`
- `e2e/smoke.spec.ts`

**New test files (optional, aligned with repo conventions):**
- Tests covering public routing / `ContactPage` validation / `PublicNavbar`

## Implementation Scope & Expected Behavior

- Verify all seven public routes render and link correctly without broken links or console errors.
- Test mobile navigation and responsive layouts across desktop, tablet, and mobile.
- Verify contact form validation and loading/error/unconfigured states (confirm no fake success state).
- Test unauthenticated `/` renders `HomePage` and authenticated `/` redirects to the correct role dashboard (`DashboardPage` for Admin, `EmployeeDashboardPage` for Employee).
- Verify Admin and Employee protected routes and existing deep links remain protected and functional.
- Confirm Light and Dark themes work consistently across all public pages.
- Run available checks: `npm run lint`, TypeScript check (`npx tsc --noEmit`), `npm run test`, and `npm run build`.

## Acceptance Criteria

- [ ] All seven public routes and internal navigation links verified with zero broken links or console errors.
- [ ] Mobile navigation and responsive layouts verified across viewports.
- [ ] Contact form validation and honest unconfigured/error states verified.
- [ ] Unauthenticated vs. authenticated `/` behavior verified for both Admin and Employee roles.
- [ ] Protected routes and deep links remain enforced and functional.
- [ ] Light and Dark theme consistency verified on all public pages.
- [ ] Lint, TypeScript typecheck, unit tests, and production build pass (or any pre-existing failures are documented).
