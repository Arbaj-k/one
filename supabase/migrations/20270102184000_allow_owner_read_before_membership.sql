-- Owners must be able to read their newly inserted list before their
-- membership row is inserted; this also keeps INSERT ... RETURNING safe.
drop policy if exists one_shared_quick_lists_member_read on public.one_shared_quick_lists;
create policy one_shared_quick_lists_member_read
on public.one_shared_quick_lists
for select to authenticated
using (
 created_by=(select auth.uid())
 or exists(
   select 1 from public.one_shared_quick_list_members m
   where m.list_id=id and m.user_id=(select auth.uid())
 )
);