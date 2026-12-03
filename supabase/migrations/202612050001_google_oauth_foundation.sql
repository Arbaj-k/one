-- Google Workspace OAuth foundation. Tokens are encrypted before storage.
begin;

create table if not exists public.google_oauth_states (
  state_hash text primary key check (length(state_hash) = 64),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('calendar','gmail','drive')),
  scopes text[] not null default '{}',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists google_oauth_states_expiry_idx
  on public.google_oauth_states(expires_at);

create table if not exists public.google_integrations (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('calendar','gmail','drive')),
  account_email text not null check (length(account_email) <= 320),
  granted_scopes text[] not null default '{}',
  refresh_token_ciphertext text not null,
  refresh_token_iv text not null,
  token_key_version integer not null default 1 check (token_key_version > 0),
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);
create index if not exists google_integrations_provider_idx
  on public.google_integrations(provider, updated_at desc);

alter table public.google_oauth_states enable row level security;
alter table public.google_oauth_states force row level security;
alter table public.google_integrations enable row level security;
alter table public.google_integrations force row level security;

revoke all on public.google_oauth_states from anon, authenticated;
revoke all on public.google_integrations from anon, authenticated;
grant all on public.google_oauth_states to service_role;
grant all on public.google_integrations to service_role;

commit;
