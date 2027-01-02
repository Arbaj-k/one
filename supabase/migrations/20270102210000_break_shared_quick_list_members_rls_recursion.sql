-- Break the RLS cycle between shared list and member policies.
-- The helper checks ownership as the table owner, without invoking the
-- one_shared_quick_lists SELECT policy which itself checks membership.
create or replace function public.one_is_shared_quick_list_owner(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1
    from public.one_shared_quick_lists l
    where l.id = p_list_id
      and l.created_by = (select auth.uid())
  );
$$;

revoke all on function public.one_is_shared_quick_list_owner(uuid) from public;
revoke all on function public.one_is_shared_quick_list_owner(uuid) from anon;
grant execute on function public.one_is_shared_quick_list_owner(uuid) to authenticated;

drop policy if exists one_shared_quick_list_members_owner_insert on public.one_shared_quick_list_members;
create policy one_shared_quick_list_members_owner_insert
on public.one_shared_quick_list_members
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and public.one_is_shared_quick_list_owner(list_id)
);
