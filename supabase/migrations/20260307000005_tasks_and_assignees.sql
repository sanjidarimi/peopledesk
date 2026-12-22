-- ============================================================================
-- Milestone 05 / Issues M5-01 – M5-04: Tasks Schema, RLS, Triggers & RPC
-- ============================================================================
-- Includes M5-01 (task_status enum, tables, constraints, indexes, updated_at
-- trigger), M5-02 (is_task_assignee / can_view_task helpers & RLS policies),
-- M5-03 (project progress recalculation, assignee membership check & task
-- update guard triggers), and M5-04 (move_task_kanban RPC).
-- ============================================================================

-- 1. Enum (priority_level is reused from M3-01 migration)
CREATE TYPE public.task_status AS ENUM (
  'todo',
  'in_progress',
  'in_review',
  'completed'
);

-- 2. Tasks table
CREATE TABLE public.tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status public.task_status NOT NULL DEFAULT 'todo',
  priority public.priority_level NOT NULL DEFAULT 'medium',
  position DOUBLE PRECISION NOT NULL DEFAULT 0,
  progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  start_date DATE,
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tasks_due_date_after_start CHECK (
    due_date IS NULL OR start_date IS NULL OR due_date >= start_date
  )
);

-- Enable RLS; scoped RBAC policies defined below.
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_tasks_project_status ON public.tasks(project_id, status, position);
CREATE INDEX idx_tasks_due_date ON public.tasks(due_date);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_tasks_priority ON public.tasks(priority);

CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Task Assignees table (multi-employee assignment per task)
CREATE TABLE public.task_assignees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (task_id, employee_id)
);

-- Enable RLS; scoped RBAC policies defined below.
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_task_assignees_employee ON public.task_assignees(employee_id);
CREATE INDEX idx_task_assignees_task ON public.task_assignees(task_id);

-- ============================================================================
-- Milestone 05 / Issue M5-02: Task RLS Helper Functions & Scoped Policies
-- ============================================================================

-- 4. STABLE SECURITY DEFINER helpers
CREATE OR REPLACE FUNCTION public.is_task_assignee(p_task_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.task_assignees ta
    WHERE ta.task_id = p_task_id
      AND ta.employee_id = public.current_employee_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_task(p_task_id UUID)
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
      FROM public.tasks t
      WHERE t.id = p_task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_member(t.project_id))
          OR (
            t.project_id IS NULL
            AND (
              t.created_by = auth.uid()
              OR public.is_task_assignee(p_task_id)
            )
          )
        )
    );
$$;

REVOKE ALL ON FUNCTION public.is_task_assignee(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_task(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_task_assignee(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_task(UUID) TO authenticated;

-- 5. RLS policies on public.tasks
DROP POLICY IF EXISTS "Authorized users can view tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authorized users can create tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authorized users can update tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authorized users can delete tasks" ON public.tasks;

CREATE POLICY "Authorized users can view tasks"
  ON public.tasks
  FOR SELECT
  TO authenticated
  USING (public.can_view_task(id));

CREATE POLICY "Authorized users can create tasks"
  ON public.tasks
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (project_id IS NOT NULL AND public.is_project_manager(project_id))
    OR (project_id IS NULL AND created_by = auth.uid())
  );

CREATE POLICY "Authorized users can update tasks"
  ON public.tasks
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (project_id IS NOT NULL AND public.is_project_manager(project_id))
    OR public.is_task_assignee(id)
    OR (project_id IS NULL AND created_by = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR (project_id IS NOT NULL AND public.is_project_manager(project_id))
    OR public.is_task_assignee(id)
    OR (project_id IS NULL AND created_by = auth.uid())
  );

CREATE POLICY "Authorized users can delete tasks"
  ON public.tasks
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR (project_id IS NOT NULL AND public.is_project_manager(project_id))
    OR (project_id IS NULL AND created_by = auth.uid())
  );

-- 6. RLS policies on public.task_assignees
DROP POLICY IF EXISTS "Authorized users can view task assignees" ON public.task_assignees;
DROP POLICY IF EXISTS "Authorized users can add task assignees" ON public.task_assignees;
DROP POLICY IF EXISTS "Authorized users can remove task assignees" ON public.task_assignees;

CREATE POLICY "Authorized users can view task assignees"
  ON public.task_assignees
  FOR SELECT
  TO authenticated
  USING (public.can_view_task(task_id));

CREATE POLICY "Authorized users can add task assignees"
  ON public.task_assignees
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (
            t.project_id IS NULL
            AND t.created_by = auth.uid()
            AND employee_id = public.current_employee_id()
          )
        )
    )
  );

CREATE POLICY "Authorized users can remove task assignees"
  ON public.task_assignees
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.tasks t
      WHERE t.id = task_id
        AND (
          (t.project_id IS NOT NULL AND public.is_project_manager(t.project_id))
          OR (
            t.project_id IS NULL
            AND t.created_by = auth.uid()
            AND employee_id = public.current_employee_id()
          )
        )
    )
  );

-- ============================================================================
-- Milestone 05 / Issue M5-03: Integrity & Automation Triggers
-- ============================================================================

-- 7. Recalculate public.projects.progress when project tasks change
CREATE OR REPLACE FUNCTION public.recalculate_project_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total INT;
  v_completed INT;
  v_progress SMALLINT;
  v_new_project_id UUID;
  v_old_project_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old_project_id := OLD.project_id;
  ELSIF TG_OP = 'INSERT' THEN
    v_new_project_id := NEW.project_id;
  ELSE
    v_old_project_id := OLD.project_id;
    v_new_project_id := NEW.project_id;
  END IF;

  IF v_old_project_id IS NOT NULL AND v_old_project_id IS DISTINCT FROM v_new_project_id THEN
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE status = 'completed'::public.task_status)
    INTO v_total, v_completed
    FROM public.tasks
    WHERE project_id = v_old_project_id;

    v_progress := CASE
      WHEN v_total = 0 THEN 0
      ELSE ROUND(v_completed::numeric / v_total * 100)::smallint
    END;

    UPDATE public.projects
    SET progress = v_progress
    WHERE id = v_old_project_id;
  END IF;

  IF v_new_project_id IS NOT NULL THEN
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE status = 'completed'::public.task_status)
    INTO v_total, v_completed
    FROM public.tasks
    WHERE project_id = v_new_project_id;

    v_progress := CASE
      WHEN v_total = 0 THEN 0
      ELSE ROUND(v_completed::numeric / v_total * 100)::smallint
    END;

    UPDATE public.projects
    SET progress = v_progress
    WHERE id = v_new_project_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_recalc_project_progress ON public.tasks;

CREATE TRIGGER trg_tasks_recalc_project_progress
  AFTER INSERT OR UPDATE OF status, project_id OR DELETE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_project_progress();

-- 8. Ensure project task assignees belong to the task's project_members
CREATE OR REPLACE FUNCTION public.enforce_task_assignee_membership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
BEGIN
  SELECT t.project_id
  INTO v_project_id
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  IF v_project_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.project_members pm
    WHERE pm.project_id = v_project_id
      AND pm.employee_id = NEW.employee_id
  ) THEN
    RAISE EXCEPTION 'Forbidden: assigned employee must be a member of the task''s project'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_task_assignees_membership ON public.task_assignees;

CREATE TRIGGER trg_task_assignees_membership
  BEFORE INSERT ON public.task_assignees
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_task_assignee_membership();

-- 9. Guard task field updates for assignees & manage completed_at timestamps
CREATE OR REPLACE FUNCTION public.enforce_task_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Auto-manage completed_at on status transitions
  IF NEW.status = 'completed'::public.task_status
     AND OLD.status IS DISTINCT FROM 'completed'::public.task_status THEN
    NEW.completed_at := COALESCE(NEW.completed_at, now());
  ELSIF NEW.status IS DISTINCT FROM 'completed'::public.task_status
     AND OLD.status = 'completed'::public.task_status THEN
    NEW.completed_at := NULL;
  END IF;

  -- Allow full edits for admins, service_role, DB owners, PMs of the task's project,
  -- and creators of standalone tasks.
  IF COALESCE(auth.role(), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin')
     OR public.is_admin()
     OR (OLD.project_id IS NOT NULL AND public.is_project_manager(OLD.project_id))
     OR (OLD.project_id IS NULL AND OLD.created_by = auth.uid()) THEN
    RETURN NEW;
  END IF;

  -- Assignees may update only status, position, progress, and completed_at.
  IF NEW.title IS DISTINCT FROM OLD.title
     OR NEW.description IS DISTINCT FROM OLD.description
     OR NEW.priority IS DISTINCT FROM OLD.priority
     OR NEW.start_date IS DISTINCT FROM OLD.start_date
     OR NEW.due_date IS DISTINCT FROM OLD.due_date
     OR NEW.project_id IS DISTINCT FROM OLD.project_id
     OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Forbidden: assignees can only update task status, position, and progress'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_update_guard ON public.tasks;

CREATE TRIGGER trg_tasks_update_guard
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_task_update_guard();

-- ============================================================================
-- Milestone 05 / Issue M5-04: Atomic move_task_kanban RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.move_task_kanban(
  p_task_id UUID,
  p_status public.task_status,
  p_position DOUBLE PRECISION
)
RETURNS public.tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task public.tasks;
  v_updated public.tasks;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authentication required'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_task
  FROM public.tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    public.is_admin()
    OR (v_task.project_id IS NOT NULL AND public.is_project_manager(v_task.project_id))
    OR public.is_task_assignee(p_task_id)
    OR (v_task.project_id IS NULL AND v_task.created_by = auth.uid())
  ) THEN
    RAISE EXCEPTION 'Forbidden: you do not have permission to move this task'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.tasks
  SET
    status = p_status,
    position = p_position,
    completed_at = CASE
      WHEN p_status = 'completed'::public.task_status THEN COALESCE(v_task.completed_at, now())
      ELSE NULL
    END,
    progress = CASE
      WHEN p_status = 'completed'::public.task_status THEN 100
      WHEN v_task.status = 'completed'::public.task_status AND v_task.progress = 100 THEN 0
      ELSE v_task.progress
    END
  WHERE id = p_task_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.move_task_kanban(UUID, public.task_status, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.move_task_kanban(UUID, public.task_status, DOUBLE PRECISION) TO authenticated;
