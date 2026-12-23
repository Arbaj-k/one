const fs = require('node:fs');
const assert = require('node:assert/strict');

const auth = fs.readFileSync('auth.js', 'utf8');
const client = fs.readFileSync('supabase-client.js', 'utf8');
assert.ok(auth.includes("from('profiles').upsert(profile,{onConflict:'id'})"),
  'Auth profile upsert must target the deployed public.profiles table');
assert.ok(!auth.includes("from('user_profiles')"),
  'Auth must not write to user_profiles because that table is absent in production');
assert.ok(auth.includes("id:user.id"), 'Profile writes must remain keyed to the authenticated user id');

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
