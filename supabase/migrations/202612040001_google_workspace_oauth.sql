-- Google Workspace OAuth foundation. Apply manually only after review/approval.
create table if not exists public.one_google_oauth_states (
  state_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_calendar','gmail','google_drive')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table if not exists public.one_google_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_calendar','gmail','google_drive')),
  encrypted_access_token text not null,
  encrypted_refresh_token text,
  token_expires_at timestamptz,
  granted_scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);
alter table public.one_google_oauth_states enable row level security;
alter table public.one_google_connections enable row level security;
revoke all on public.one_google_oauth_states from anon, authenticated;
revoke all on public.one_google_connections from anon, authenticated;
grant all on public.one_google_oauth_states to service_role;
grant all on public.one_google_connections to service_role;
