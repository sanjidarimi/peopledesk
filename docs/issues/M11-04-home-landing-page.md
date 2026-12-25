# [M11-04] Build Public Home / SaaS Landing Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`
- **Dependencies:** `M11-03`

## Objective

Build a professional public SaaS landing page at `/` that communicates PeopleDesk's value proposition, showcases only verified existing capabilities, and directs visitors to log in or get in touch.

## Detailed Task Description

Implement `HomePage.tsx` reusing the shared public components from `M11-03`. Include every required landing page section with clean visual hierarchy, responsive layouts, and Light/Dark theme support. Ensure every showcased capability matches the actual codebase documented in `docs/completed.md`.

## Relevant File Paths

**Existing files to reference/reuse:**
- `docs/completed.md`
- `src/components/public/` (shared components from `M11-03`)
- `src/index.css`
- `tailwind.config.ts`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/HomePage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

Include the following sections:
- Hero section with headline, concise description, and primary/secondary CTAs.
- Product dashboard preview or illustration (static/mock UI only — never live private data).
- Value proposition / trusted platform section (without fabricated metrics or customer logos).
- Core features overview covering only supported modules: Employee Management, Attendance, Leave, Projects, Tasks, Collaboration, Payroll, and Reports.
- How It Works section.
- Benefits section.
- Platform overview / dashboard preview.
- FAQ preview section using `FAQAccordion`.
- Final `CTASection`.
- Footer via the shared public layout (`PublicFooter`).

## Acceptance Criteria

- [x] `HomePage.tsx` created and routed at `/` for unauthenticated visitors.
- [x] All required sections render cleanly with clear visual hierarchy.
- [x] Only capabilities supported by the existing implementation are showcased.
- [x] No fabricated customer numbers, testimonials, awards, or live private data appear.
- [x] Primary and secondary CTAs link to valid routes (`/login`, `/features`, `/contact`).
- [x] Responsive across desktop, tablet, and mobile viewports.
- [x] Works consistently in Light and Dark themes.
- [x] Zero TypeScript `any` or console errors.
