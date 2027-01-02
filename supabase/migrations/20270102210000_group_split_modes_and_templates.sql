alter table public.one_trip_groups add column if not exists template_key text not null default 'trip';
alter table public.one_trip_groups drop constraint if exists one_trip_groups_template_key_check;
alter table public.one_trip_groups add constraint one_trip_groups_template_key_check check (template_key in ('trip','home','party'));
alter table public.one_trip_expenses add column if not exists split_mode text not null default 'equal', add column if not exists shares_paise jsonb not null default '{}'::jsonb;
alter table public.one_trip_expenses drop constraint if exists one_trip_expenses_split_mode_check;
alter table public.one_trip_expenses add constraint one_trip_expenses_split_mode_check check (split_mode in ('equal','custom','percentage'));
alter table public.one_trip_expenses drop constraint if exists one_trip_expenses_shares_paise_object_check;
alter table public.one_trip_expenses add constraint one_trip_expenses_shares_paise_object_check check (jsonb_typeof(shares_paise) = 'object');
