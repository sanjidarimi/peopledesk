# Issues Index — PeopleDesk

Generated from [docs/milestone2.md](../milestone2.md), [docs/milestones.md](../milestones.md), and [docs/completed.md](../completed.md).

> **Note on Milestone Naming & Scope:**
> - [docs/milestone2.md](../milestone2.md) defines **Milestone 2 — Public Website & Marketing Pages** (Release `v2.1`, Priority `P1`, Complexity `Medium`, Dependencies: `M01`, `M10`). Its Implementation Constraints refer to this milestone as **`M11`**. Issue IDs below use `M11-01` through `M11-13` to avoid colliding with `M01`–`M10` in [docs/milestones.md](../milestones.md).
> - No application source code was modified when generating these issues.

---

## Label Taxonomy

| Category | Labels |
| --- | --- |
| **Priority** | `priority:P0`, `priority:P1`, `priority:P2`, `priority:P3` |
| **Type** | `type:frontend`, `type:backend`, `type:database`, `type:security`, `type:testing` |

---

## Roadmap Audit: M01–M10 Status (from `docs/completed.md`)

Completed work is **skipped** from issue creation to avoid duplicates.

| Milestone | Title | Priority | Status in `docs/completed.md` | Remaining / Unverified Notes |
| --- | --- | --- | --- | --- |
| **M01** | Security Hardening, Identity & RBAC Foundation | P0 | Mostly Completed | SQL migration DB apply unverified; `seed-admin` still has `verify_jwt = false` and hardcoded credentials; `invite-employee` Edge Function not implemented; runtime Mailgun delivery unverified |
| **M02** | Employee Management Hardening & Self-Service Portal | P0 | Mostly Completed | `update_my_profile` RPC DB apply unverified; `"Invite Login"` button awaits `invite-employee` Edge Function; pagination missing |
| **M03** | Project Management Foundation & Member Permissions | P0 | Mostly Completed | `20260307000003_projects_and_members.sql` DB apply unverified |
| **M04** | Departments, Designations, Leave & Attendance Enhancements | P1 | Mostly Completed | `20260307000004_departments_designations_and_leave.sql` DB apply unverified; live Mailgun delivery unverified |
| **M05** | Task Management Core & Multi-Employee Assignment | P0 | Mostly Completed | `20260307000005_tasks_and_assignees.sql` DB apply unverified |
| **M06** | Kanban Board, List Views & Employee My Tasks | P0 | Completed | UI, Kanban board, `TaskTableView`, `TasksPage`, `MyTasksPage`, and dashboard KPIs implemented |
| **M07** | Project Milestones, Subtasks, Progress & Activity Feed | P1 | Mostly Completed | `20260307000006_milestones_subtasks_and_activity_log.sql` DB apply unverified |
| **M08** | Comments, Discussions, `@mentions` & Notifications | P0 / P2 | Mostly Completed | `007` & `008` migrations DB apply unverified; `send-deadline-reminders` Edge Function deployment & cron schedule pending |
| **M09** | File Storage, Employee Documents, Holidays, Shifts & Payroll | P2 / P3 | Mostly Completed | `009` & `010` migrations DB apply unverified; live avatar/file uploads depend on applied Storage buckets |
| **M10** | Reports, Analytics, Testing & Production Deployment | P0 / P3 | Mostly Completed | `scripts/verify-rls.ts` runtime run against staging DB pending; Playwright E2E requires `@playwright/test` install |

---

## Milestone 2 (`M11`) — Public Website & Marketing Pages

- **Release:** `v2.1`
- **Priority:** `P1`
- **Complexity:** Medium
- **Dependencies:** `M01`, `M10`

### Issue Dependency Graph

```mermaid
flowchart LR
    M11_01["M11-01: Analysis & Routing Audit"] --> M11_02["M11-02: Public Routing & Layout"]
    M11_02 --> M11_03["M11-03: Shared Public Components"]
    M11_03 --> M11_04["M11-04: Home Page"]
    M11_03 --> M11_05["M11-05: About Page"]
    M11_03 --> M11_06["M11-06: Features Page"]
    M11_03 --> M11_07["M11-07: Contact Page"]
    M11_03 --> M11_08["M11-08: FAQ Page"]
    M11_03 --> M11_09["M11-09: Privacy Policy Page"]
    M11_03 --> M11_10["M11-10: Terms & Conditions Page"]
    M11_04 --> M11_11["M11-11: SEO, A11y & Performance"]
    M11_05 --> M11_11
    M11_06 --> M11_11
    M11_07 --> M11_11
    M11_08 --> M11_11
    M11_09 --> M11_11
    M11_10 --> M11_11
    M11_11 --> M11_12["M11-12: Testing & Verification"]
    M11_12 --> M11_13["M11-13: Docs & Final Report"]
```

### Issue List

| ID | Title | Priority | Type | Dependencies | File |
| --- | --- | --- | --- | --- | --- |
| `M11-01` | Audit Existing Architecture, Auth & Routing Behavior | `priority:P1` | `type:frontend`, `type:security` | M01, M10 | [M11-01-project-analysis-and-routing-audit.md](./M11-01-project-analysis-and-routing-audit.md) |
| `M11-02` | Implement Public Routing & Layout Foundation | `priority:P1` | `type:frontend`, `type:security` | `M11-01` | [M11-02-public-routing-and-layout-foundation.md](./M11-02-public-routing-and-layout-foundation.md) |
| `M11-03` | Build Shared Public Website Components | `priority:P1` | `type:frontend` | `M11-02` | [M11-03-shared-public-components.md](./M11-03-shared-public-components.md) |
| `M11-04` | Build Public Home / SaaS Landing Page | `priority:P1` | `type:frontend` | `M11-03` | [M11-04-home-landing-page.md](./M11-04-home-landing-page.md) |
| `M11-05` | Build About PeopleDesk Page | `priority:P2` | `type:frontend` | `M11-03` | [M11-05-about-page.md](./M11-05-about-page.md) |
| `M11-06` | Build Features Overview Page | `priority:P1` | `type:frontend` | `M11-03` | [M11-06-features-overview-page.md](./M11-06-features-overview-page.md) |
| `M11-07` | Build Contact Page & Validated Contact Form | `priority:P1` | `type:frontend`, `type:backend` | `M11-03` | [M11-07-contact-page-and-form-validation.md](./M11-07-contact-page-and-form-validation.md) |
| `M11-08` | Build Categorized FAQ Page | `priority:P2` | `type:frontend` | `M11-03` | [M11-08-faq-page.md](./M11-08-faq-page.md) |
| `M11-09` | Build Privacy Policy Page | `priority:P2` | `type:frontend`, `type:security` | `M11-03` | [M11-09-privacy-policy-page.md](./M11-09-privacy-policy-page.md) |
| `M11-10` | Build Terms & Conditions Page | `priority:P2` | `type:frontend`, `type:security` | `M11-03` | [M11-10-terms-and-conditions-page.md](./M11-10-terms-and-conditions-page.md) |
| `M11-11` | Add SEO Metadata, Accessibility & Performance Optimizations | `priority:P1` | `type:frontend` | `M11-04`–`M11-10` | [M11-11-seo-accessibility-and-performance.md](./M11-11-seo-accessibility-and-performance.md) |
| `M11-12` | Verify Public Routes, Auth Integration, Build & Tests | `priority:P1` | `type:testing` | `M11-11` | [M11-12-public-website-testing-and-verification.md](./M11-12-public-website-testing-and-verification.md) |
| `M11-13` | Update Milestone Documentation & Final Implementation Report | `priority:P2` | `type:frontend` | `M11-12` | [M11-13-documentation-and-implementation-report.md](./M11-13-documentation-and-implementation-report.md) |

---

## Key Constraints Preserved from `docs/milestone2.md`

- Use React 18, TypeScript, Vite, React Router, Tailwind CSS, shadcn/ui, and Lucide React.
- Never use TypeScript `any`.
- Reuse existing theme tokens, CSS variables, UI components, and dependencies.
- Do not introduce unnecessary database schemas or backend services.
- Do not fabricate statistics, company history, awards, customer numbers, testimonials, or unverified legal/contact details.
- Never weaken `ProtectedRoute`, RBAC, Supabase RLS, or existing authorization checks.
- Do not expose private employee, payroll, project, or organizational data on public pages.
