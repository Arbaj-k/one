/**
 * Live two-account Supabase RLS/Storage isolation check.
 *
 * Required environment:
 *   SUPABASE_URL, SUPABASE_ANON_KEY,
 *   TEST_USER_A_ACCESS_TOKEN, TEST_USER_B_ACCESS_TOKEN
 *
 * Tokens must belong to two distinct, already-authenticated test users.
 * No service-role key is accepted or used. The only write is a temporary
 * staging object owned by A, which is deleted in finally.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const anon = process.env.SUPABASE_ANON_KEY;
const tokenA = process.env.TEST_USER_A_ACCESS_TOKEN;
const tokenB = process.env.TEST_USER_B_ACCESS_TOKEN;
for (const [name, value] of Object.entries({
  SUPABASE_URL: base, SUPABASE_ANON_KEY: anon,
  TEST_USER_A_ACCESS_TOKEN: tokenA, TEST_USER_B_ACCESS_TOKEN: tokenB
})) {
  if (!value) throw new Error('Missing required environment variable: ' + name);
}
if (!/^https:\/\//i.test(base)) throw new Error('SUPABASE_URL must use HTTPS');

async function request(path, token, options = {}) {
  return fetch(base + path, {
    ...options,
    headers: {
      apikey: anon,
      Authorization: 'Bearer ' + token,
      ...(options.body instanceof Uint8Array ? { 'Content-Type': 'image/png' } : {}),
      ...(options.headers || {})
    }
  });
}
async function identity(token) {
  const r = await request('/auth/v1/user', token);
  assert.equal(r.status, 200, 'Both test tokens must be valid authenticated user sessions');
  const user = await r.json();
  assert.ok(user.id, 'Auth user response must include an id');
  return user.id;
}
function rowsPath(table, uid) {
  return '/rest/v1/' + table + '?select=user_id&user_id=eq.' + encodeURIComponent(uid);
}
async function visibleRows(table, token, uid) {
  const r = await request(rowsPath(table, uid), token);
  assert.equal(r.status, 200, table + ' select should be permitted and RLS-filtered');
  return r.json();
}

const [idA, idB] = await Promise.all([identity(tokenA), identity(tokenB)]);
assert.notEqual(idA, idB, 'Test accounts must be two distinct users');

for (const table of ['user_workspaces', 'user_documents']) {
  const [aOwn, aSeesB, bOwn, bSeesA] = await Promise.all([
    visibleRows(table, tokenA, idA),
    visibleRows(table, tokenA, idB),
    visibleRows(table, tokenB, idB),
    visibleRows(table, tokenB, idA)
  ]);
  assert.ok(Array.isArray(aOwn) && Array.isArray(aSeesB) && Array.isArray(bOwn) && Array.isArray(bSeesA));
  assert.equal(aSeesB.length, 0, 'Account A must not read Account B rows in ' + table);
  assert.equal(bSeesA.length, 0, 'Account B must not read Account A rows in ' + table);
  console.log('PASS ' + table + ': cross-account SELECT hidden in both directions (own row counts A=' + aOwn.length + ', B=' + bOwn.length + ')');
}

// Attempt a cross-owner metadata insert. It must be rejected by RLS/checks.
const forged = await request('/rest/v1/user_documents', tokenA, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  body: JSON.stringify({
    user_id: idB,
    storage_path: idB + '/phase6-forged-' + randomUUID() + '.png',
    file_name: 'phase6-forged.png',
    mime_type: 'image/png',
    byte_size: 1,
    metadata: { purpose: 'phase6-isolation-test' }
  })
});
assert.ok([401, 403, 409].includes(forged.status), 'A forged Account B document insert must be denied; received HTTP ' + forged.status);
console.log('PASS user_documents: Account A cannot insert metadata owned by Account B');

// Upload a disposable object to the private staging bucket as A, then ensure B
// cannot retrieve it. Delete with A in finally to avoid leaving test artifacts.
const objectName = idA + '/phase6-isolation-' + randomUUID() + '.png';
const objectPath = '/storage/v1/object/one-document-staging/' + objectName.split('/').map(encodeURIComponent).join('/');
const upload = await request(objectPath, tokenA, {
  method: 'POST',
  headers: { 'Content-Type': 'image/png', 'x-upsert': 'false' },
  body: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
});
assert.ok([200, 201].includes(upload.status), 'Account A must be able to upload to its own staging folder; received HTTP ' + upload.status);
try {
  const crossRead = await request(objectPath, tokenB);
  assert.ok([400, 401, 403, 404].includes(crossRead.status),
    'Account B must not retrieve Account A private staging object; received HTTP ' + crossRead.status);
  console.log('PASS Storage: Account B cannot retrieve Account A private staging object (HTTP ' + crossRead.status + ')');
} finally {
  const cleanup = await request(objectPath, tokenA, { method: 'DELETE' });
  assert.ok([200, 204, 404].includes(cleanup.status),
    'Temporary test object cleanup failed; inspect private staging path ' + objectName + ' (HTTP ' + cleanup.status + ')');
}
console.log('Two-account live Supabase isolation checks passed. No service-role credentials used.');
