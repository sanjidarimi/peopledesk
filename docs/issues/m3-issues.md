# Milestone 03 — GitHub Issues (`docs/issues/m3-issues.md`)

Breakdown of **Milestone 03: Project Management Foundation & Member Permissions** from [`docs/milestones.md`](../milestones.md) into focused, dependency-ordered GitHub issues ready to create and assign.

> **Reference Docs:** [`docs/milestones.md`](../milestones.md) · [`docs/role-permissions.md`](../role-permissions.md) · [`docs/database-design.md`](../database-design.md) · [`docs/issues/m1-issues.md`](./m1-issues.md)
> **Prerequisite:** Milestone 01 (`M1-01` – `M1-11`) completed. *(Can run in parallel with Milestone 02 if needed.)*

---

## Issue Summary

| ID | Title | Labels | Priority | Complexity | Depends On |
| --- | --- | --- | --- | --- | --- |
| **M3-01** | Create `projects` & `project_members` tables, enums, constraints & indexes | `database`, `projects`, `P0` | P0 | Medium | M01 |
| **M3-02** | Add `is_project_member` / `is_project_manager` RLS helpers & scoped project policies | `database`, `security`, `rls`, `projects`, `P0` | P0 | High | M3-01 |
| **M3-03** | Create `zod` project validation schema & TypeScript helpers | `frontend`, `validation`, `projects`, `P0` | P0 | Low | M3-01 |
| **M3-04** | Build `useProjects` & `useProjectMembers` React Query hooks | `frontend`, `hooks`, `projects`, `P0` | P0 | Medium | M3-01, M3-02 |
| **M3-05** | Build `ProjectFormDialog` & `ProjectCard` reusable components | `frontend`, `ui`, `projects`, `P0` | P0 | Medium | M3-03, M3-04 |
| **M3-06** | Build `ProjectsPage` with search, status/priority filters, archived toggle & sorting | `frontend`, `projects`, `P0` | P0 | Medium | M3-04, M3-05 |
| **M3-07** | Build `ManageMembersDialog` for assigning Project Managers & team members | `frontend`, `projects`, `rbac`, `P0` | P0 | Medium | M3-04 |
| **M3-08** | Build `ProjectDetailPage` (Overview tab + Members tab) with role-aware controls | `frontend`, `projects`, `rbac`, `P0` | P0 | Medium | M3-05, M3-07 |
| **M3-09** | Wire `/projects` & `/projects/:id` routes, sidebar links & Dashboard active-project count | `frontend`, `routing`, `projects`, `P0` | P0 | Low | M3-06, M3-08 |
| **M3-10** | Regenerate Supabase types, add unit tests & verify M03 RLS acceptance criteria | `testing`, `security`, `docs`, `P0` | P0 | Medium | M3-01 – M3-09 |

---

## Execution Order

```mermaid
flowchart LR
    I1["M3-01: Projects & Members Schema"] --> I2["M3-02: Project RLS Policies"]
    I1 --> I3["M3-03: Zod Project Schema"]
    I2 --> I4["M3-04: Project React Query Hooks"]
    I3 --> I5["M3-05: Form Dialog & Card"]
    I4 --> I5
    I4 --> I6["M3-06: ProjectsPage"]
    I5 --> I6
    I4 --> I7["M3-07: ManageMembersDialog"]
    I5 --> I8["M3-08: ProjectDetailPage"]
    I7 --> I8
    I6 --> I9["M3-09: Routes & Sidebar"]
    I8 --> I9
    I9 --> I10["M3-10: Types, Tests & Verification"]
```

---

## Detailed Issues

### M3-01 — Create `projects` & `project_members` tables, enums, constraints & indexes
- **Labels:** `database`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M01
- **Summary:** Create the relational schema for internal Project Management and contextual Project Manager / Member assignments without introducing extra account roles.
- **Tasks:**
  - [ ] Create migration `supabase/migrations/20260307000003_projects_and_members.sql`.
  - [ ] Create enums:
    - `public.project_status AS ENUM ('planning', 'active', 'on_hold', 'completed', 'cancelled')`
    - `public.priority_level AS ENUM ('low', 'medium', 'high', 'urgent')`
    - `public.project_member_role AS ENUM ('manager', 'member')`
  - [ ] Create `public.projects` (`id PK`, `name NOT NULL`, `code UNIQUE`, `description`, `cover_image_url`, `status DEFAULT 'planning'`, `priority DEFAULT 'medium'`, `start_date`, `deadline`, `progress SMALLINT DEFAULT 0 CHECK (progress BETWEEN 0 AND 100)`, `is_archived BOOLEAN DEFAULT false`, `created_by REFERENCES auth.users(id) ON DELETE SET NULL`, `created_at`, `updated_at`).
  - [ ] Add constraint `CHECK (deadline IS NULL OR start_date IS NULL OR deadline >= start_date)`.
  - [ ] Create `public.project_members` (`id PK`, `project_id REFERENCES projects(id) ON DELETE CASCADE`, `employee_id REFERENCES employees(id) ON DELETE CASCADE`, `member_role project_member_role DEFAULT 'member'`, `added_by REFERENCES auth.users(id) ON DELETE SET NULL`, `joined_at`, `UNIQUE(project_id, employee_id)`).
  - [ ] Add indexes: `idx_projects_status`, `idx_projects_priority`, `idx_projects_deadline`, `idx_projects_archived`, `idx_project_members_project`, `idx_project_members_employee`.
  - [ ] Attach `update_updated_at_column()` trigger to `public.projects`.
- **Relevant Files:** `supabase/migrations/20260307000003_projects_and_members.sql`, `docs/database-design.md`
- **Acceptance Criteria:**
  - Migration applies cleanly without errors.
  - Invalid `progress` (< 0 or > 100), `deadline < start_date`, or duplicate `(project_id, employee_id)` rows are rejected by PostgreSQL.

---

### M3-02 — Add `is_project_member` / `is_project_manager` RLS helpers & scoped project policies
- **Labels:** `database`, `security`, `rls`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** High | **Depends On:** M3-01
- **Summary:** Enforce strict membership-based visibility and contextual Project Manager permissions directly in PostgreSQL.
- **Tasks:**
  - [ ] Create `STABLE SECURITY DEFINER SET search_path = public` helper functions:
    - `is_project_member(p_project_id UUID) RETURNS BOOLEAN` (`is_admin()` OR exists in `project_members` for `current_employee_id()`).
    - `is_project_manager(p_project_id UUID) RETURNS BOOLEAN` (`is_admin()` OR exists in `project_members` with `member_role = 'manager'` for `current_employee_id()`).
  - [ ] Enable RLS on `public.projects`:
    - `SELECT`: `public.is_project_member(id)`.
    - `INSERT`: `public.is_admin()`.
    - `UPDATE`: `public.is_project_manager(id)` — plus a `BEFORE UPDATE` trigger preventing non-admin managers from toggling `is_archived` or altering `created_by`.
    - `DELETE`: `public.is_admin()`.
  - [ ] Enable RLS on `public.project_members`:
    - `SELECT`: `public.is_project_member(project_id)`.
    - `INSERT` / `DELETE`: `public.is_admin()` OR (`public.is_project_manager(project_id)` AND `member_role = 'member'`).
    - `UPDATE`: `public.is_admin()` only (only admins can promote/demote `'manager'`).
- **Relevant Files:** `supabase/migrations/20260307000003_projects_and_members.sql`, `docs/role-permissions.md`
- **Acceptance Criteria:**
  - Non-member employee sees 0 rows in `projects` and `project_members`.
  - Project Manager (`member_role = 'manager'`) can edit project metadata and add/remove regular `'member'` rows on their assigned project.
  - Project Manager cannot archive/delete the project, promote/demote managers, or access other unassigned projects.

---

### M3-03 — Create `zod` project validation schema & TypeScript helpers
- **Labels:** `frontend`, `validation`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M3-01
- **Summary:** Define reusable `zod` validation schemas and label/badge style maps for project statuses and priorities.
- **Tasks:**
  - [ ] Create `src/lib/validation/project.ts` with `projectFormSchema` (required `name`, optional `code`, `description`, valid optional `cover_image_url`, `status`, `priority`, optional `start_date`/`deadline` with refinement `deadline >= start_date`, `progress` 0–100).
  - [ ] Create `src/lib/projects.ts` with display label and Tailwind badge variant maps for `project_status` and `priority_level`.
- **Relevant Files:** `src/lib/validation/project.ts`, `src/lib/projects.ts`
- **Acceptance Criteria:**
  - Schema rejects empty names, invalid cover URLs, and `deadline` earlier than `start_date`.

---

### M3-04 — Build `useProjects` & `useProjectMembers` React Query hooks
- **Labels:** `frontend`, `hooks`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-01, M3-02
- **Summary:** Create typed React Query hooks for listing, filtering, creating, updating, archiving, deleting projects, and managing project member rosters.
- **Tasks:**
  - [ ] Create `src/hooks/useProjects.ts`:
    - `useProjects(filters?)` (supports optional `includeArchived`)
    - `useProject(projectId)`
    - `useCreateProject()`
    - `useUpdateProject()`
    - `useArchiveProject()` (admin toggle `is_archived`)
    - `useDeleteProject()`
  - [ ] Create `src/hooks/useProjectMembers.ts`:
    - `useProjectMembers(projectId)` (joins `employee_directory` so non-admins never touch `salary`)
    - `useAddProjectMember()`
    - `useUpdateProjectMemberRole()` (admin only)
    - `useRemoveProjectMember()`
  - [ ] Show clear `sonner` toast messages on success/error and invalidate relevant query keys.
- **Relevant Files:** `src/hooks/useProjects.ts`, `src/hooks/useProjectMembers.ts`
- **Acceptance Criteria:**
  - All mutations invalidate `["projects"]`, `["project", id]`, and `["project-members", id]` appropriately.
  - Member queries read safe fields via `employee_directory` (no `salary` exposure).

---

### M3-05 — Build `ProjectFormDialog` & `ProjectCard` reusable components
- **Labels:** `frontend`, `ui`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-03, M3-04
- **Summary:** Build the create/edit modal dialog and visual project card component used across `ProjectsPage` and dashboards.
- **Tasks:**
  - [ ] Create `src/components/projects/ProjectFormDialog.tsx` using `react-hook-form` + `zodResolver(projectFormSchema)` supporting both Create and Edit modes.
  - [ ] Create `src/components/projects/ProjectCard.tsx` displaying cover image (or gradient fallback), project code, name, status & priority badges, progress bar (`Progress` component), deadline with overdue warning, and link to `/projects/:id`.
- **Relevant Files:** `src/components/projects/ProjectFormDialog.tsx`, `src/components/projects/ProjectCard.tsx`
- **Acceptance Criteria:**
  - Form displays inline validation errors and disables submit while pending.
  - Cards render cleanly with or without a cover image and in both light and dark modes.

---

### M3-06 — Build `ProjectsPage` with search, status/priority filters, archived toggle & sorting
- **Labels:** `frontend`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-04, M3-05
- **Summary:** Deliver the main `/projects` page supporting grid and table views, filtering, searching, sorting, and admin-only creation.
- **Tasks:**
  - [ ] Create `src/pages/ProjectsPage.tsx`.
  - [ ] Add search input (name, code, description), Status filter, Priority filter, Sort select (newest, deadline, name, progress), Grid/Table view toggle, and Admin-only "Show Archived" switch.
  - [ ] Show "New Project" button only for `isAdmin`.
  - [ ] Include loading skeletons, empty state (different copy for Admin vs Employee with no assigned projects), and query error state.
- **Relevant Files:** `src/pages/ProjectsPage.tsx`, `src/components/projects/ProjectCard.tsx`, `src/components/projects/ProjectFormDialog.tsx`
- **Acceptance Criteria:**
  - Admin sees all projects (and archived toggle); Employee sees only assigned projects.
  - Search, filters, sorting, and Grid/Table toggle all work smoothly together.

---

### M3-07 — Build `ManageMembersDialog` for assigning Project Managers & team members
- **Labels:** `frontend`, `projects`, `rbac`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-04
- **Summary:** Provide a clean dialog to add/remove employees from a project and designate Project Managers (admin-only promotion/demotion).
- **Tasks:**
  - [ ] Create `src/components/projects/ManageMembersDialog.tsx`.
  - [ ] List current project members with avatar, name, role, and `Manager` / `Member` badge.
  - [ ] Add searchable dropdown of employees from `useEmployeeDirectory()` not already in the project.
  - [ ] Allow `admin` to add/remove any member and promote/demote `manager` ↔ `member`.
  - [ ] Allow project `manager` (non-admin) to add/remove regular `member` rows only (hide role-change control for `manager` rows).
- **Relevant Files:** `src/components/projects/ManageMembersDialog.tsx`, `src/hooks/useProjectMembers.ts`
- **Acceptance Criteria:**
  - Duplicate members cannot be added.
  - Non-admin Project Managers cannot demote or remove other Managers.

---

### M3-08 — Build `ProjectDetailPage` (Overview tab + Members tab) with role-aware controls
- **Labels:** `frontend`, `projects`, `rbac`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-05, M3-07
- **Summary:** Build the `/projects/:id` detail view with project header, progress bar, Overview tab, Members tab, and placeholder Tabs ready for Tasks (M06) and Milestones/Activity (M07).
- **Tasks:**
  - [ ] Create `src/pages/ProjectDetailPage.tsx`.
  - [ ] Determine `canManageProject = isAdmin || currentUserMemberRole === 'manager'`.
  - [ ] Header: cover banner, name, code, status/priority badges, Edit button (if `canManageProject`), Archive/Restore & Delete confirmation dialogs (if `isAdmin`).
  - [ ] **Overview tab:** description, start date, deadline, progress bar, manager highlight, quick member count.
  - [ ] **Members tab:** roster table/cards + "Manage Members" button (if `canManageProject`).
  - [ ] Handle unauthorized / missing project cleanly (friendly "Project not found or access denied" state with link back to `/projects`).
- **Relevant Files:** `src/pages/ProjectDetailPage.tsx`, `src/components/projects/ProjectFormDialog.tsx`, `src/components/projects/ManageMembersDialog.tsx`
- **Acceptance Criteria:**
  - Admin sees Edit, Archive, Delete, and Manage Members.
  - Non-admin Project Manager sees Edit and Manage Members (members only), but not Archive/Delete.
  - Regular Member sees read-only Overview and Members tabs.
  - Non-member accessing `/projects/:id` directly sees the not-found/access-denied state.

---

### M3-09 — Wire `/projects` & `/projects/:id` routes, sidebar links & Dashboard active-project count
- **Labels:** `frontend`, `routing`, `projects`, `P0`
- **Priority:** P0 | **Complexity:** Low | **Depends On:** M3-06, M3-08
- **Summary:** Register project routes in the application router, expose them in both Admin and Employee sidebars, and show real active/assigned project counts on the dashboards.
- **Tasks:**
  - [ ] Add `/projects` and `/projects/:id` routes to `src/App.tsx` (accessible to both `admin` and `employee`, data scoped by RLS).
  - [ ] Add "Projects" link (`FolderKanban` icon) to both Admin and Employee navigation sections in `src/components/AppSidebar.tsx`.
  - [ ] Update `src/pages/DashboardPage.tsx` (Admin) to include an Active Projects KPI card.
  - [ ] Update `src/pages/employee/EmployeeDashboardPage.tsx` (if M02 is done) to list the employee's assigned projects instead of the placeholder card.
- **Relevant Files:** `src/App.tsx`, `src/components/AppSidebar.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/employee/EmployeeDashboardPage.tsx`
- **Acceptance Criteria:**
  - Both Admins and Employees can navigate to `/projects` and open authorized `/projects/:id` pages.
  - Dashboard KPI reflects live project counts.

---

### M3-10 — Regenerate Supabase types, add unit tests & verify M03 RLS acceptance criteria
- **Labels:** `testing`, `security`, `docs`, `P0`
- **Priority:** P0 | **Complexity:** Medium | **Depends On:** M3-01 – M3-09
- **Summary:** Sync generated database types, test project validation schemas, verify production build, and run through the M03 RLS permission matrix with Admin, Project Manager, Member, and Non-Member identities.
- **Tasks:**
  - [ ] Regenerate `src/integrations/supabase/types.ts` to include `projects`, `project_members`, new enums, and helper RPC signatures.
  - [ ] Add `src/lib/validation/project.test.ts` testing `projectFormSchema`.
  - [ ] Verify `npm run lint`, `npm run test`, and `npm run build` pass cleanly.
  - [ ] Verify M03 acceptance criteria with test accounts:
    - [ ] Admin creates project, assigns Employee A as Manager and Employee B as Member.
    - [ ] Employee C (non-member) sees 0 projects and cannot view `/projects/:id`.
    - [ ] Employee A can edit metadata and add/remove regular members, but cannot archive/delete the project or promote managers.
    - [ ] Employee B can view project details & members, but cannot edit project or manage members.
- **Relevant Files:** `src/integrations/supabase/types.ts`, `src/lib/validation/project.test.ts`
- **Acceptance Criteria:**
  - All unit tests, lint, and production build pass.
  - Every Milestone 03 acceptance criterion in `docs/milestones.md` is verified.
