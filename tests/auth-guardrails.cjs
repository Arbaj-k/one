const fs = require('node:fs');
const assert = require('node:assert/strict');

const auth = fs.readFileSync('auth.js', 'utf8');
const client = fs.readFileSync('supabase-client.js', 'utf8');
const migration = fs.readFileSync('supabase/migrations/202611050001_user_profiles.sql', 'utf8');

assert.ok(auth.includes("from('user_profiles').upsert(profile,{onConflict:'id'})"),
  'Auth profile upsert must target the user_profiles table created by the migration');
assert.ok(!auth.includes("from('profiles')"),
  'Auth must not write to the unrelated/nonexistent profiles table');
assert.ok(migration.includes('create table if not exists public.user_profiles'),
  'The account profile migration must create user_profiles');
assert.ok(migration.includes('using ((select auth.uid()) = id)'),
  'Profile reads must remain scoped to the authenticated user');
assert.ok(migration.includes('with check ((select auth.uid()) = id)'),
  'Profile writes must remain scoped to the authenticated user');

assert.ok(client.includes("persistSession:true"), 'Auth session persistence must remain enabled');
assert.ok(client.includes("autoRefreshToken:true"), 'Auth token refresh must remain enabled');
assert.ok(client.includes("detectSessionInUrl:true"), 'OAuth/recovery callback detection must remain enabled');
assert.ok(client.includes("storageKey:'one-auth-session-v1'"), 'Auth must use the shared stable session storage key');

assert.ok(auth.includes("signInWithPassword({email,password})"), 'Email/password login must remain wired');
assert.ok(auth.includes("signUp({email,password,options:{emailRedirectTo:REDIRECT,data:{full_name:name}}})"),
  'Signup must retain its verified-email redirect and name metadata');
assert.ok(auth.includes("signInWithOAuth({provider:'google',options:{redirectTo:REDIRECT}})"),
  'Google OAuth must return to the app route');
assert.ok(auth.includes("resetPasswordForEmail(email,{redirectTo:REDIRECT})"),
  'Password recovery must return to the app route');
assert.ok(auth.includes("location.hash.includes('type=recovery')"),
  'Recovery callback must open the password-update flow');
assert.ok(auth.includes("updateUser({password})"), 'Recovery must update the password through Supabase Auth');
assert.ok(auth.includes("await getClient().auth.signOut()"), 'Logout must await Supabase sign-out');
assert.ok(auth.includes("if(!synced){status('Cloud sync is not confirmed."), 
  'Logout must preserve local data when cloud sync is not confirmed');

console.log('Unified authentication guardrails passed.');
