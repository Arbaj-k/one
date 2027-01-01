-- A workspace admin must not be able to bypass the owner-only delete RPC.
drop policy if exists one_shared_spaces_delete on public.one_shared_spaces;
create policy one_shared_spaces_delete
on public.one_shared_spaces
for delete
to authenticated
using (public.one_is_shared_space_owner(id));
