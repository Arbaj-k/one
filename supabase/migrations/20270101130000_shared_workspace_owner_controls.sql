-- Owner-controlled shared workspace profile, settings and membership.
alter table public.one_shared_spaces
  add column if not exists description text not null default '',
  add column if not exists allow_admin_invites boolean not null default true;

alter table public.one_shared_spaces
  drop constraint if exists one_shared_spaces_description_length;
alter table public.one_shared_spaces
  add constraint one_shared_spaces_description_length check (char_length(description) <= 240);

create or replace function public.one_update_shared_space(
  p_space_id uuid,
  p_name text,
  p_description text,
  p_allow_admin_invites boolean
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_description text := btrim(coalesce(p_description, ''));
begin
  if v_user_id is null or (select auth.jwt()->>'is_anonymous') = 'true' then
    raise exception 'Sign in with your One account to manage this workspace';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'Workspace name must be between 1 and 80 characters';
  end if;
  if char_length(v_description) > 240 then
    raise exception 'Workspace description must be 240 characters or fewer';
  end if;
  update public.one_shared_spaces
  set name = v_name,
      description = v_description,
      allow_admin_invites = coalesce(p_allow_admin_invites, true)
  where id = p_space_id and created_by = v_user_id;
  if not found then
    raise exception 'Only the workspace owner can change workspace settings';
  end if;
end;
$$;

create or replace function public.one_update_shared_space_member_role(
  p_space_id uuid,
  p_member_id uuid,
  p_role text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or (select auth.jwt()->>'is_anonymous') = 'true' then
    raise exception 'Sign in with your One account to manage members';
  end if;
  if p_role not in ('admin', 'member') then
    raise exception 'Choose a valid member role';
  end if;
  if not exists (
    select 1 from public.one_shared_spaces
    where id = p_space_id and created_by = v_user_id
  ) then
    raise exception 'Only the workspace owner can manage member roles';
  end if;
  update public.one_shared_space_members
  set role = p_role
  where space_id = p_space_id
    and user_id = p_member_id
    and role <> 'owner';
  if not found then
    raise exception 'Member not found or owner role cannot be changed';
  end if;
end;
$$;

create or replace function public.one_remove_shared_space_member(
  p_space_id uuid,
  p_member_id uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or (select auth.jwt()->>'is_anonymous') = 'true' then
    raise exception 'Sign in with your One account to manage members';
  end if;
  if not exists (
    select 1 from public.one_shared_spaces
    where id = p_space_id and created_by = v_user_id
  ) then
    raise exception 'Only the workspace owner can remove members';
  end if;
  delete from public.one_shared_space_members
  where space_id = p_space_id
    and user_id = p_member_id
    and role <> 'owner';
  if not found then
    raise exception 'Member not found. The workspace owner cannot be removed';
  end if;
  delete from public.one_shared_space_invites
  where space_id = p_space_id and accepted_by = p_member_id;
end;
$$;

create or replace function public.one_create_shared_space_invite(p_space_id uuid)
returns text
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_code text;
  v_user_id uuid;
  v_try integer := 0;
  v_is_owner boolean;
  v_admin_invites boolean;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null or (select auth.jwt()->>'is_anonymous')='true' then
    raise exception 'Sign in with your One account to create an invite';
  end if;
  select s.created_by = v_user_id, s.allow_admin_invites
    into v_is_owner, v_admin_invites
  from public.one_shared_spaces s
  join public.one_shared_space_members m on m.space_id=s.id and m.user_id=v_user_id
  where s.id=p_space_id and m.role in ('owner','admin');
  if not found or (not v_is_owner and not coalesce(v_admin_invites,false)) then
    raise exception 'Only the owner or an allowed admin can invite members';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(78120411);
  loop
    v_code := lpad(floor(random()*10000)::integer::text,4,'0');
    exit when not exists (
      select 1 from public.one_shared_space_invites
      where code_hash=md5(v_code) and accepted_at is null and expires_at>now()
    );
    v_try := v_try+1;
    if v_try>100 then raise exception 'Could not create an invite right now. Please try again.'; end if;
  end loop;
  insert into public.one_shared_space_invites(space_id,code_hash,created_by,expires_at)
  values(p_space_id,md5(v_code),v_user_id,now()+interval '24 hours');
  return v_code;
end;
$$;

revoke all on function public.one_update_shared_space(uuid,text,text,boolean) from public;
revoke all on function public.one_update_shared_space_member_role(uuid,uuid,text) from public;
revoke all on function public.one_remove_shared_space_member(uuid,uuid) from public;
grant execute on function public.one_update_shared_space(uuid,text,text,boolean) to authenticated;
grant execute on function public.one_update_shared_space_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.one_remove_shared_space_member(uuid,uuid) to authenticated;
