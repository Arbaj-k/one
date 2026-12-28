-- Secure, authenticated entry point for creating a shared space.
-- Explicitly inserts the creator membership; the trigger remains idempotent.
create or replace function public.one_create_shared_space(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_name text;
  v_space_id uuid;
begin
  v_user_id := (select auth.uid());
  v_name := btrim(coalesce(p_name, ''));
  if v_user_id is null or (select auth.jwt()->>'is_anonymous') = 'true' then
    raise exception 'Sign in with your One account to create a shared space';
  end if;
  if length(v_name) < 1 or length(v_name) > 80 then
    raise exception 'Space name must be between 1 and 80 characters';
  end if;
  insert into public.one_shared_spaces(name, created_by)
  values (v_name, v_user_id)
  returning id into v_space_id;
  insert into public.one_shared_space_members(space_id, user_id, role)
  values (v_space_id, v_user_id, 'owner')
  on conflict (space_id, user_id) do nothing;
  return v_space_id;
end;
$function$;
revoke all on function public.one_create_shared_space(text) from public, anon;
grant execute on function public.one_create_shared_space(text) to authenticated;
