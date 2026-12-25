# [M11-11] Add SEO Metadata, Accessibility & Performance Optimizations

- **Milestone:** Milestone 2 — Public Website & Marketing Pages (`M11` / `v2.1`)
- **Labels:** `priority:P1`, `type:frontend`
- **Dependencies:** `M11-04`, `M11-05`, `M11-06`, `M11-07`, `M11-08`, `M11-09`, `M11-10`

## Objective

Ensure all seven public pages include page-specific SEO and Open Graph metadata, semantic HTML hierarchy, keyboard accessibility, lazy loading where appropriate, and smooth performance across Light and Dark themes.

## Detailed Task Description

Update `index.html` with sensible default metadata and add a lightweight, dependency-free helper/hook (or page-level `document.title` / `<meta>` management) so each public route sets its own title, meta description, and Open Graph tags. Audit semantic HTML, heading levels (`h1` → `h2` → `h3`), keyboard navigation, focus states, image lazy loading, and subtle animations.

## Relevant File Paths

**Existing files to update:**
- `index.html`
- `src/App.tsx` (lazy-loading public pages where appropriate, matching existing `React.lazy` pattern)
- `src/pages/public/*.tsx` (all seven public pages from `M11-04`–`M11-10`)
- `src/components/public/*.tsx` (shared components from `M11-03`)

## Implementation Scope & Expected Behavior

- Add page-specific document `<title>` and `<meta name="description">` for all seven public routes.
- Implement Open Graph metadata (`og:title`, `og:description`, `og:type`) without adding heavy unnecessary dependencies.
- Verify semantic HTML landmarks (`header`, `nav`, `main`, `section`, `footer`) and proper heading hierarchy.
- Lazy-load suitable images and heavy public sections/routes.
- Verify keyboard-accessible navigation, mobile menu, accordions, buttons, and form controls.
- Maintain responsive layouts and consistent Light/Dark theme contrast.
- Keep animations subtle and respect accessibility (`prefers-reduced-motion` where applicable).

## Acceptance Criteria

- [ ] Every public page sets a unique document title and meta description.
- [ ] Open Graph metadata is configured in `index.html` and updated per page where applicable.
- [ ] Semantic HTML landmarks and valid heading hierarchy verified on all seven pages.
- [ ] Suitable images and heavy sections/routes use lazy loading.
- [ ] Full keyboard navigation works across navbar, mobile menu, FAQ accordion, and contact form.
- [ ] Responsive layouts and Light/Dark theme contrast verified.
- [ ] Animations are subtle and do not degrade performance or accessibility.
