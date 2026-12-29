-- Shared Daily Check-ins: one private-to-group check-in per member per day.
begin;

create table if not exists public.one_shared_daily_checkins (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.one_shared_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default (current_date),
  status text not null default 'on_track'
    check (status in ('on_track', 'need_help', 'away')),
  note text not null default '' check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (space_id, user_id, checkin_date)
);

create index if not exists one_shared_daily_checkins_space_date_idx
  on public.one_shared_daily_checkins(space_id, checkin_date desc);

alter table public.one_shared_daily_checkins enable row level security;
revoke all on public.one_shared_daily_checkins from anon;
grant select, insert, update, delete on public.one_shared_daily_checkins to authenticated;

drop policy if exists one_shared_daily_checkins_select on public.one_shared_daily_checkins;
create policy one_shared_daily_checkins_select
on public.one_shared_daily_checkins for select to authenticated
using (public.one_is_shared_space_member(space_id));

drop policy if exists one_shared_daily_checkins_insert on public.one_shared_daily_checkins;
create policy one_shared_daily_checkins_insert
on public.one_shared_daily_checkins for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.one_is_shared_space_member(space_id)
  and checkin_date = (current_date)
);

drop policy if exists one_shared_daily_checkins_update on public.one_shared_daily_checkins;
create policy one_shared_daily_checkins_update
on public.one_shared_daily_checkins for update to authenticated
using (user_id = (select auth.uid()) and public.one_is_shared_space_member(space_id))
with check (
  user_id = (select auth.uid())
  and public.one_is_shared_space_member(space_id)
  and checkin_date = (current_date)
);

drop policy if exists one_shared_daily_checkins_delete on public.one_shared_daily_checkins;
create policy one_shared_daily_checkins_delete
on public.one_shared_daily_checkins for delete to authenticated
using (
  public.one_is_shared_space_member(space_id)
  and (user_id = (select auth.uid()) or public.one_is_shared_space_admin(space_id))
);

create or replace function public.one_guard_shared_daily_checkin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from (select auth.uid()) then
    raise exception 'You can only save your own daily check-in';
  end if;
  if tg_op = 'UPDATE' and (
    new.space_id is distinct from old.space_id
    or new.user_id is distinct from old.user_id
    or new.checkin_date is distinct from old.checkin_date
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'A daily check-in cannot be moved or reassigned';
  end if;
  if new.checkin_date <> current_date then
    raise exception 'Daily check-ins can only be saved for today';
  end if;
  if new.status not in ('on_track', 'need_help', 'away') then
    raise exception 'Invalid daily check-in status';
  end if;
  if char_length(coalesce(new.note, '')) > 280 then
    raise exception 'Daily check-in note must be 280 characters or fewer';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists one_shared_daily_checkin_guard on public.one_shared_daily_checkins;
create trigger one_shared_daily_checkin_guard
before insert or update on public.one_shared_daily_checkins
for each row execute function public.one_guard_shared_daily_checkin();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'one_shared_daily_checkins'
  ) then
    alter publication supabase_realtime add table public.one_shared_daily_checkins;
  end if;
end
$$;

commit;
