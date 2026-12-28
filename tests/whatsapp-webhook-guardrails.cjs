const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const handler = fs.readFileSync(path.join(root, 'supabase/functions/whatsapp-webhook/index.ts'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/whatsapp-webhook-setup.md'), 'utf8');

for (const marker of [
  'WHATSAPP_WEBHOOK_VERIFY_TOKEN', 'META_APP_SECRET', 'WHATSAPP_ACCESS_TOKEN',
  'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_GRAPH_API_VERSION', 'WHATSAPP_LINK_CODE_SECRET',
  'hub.mode', 'hub.verify_token', 'hub.challenge', 'x-hub-signature-256',
  'crypto.subtle.verify("HMAC"', 'whatsapp_connections', 'whatsapp_link_codes',
  'whatsapp_processed_messages', 'one_consume_rate_limit', 'student-brain-ai',
]) assert.ok(handler.includes(marker), 'Missing WhatsApp integration guardrail: ' + marker);

assert.ok(handler.indexOf('await req.arrayBuffer()') < handler.indexOf('JSON.parse(new TextDecoder()'), 'Must verify raw bytes before parsing webhook JSON.');
assert.match(handler, /MAX_BODY_BYTES/);
assert.match(handler, /expires_at/);
assert.match(handler, /used_at/);
assert.match(handler, /authClient\.auth\.getUser\(token\)/);
assert.match(handler, /phoneNumberId !== configuredPhoneId/);
assert.match(handler, /processing_status: "received"/);
assert.match(handler, /READ-ONLY/);
assert.doesNotMatch(handler, /console\.(log|info|debug)\(/);
assert.match(docs, /WHATSAPP_ACCESS_TOKEN/);
assert.match(docs, /10 minutes/);
assert.match(docs, /read-only/i);
assert.match(docs, /Meta/);

console.log('WhatsApp Cloud API integration guardrails passed.');
