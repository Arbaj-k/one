-- Shared Workspace: one-time 4-digit invite codes with per-account attempt throttling.
create table if not exists public.one_shared_invite_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table public.one_shared_invite_attempts enable row level security;
revoke all on public.one_shared_invite_attempts from anon, authenticated;

create or replace function public.one_create_shared_space_invite(p_space_id uuid)
returns text language plpgsql security definer set search_path = '' as $function$
declare v_code text; v_user_id uuid; v_try integer := 0;
begin
 v_user_id := (select auth.uid());
 if v_user_id is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in with your One account to create an invite'; end if;
 if not public.one_is_shared_space_admin(p_space_id) then raise exception 'Only a space admin can invite members'; end if;
 perform pg_catalog.pg_advisory_xact_lock(78120411);
 loop
  v_code := lpad(floor(random()*10000)::integer::text,4,'0');
  exit when not exists(select 1 from public.one_shared_space_invites where code_hash=md5(v_code) and accepted_at is null and expires_at>now());
  v_try := v_try+1;
  if v_try>100 then raise exception 'Could not create an invite right now. Please try again.'; end if;
 end loop;
 insert into public.one_shared_space_invites(space_id,code_hash,created_by,expires_at)
 values(p_space_id,md5(v_code),v_user_id,now()+interval '24 hours');
 return v_code;
end; $function$;

create or replace function public.one_join_shared_space(p_invite_code text)
returns uuid language plpgsql security definer set search_path = '' as $function$
declare v_space_id uuid; v_invite_id uuid; v_user_id uuid; v_attempts integer; v_code text;
begin
 v_user_id := (select auth.uid());
 if v_user_id is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in with your One account to join this shared space'; end if;
 v_code := btrim(coalesce(p_invite_code,''));
 if v_code !~ '^[0-9]{4}$' and v_code !~ '^[a-fA-F0-9]{32,128}$' then raise exception 'Enter the 4-digit invite code or a valid invite link'; end if;
 insert into public.one_shared_invite_attempts(user_id,window_started_at,attempts) values(v_user_id,now(),1)
 on conflict(user_id) do update set
  window_started_at=case when public.one_shared_invite_attempts.window_started_at < now()-interval '10 minutes' then now() else public.one_shared_invite_attempts.window_started_at end,
  attempts=case when public.one_shared_invite_attempts.window_started_at < now()-interval '10 minutes' then 1 else public.one_shared_invite_attempts.attempts+1 end
 returning attempts into v_attempts;
 if v_attempts>5 then raise exception 'Too many attempts. Please wait 10 minutes and try again.'; end if;
 select id,space_id into v_invite_id,v_space_id from public.one_shared_space_invites
 where code_hash=md5(v_code) and accepted_at is null and expires_at>now()
 for update;
 if v_invite_id is null then raise exception 'This invite code is invalid, expired, or already used'; end if;
 insert into public.one_shared_space_members(space_id,user_id,role)
 values(v_space_id,v_user_id,'member') on conflict(space_id,user_id) do nothing;
 update public.one_shared_space_invites set accepted_by=v_user_id,accepted_at=now() where id=v_invite_id;
 return v_space_id;
end; $function$;

revoke all on function public.one_create_shared_space_invite(uuid) from public, anon;
grant execute on function public.one_create_shared_space_invite(uuid) to authenticated;
revoke all on function public.one_join_shared_space(text) from public, anon;
grant execute on function public.one_join_shared_space(text) to authenticated;
