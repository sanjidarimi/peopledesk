-- ============================================================================
-- Milestone 08 / Issues M8-07 & M8-08 (v1.2 / P2):
--   Project Discussions Table/RLS & @mention Notification Trigger Upgrade
-- ============================================================================

-- 1. Project Discussions table (M8-07)
CREATE TABLE public.project_discussions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  body TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  parent_id UUID REFERENCES public.project_discussions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.project_discussions ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_project_discussions_project_created
  ON public.project_discussions(project_id, created_at DESC);

CREATE INDEX idx_project_discussions_parent
  ON public.project_discussions(parent_id);

CREATE TRIGGER update_project_discussions_updated_at
  BEFORE UPDATE ON public.project_discussions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. RLS policies on public.project_discussions (M8-07)
DROP POLICY IF EXISTS "Project members can view discussions" ON public.project_discussions;
DROP POLICY IF EXISTS "Project members can post discussions" ON public.project_discussions;
DROP POLICY IF EXISTS "Authors and managers can update discussions" ON public.project_discussions;
DROP POLICY IF EXISTS "Authors and managers can delete discussions" ON public.project_discussions;

CREATE POLICY "Project members can view discussions"
  ON public.project_discussions
  FOR SELECT
  TO authenticated
  USING (public.is_project_member(project_id));

CREATE POLICY "Project members can post discussions"
  ON public.project_discussions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_project_member(project_id)
    AND author_id = auth.uid()
  );

CREATE POLICY "Authors and managers can update discussions"
  ON public.project_discussions
  FOR UPDATE
  TO authenticated
  USING (
    author_id = auth.uid()
    OR public.is_project_manager(project_id)
  )
  WITH CHECK (
    author_id = auth.uid()
    OR public.is_project_manager(project_id)
  );

CREATE POLICY "Authors and managers can delete discussions"
  ON public.project_discussions
  FOR DELETE
  TO authenticated
  USING (
    author_id = auth.uid()
    OR public.is_project_manager(project_id)
  );

-- ============================================================================
-- Milestone 08 / Issue M8-08: Upgrade notify_on_task_comment() with @mentions
-- ============================================================================

CREATE OR REPLACE FUNCTION public.notify_on_task_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_snippet TEXT;
  v_mentioned_user_ids UUID[];
BEGIN
  SELECT t.title
  INTO v_task_title
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  v_snippet := LEFT(TRIM(NEW.body), 120);

  -- Resolve mentioned employee IDs to linked user IDs (excluding commenter)
  SELECT COALESCE(ARRAY_AGG(DISTINCT e.user_id), '{}'::uuid[])
  INTO v_mentioned_user_ids
  FROM public.employees e
  WHERE e.id = ANY(COALESCE(NEW.mentioned_employee_ids, '{}'::uuid[]))
    AND e.user_id IS NOT NULL
    AND e.user_id <> NEW.author_id;

  -- 1. Emit 'mention' notifications for mentioned users
  IF ARRAY_LENGTH(v_mentioned_user_ids, 1) > 0 THEN
    INSERT INTO public.notifications (
      recipient_user_id,
      type,
      title,
      body,
      entity_type,
      entity_id
    )
    SELECT
      uid,
      'mention',
      format('You were mentioned on "%s"', COALESCE(v_task_title, 'task')),
      v_snippet,
      'task',
      NEW.task_id
    FROM UNNEST(v_mentioned_user_ids) AS uid;
  END IF;

  -- 2. Emit 'task_comment' notifications for other assignees (deduplicated against mentions)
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
    AND e.user_id <> NEW.author_id
    AND NOT (e.user_id = ANY(v_mentioned_user_ids));

  RETURN NEW;
END;
$$;
