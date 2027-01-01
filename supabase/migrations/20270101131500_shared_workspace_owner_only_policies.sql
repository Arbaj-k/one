-- Restrict workspace metadata and member management to the actual creator.
create or replace function public.one_is_shared_space_owner(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (
      select 1 from public.one_shared_spaces s
      where s.id=p_space_id and s.created_by=(select auth.uid())
    );
$$;

drop policy if exists one_shared_spaces_update on public.one_shared_spaces;
create policy one_shared_spaces_update
on public.one_shared_spaces
for update
to authenticated
using (public.one_is_shared_space_owner(id))
with check (public.one_is_shared_space_owner(id));

drop policy if exists one_shared_members_update on public.one_shared_space_members;
create policy one_shared_members_update
on public.one_shared_space_members
for update
to authenticated
using (public.one_is_shared_space_owner(space_id) and role <> 'owner')
with check (public.one_is_shared_space_owner(space_id) and role <> 'owner');

drop policy if exists one_shared_members_delete on public.one_shared_space_members;
create policy one_shared_members_delete
on public.one_shared_space_members
for delete
to authenticated
using (public.one_is_shared_space_owner(space_id) and role <> 'owner');

revoke all on function public.one_is_shared_space_owner(uuid) from public;
grant execute on function public.one_is_shared_space_owner(uuid) to authenticated;
