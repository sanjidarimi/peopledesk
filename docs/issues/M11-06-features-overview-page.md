# [M11-06] Build Features Overview Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`
- **Dependencies:** `M11-03`

## Objective

Create the `/features` page organizing PeopleDesk's verified capabilities into seven clear functional categories with icons, descriptions, and static product UI previews.

## Detailed Task Description

Implement `FeaturesPage.tsx` by auditing every advertised capability against `docs/completed.md`. Present features cleanly under the exact categories defined in `docs/milestone2.md`, using Lucide React icons and reusable `PageHeader`, `SectionHeading`, `FeatureCard`, and `CTASection` components.

## Relevant File Paths

**Existing files to reference/reuse:**
- `docs/completed.md`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`
- `src/components/public/FeatureCard.tsx`
- `src/components/public/CTASection.tsx`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/FeaturesPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

Organize verified capabilities into these seven sections:
1. Human Resource Management (employees, departments, designations, directory, offer/confirmation letter PDFs)
2. Employee Self-Service (My Profile, My Attendance, My Tasks, My Leave, My Documents/Payslips)
3. Attendance & Leave (monthly grid, CSV export, leave requests/approvals, balances, holidays & work schedules)
4. Project & Task Management (projects, members/roles, milestones, Kanban board, list view, subtasks)
5. Team Collaboration (task comments, `@mentions`, project discussions, in-app notifications, activity feed)
6. Payroll & Documents (salary records, paid payslips, employee document vault, project/task attachments)
7. Reports & Analytics (executive KPIs, `recharts` visualizations, CSV exports)

Include static UI previews/cards only — never fetch or display private application data. Note any runtime-dependent capabilities honestly (do not claim unverified external delivery features).

## Acceptance Criteria

- [x] `FeaturesPage.tsx` created and routed at `/features`.
- [x] All seven required feature categories are present with Lucide React icons and concise descriptions.
- [x] Relevant static product UI previews included without querying private data.
- [x] Every advertised capability is verified against `docs/completed.md`.
- [x] Responsive across desktop, tablet, and mobile in both Light and Dark themes.
- [x] Zero TypeScript `any` or console errors.
