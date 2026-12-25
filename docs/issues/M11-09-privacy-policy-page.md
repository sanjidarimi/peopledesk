# [M11-09] Build Privacy Policy Page

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P2`, `type:frontend`, `type:security`
- **Dependencies:** `M11-03`

## Objective

Create the `/privacy` page describing PeopleDesk's data collection, usage, access control, storage, and user privacy practices while clearly marking legal and company-specific details that require confirmation.

## Detailed Task Description

Implement `PrivacyPage.tsx` using `PageHeader` and structured semantic HTML sections. Reflect actual security architecture (Supabase Auth, Row Level Security, role-based access, signed URLs for private documents) accurately without presenting the draft text as a legally approved document.

## Relevant File Paths

**Existing files to reference/reuse:**
- `docs/completed.md`
- `docs/security-verification.md`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`

**New file (from `docs/milestone2.md`):**
- `src/pages/public/PrivacyPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

Cover these sections:
- Data Collection
- How Data Is Used
- Access Control & Role-Based Permissions
- Data Storage & Security
- User Privacy & Data Requests
- Retention & Policy Updates

- Clearly mark legal entity name, registered address, privacy contact email, jurisdiction, and data-retention periods as requiring legal/company confirmation.
- Do not fabricate legal entity information or present unverified policies as approved legal documents.

## Acceptance Criteria

- [x] `PrivacyPage.tsx` created and routed at `/privacy`.
- [x] Covers data collection, usage, access control, storage, and user privacy.
- [x] Clearly flags all company-specific, legal, and data-retention items requiring confirmation.
- [x] Does not present unverified copy as legally approved.
- [x] Readable typography, semantic headings, and Light/Dark theme support.
- [x] Zero TypeScript `any` or broken links.
