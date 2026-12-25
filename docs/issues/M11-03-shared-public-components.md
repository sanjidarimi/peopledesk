# [M11-03] Build Shared Public Website Components

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`
- **Dependencies:** `M11-02`

## Objective

Create the reusable shared UI components for the public PeopleDesk website, reusing existing Tailwind theme tokens, CSS variables, shadcn/ui primitives, `useTheme`, and Lucide React icons.

## Detailed Task Description

Build a clean set of modular public components under `src/components/public/` so all seven marketing pages share consistent branding, navigation, responsive behavior, typography, and Light/Dark theme support without duplicating existing UI primitives or adding unnecessary dependencies.

## Relevant File Paths

**Existing files to reuse:**
- `src/hooks/useTheme.ts`
- `src/components/NavLink.tsx`
- `src/components/ui/` (existing shadcn/ui primitives)
- `src/index.css`
- `tailwind.config.ts`

**New files (from `docs/milestone2.md`):**
- `src/components/public/PublicNavbar.tsx`
- `src/components/public/PublicFooter.tsx`
- `src/components/public/MobileNavigation.tsx`
- `src/components/public/PageHeader.tsx`
- `src/components/public/SectionHeading.tsx`
- `src/components/public/FeatureCard.tsx`
- `src/components/public/CTASection.tsx`
- `src/components/public/FAQAccordion.tsx`

## Implementation Scope & Expected Behavior

- `PublicNavbar`: PeopleDesk brand mark, links to public pages, Light/Dark theme toggle reusing `useTheme`, and **Login** / **Get Started** links.
- `MobileNavigation`: Responsive mobile/tablet drawer or menu with keyboard-accessible navigation.
- `PublicFooter`: Consistent footer with navigation links (including `/privacy`, `/terms`, `/faq`, `/contact`) and no fabricated company details.
- `PageHeader`: Reusable hero/header block for inner public pages.
- `SectionHeading`: Consistent eyebrow/title/subtitle hierarchy.
- `FeatureCard`: Icon (Lucide React), title, and concise description card reusing existing design tokens.
- `CTASection`: Final call-to-action block linking to `/login` and `/contact`.
- `FAQAccordion`: Accessible accordion built on existing shadcn/ui accordion primitives (`src/components/ui/accordion.tsx`).
- Avoid excessive gradients, unnecessary dependencies, and TypeScript `any`.

## Acceptance Criteria

- [ ] All eight shared components created under `src/components/public/`.
- [ ] Existing shadcn/ui components, `useTheme`, Lucide React icons, and CSS variables are reused.
- [ ] `PublicNavbar` includes Login and Get Started links plus theme toggle.
- [ ] `MobileNavigation` works cleanly on mobile and tablet viewports.
- [ ] All interactive elements are keyboard-accessible.
- [ ] Light and Dark themes render consistently across every component.
- [ ] No TypeScript `any` or unnecessary new dependencies introduced.
