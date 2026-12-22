-- ============================================================================
-- Milestone 04 / Issue M4-01: Departments, Designations & Leave Requests Schema
-- ============================================================================
-- Includes M4-01 (enums, tables, FKs, view update, constraints, indexes,
-- updated_at triggers) and M4-02 (scoped RLS policies and updated
-- enforce_employee_update_guard() trigger function).
-- ============================================================================

-- 1. Enums
CREATE TYPE public.leave_type AS ENUM (
  'annual',
  'sick',
  'casual',
  'unpaid',
  'other'
);

CREATE TYPE public.leave_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'cancelled'
);

-- 2. Departments table
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  head_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS; scoped RBAC policies defined below.
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Designations table
CREATE TABLE public.designations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (title, department_id)
);

-- Enable RLS; scoped RBAC policies defined below.
ALTER TABLE public.designations ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_designations_updated_at
  BEFORE UPDATE ON public.designations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Link employees to departments and designations (preserving existing role text)
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS designation_id UUID REFERENCES public.designations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_employees_department_id
  ON public.employees(department_id);

-- 5. Update employee_directory view to include department_id and designation_id
-- New columns are appended to the end so CREATE OR REPLACE VIEW succeeds cleanly
-- on top of M01/M02/M03 migrations without dropping the view.
CREATE OR REPLACE VIEW public.employee_directory AS
SELECT
  e.id,
  e.full_name,
  e.role,
  e.email,
  e.profile_image_url,
  e.github_link,
  e.linkedin_link,
  e.discord_username,
  e.employee_type,
  e.status,
  e.department_id,
  e.designation_id
FROM public.employees e;

REVOKE ALL ON public.employee_directory FROM PUBLIC;
REVOKE ALL ON public.employee_directory FROM anon;
GRANT SELECT ON public.employee_directory TO authenticated;

-- 6. Leave requests table
CREATE TABLE public.leave_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type public.leave_type NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days NUMERIC(4,1) NOT NULL,
  reason TEXT,
  status public.leave_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT leave_requests_end_date_after_start CHECK (end_date >= start_date),
  CONSTRAINT leave_requests_total_days_positive CHECK (total_days > 0)
);

-- Enable RLS; scoped RBAC policies defined below.
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_leave_requests_employee
  ON public.leave_requests(employee_id);

CREATE INDEX idx_leave_requests_status
  ON public.leave_requests(status);

CREATE INDEX idx_leave_requests_dates
  ON public.leave_requests(start_date, end_date);

CREATE TRIGGER update_leave_requests_updated_at
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- Milestone 04 / Issue M4-02: RLS Policies & Employee Update Guard
-- ============================================================================

-- 7. RLS policies on public.departments
DROP POLICY IF EXISTS "Authenticated users can view departments" ON public.departments;
DROP POLICY IF EXISTS "Admins can insert departments" ON public.departments;
DROP POLICY IF EXISTS "Admins can update departments" ON public.departments;
DROP POLICY IF EXISTS "Admins can delete departments" ON public.departments;

CREATE POLICY "Authenticated users can view departments"
  ON public.departments
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert departments"
  ON public.departments
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update departments"
  ON public.departments
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete departments"
  ON public.departments
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. RLS policies on public.designations
DROP POLICY IF EXISTS "Authenticated users can view designations" ON public.designations;
DROP POLICY IF EXISTS "Admins can insert designations" ON public.designations;
DROP POLICY IF EXISTS "Admins can update designations" ON public.designations;
DROP POLICY IF EXISTS "Admins can delete designations" ON public.designations;

CREATE POLICY "Authenticated users can view designations"
  ON public.designations
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert designations"
  ON public.designations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update designations"
  ON public.designations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete designations"
  ON public.designations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 9. RLS policies on public.leave_requests
DROP POLICY IF EXISTS "Admins and owners can view leave requests" ON public.leave_requests;
DROP POLICY IF EXISTS "Admins and employees can create leave requests" ON public.leave_requests;
DROP POLICY IF EXISTS "Admins can update and employees can cancel pending leave requests" ON public.leave_requests;
DROP POLICY IF EXISTS "Admins can delete leave requests" ON public.leave_requests;

CREATE POLICY "Admins and owners can view leave requests"
  ON public.leave_requests
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR employee_id = public.current_employee_id()
  );

CREATE POLICY "Admins and employees can create leave requests"
  ON public.leave_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      employee_id = public.current_employee_id()
      AND status = 'pending'::public.leave_status
    )
  );

CREATE POLICY "Admins can update and employees can cancel pending leave requests"
  ON public.leave_requests
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      employee_id = public.current_employee_id()
      AND status = 'pending'::public.leave_status
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      employee_id = public.current_employee_id()
      AND status = 'cancelled'::public.leave_status
    )
  );

CREATE POLICY "Admins can delete leave requests"
  ON public.leave_requests
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 10. Update employee column guard trigger to also protect department_id & designation_id
CREATE OR REPLACE FUNCTION public.enforce_employee_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow admins, service_role Edge Functions, and privileged DB owners/migrations
  IF COALESCE(auth.role(), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin')
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.salary IS DISTINCT FROM OLD.salary
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.employee_type IS DISTINCT FROM OLD.employee_type
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.join_date IS DISTINCT FROM OLD.join_date
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.employee_code IS DISTINCT FROM OLD.employee_code
     OR NEW.department_id IS DISTINCT FROM OLD.department_id
     OR NEW.designation_id IS DISTINCT FROM OLD.designation_id THEN
    RAISE EXCEPTION 'Forbidden: only administrators can modify protected HR fields on employees'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;
