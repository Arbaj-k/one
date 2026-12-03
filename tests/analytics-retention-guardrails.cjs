'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '202612040001_one_analytics_retention_90d.sql');
const sql = fs.readFileSync(migrationPath, 'utf8');
const executableSql = sql.replace(/^\s*--.*$/gm, '');
const docs = fs.readFileSync(path.join(__dirname, '..', 'docs', 'phase-7-analytics-retention.md'), 'utf8');

assert.match(sql, /^\uFEFF?\s*(?:--[^\n]*\n\s*)*begin;/i, 'Migration must be transactional');
assert.match(sql, /create or replace function public\.purge_one_analytics_events_90d/i);
assert.match(sql, /created_at\s*<\s*\(statement_timestamp\(\)\s*-\s*interval\s+'90 days'\)/i, 'Purge cutoff must be fixed at 90 days');
assert.match(sql, /order by created_at asc, id asc\s+limit safe_batch_size/i, 'Purge must use deterministic bounded batches');
assert.match(sql, /least\(greatest\(coalesce\(p_batch_size, 10000\), 1\), 10000\)/i, 'Batch size must be clamped to 1..10000');
assert.match(sql, /revoke all on function public\.purge_one_analytics_events_90d\(integer\)\s+from public, anon, authenticated, service_role/i, 'Client roles must not execute the purge');
assert.match(sql, /cron\.schedule\(\s*'one-analytics-retention-90d',\s*'17 3 \* \* \*'/i, 'A single named daily 03:17 UTC cron job must be installed');
assert.match(sql, /if not exists \(select 1 from pg_extension where extname = 'pg_cron'\)/i, 'Migration must fail closed if pg_cron is unavailable');
assert.doesNotMatch(executableSql, /security\s+definer/i, 'Purge function must not be SECURITY DEFINER');
assert.doesNotMatch(executableSql, /delete\s+from\s+(?!public\.one_analytics_events)/i, 'Migration must not delete from other tables');
assert.doesNotMatch(executableSql, /cron\.schedule\([^)]*\* \* \* \* \*/is, 'Job must not run every minute');
assert.match(sql, /select cron\.schedule[\s\S]*?commit;/i, 'Schedule must be committed transactionally');

for (const phrase of ['90 days', 'does not delete rows during migration', '10,000', '03:17 UTC', 'explicit owner approval', 'rollback']) {
  assert.ok(docs.toLowerCase().includes(phrase.toLowerCase()), 'Retention documentation must include: ' + phrase);
}
console.log('Phase 7.4 analytics retention guardrails passed.');
