/**
 * Live two-account Supabase RLS/Storage isolation check.
 *
 * Required environment:
 *   SUPABASE_URL, SUPABASE_ANON_KEY,
 *   TEST_USER_A_ACCESS_TOKEN, TEST_USER_B_ACCESS_TOKEN
 *
 * Tokens must belong to two distinct, already-authenticated test users.
 * No service-role key is accepted or used. Temporary document metadata and a
 * private staging object owned by A are deleted in finally.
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

const ownerTables = [
  ['user_workspaces', 'user_id'],
  ['user_documents', 'user_id'],
  ['ai_chat_messages', 'user_id'],
  ['tasks', 'user_id'],
  ['notes', 'user_id'],
  ['projects', 'user_id'],
  ['expenses', 'user_id'],
  ['student_brain_note_embeddings', 'user_id'],
  ['profiles', 'id'],
  ['user_profiles', 'id']
];
async function visibleOwnerRows(table, ownerColumn, token, uid) {
  const path = '/rest/v1/' + table + '?select=' + ownerColumn + '&' + ownerColumn + '=eq.' + encodeURIComponent(uid);
  const r = await request(path, token);
  assert.equal(r.status, 200, table + ' owner SELECT should be permitted and RLS-filtered; received HTTP ' + r.status);
  return r.json();
}
for (const [table, ownerColumn] of ownerTables) {
  const [aOwn, aSeesB, bOwn, bSeesA] = await Promise.all([
    visibleOwnerRows(table, ownerColumn, tokenA, idA),
    visibleOwnerRows(table, ownerColumn, tokenA, idB),
    visibleOwnerRows(table, ownerColumn, tokenB, idB),
    visibleOwnerRows(table, ownerColumn, tokenB, idA)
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

// Create a disposable metadata row owned by A. B must not be able to mutate or
// delete it. Verify the original value remains unchanged, then clean up as A.
const metadataPath = idA + '/phase6-metadata-' + randomUUID() + '.png';
let metadataId = null;
try {
  const ownInsert = await request('/rest/v1/user_documents?select=id,file_name,user_id', tokenA, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: idA,
      storage_path: metadataPath,
      file_name: 'phase6-owner-original.png',
      mime_type: 'image/png',
      byte_size: 8,
      metadata: { purpose: 'phase6-isolation-test' }
    })
  });
  assert.equal(ownInsert.status, 201, 'Account A must create its own disposable metadata row; received HTTP ' + ownInsert.status);
  const ownRows = await ownInsert.json();
  metadataId = ownRows?.[0]?.id;
  assert.ok(metadataId, 'Disposable metadata insert must return its row id');

  const filter = '?id=eq.' + encodeURIComponent(metadataId) + '&user_id=eq.' + encodeURIComponent(idA) + '&select=id,file_name,user_id';
  const crossUpdate = await request('/rest/v1/user_documents' + filter, tokenB, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ file_name: 'phase6-attacker-overwrite.png' })
  });
  assert.ok([200, 204].includes(crossUpdate.status), 'Cross-account UPDATE should be filtered by RLS; received HTTP ' + crossUpdate.status);
  const updateRows = crossUpdate.status === 204 ? [] : await crossUpdate.json();
  assert.equal(updateRows.length, 0, 'Account B must not update Account A metadata');

  const afterUpdate = await request('/rest/v1/user_documents?id=eq.' + encodeURIComponent(metadataId) + '&select=id,file_name,user_id', tokenA);
  assert.equal(afterUpdate.status, 200);
  const unchanged = await afterUpdate.json();
  assert.equal(unchanged.length, 1, 'Account A metadata row must still exist after Account B UPDATE attempt');
  assert.equal(unchanged[0].file_name, 'phase6-owner-original.png', 'Account B must not change Account A metadata');

  const crossDelete = await request('/rest/v1/user_documents' + filter, tokenB, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  assert.ok([200, 204].includes(crossDelete.status), 'Cross-account DELETE should be filtered by RLS; received HTTP ' + crossDelete.status);
  const deletedRows = crossDelete.status === 204 ? [] : await crossDelete.json();
  assert.equal(deletedRows.length, 0, 'Account B must not delete Account A metadata');

  const afterDelete = await request('/rest/v1/user_documents?id=eq.' + encodeURIComponent(metadataId) + '&select=id,file_name,user_id', tokenA);
  assert.equal(afterDelete.status, 200);
  const retained = await afterDelete.json();
  assert.equal(retained.length, 1, 'Account A metadata row must remain after Account B DELETE attempt');
  assert.equal(retained[0].file_name, 'phase6-owner-original.png');
  console.log('PASS user_documents: Account B cannot UPDATE or DELETE Account A metadata');
} finally {
  if (metadataId) {
    const cleanup = await request('/rest/v1/user_documents?id=eq.' + encodeURIComponent(metadataId) + '&user_id=eq.' + encodeURIComponent(idA), tokenA, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' }
    });
    assert.ok([200, 204].includes(cleanup.status), 'Disposable metadata cleanup failed (HTTP ' + cleanup.status + ')');
  }
}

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

  const overwrite = await request(objectPath, tokenB, {
    method: 'POST',
    headers: { 'Content-Type': 'image/png', 'x-upsert': 'true' },
    body: new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])
  });
  assert.ok([400, 401, 403, 404, 409].includes(overwrite.status),
    'Account B must not overwrite Account A private object; received HTTP ' + overwrite.status);

  const crossDelete = await request(objectPath, tokenB, { method: 'DELETE' });
  assert.ok([400, 401, 403, 404].includes(crossDelete.status),
    'Account B must not delete Account A private object; received HTTP ' + crossDelete.status);

  const ownerRead = await request(objectPath, tokenA);
  assert.equal(ownerRead.status, 200, 'Account A object must remain accessible after Account B mutation attempts');
  const ownerBytes = new Uint8Array(await ownerRead.arrayBuffer());
  assert.deepEqual([...ownerBytes], [137, 80, 78, 71, 13, 10, 26, 10],
    'Account B must not overwrite Account A private object bytes');
  console.log('PASS Storage: Account B cannot overwrite or delete Account A private staging object');
} finally {
  const cleanup = await request(objectPath, tokenA, { method: 'DELETE' });
  assert.ok([200, 204, 404].includes(cleanup.status),
    'Temporary test object cleanup failed; inspect private staging path ' + objectName + ' (HTTP ' + cleanup.status + ')');
}
console.log('Two-account live Supabase isolation checks passed. No service-role credentials used.');
