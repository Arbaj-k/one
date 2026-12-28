-- Keep shared workspace membership changes visible across active members.
-- Tighten shared-file deletion so members can only remove their own uploads,
-- while space owners/admins can remove any file in their space.
ALTER FUNCTION public.one_add_shared_space_owner() SET search_path = '';
ALTER FUNCTION public.one_is_shared_space_admin(uuid) SET search_path = '';
ALTER FUNCTION public.one_is_shared_space_member(uuid) SET search_path = '';
ALTER FUNCTION public.one_create_shared_space_invite(uuid) SET search_path = '';
ALTER FUNCTION public.one_join_shared_space(text) SET search_path = '';

DROP POLICY IF EXISTS one_shared_storage_delete ON storage.objects;
CREATE POLICY one_shared_storage_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'one-shared-files'
  AND EXISTS (
    SELECT 1
    FROM public.one_shared_files f
    WHERE f.storage_path = name
      AND (
        f.uploaded_by = (SELECT auth.uid())
        OR public.one_is_shared_space_admin(f.space_id)
      )
  )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'one_shared_spaces'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.one_shared_spaces;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'one_shared_space_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.one_shared_space_members;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'one_shared_tasks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.one_shared_tasks;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'one_shared_files'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.one_shared_files;
  END IF;
END
$$;
