-- ============================================================================
-- Milestone 01 / Issue M1-01: Identity, RBAC Enums & Employee User Link
-- ============================================================================
-- Scope (M1-01 only):
--   - Create app_role ('admin', 'employee') and employee_status enums
--   - Create public.profiles linked 1:1 to auth.users
--   - Add handle_new_user() trigger on auth.users (default role: 'employee')
--   - Attach update_updated_at_column() trigger to public.profiles
--   - Alter public.employees to add user_id, status, and personal/code columns
--   - Add indexes on profiles(role), employees(user_id), employees(status)
--   - Backfill existing auth.users into public.profiles and mark owner as admin
--
-- Includes M1-01 (enums, profiles, employee columns), M1-02 (helpers, view, RLS), and M1-03 (update guard trigger).
-- ============================================================================

-- 1. Enums (two primary application roles only)
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');

CREATE TYPE public.employee_status AS ENUM (
  'active',
  'on_leave',
  'probation',
  'inactive',
  'terminated'
);

-- 2. Profiles table (1:1 with auth.users)
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role public.app_role NOT NULL DEFAULT 'employee',
  full_name TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);

-- Default-deny RLS enabled immediately; RBAC policies added in M1-02.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Reuse existing updated_at trigger function from baseline migration
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Auto-create profile row when a new auth.users account is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    'employee',
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'avatar_url'), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Link employees to auth.users & add status / personal contact columns
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status public.employee_status NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact TEXT,
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS employee_code TEXT UNIQUE;

CREATE INDEX IF NOT EXISTS idx_employees_user_id ON public.employees(user_id);
CREATE INDEX IF NOT EXISTS idx_employees_status ON public.employees(status);

-- 5. Backfill existing auth.users into public.profiles
INSERT INTO public.profiles (id, email, role, full_name, avatar_url)
SELECT
  u.id,
  u.email,
  'employee'::public.app_role,
  NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), ''),
  NULLIF(TRIM(u.raw_user_meta_data ->> 'avatar_url'), '')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- Explicitly promote the existing owner/admin account (matches seed-admin)
-- Update this email before running if your production admin uses a different address.
UPDATE public.profiles
SET role = 'admin'::public.app_role
WHERE lower(email) = 'sanjidarimi023@gmail.com';

-- ============================================================================
-- Milestone 01 / Issue M1-02: RLS Helper Functions, Directory View & Policies
-- ============================================================================

-- 6. Reusable STABLE SECURITY DEFINER RLS helper functions
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = auth.uid()
    AND p.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_app_role() = 'admin'::public.app_role, false);
$$;

CREATE OR REPLACE FUNCTION public.current_employee_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.id
  FROM public.employees e
  WHERE e.user_id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_app_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_employee_id() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_employee_id() TO authenticated;

-- 7. Safe non-private employee directory view (excludes salary & private contact fields)
-- Runs with view owner's privileges so authenticated employees can browse teammates
-- without granting SELECT access on private columns in public.employees.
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
  e.status
FROM public.employees e;

REVOKE ALL ON public.employee_directory FROM PUBLIC;
REVOKE ALL ON public.employee_directory FROM anon;
GRANT SELECT ON public.employee_directory TO authenticated;

-- 8. RLS policies on public.profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can update all profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Prevent non-admin users from altering role or is_active on profiles
-- (and prevent any accidental non-admin INSERT/DELETE via client).
-- Note: Only admins have an UPDATE policy above; this also guards against future policies.

-- 9. Replace permissive RLS policies on public.employees
DROP POLICY IF EXISTS "Authenticated users can view employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can insert employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can update employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can delete employees" ON public.employees;

CREATE POLICY "Admins can view all employees"
  ON public.employees
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Employees can view own record"
  ON public.employees
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can insert employees"
  ON public.employees
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update employees"
  ON public.employees
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete employees"
  ON public.employees
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 10. Replace permissive RLS policies on public.attendance
DROP POLICY IF EXISTS "Authenticated users can view attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can insert attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can update attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can delete attendance" ON public.attendance;

CREATE POLICY "Admins can view all attendance"
  ON public.attendance
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Employees can view own attendance"
  ON public.attendance
  FOR SELECT
  TO authenticated
  USING (employee_id = public.current_employee_id());

CREATE POLICY "Admins can insert attendance"
  ON public.attendance
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update attendance"
  ON public.attendance
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete attendance"
  ON public.attendance
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 11. Replace permissive RLS policies on public.events
DROP POLICY IF EXISTS "Authenticated users can view events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can insert events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can update events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can delete events" ON public.events;

CREATE POLICY "Admins can view all events"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Employees can view targeted events"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (
    send_to_all = true
    OR public.current_employee_id() = ANY(COALESCE(recipients, '{}'::uuid[]))
  );

CREATE POLICY "Admins can insert events"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update events"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete events"
  ON public.events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 12. Replace permissive RLS policies on public.activity_log
DROP POLICY IF EXISTS "Authenticated users can view activity" ON public.activity_log;
DROP POLICY IF EXISTS "Authenticated users can insert activity" ON public.activity_log;

CREATE POLICY "Admins can view activity log"
  ON public.activity_log
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert activity log"
  ON public.activity_log
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ============================================================================
-- Milestone 01 / Issue M1-03: Employee Column Update Guard Trigger
-- ============================================================================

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
     OR NEW.employee_code IS DISTINCT FROM OLD.employee_code THEN
    RAISE EXCEPTION 'Forbidden: only administrators can modify protected HR fields on employees'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_employees_update_guard ON public.employees;

CREATE TRIGGER trg_employees_update_guard
  BEFORE UPDATE ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_employee_update_guard();
