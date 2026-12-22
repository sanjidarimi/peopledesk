-- ============================================================================
-- Milestone 08 / Issues M8-01 & M8-02:
--   Task Comments, In-App Notifications, RLS Policies & Notification Triggers
-- ============================================================================

-- 1. Task Comments table (M8-01)
CREATE TABLE public.task_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  mentioned_employee_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_task_comments_task_created
  ON public.task_comments(task_id, created_at ASC);

CREATE TRIGGER update_task_comments_updated_at
  BEFORE UPDATE ON public.task_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Notifications table (M8-01)
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  entity_type TEXT,
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_notifications_recipient_unread
  ON public.notifications(recipient_user_id, is_read, created_at DESC);

-- 3. Guard trigger ensuring client updates to notifications can only change is_read/read_at
CREATE OR REPLACE FUNCTION public.enforce_notification_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.recipient_user_id IS DISTINCT FROM OLD.recipient_user_id
     OR NEW.type IS DISTINCT FROM OLD.type
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.body IS DISTINCT FROM OLD.body
     OR NEW.entity_type IS DISTINCT FROM OLD.entity_type
     OR NEW.entity_id IS DISTINCT FROM OLD.entity_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Forbidden: only read status fields can be updated on notifications'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_update_guard ON public.notifications;
CREATE TRIGGER trg_notifications_update_guard
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_notification_update_guard();

-- 4. RLS policies on public.task_comments (M8-01)
DROP POLICY IF EXISTS "Authorized users can view task comments" ON public.task_comments;
DROP POLICY IF EXISTS "Authorized users can post task comments" ON public.task_comments;
DROP POLICY IF EXISTS "Authors and admins can update task comments" ON public.task_comments;
DROP POLICY IF EXISTS "Authors and admins can delete task comments" ON public.task_comments;

CREATE POLICY "Authorized users can view task comments"
  ON public.task_comments
  FOR SELECT
  TO authenticated
  USING (public.can_view_task(task_id));

CREATE POLICY "Authorized users can post task comments"
  ON public.task_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_view_task(task_id)
    AND author_id = auth.uid()
  );

CREATE POLICY "Authors and admins can update task comments"
  ON public.task_comments
  FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_id = auth.uid() OR public.is_admin());

CREATE POLICY "Authors and admins can delete task comments"
  ON public.task_comments
  FOR DELETE
  TO authenticated
  USING (author_id = auth.uid() OR public.is_admin());

-- 5. RLS policies on public.notifications (M8-01)
-- No open client INSERT policy: notifications are created strictly by triggers/Edge Functions.
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can mark own notifications read" ON public.notifications;

CREATE POLICY "Users can view own notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (recipient_user_id = auth.uid());

CREATE POLICY "Users can mark own notifications read"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());

-- ============================================================================
-- Milestone 08 / Issue M8-02: Automated Notification Triggers
-- ============================================================================

-- 6. Notify employee when assigned to a task
CREATE OR REPLACE FUNCTION public.notify_on_task_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recipient_user_id UUID;
  v_task_title TEXT;
BEGIN
  SELECT e.user_id
  INTO v_recipient_user_id
  FROM public.employees e
  WHERE e.id = NEW.employee_id;

  -- Skip unlinked employees or self-assignments
  IF v_recipient_user_id IS NULL OR v_recipient_user_id = COALESCE(NEW.assigned_by, auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT t.title
  INTO v_task_title
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  INSERT INTO public.notifications (
    recipient_user_id,
    type,
    title,
    body,
    entity_type,
    entity_id
  )
  VALUES (
    v_recipient_user_id,
    'task_assigned',
    'New task assigned',
    format('You were assigned to "%s"', COALESCE(v_task_title, 'a task')),
    'task',
    NEW.task_id
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_task_assignment ON public.task_assignees;
CREATE TRIGGER trg_notify_task_assignment
  AFTER INSERT ON public.task_assignees
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_task_assignment();

-- 7. Notify employee when added to a project
CREATE OR REPLACE FUNCTION public.notify_on_project_member_added()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recipient_user_id UUID;
  v_project_name TEXT;
BEGIN
  SELECT e.user_id
  INTO v_recipient_user_id
  FROM public.employees e
  WHERE e.id = NEW.employee_id;

  IF v_recipient_user_id IS NULL OR v_recipient_user_id = COALESCE(NEW.added_by, auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT p.name
  INTO v_project_name
  FROM public.projects p
  WHERE p.id = NEW.project_id;

  INSERT INTO public.notifications (
    recipient_user_id,
    type,
    title,
    body,
    entity_type,
    entity_id
  )
  VALUES (
    v_recipient_user_id,
    'project_added',
    'Added to project',
    format('You were added to "%s" as %s', COALESCE(v_project_name, 'a project'), NEW.member_role),
    'project',
    NEW.project_id
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_project_member_added ON public.project_members;
CREATE TRIGGER trg_notify_project_member_added
  AFTER INSERT ON public.project_members
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_project_member_added();

-- 8. Notify other task assignees when a comment is posted
CREATE OR REPLACE FUNCTION public.notify_on_task_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_snippet TEXT;
BEGIN
  SELECT t.title
  INTO v_task_title
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  v_snippet := LEFT(TRIM(NEW.body), 120);

  INSERT INTO public.notifications (
    recipient_user_id,
    type,
    title,
    body,
    entity_type,
    entity_id
  )
  SELECT DISTINCT
    e.user_id,
    'task_comment',
    format('New comment on "%s"', COALESCE(v_task_title, 'task')),
    v_snippet,
    'task',
    NEW.task_id
  FROM public.task_assignees ta
  INNER JOIN public.employees e ON e.id = ta.employee_id
  WHERE ta.task_id = NEW.task_id
    AND e.user_id IS NOT NULL
    AND e.user_id <> NEW.author_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_task_comment ON public.task_comments;
CREATE TRIGGER trg_notify_task_comment
  AFTER INSERT ON public.task_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_task_comment();
