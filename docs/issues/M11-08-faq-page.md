# [M11-08] Build Categorized FAQ Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P2`, `type:frontend`
- **Dependencies:** `M11-03`

## Objective

Create the `/faq` page with categorized frequently asked questions covering actual PeopleDesk functionality, built on the shared `FAQAccordion` component.

## Detailed Task Description

Implement `FAQPage.tsx` organizing clear, accurate answers into the six categories specified in `docs/milestone2.md`. Cross-check every answer against `docs/completed.md` to avoid unsupported claims (for example, be accurate about admin-managed login/invite flows, RBAC roles `admin` and `employee`, and Supabase RLS).

## Relevant File Paths

**Existing files to reference/reuse:**
- `docs/completed.md`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`
- `src/components/public/FAQAccordion.tsx`
- `src/components/public/CTASection.tsx`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/FAQPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

Include all six required categories:
1. General Questions
2. Employee Management
3. Authentication & Security
4. Projects & Tasks
5. Attendance & Leave
6. Payroll

- Use accessible accordion controls (`FAQAccordion`) supporting keyboard navigation.
- Include a CTA linking to `/contact` for additional questions.
- Ensure all answers reflect actual platform functionality and avoid unsupported claims.

## Acceptance Criteria

- [ ] `FAQPage.tsx` created and routed at `/faq`.
- [ ] All six required FAQ categories are present and clearly organized.
- [ ] Every answer accurately reflects implemented features in `docs/completed.md`.
- [ ] Accordion expand/collapse works smoothly with mouse and keyboard.
- [ ] Responsive across desktop, tablet, and mobile in both Light and Dark themes.
- [ ] Zero TypeScript `any` or console errors.
