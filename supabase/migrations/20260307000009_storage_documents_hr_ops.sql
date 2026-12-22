-- ============================================================================
-- Milestone 09 / Issues M9-01 & M9-02:
--   Supabase Storage Buckets, Path-Based RLS & HR Operations Metadata Tables
-- ============================================================================

-- 1. Metadata tables created before storage.objects policies that reference them (M9-02)

CREATE TABLE public.employee_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'other' CHECK (
    doc_type IN ('contract', 'id_proof', 'appointment', 'confirmation', 'other')
  ),
  storage_path TEXT NOT NULL,
  file_size INT,
  mime_type TEXT,
  is_visible_to_employee BOOLEAN NOT NULL DEFAULT false,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.employee_documents ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_employee_documents_employee ON public.employee_documents(employee_id);

CREATE TABLE public.project_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size INT,
  mime_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.project_attachments ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_project_attachments_project ON public.project_attachments(project_id);

CREATE TABLE public.task_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size INT,
  mime_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_task_attachments_task ON public.task_attachments(task_id);

CREATE TABLE public.leave_balances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year INT NOT NULL,
  leave_type public.leave_type NOT NULL,
  allocated_days NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (allocated_days >= 0),
  used_days NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (used_days >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, year, leave_type)
);

ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_leave_balances_employee_year ON public.leave_balances(employee_id, year);

CREATE TRIGGER update_leave_balances_updated_at
  BEFORE UPDATE ON public.leave_balances
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.holidays (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  holiday_date DATE NOT NULL UNIQUE,
  description TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.work_schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  working_days SMALLINT[] NOT NULL DEFAULT '{0,1,2,3,4}',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.work_schedules ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_work_schedules_updated_at
  BEFORE UPDATE ON public.work_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS work_schedule_id UUID REFERENCES public.work_schedules(id) ON DELETE SET NULL;

-- 2. Scoped RLS policies on the 6 new tables (M9-02)

-- employee_documents
CREATE POLICY "Admins full access to employee documents"
  ON public.employee_documents
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Employees can view shared own documents"
  ON public.employee_documents
  FOR SELECT
  TO authenticated
  USING (
    employee_id = public.current_employee_id()
    AND is_visible_to_employee = true
  );

-- project_attachments
CREATE POLICY "Project members can view project attachments"
  ON public.project_attachments
  FOR SELECT
  TO authenticated
  USING (public.is_project_member(project_id));

CREATE POLICY "Project members can upload project attachments"
  ON public.project_attachments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_project_member(project_id)
    AND uploaded_by = auth.uid()
  );

CREATE POLICY "Managers and uploaders can delete project attachments"
  ON public.project_attachments
  FOR DELETE
  TO authenticated
  USING (
    public.is_project_manager(project_id)
    OR uploaded_by = auth.uid()
  );

-- task_attachments
CREATE POLICY "Authorized users can view task attachments"
  ON public.task_attachments
  FOR SELECT
  TO authenticated
  USING (public.can_view_task(task_id));

CREATE POLICY "Authorized users can upload task attachments"
  ON public.task_attachments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_view_task(task_id)
    AND uploaded_by = auth.uid()
  );

CREATE POLICY "Admins, managers and uploaders can delete task attachments"
  ON public.task_attachments
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND t.project_id IS NOT NULL
        AND public.is_project_manager(t.project_id)
    )
  );

-- leave_balances
CREATE POLICY "Admins full access to leave balances"
  ON public.leave_balances
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Employees can view own leave balances"
  ON public.leave_balances
  FOR SELECT
  TO authenticated
  USING (employee_id = public.current_employee_id());

-- holidays
CREATE POLICY "Authenticated users can view holidays"
  ON public.holidays
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage holidays"
  ON public.holidays
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- work_schedules
CREATE POLICY "Authenticated users can view work schedules"
  ON public.work_schedules
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage work schedules"
  ON public.work_schedules
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Provision Supabase Storage buckets (M9-01)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('avatars', 'avatars', true, 2097152),
  ('employee-documents', 'employee-documents', false, 10485760),
  ('project-attachments', 'project-attachments', false, 10485760),
  ('task-attachments', 'task-attachments', false, 10485760)
ON CONFLICT (id) DO NOTHING;

-- 4. Path-based RLS policies on storage.objects (M9-01)

-- avatars: public read; users manage own folder {auth.uid()}/; admins manage all
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;

CREATE POLICY "Public read avatars"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

CREATE POLICY "Users update own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

CREATE POLICY "Users delete own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- employee-documents: admin full; employee read only shared rows under {employee_id}/
DROP POLICY IF EXISTS "Admins manage employee documents storage" ON storage.objects;
DROP POLICY IF EXISTS "Employees read shared documents storage" ON storage.objects;

CREATE POLICY "Admins manage employee documents storage"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'employee-documents' AND public.is_admin())
  WITH CHECK (bucket_id = 'employee-documents' AND public.is_admin());

CREATE POLICY "Employees read shared documents storage"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'employee-documents'
    AND (storage.foldername(name))[1] = public.current_employee_id()::text
    AND EXISTS (
      SELECT 1
      FROM public.employee_documents ed
      WHERE ed.storage_path = name
        AND ed.employee_id = public.current_employee_id()
        AND ed.is_visible_to_employee = true
    )
  );

-- project-attachments: members read/insert; managers or uploader delete
DROP POLICY IF EXISTS "Members read project attachments storage" ON storage.objects;
DROP POLICY IF EXISTS "Members upload project attachments storage" ON storage.objects;
DROP POLICY IF EXISTS "Managers or uploaders delete project attachments storage" ON storage.objects;

CREATE POLICY "Members read project attachments storage"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'project-attachments'
    AND public.is_project_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Members upload project attachments storage"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-attachments'
    AND public.is_project_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Managers or uploaders delete project attachments storage"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-attachments'
    AND (
      public.is_project_manager(((storage.foldername(name))[1])::uuid)
      OR owner = auth.uid()
    )
  );

-- task-attachments: can_view_task read/insert; admin, PM, or uploader delete
DROP POLICY IF EXISTS "Viewers read task attachments storage" ON storage.objects;
DROP POLICY IF EXISTS "Viewers upload task attachments storage" ON storage.objects;
DROP POLICY IF EXISTS "Authorized delete task attachments storage" ON storage.objects;

CREATE POLICY "Viewers read task attachments storage"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'task-attachments'
    AND public.can_view_task(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Viewers upload task attachments storage"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'task-attachments'
    AND public.can_view_task(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Authorized delete task attachments storage"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'task-attachments'
    AND (
      public.is_admin()
      OR owner = auth.uid()
      OR EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = ((storage.foldername(name))[1])::uuid
          AND t.project_id IS NOT NULL
          AND public.is_project_manager(t.project_id)
      )
    )
  );

-- ============================================================================
-- Milestone 09 / Issue M9-06: Atomic Leave Balance Deduction Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sync_leave_balance_on_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_year INT;
BEGIN
  v_year := EXTRACT(YEAR FROM NEW.start_date)::INT;

  -- Increment used_days when transitioning TO 'approved'
  IF NEW.status = 'approved'::public.leave_status
     AND OLD.status IS DISTINCT FROM 'approved'::public.leave_status THEN
    INSERT INTO public.leave_balances (
      employee_id,
      year,
      leave_type,
      allocated_days,
      used_days
    )
    VALUES (
      NEW.employee_id,
      v_year,
      NEW.leave_type,
      0,
      NEW.total_days
    )
    ON CONFLICT (employee_id, year, leave_type)
    DO UPDATE SET
      used_days = public.leave_balances.used_days + EXCLUDED.used_days,
      updated_at = now();

  -- Restore used_days when reverting FROM 'approved'
  ELSIF OLD.status = 'approved'::public.leave_status
     AND NEW.status IS DISTINCT FROM 'approved'::public.leave_status THEN
    UPDATE public.leave_balances
    SET
      used_days = GREATEST(0, used_days - OLD.total_days),
      updated_at = now()
    WHERE employee_id = OLD.employee_id
      AND year = EXTRACT(YEAR FROM OLD.start_date)::INT
      AND leave_type = OLD.leave_type;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_leave_requests_sync_balance ON public.leave_requests;
CREATE TRIGGER trg_leave_requests_sync_balance
  AFTER UPDATE OF status ON public.leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_leave_balance_on_status_change();
