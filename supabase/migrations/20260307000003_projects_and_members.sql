-- ============================================================================
-- Milestone 03 / Issue M3-01: Projects & Project Members Schema
-- ============================================================================
-- Includes M3-01 (enums, tables, indexes) and M3-02 (RLS helpers, guard trigger, policies).
-- ============================================================================

-- 1. Enums
CREATE TYPE public.project_status AS ENUM (
  'planning',
  'active',
  'on_hold',
  'completed',
  'cancelled'
);

CREATE TYPE public.priority_level AS ENUM (
  'low',
  'medium',
  'high',
  'urgent'
);

CREATE TYPE public.project_member_role AS ENUM (
  'manager',
  'member'
);

-- 2. Projects table
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  description TEXT,
  cover_image_url TEXT,
  status public.project_status NOT NULL DEFAULT 'planning',
  priority public.priority_level NOT NULL DEFAULT 'medium',
  start_date DATE,
  deadline DATE,
  progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT projects_deadline_after_start CHECK (
    deadline IS NULL OR start_date IS NULL OR deadline >= start_date
  )
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_projects_status ON public.projects(status);
CREATE INDEX idx_projects_priority ON public.projects(priority);
CREATE INDEX idx_projects_deadline ON public.projects(deadline);
CREATE INDEX idx_projects_archived ON public.projects(is_archived);

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Project Members table (contextual manager vs member assignment)
CREATE TABLE public.project_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  member_role public.project_member_role NOT NULL DEFAULT 'member',
  added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, employee_id)
);

ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_project_members_project ON public.project_members(project_id);
CREATE INDEX idx_project_members_employee ON public.project_members(employee_id);

-- ============================================================================
-- Milestone 03 / Issue M3-02: Project RLS Helper Functions & Scoped Policies
-- ============================================================================

-- 4. STABLE SECURITY DEFINER helpers
CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.project_members pm
      WHERE pm.project_id = p_project_id
        AND pm.employee_id = public.current_employee_id()
    );
$$;

CREATE OR REPLACE FUNCTION public.is_project_manager(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.project_members pm
      WHERE pm.project_id = p_project_id
        AND pm.employee_id = public.current_employee_id()
        AND pm.member_role = 'manager'::public.project_member_role
    );
$$;

REVOKE ALL ON FUNCTION public.is_project_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_project_manager(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_project_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_project_manager(UUID) TO authenticated;

-- 5. Guard trigger preventing non-admin managers from archiving or changing owner
CREATE OR REPLACE FUNCTION public.enforce_project_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin')
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.is_archived IS DISTINCT FROM OLD.is_archived
     OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Forbidden: only administrators can archive projects or change project ownership'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_projects_update_guard ON public.projects;

CREATE TRIGGER trg_projects_update_guard
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_project_update_guard();

-- 6. RLS policies on public.projects
DROP POLICY IF EXISTS "Project members can view projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins and managers can update projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;

CREATE POLICY "Project members can view projects"
  ON public.projects
  FOR SELECT
  TO authenticated
  USING (public.is_project_member(id));

CREATE POLICY "Admins can insert projects"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins and managers can update projects"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (public.is_project_manager(id))
  WITH CHECK (public.is_project_manager(id));

CREATE POLICY "Admins can delete projects"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 7. RLS policies on public.project_members
DROP POLICY IF EXISTS "Project members can view roster" ON public.project_members;
DROP POLICY IF EXISTS "Admins and managers can add members" ON public.project_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON public.project_members;
DROP POLICY IF EXISTS "Admins and managers can remove members" ON public.project_members;

CREATE POLICY "Project members can view roster"
  ON public.project_members
  FOR SELECT
  TO authenticated
  USING (public.is_project_member(project_id));

CREATE POLICY "Admins and managers can add members"
  ON public.project_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_project_manager(project_id)
      AND member_role = 'member'::public.project_member_role
    )
  );

CREATE POLICY "Admins can update member roles"
  ON public.project_members
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins and managers can remove members"
  ON public.project_members
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_project_manager(project_id)
      AND member_role = 'member'::public.project_member_role
    )
  );
