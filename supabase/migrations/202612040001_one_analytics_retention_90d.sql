-- Phase 7.4: bounded 90-day retention for pseudonymous product analytics.
-- This migration installs a scheduled purge only. It does not run a purge
-- during migration; the first scheduled execution occurs at 03:17 UTC.
begin;

create or replace function public.purge_one_analytics_events_90d(
  p_batch_size integer default 10000
)
returns integer
language plpgsql
set search_path = pg_catalog, public
as $function$
declare
  deleted_count integer := 0;
  safe_batch_size integer;
begin
  safe_batch_size := least(greatest(coalesce(p_batch_size, 10000), 1), 10000);

  delete from public.one_analytics_events
  where id in (
    select id
    from public.one_analytics_events
    where created_at < (statement_timestamp() - interval '90 days')
    order by created_at asc, id asc
    limit safe_batch_size
  );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$function$;

comment on function public.purge_one_analytics_events_90d(integer) is
  'Deletes at most 10000 one_analytics_events rows older than 90 days. Scheduled daily; no other tables are modified.';

-- The scheduled job runs as the role that installs this migration (the
-- Supabase migration role). The function is invoker-rights, not SECURITY DEFINER.
-- Remove direct client execution; the cron owner retains its owner privileges.
revoke all on function public.purge_one_analytics_events_90d(integer)
  from public, anon, authenticated, service_role;

do $schedule$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron extension is required for analytics retention scheduling';
  end if;
end;
$schedule$;

-- pg_cron updates an existing named job when this name already exists, making
-- repeated migration application safe without creating duplicate schedules.
select cron.schedule(
  'one-analytics-retention-90d',
  '17 3 * * *',
  'select public.purge_one_analytics_events_90d(10000);'
);

commit;
