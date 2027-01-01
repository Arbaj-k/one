-- Keep shared-space deletion restricted to fully authenticated One accounts.
-- The owner check remains the authorization boundary; this also rejects
-- anonymous Supabase Auth sessions for consistency with the other workspace RPCs.
CREATE OR REPLACE FUNCTION public.one_delete_shared_space(p_space_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_created_by uuid;
BEGIN
  IF v_user_id IS NULL OR (SELECT auth.jwt()->>'is_anonymous') = 'true' THEN
    RAISE EXCEPTION 'You must be signed in to delete a shared space.';
  END IF;

  SELECT s.created_by INTO v_created_by
  FROM public.one_shared_spaces AS s
  WHERE s.id = p_space_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This shared space no longer exists.';
  END IF;

  IF v_created_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Only the person who created this shared space can delete it.';
  END IF;

  -- File objects are removed by the authenticated client through the Storage API.
  -- Keep this database function focused on deleting the workspace row.
  DELETE FROM public.one_shared_spaces
  WHERE id = p_space_id AND created_by = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shared space deletion was not completed.';
  END IF;
END;
$function$;
