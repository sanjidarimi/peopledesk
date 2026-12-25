# Milestone 2 — Public Website & Marketing Pages

- **Objective:** Build a professional public-facing marketing website for PeopleDesk that communicates the platform's value, showcases its existing capabilities, builds trust, and provides clear paths to contact or authenticate.
- **Priority:** P1 | **Complexity:** Medium | **Dependencies:** M01, M10
- **Release:** v2.1

## Features Included

- Public Home / SaaS Landing Page
- About PeopleDesk Page
- Features Overview Page
- Contact Page with validated contact form
- FAQ Page with categorized questions
- Privacy Policy Page
- Terms & Conditions Page
- Shared public website layout and reusable components
- Responsive desktop, tablet, and mobile navigation
- Light/Dark theme compatibility
- SEO metadata and Open Graph support
- Safe integration with existing Admin and Employee authentication and routing

## Detailed Development Tasks

1. **Project Analysis & Architecture**
   - Inspect the complete project structure and existing implementation.
   - Review `completed.md`, `docs/milestones.md`, `src/App.tsx`, authentication context, route guards, layouts, theme system, and reusable UI components.
   - Identify existing route conflicts, reusable components, and potential regressions.
   - Document the current Admin and Employee dashboard routing behavior before making changes.

2. **Public Routing & Layout Foundation**
   - Introduce a separate public website layout without modifying the existing authenticated dashboard layout.
   - Configure public routes for `/`, `/about`, `/features`, `/contact`, `/faq`, `/privacy`, and `/terms`.
   - Preserve `/login` and all existing protected routes.
   - Ensure authenticated users accessing `/` are redirected to their appropriate role-based dashboard.
   - Preserve existing deep links and role-based authorization.

3. **Shared Public Components**
   - Build reusable `PublicNavbar`, `PublicFooter`, `MobileNavigation`, `PageHeader`, `SectionHeading`, `FeatureCard`, `CTASection`, and `FAQAccordion` components.
   - Reuse existing UI components, theme tokens, CSS variables, and project conventions.
   - Avoid duplicating existing components or introducing unnecessary dependencies.

4. **Home Page**
   - Build a professional SaaS landing page containing:
     - Hero section with headline, description, and primary/secondary CTAs.
     - Product dashboard preview or illustration.
     - Trusted platform / value proposition section.
     - Core features overview.
     - How It Works section.
     - Benefits section.
     - Platform overview / dashboard preview.
     - FAQ section.
     - Final CTA section.
     - Professional footer.
   - Showcase Employee Management, Attendance, Leave, Projects, Tasks, Collaboration, Payroll, and Reports only where supported by the existing implementation.

5. **About Page**
   - Introduce PeopleDesk and explain its purpose.
   - Present mission, vision, core values, and the problems the platform addresses.
   - Explain why organizations may benefit from using PeopleDesk.
   - Do not invent company history, customer numbers, awards, or testimonials.

6. **Features Page**
   - Organize supported platform capabilities into:
     - Human Resource Management
     - Employee Self-Service
     - Attendance & Leave
     - Project & Task Management
     - Team Collaboration
     - Payroll & Documents
     - Reports & Analytics
   - Include meaningful icons, descriptions, and relevant product UI previews.
   - Verify every advertised capability against the existing implementation.

7. **Contact Page**
   - Build a contact form with name, email, subject, and message fields.
   - Implement client-side validation.
   - Include loading, success, and error states.
   - Use only verified company contact information.
   - Inspect available backend integrations before implementing submission.
   - If no submission mechanism exists, clearly identify the missing integration and do not simulate successful delivery.

8. **FAQ Page**
   - Create categorized FAQs covering:
     - General Questions
     - Employee Management
     - Authentication & Security
     - Projects & Tasks
     - Attendance & Leave
     - Payroll
   - Ensure answers reflect actual platform functionality and avoid unsupported claims.

9. **Privacy Policy & Terms**
   - Create `/privacy` with sections covering data collection, usage, access control, storage, and user privacy.
   - Create `/terms` covering account usage, user responsibilities, access permissions, and platform usage rules.
   - Clearly mark legal, company-specific, and data-retention details requiring confirmation.
   - Do not invent legal company information or present unverified policies as approved legal documents.

10. **SEO, Accessibility & Performance**
    - Add page-specific document titles and meta descriptions.
    - Implement Open Graph metadata.
    - Use semantic HTML and appropriate heading hierarchy.
    - Lazy-load suitable images and heavy sections.
    - Ensure keyboard-accessible navigation and interactive elements.
    - Maintain responsive layouts and existing Light/Dark theme support.
    - Use subtle animations without negatively affecting performance or accessibility.

11. **Testing & Documentation**
    - Verify all public routes and navigation links.
    - Test mobile navigation and responsive layouts.
    - Verify contact form validation and submission states.
    - Test authenticated and unauthenticated root-route behavior.
    - Verify Admin and Employee dashboard access and existing deep links.
    - Run lint, typecheck, tests, and production build where available.
    - Update milestone documentation with completed, partially completed, and pending tasks.

## Frontend Implementation

Suggested structure (adapt to existing project conventions):

```text
src/
├── components/
│   └── public/
│       ├── PublicNavbar.tsx
│       ├── PublicFooter.tsx
│       ├── MobileNavigation.tsx
│       ├── PageHeader.tsx
│       ├── SectionHeading.tsx
│       ├── FeatureCard.tsx
│       ├── CTASection.tsx
│       └── FAQAccordion.tsx
├── pages/
│   └── public/
│       ├── HomePage.tsx
│       ├── AboutPage.tsx
│       ├── FeaturesPage.tsx
│       ├── ContactPage.tsx
│       ├── FAQPage.tsx
│       ├── PrivacyPage.tsx
│       └── TermsPage.tsx
└── ...
```

- **Routing:** `src/App.tsx` and existing route configuration.
- **Authentication:** Existing `useAuth`, `ProtectedRoute`, `RoleGate`, and authentication context.
- **Styling:** Existing Tailwind configuration, theme tokens, and CSS variables.
- **Icons:** Existing Lucide React integration.

## Backend / Supabase Implementation

- Reuse the existing Supabase architecture.
- No new database schema or backend service should be introduced unnecessarily.
- Inspect existing integrations for contact form submission.
- If contact submission is unsupported, document the required backend integration separately rather than implementing a fake submission workflow.

## Database Tables & Relationships

- No new database tables required for the initial public website implementation.
- Reuse existing authentication and platform data only where appropriate.
- Public pages must not expose private employee, payroll, project, or organizational data.

## Routing & Security Requirements

- Public visitors can access all marketing pages without authentication.
- `/login` remains functional.
- Admin and Employee protected routes remain protected.
- Authenticated users visiting `/` are redirected according to their existing role.
- Preserve existing Admin and Employee dashboard functionality.
- Public navigation provides Login and Get Started links.
- Never weaken `ProtectedRoute`, RBAC, Supabase RLS, or existing authorization checks.
- Do not expose private dashboard data through public components or APIs.

## UI/UX Requirements

- Modern, professional SaaS design consistent with PeopleDesk branding.
- Clean layouts, strong visual hierarchy, and consistent typography.
- Reuse existing theme tokens and CSS variables.
- Fully responsive across desktop, tablet, and mobile.
- Support existing Light and Dark themes.
- Use Lucide icons and subtle animations.
- Avoid excessive gradients, unnecessary animation, generic templates, and duplicated UI components.

## Expected Deliverables

- Complete public-facing PeopleDesk website.
- Seven functional public pages.
- Reusable public layout and shared components.
- Responsive navigation and footer.
- Verified product feature presentation.
- Validated contact form with honest submission behavior.
- SEO metadata and accessibility improvements.
- Public and authenticated route integration without breaking existing functionality.
- Updated milestone documentation and implementation report.

## Acceptance Criteria

- All public pages render correctly and are accessible without authentication.
- Navigation works between all public pages.
- Responsive mobile navigation works correctly.
- Contact form validates all required fields and displays appropriate states.
- No false success message is shown when contact submission is not configured.
- `/login` and existing authentication flows remain functional.
- Authenticated users accessing `/` are redirected to the correct dashboard.
- Admin and Employee routes remain protected by existing authorization.
- Existing dashboard functionality and deep links remain unchanged.
- Public pages do not expose private platform data.
- All advertised features are supported by the actual implementation.
- Light and Dark themes work consistently.
- No broken links or console errors.
- TypeScript checks, lint, tests, and production build pass where available.
- Privacy and Terms pages clearly identify details requiring legal/company confirmation.

## Implementation Constraints

- Use React 18, TypeScript, Vite, React Router, Tailwind CSS, shadcn/ui, and Lucide React.
- Never use TypeScript `any`.
- Follow existing project conventions and architecture.
- Reuse existing components and dependencies whenever possible.
- Do not introduce an unnecessary backend or database schema.
- Do not fabricate statistics, customer information, testimonials, or company details.
- Do not modify unrelated dashboard modules.
- Do not remove or weaken existing functionality.
- Complete M11 only. Do not start another milestone or refactor unrelated modules.

## Final Implementation Report

After implementation, provide:

1. List of all created and modified files.
2. Explanation of public and protected routing changes.
3. List of implemented pages and shared components.
4. Contact form backend integration status.
5. Legal and company-specific details requiring confirmation.
6. Test, lint, typecheck, and production build results.
7. Remaining issues and incomplete tasks.
8. Updated milestone documentation showing completed, partially completed, and pending work.

---

## Implementation Status (`M11` / `v2.1`)

See [m11-final-implementation-report.md](./m11-final-implementation-report.md) for the full 8-part Final Implementation Report and [m2-issues1.md](./m2-issues1.md) for the issue checklist.

- **Completed:** `M11-01` (audit), `M11-02` (public routing & layout foundation), `M11-03` (shared public components), `M11-04` (Home page), `M11-05` (About page), `M11-06` (Features page), `M11-08` (FAQ page), `M11-11` (SEO, accessibility & lazy loading), `M11-12` (unit tests, typecheck, build & lint verification), `M11-13` (docs & final report).
- **Partially Completed (External / Legal Items Pending):**
  - `M11-07` Contact Page — client-side validation and UI states complete; live submission Edge Function not configured (honest error/unconfigured state shown).
  - `M11-09` Privacy Policy & `M11-10` Terms & Conditions — draft pages complete; legal entity, contact, jurisdiction, retention, and approval details flagged for confirmation.
- **Pending:** Live Playwright E2E run against a running server with credentials; public contact backend integration; legal review/approval; optional branding unification (`PeopleDesk` vs. `techzaa-logo.webp`).
