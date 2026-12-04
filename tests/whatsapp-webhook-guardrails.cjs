const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const handler = fs.readFileSync(path.join(root, 'supabase/functions/whatsapp-webhook/index.ts'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/whatsapp-webhook-setup.md'), 'utf8');

assert.match(handler, /WHATSAPP_WEBHOOK_VERIFY_TOKEN/);
assert.match(handler, /META_APP_SECRET/);
assert.match(handler, /hub\\.mode/);
assert.match(handler, /hub\\.verify_token/);
assert.match(handler, /hub\\.challenge/);
assert.match(handler, /x-hub-signature-256/i);
assert.match(handler, /crypto\\.subtle\\.verify\\("HMAC"/);
assert.ok(handler.indexOf('await req.arrayBuffer()') < handler.indexOf('JSON.parse(new TextDecoder()'), 'Must read raw request bytes before parsing JSON.');
assert.match(handler, /MAX_BODY_BYTES/);
assert.match(handler, /Invalid webhook signature/);
assert.doesNotMatch(handler, /console\\.(log|info|debug)\\(/);
assert.match(docs, /verify_token/i);
assert.match(docs, /messages/);
assert.match(docs, /not logged or stored/i);

console.log('WhatsApp webhook guardrails passed.');
