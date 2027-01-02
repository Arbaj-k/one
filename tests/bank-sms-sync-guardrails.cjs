const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('supabase/functions/bank-sms-sync/index.ts', 'utf8');

assert.match(source, /const ALLOWED_ORIGINS = new Set\(\[/);
for (const origin of [
  'https://onebuddy.cv',
  'https://arbaj-k.github.io',
  'https://one-7na.pages.dev',
]) {
  assert.ok(source.includes(JSON.stringify(origin)), `Missing allowed origin: ${origin}`);
}

assert.match(source, /function corsFor\(req: Request\)/);
assert.match(source, /ALLOWED_ORIGINS\.has\(origin\).*Access-Control-Allow-Origin/s);
assert.match(source, /if \(origin && !ALLOWED_ORIGINS\.has\(origin\)\) return new Response\("Forbidden", \{ status: 403/);
assert.match(source, /const reply = \(req: Request, body: unknown, status = 200\)/);
assert.match(source, /return reply\(req, \{/);
assert.match(source, /authClient\.auth\.getUser\(token\)/);
assert.match(source, /p_bucket_key:"bank-sms:"\+authData\.user\.id/);

assert.ok(source.includes('auth.replace(/^Bearer\\s+/i, "")'), 'Bearer token parsing must accept the Authorization header');

console.log('Bank SMS sync guardrails passed: production CORS allow-list, unknown-origin preflight rejection, authenticated user scoping and per-user rate limit.');

assert.match(source, /ingest_bank_sms_transaction/);
assert.match(source, /p_bucket_key:"bank-sms:"\+authData\.user\.id/);
assert.match(source, /\[a-f0-9\]\{64\}/i, 'Only SHA-256 transaction fingerprints should be accepted');
