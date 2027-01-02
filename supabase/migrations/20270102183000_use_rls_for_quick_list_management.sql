-- Prefer caller-scoped RLS writes for list management. Only token redemption
-- remains server-side, where the Edge Function validates the signed-in user.
drop function if exists public.one_create_shared_quick_list(text);
drop function if exists public.one_create_shared_quick_list_link(uuid);
drop function if exists public.one_join_shared_quick_list_by_token(text);
drop function if exists public.one_revoke_shared_quick_list_links(uuid);

grant insert on public.one_shared_quick_lists to authenticated;
grant insert on public.one_shared_quick_list_members to authenticated;
grant insert,update on public.one_shared_quick_list_links to authenticated;

drop policy if exists one_shared_quick_lists_owner_insert on public.one_shared_quick_lists;
create policy one_shared_quick_lists_owner_insert on public.one_shared_quick_lists
for insert to authenticated
with check (created_by=(select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');

drop policy if exists one_shared_quick_list_members_owner_insert on public.one_shared_quick_list_members;
create policy one_shared_quick_list_members_owner_insert on public.one_shared_quick_list_members
for insert to authenticated
with check (
 user_id=(select auth.uid()) and role='owner'
 and exists(select 1 from public.one_shared_quick_lists l where l.id=list_id and l.created_by=(select auth.uid()))
);

drop policy if exists one_shared_quick_list_links_owner_insert on public.one_shared_quick_list_links;
create policy one_shared_quick_list_links_owner_insert on public.one_shared_quick_list_links
for insert to authenticated
with check (
 created_by=(select auth.uid())
 and exists(select 1 from public.one_shared_quick_lists l where l.id=list_id and l.created_by=(select auth.uid()))
);
drop policy if exists one_shared_quick_list_links_owner_update on public.one_shared_quick_list_links;
create policy one_shared_quick_list_links_owner_update on public.one_shared_quick_list_links
for update to authenticated
using (exists(select 1 from public.one_shared_quick_lists l where l.id=list_id and l.created_by=(select auth.uid())))
with check (created_by=(select auth.uid()) and exists(select 1 from public.one_shared_quick_lists l where l.id=list_id and l.created_by=(select auth.uid())));

create or replace function public.one_guard_shared_quick_list_link()
returns trigger language plpgsql set search_path=''
as $$
begin
 if new.list_id is distinct from old.list_id or new.token_hash is distinct from old.token_hash
   or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
   raise exception 'A share link can only be revoked, not reassigned';
 end if;
 return new;
end;
$$;
drop trigger if exists one_shared_quick_list_link_guard on public.one_shared_quick_list_links;
create trigger one_shared_quick_list_link_guard before update on public.one_shared_quick_list_links
for each row execute function public.one_guard_shared_quick_list_link();