# [M11-07] Build Contact Page & Validated Contact Form

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`, `type:backend`
- **Dependencies:** `M11-03`

## Objective

Create the `/contact` page with a client-side validated contact form (name, email, subject, message), honest backend integration handling, and zero simulated success delivery.

## Detailed Task Description

Build `ContactPage.tsx` using existing form/validation conventions (`react-hook-form`, `@hookform/resolvers`, `zod`) and inspect existing Supabase/Edge Function integrations (`supabase/functions/`) to determine whether a public contact submission endpoint exists. Because existing Edge Functions (`send-event-email`, `send-deadline-reminders`, `seed-admin`) are not public contact-form endpoints, do **not** simulate successful delivery or introduce an unnecessary new database table/backend service. Display a clear, honest state/message explaining that backend contact submission is not yet configured and document the missing integration.

## Relevant File Paths

**Existing files to inspect/reuse:**
- `supabase/config.toml`
- `supabase/functions/send-event-email/index.ts`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`
- `src/components/ui/` (form, input, textarea, button, alert primitives)

**New file (from `docs/milestone2.md`):**
- `src/pages/public/ContactPage.tsx`

**Routing integration:**
- `src/App.tsx`

## Implementation Scope & Expected Behavior

- Form fields: `name`, `email`, `subject`, `message`.
- Client-side validation with inline error messages (`zod` + `react-hook-form`).
- Implement loading, success, and error UI states cleanly.
- Use only verified company contact information; clearly mark any placeholder/unverified details requiring confirmation.
- Inspect existing backend integrations before wiring submission.
- If no submission mechanism exists, show an honest error/unconfigured notice rather than faking successful delivery, and document the required backend integration separately.
- Do not introduce a new database table or backend service unnecessarily.

## Acceptance Criteria

- [x] `ContactPage.tsx` created and routed at `/contact`.
- [x] All four fields (`name`, `email`, `subject`, `message`) have client-side validation with inline errors.
- [x] Loading, success, and error states are implemented.
- [x] No false/simulated success message is shown when submission backend is not configured.
- [x] Only verified contact details are used; missing company details are flagged for confirmation.
- [x] Backend integration status and missing submission endpoint are documented.
- [x] Zero TypeScript `any` or console errors.
