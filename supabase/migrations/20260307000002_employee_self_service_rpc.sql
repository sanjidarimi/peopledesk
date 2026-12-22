-- ============================================================================
-- Milestone 02 / Issue M2-01: Safe Employee Self-Service Profile Update RPC
-- ============================================================================
-- Allows an authenticated employee to update ONLY allow-listed personal and
-- social fields on their own linked public.employees row, without granting
-- broad client UPDATE privileges on protected HR columns (salary, role,
-- employee_type, status, join_date, user_id, employee_code).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_phone TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_emergency_contact TEXT DEFAULT NULL,
  p_date_of_birth DATE DEFAULT NULL,
  p_profile_image_url TEXT DEFAULT NULL,
  p_github_link TEXT DEFAULT NULL,
  p_linkedin_link TEXT DEFAULT NULL,
  p_discord_username TEXT DEFAULT NULL,
  p_facebook_profile TEXT DEFAULT NULL
)
RETURNS public.employees
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_updated public.employees;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authentication required'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.employees
  SET
    phone = NULLIF(TRIM(p_phone), ''),
    address = NULLIF(TRIM(p_address), ''),
    emergency_contact = NULLIF(TRIM(p_emergency_contact), ''),
    date_of_birth = p_date_of_birth,
    profile_image_url = NULLIF(TRIM(p_profile_image_url), ''),
    github_link = NULLIF(TRIM(p_github_link), ''),
    linkedin_link = NULLIF(TRIM(p_linkedin_link), ''),
    discord_username = NULLIF(TRIM(p_discord_username), ''),
    facebook_profile = NULLIF(TRIM(p_facebook_profile), '')
  WHERE user_id = v_user_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No linked employee record found for the current user'
      USING ERRCODE = 'P0002';
  END IF;

  -- Sync avatar_url on public.profiles when profile_image_url is updated
  UPDATE public.profiles
  SET avatar_url = NULLIF(TRIM(p_profile_image_url), '')
  WHERE id = v_user_id;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.update_my_profile(
  TEXT,
  TEXT,
  TEXT,
  DATE,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.update_my_profile(
  TEXT,
  TEXT,
  TEXT,
  DATE,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT
) TO authenticated;
