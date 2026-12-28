-- Allow an authenticated member who uploaded an object to clean up an orphaned
-- upload when its metadata insert fails. Admins can still delete any group's file.
-- Membership remains required for every delete, including orphan cleanup.
drop policy if exists one_shared_storage_delete on storage.objects;
create policy one_shared_storage_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'one-shared-files'
  and one_is_shared_space_member(((storage.foldername(name))[1])::uuid)
  and (
    owner = (select auth.uid())
    or exists (
      select 1
      from public.one_shared_files f
      where f.storage_path = objects.name
        and one_is_shared_space_admin(f.space_id)
    )
  )
);
