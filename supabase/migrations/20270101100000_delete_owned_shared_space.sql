-- Allow a shared-space creator to permanently delete the group and its shared content.
CREATE OR REPLACE FUNCTION public.one_delete_shared_space(p_space_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_created_by uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to delete a shared space.';
  END IF;

  SELECT s.created_by
    INTO v_created_by
    FROM public.one_shared_spaces AS s
   WHERE s.id = p_space_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This shared space no longer exists.';
  END IF;

  IF v_created_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Only the person who created this shared space can delete it.';
  END IF;

  -- Remove stored objects before cascading the file metadata rows.
  DELETE FROM storage.objects
   WHERE bucket_id = 'one-shared-files'
     AND (name = p_space_id::text OR name LIKE p_space_id::text || '/%');

  DELETE FROM public.one_shared_spaces
   WHERE id = p_space_id
     AND created_by = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shared space deletion was not completed.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.one_delete_shared_space(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.one_delete_shared_space(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.one_delete_shared_space(uuid) TO authenticated;
