# [M11-10] Build Terms & Conditions Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P2`, `type:frontend`, `type:security`
- **Dependencies:** `M11-03`

## Objective

Create the `/terms` page covering account usage, user responsibilities, access permissions, and platform usage rules while clearly marking legal and company-specific details requiring confirmation.

## Detailed Task Description

Implement `TermsPage.tsx` using `PageHeader` and structured semantic HTML sections aligned with the platform's actual access model (`admin` and `employee` roles). Do not fabricate legal entity details or present the draft copy as a legally approved agreement.

## Relevant File Paths

**Existing files to reference/reuse:**
- `docs/completed.md`
- `docs/role-permissions.md`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/TermsPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

Cover these sections:
- Account Usage & Authentication
- User Responsibilities
- Access Permissions & Role-Based Usage
- Acceptable Platform Usage Rules
- Service Availability & Limitations
- Changes to Terms

- Clearly mark company/legal entity details, governing law, jurisdiction, and dispute/termination terms as requiring legal confirmation.
- Link to `/privacy` and `/contact` where appropriate.

## Acceptance Criteria

- [x] `TermsPage.tsx` created and routed at `/terms`.
- [x] Covers account usage, user responsibilities, access permissions, and platform usage rules.
- [x] Clearly flags all legal and company-specific items requiring confirmation.
- [x] Does not present unverified copy as legally approved.
- [x] Readable typography, semantic headings, and Light/Dark theme support.
- [x] Zero TypeScript `any` or broken links.
