-- ============================================================================
-- Milestone 07 / Issues M7-01, M7-02 & M7-03:
--   Milestones, Task Subtasks, Unified Activity Log & Scoped RLS Policies
-- ============================================================================
-- Includes:
--   - M7-01: milestone_status enum, project_milestones, task_subtasks,
--            tasks.milestone_id FK, indexes & updated_at triggers
--   - M7-02: Evolve public.activity_log with structured audit columns & indexes
--   - M7-03: Scoped RLS policies on project_milestones, task_subtasks & activity_log
-- (M7-04 audit triggers appended below.)
-- ============================================================================

-- 1. Milestone status enum (M7-01)
CREATE TYPE public.milestone_status AS ENUM (
  'pending',
  'in_progress',
  'completed',
  'overdue'
);

-- 2. Project milestones table (M7-01)
CREATE TABLE public.project_milestones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  status public.milestone_status NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMPTZ,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_milestones_project ON public.project_milestones(project_id);
CREATE INDEX idx_milestones_due_date ON public.project_milestones(due_date);

CREATE TRIGGER update_project_milestones_updated_at
  BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Link tasks optionally to a project milestone (M7-01)
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_milestone_id ON public.tasks(milestone_id);

-- 4. Task subtasks / checklist table (M7-01)
CREATE TABLE public.task_subtasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.task_subtasks ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_task_subtasks_task ON public.task_subtasks(task_id);

CREATE TRIGGER update_task_subtasks_updated_at
  BEFORE UPDATE ON public.task_subtasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- Milestone 07 / Issue M7-02: Evolve public.activity_log
-- ============================================================================

ALTER TABLE public.activity_log
  ADD COLUMN IF NOT EXISTS actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entity_type TEXT,
  ADD COLUMN IF NOT EXISTS entity_id UUID,
  ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_activity_log_project_created
  ON public.activity_log(project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_log_entity
  ON public.activity_log(entity_type, entity_id, created_at DESC);

-- ============================================================================
-- Milestone 07 / Issue M7-03: Scoped RLS Policies
-- ============================================================================

-- 5. RLS policies on public.project_milestones
DROP POLICY IF EXISTS "Project members can view milestones" ON public.project_milestones;
DROP POLICY IF EXISTS "Project managers can insert milestones" ON public.project_milestones;
DROP POLICY IF EXISTS "Project managers can update milestones" ON public.project_milestones;
DROP POLICY IF EXISTS "Project managers can delete milestones" ON public.project_milestones;

CREATE POLICY "Project members can view milestones"
  ON public.project_milestones
  FOR SELECT
  TO authenticated
  USING (public.is_project_member(project_id));

CREATE POLICY "Project managers can insert milestones"
  ON public.project_milestones
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_project_manager(project_id));

CREATE POLICY "Project managers can update milestones"
  ON public.project_milestones
  FOR UPDATE
  TO authenticated
  USING (public.is_project_manager(project_id))
  WITH CHECK (public.is_project_manager(project_id));

CREATE POLICY "Project managers can delete milestones"
  ON public.project_milestones
  FOR DELETE
  TO authenticated
  USING (public.is_project_manager(project_id));

-- 6. RLS policies on public.task_subtasks
DROP POLICY IF EXISTS "Authorized users can view subtasks" ON public.task_subtasks;
DROP POLICY IF EXISTS "Authorized users can insert subtasks" ON public.task_subtasks;
DROP POLICY IF EXISTS "Authorized users can update subtasks" ON public.task_subtasks;
DROP POLICY IF EXISTS "Authorized users can delete subtasks" ON public.task_subtasks;

CREATE POLICY "Authorized users can view subtasks"
  ON public.task_subtasks
  FOR SELECT
  TO authenticated
  USING (public.can_view_task(task_id));

CREATE POLICY "Authorized users can insert subtasks"
  ON public.task_subtasks
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR public.is_task_assignee(task_id)
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (t.project_id IS NULL AND t.created_by = auth.uid())
        )
    )
  );

CREATE POLICY "Authorized users can update subtasks"
  ON public.task_subtasks
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_task_assignee(task_id)
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (t.project_id IS NULL AND t.created_by = auth.uid())
        )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR public.is_task_assignee(task_id)
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (t.project_id IS NULL AND t.created_by = auth.uid())
        )
    )
  );

CREATE POLICY "Authorized users can delete subtasks"
  ON public.task_subtasks
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_task_assignee(task_id)
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (t.project_id IS NULL AND t.created_by = auth.uid())
        )
    )
  );

-- 7. Scoped RLS policies on public.activity_log
DROP POLICY IF EXISTS "Admins can view activity log" ON public.activity_log;
DROP POLICY IF EXISTS "Admins and project members can view scoped activity log" ON public.activity_log;
DROP POLICY IF EXISTS "Admins can insert activity log" ON public.activity_log;

CREATE POLICY "Admins and project members can view scoped activity log"
  ON public.activity_log
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (project_id IS NOT NULL AND public.is_project_member(project_id))
  );

CREATE POLICY "Admins can insert activity log"
  ON public.activity_log
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ============================================================================
-- Milestone 07 / Issue M7-04: Automated Activity Audit Triggers
-- ============================================================================

-- 8. Reusable SECURITY DEFINER logger helper
CREATE OR REPLACE FUNCTION public.log_activity(
  p_action TEXT,
  p_details TEXT DEFAULT NULL,
  p_entity_type TEXT DEFAULT NULL,
  p_entity_id UUID DEFAULT NULL,
  p_project_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.activity_log (
    action,
    details,
    actor_id,
    entity_type,
    entity_id,
    project_id,
    metadata
  )
  VALUES (
    p_action,
    p_details,
    auth.uid(),
    p_entity_type,
    p_entity_id,
    p_project_id,
    COALESCE(p_metadata, '{}'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_activity(TEXT, TEXT, TEXT, UUID, UUID, JSONB) FROM PUBLIC;

-- 9. Employee audit trigger (never logs salary values!)
CREATE OR REPLACE FUNCTION public.audit_employee_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(
      'Employee added',
      format('Added employee "%s" (%s)', NEW.full_name, NEW.role),
      'employee',
      NEW.id,
      NULL,
      jsonb_build_object('role', NEW.role, 'status', NEW.status)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    PERFORM public.log_activity(
      'Employee updated',
      format('Updated employee "%s"', NEW.full_name),
      'employee',
      NEW.id,
      NULL,
      jsonb_build_object('status', NEW.status, 'role', NEW.role)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_activity(
      'Employee removed',
      format('Removed employee "%s"', OLD.full_name),
      'employee',
      OLD.id,
      NULL,
      '{}'::jsonb
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_employees ON public.employees;
CREATE TRIGGER trg_audit_employees
  AFTER INSERT OR UPDATE OR DELETE ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_employee_changes();

-- 10. Project audit trigger
CREATE OR REPLACE FUNCTION public.audit_project_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(
      'Project created',
      format('Created project "%s"', NEW.name),
      'project',
      NEW.id,
      NEW.id,
      jsonb_build_object('status', NEW.status, 'priority', NEW.priority)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.is_archived IS DISTINCT FROM OLD.is_archived THEN
      PERFORM public.log_activity(
        CASE WHEN NEW.is_archived THEN 'Project archived' ELSE 'Project restored' END,
        format('%s project "%s"', CASE WHEN NEW.is_archived THEN 'Archived' ELSE 'Restored' END, NEW.name),
        'project',
        NEW.id,
        NEW.id,
        jsonb_build_object('is_archived', NEW.is_archived)
      );
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
      PERFORM public.log_activity(
        'Project status changed',
        format('Changed "%s" status from %s to %s', NEW.name, OLD.status, NEW.status),
        'project',
        NEW.id,
        NEW.id,
        jsonb_build_object('from', OLD.status, 'to', NEW.status)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_activity(
      'Project deleted',
      format('Deleted project "%s"', OLD.name),
      'project',
      OLD.id,
      NULL,
      '{}'::jsonb
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_projects ON public.projects;
CREATE TRIGGER trg_audit_projects
  AFTER INSERT OR UPDATE OR DELETE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_project_changes();

-- 11. Task audit trigger
CREATE OR REPLACE FUNCTION public.audit_task_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(
      'Task created',
      format('Created task "%s"', NEW.title),
      'task',
      NEW.id,
      NEW.project_id,
      jsonb_build_object('status', NEW.status, 'priority', NEW.priority)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      PERFORM public.log_activity(
        CASE
          WHEN NEW.status = 'completed'::public.task_status THEN 'Task completed'
          ELSE 'Task status changed'
        END,
        format('Moved "%s" from %s to %s', NEW.title, OLD.status, NEW.status),
        'task',
        NEW.id,
        NEW.project_id,
        jsonb_build_object('from', OLD.status, 'to', NEW.status)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_activity(
      'Task deleted',
      format('Deleted task "%s"', OLD.title),
      'task',
      OLD.id,
      OLD.project_id,
      '{}'::jsonb
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_tasks ON public.tasks;
CREATE TRIGGER trg_audit_tasks
  AFTER INSERT OR UPDATE OR DELETE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_task_changes();

-- 12. Task assignees audit trigger
CREATE OR REPLACE FUNCTION public.audit_task_assignee_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_project_id UUID;
  v_emp_name TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT t.title, t.project_id INTO v_task_title, v_project_id
    FROM public.tasks t WHERE t.id = NEW.task_id;
    SELECT e.full_name INTO v_emp_name
    FROM public.employees e WHERE e.id = NEW.employee_id;

    PERFORM public.log_activity(
      'Assignee added',
      format('Assigned %s to "%s"', COALESCE(v_emp_name, 'employee'), COALESCE(v_task_title, 'task')),
      'task',
      NEW.task_id,
      v_project_id,
      jsonb_build_object('employee_id', NEW.employee_id)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT t.title, t.project_id INTO v_task_title, v_project_id
    FROM public.tasks t WHERE t.id = OLD.task_id;
    SELECT e.full_name INTO v_emp_name
    FROM public.employees e WHERE e.id = OLD.employee_id;

    IF v_task_title IS NOT NULL THEN
      PERFORM public.log_activity(
        'Assignee removed',
        format('Unassigned %s from "%s"', COALESCE(v_emp_name, 'employee'), v_task_title),
        'task',
        OLD.task_id,
        v_project_id,
        jsonb_build_object('employee_id', OLD.employee_id)
      );
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_task_assignees ON public.task_assignees;
CREATE TRIGGER trg_audit_task_assignees
  AFTER INSERT OR DELETE ON public.task_assignees
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_task_assignee_changes();

-- 13. Milestone audit trigger
CREATE OR REPLACE FUNCTION public.audit_milestone_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(
      'Milestone created',
      format('Created milestone "%s"', NEW.title),
      'milestone',
      NEW.id,
      NEW.project_id,
      jsonb_build_object('status', NEW.status)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      PERFORM public.log_activity(
        CASE
          WHEN NEW.status = 'completed'::public.milestone_status THEN 'Milestone completed'
          ELSE 'Milestone status changed'
        END,
        format('Changed milestone "%s" from %s to %s', NEW.title, OLD.status, NEW.status),
        'milestone',
        NEW.id,
        NEW.project_id,
        jsonb_build_object('from', OLD.status, 'to', NEW.status)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_activity(
      'Milestone deleted',
      format('Deleted milestone "%s"', OLD.title),
      'milestone',
      OLD.id,
      OLD.project_id,
      '{}'::jsonb
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_milestones ON public.project_milestones;
CREATE TRIGGER trg_audit_milestones
  AFTER INSERT OR UPDATE OR DELETE ON public.project_milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_milestone_changes();
