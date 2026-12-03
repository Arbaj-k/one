# Phase 7.4 — 90-day analytics retention

## Policy

- Retain rows in `public.one_analytics_events` for 90 days.
- A named `pg_cron` job runs daily at **03:17 UTC**.
- Each invocation deletes at most **10,000** expired analytics rows, oldest first. If a backlog exceeds the batch limit, later daily runs continue catch-up.
- The purge touches only `one_analytics_events`; it does not alter workspace data, auth records, documents, push data, or analytics configuration.
- The function uses invoker rights, a fixed 90-day cutoff, a bounded batch and a deterministic order. Client roles cannot execute it.
- The migration installs the schedule but **does not delete rows during migration**. The first deletion can occur only when the scheduled job first runs.

## Migration and deployment gates

1. Review the migration and run the guardrail test.
2. Apply to a non-production Supabase staging project first.
3. Verify the named cron job, schedule, function privileges and function result using the read-only queries below.
4. Verify that a staging-only fixture older than 90 days is deleted in a controlled test, while a fixture newer than 90 days remains. Do not create/delete production fixtures.
5. Before production application, obtain explicit owner approval. Back up/export the analytics table first and record row count/min/max timestamps.
6. Production migration application is a separate approval. The first scheduled purge is also a data deletion; obtain explicit approval before enabling the production schedule or allowing its first run.
7. No production migration, purge, merge or deploy is performed by this PR.

## Read-only verification queries

```sql
-- Schedule and ownership
select jobid, jobname, schedule, active, command, username
from cron.job
where jobname = 'one-analytics-retention-90d';

-- Function definition and invoker-rights status
select p.prosecdef, pg_get_functiondef(p.oid)
from pg_proc p
where p.oid = 'public.purge_one_analytics_events_90d(integer)'::regprocedure;

-- Confirm client roles cannot execute it
select
  has_function_privilege('anon', 'public.purge_one_analytics_events_90d(integer)', 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', 'public.purge_one_analytics_events_90d(integer)', 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('service_role', 'public.purge_one_analytics_events_90d(integer)', 'EXECUTE') as service_role_can_execute;

-- Monitor retention without exposing event payloads
select count(*) as total_events,
       count(*) filter (where created_at < now() - interval '90 days') as expired_events,
       min(created_at) as oldest_event,
       max(created_at) as newest_event
from public.one_analytics_events;

-- Recent cron outcomes
select jobid, runid, status, return_message, start_time, end_time
from cron.job_run_details
where jobid = (
  select jobid from cron.job where jobname = 'one-analytics-retention-90d'
)
order by start_time desc
limit 20;
```

The function returns the number of rows deleted by one batch. To run a manual batch, an authorized database operator can call:

```sql
select public.purge_one_analytics_events_90d(10000);
```

That call **deletes data** and must not be used in production without explicit approval.

## Rollback

- Stop future deletion first by unscheduling the named job:
  `select cron.unschedule(jobid) from cron.job where jobname = 'one-analytics-retention-90d';`
- Then, in a separately reviewed rollback migration, revoke/drop the purge function.
- Rollback cannot restore rows already deleted. Restore requires a pre-change backup/PITR and may affect other database changes; coordinate with the database owner.
- Do not automatically recreate a job after unscheduling it; re-enabling retention requires explicit approval.

## Verification commands

```sh
node tests/analytics-retention-guardrails.cjs
node --check analytics.js
node tests/analytics-privacy-guardrails.cjs
```

Static tests verify the migration contract, not actual cron execution. Staging integration and production verification remain separate release gates.


## Scheduler compatibility audit

- The migration uses the named three-argument `cron.schedule(job_name, schedule, command)` signature.
- pg_cron named scheduling uses a unique key on `(jobname, username)` and updates the existing row on conflict; repeated application by the same migration role updates the job instead of adding a duplicate.
- Production was inspected read-only: pg_cron 1.6.4 is installed, the named scheduling signature exists, and no job currently uses `one-analytics-retention-90d`.
- This is a compatibility check only. It does not create the job, run the purge, or grant approval to apply the migration.
