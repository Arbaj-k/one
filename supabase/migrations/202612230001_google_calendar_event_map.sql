-- One-way sync map for events created by One in the user's primary Google Calendar.
begin;
create table if not exists public.google_calendar_event_map (
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id text not null check (length(source_id) between 1 and 200),
  source_type text not null check (source_type in ('task','project','document')),
  google_event_id text not null,
  source_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  primary key (user_id, source_id),
  unique (user_id, google_event_id)
);
alter table public.google_calendar_event_map enable row level security;
alter table public.google_calendar_event_map force row level security;
revoke all on public.google_calendar_event_map from anon, authenticated;
grant all on public.google_calendar_event_map to service_role;
create index if not exists google_calendar_event_map_user_idx
  on public.google_calendar_event_map(user_id, source_type);
commit;
