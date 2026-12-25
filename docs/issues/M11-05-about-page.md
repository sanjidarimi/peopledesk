# [M11-05] Build About PeopleDesk Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P2`, `type:frontend`
- **Dependencies:** `M11-03`

## Objective

Create the `/about` page introducing PeopleDesk, its purpose, mission, vision, core values, and the organizational workflows it helps streamline — without inventing company history, customer numbers, awards, or testimonials.

## Detailed Task Description

Build `AboutPage.tsx` using `PageHeader`, `SectionHeading`, `FeatureCard`, and `CTASection` from `src/components/public/`. Keep all copy factual and grounded in what the platform actually provides.

## Relevant File Paths

**Existing files to reuse:**
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`
- `src/components/public/FeatureCard.tsx`
- `src/components/public/CTASection.tsx`
- `docs/completed.md`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/AboutPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

- Introduce PeopleDesk and its purpose as an integrated employee, project, and task management platform.
- Present mission, vision, and core values sections.
- Explain the problems the platform addresses (centralized HR records, role-based access, attendance/leave tracking, project/task collaboration, and reporting).
- Explain why organizations may benefit from using PeopleDesk.
- Do not fabricate founding dates, company history, customer counts, awards, or testimonials.

## Acceptance Criteria

- [x] `AboutPage.tsx` created and routed at `/about`.
- [x] Includes introduction, mission, vision, core values, problems addressed, and organizational benefits.
- [x] Contains zero fabricated company history, statistics, customer logos, awards, or testimonials.
- [x] Reuses shared public components and existing theme tokens.
- [x] Responsive across desktop, tablet, and mobile in both Light and Dark themes.
- [x] Zero TypeScript `any` or broken links.
