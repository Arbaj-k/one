const fs=require('node:fs');
const assert=require('node:assert/strict');

const read=p=>fs.readFileSync(p,'utf8');
const ai=read('supabase/functions/student-brain-ai/index.ts');
const doc=read('supabase/functions/document-json/index.ts');
const upload=read('supabase/functions/one-document-upload/index.ts');
const push=read('supabase/functions/one-push/index.ts');
const trips=read('supabase/functions/one-group-trips/index.ts');
const bank=read('supabase/functions/bank-sms-sync/index.ts');
const deletion=read('supabase/functions/account-delete/index.ts');
const migration=read('supabase/migrations/202611220003_security_isolation_rate_limits_document_quarantine.sql');
const twoAccount=read('tests/two-account-live-isolation.mjs');

function has(source,pattern,message){assert.match(source,pattern,message)}
function lacks(source,pattern,message){assert.doesNotMatch(source,pattern,message)}
const origins='https://one-7na.pages.dev';
const github='https://arbaj-k.github.io';

// CORS must use exact origin allowlists; unapproved preflight requests are rejected.
for(const [name,source] of [['bank-sms-sync',bank],['one-group-trips',trips]]){
 assert.ok(source.includes('https://one-7na.pages.dev')&&source.includes('https://arbaj-k.github.io'),name+' must list only the two exact production origins');
 has(source,/if\(origin&&!ALLOWED_ORIGINS\.has\(origin\)\).*403/s,name+' must reject unapproved preflight origins');
 has(source,/"Vary":"Origin"|"Vary":\s*"Origin"/,name+' must vary CORS responses by Origin');
 lacks(source,/Access-Control-Allow-Origin[^\n]*\?origin:"https:\/\/arbaj-k\.github\.io"/,name+' must not emit a fallback allow-origin header');
}
has(bank,/authClient\.auth\.getUser\(token\)/,'Bank SMS must validate the bearer JWT');
has(bank,/p_user_id:\s*authData\.user\.id/,'Bank SMS RPC owner must come from verified JWT, not client input');
has(bank,/one_consume_rate_limit/,'Bank SMS endpoint must use server-side rate limiting');

has(ai,/supabase\.auth\.getUser\(token\)/,'AI endpoint must validate user JWT');
has(ai,/one_consume_rate_limit/,'AI endpoint must rate limit');
has(ai,/storagePath\.startsWith\(ownerPrefix\)/,'AI original-file lookup must be restricted to current user path');
has(ai,/allowedSources\.includes\(label\)/,'AI inline file citations must be allowlisted');
has(doc,/supabase\.auth\.getUser\(token\)/,'Document JSON endpoint must validate user JWT');
has(doc,/eq\("user_id", auth\.user\.id\)\.eq\("storage_path", storagePath\)/,'Document lookup must bind metadata to JWT owner and exact path');
has(doc,/parts\[0\] !== auth\.user\.id/,'Document path must begin with verified user ID');
has(upload,/auth\.auth\.getUser\(token\)/,'Upload endpoint must validate user JWT');
has(upload,/stage\.startsWith\(uid\+"\/pending\/"\+id\+"\/"\)/,'Upload endpoint must enforce owner-scoped staging path');
has(upload,/signature\(bytes,mime\)/,'Upload endpoint must validate actual file signature');

has(push,/req\.headers\.get\("x-one-cron-secret"\)!==config\.cron_secret/,'Push dispatcher must require server cron secret');
has(push,/authClient\.auth\.getUser\(jwt\)/,'Push user actions must validate user JWT');
has(push,/one_consume_rate_limit/,'Push endpoint must rate limit');
has(push,/eq\("user_id",userId\)/,'Push subscriptions must be scoped to authenticated user');
has(trips,/verifyDevice\(admin,b,code,me,action\)/,'Group Trip state changes must verify device signature');
has(trips,/one_trip_request_nonces/,'Group Trip requests must be nonce protected');
has(trips,/one_consume_rate_limit/,'Group Trip endpoint must rate limit');
has(deletion,/authClient\.auth\.getUser\(token\)/,'Account deletion must validate user JWT');
has(deletion,/body\?\.confirmation !== "DELETE"/,'Account deletion must require explicit confirmation');
has(deletion,/one_consume_rate_limit/,'Account deletion must rate limit');
has(deletion,/deleteUser\(userId\)/,'Account deletion target must be the verified JWT subject');

has(migration,/force row level security/,'Private tables must force RLS where declared');
has(migration,/revoke all on function public\.one_consume_rate_limit\(text,integer,integer\) from public,anon,authenticated/,'Rate-limit RPC must not be callable by browser roles');
has(migration,/grant execute on function public\.one_consume_rate_limit\(text,integer,integer\) to service_role/,'Rate-limit RPC must be service-role only');
has(migration,/values\('one-document-staging','one-document-staging',false/,'Staging bucket must remain private');
has(migration,/update storage\.buckets set public=false/,'Original document bucket must remain private');

for(const table of ['user_workspaces','user_documents','ai_chat_messages','tasks','notes','projects','expenses','student_brain_note_embeddings','profiles','user_profiles']){
 assert.ok(twoAccount.includes("'"+table+"'"), 'Two-account staging check must include '+table);
}
has(twoAccount,/visibleOwnerRows\(table, ownerColumn, tokenA, idB\)/,'Two-account test must check Account A cannot read B-owned rows');
has(twoAccount,/visibleOwnerRows\(table, ownerColumn, tokenB, idA\)/,'Two-account test must check Account B cannot read A-owned rows');

console.log('Security source guardrails passed: exact CORS allowlists, JWT ownership, rate limits, private document path/signature checks, push dispatch secret, Group Trip device proof, account deletion confirmation, forced RLS, private buckets and ten-table two-account SELECT coverage.'); exact CORS allowlists, JWT ownership, rate limits, private document path/signature checks, push dispatch secret, Group Trip device proof, account deletion confirmation, forced RLS and private buckets.');
