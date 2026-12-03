# Phase 6 — Module 5 Security Audit

## Scope

Reviewed the Phase 6 branch source for:
- Supabase Edge Function authentication and ownership checks
- service-role usage and browser exposure boundaries
- CORS origin handling
- request size and abuse controls
- private document Storage paths and file signatures
- push dispatcher authorization
- Group Trip device proof and replay protection
- account deletion confirmation
- database RLS/grants and private bucket migration rules

This is a source audit. It is not proof that the SQL migrations are applied to the live Supabase project or that deployed function versions match this branch.

## Changes in this module

- `bank-sms-sync`: replaced the single-origin CORS object with an exact allowlist for the two configured app origins; unapproved preflight origins receive HTTP 403; responses vary by Origin and are non-cacheable.
- `one-group-trips`: removed the fallback `Access-Control-Allow-Origin: https://arbaj-k.github.io` response for arbitrary origins; now only exact allowlisted origins receive the header, and unapproved preflight requests are rejected.
- Added `tests/security-audit-regression.cjs` and wired it into the quality-check workflow.

## Source controls observed

- AI, document conversion, upload, bank SMS, push user actions and account deletion validate the bearer token with Supabase Auth `getUser`.
- AI and document processing use server-side rate-limit RPCs. Bank SMS, upload, push, Group Trip and account deletion also call the server-side rate limiter.
- AI original-file access checks the current JWT user's storage path. Document conversion additionally checks owner metadata and exact storage path before downloading the private object.
- Document upload verifies the staged path, declared size and file signature before writing the final private object.
- Push dispatch checks a server-held cron secret before reading all user workspaces. Browser push subscription actions are scoped to the verified user.
- Group Trip member actions use device signatures and persisted nonces; state-changing actions require the device proof.
- Account deletion requires the literal confirmation `DELETE` and targets the verified JWT subject.
- The security migration revokes browser execution of the rate-limit RPC, grants it to `service_role`, forces RLS on key private tables, and sets document buckets private.

## Live verification still required

Run the following in the intended Supabase SQL Editor and inspect the results; do not assume repository migration files are already applied.

### RLS state

```sql
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

select schemaname, tablename, policyname, permissive, roles,
       cmd, qual, with_check
from pg_policies
where schemaname in ('public','storage')
order by schemaname, tablename, policyname;
```

Check every user-owned table for owner-scoped SELECT/INSERT/UPDATE/DELETE policies. Pay special attention to analytics, WhatsApp tables, trip tables, push subscriptions/deliveries, and any tables added after the hardening migration.

### Grants and buckets

```sql
select grantee, table_schema, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
order by id;
```

Confirm service-role-only RPC execution:

```sql
select routine_schema, routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'one_consume_rate_limit'
order by grantee;
```

### Required staging acceptance

- Run `node tests/two-account-live-isolation.mjs` with two dedicated staging user JWTs and no service-role credential.
- Verify each account cannot SELECT, UPDATE or DELETE the other account's rows; the live test covers cross-account SELECT, forged metadata INSERT, metadata UPDATE/DELETE denial, and Storage read/overwrite/delete denial by the other account. The staging bucket intentionally has no SELECT policy, including for its owner; the test does not attempt owner reads. CRUD coverage remains non-exhaustive across all core tables.
- Test CORS preflight from each approved origin and an unapproved origin, including `Origin: null`.
- Confirm expired/missing JWTs return 401 for authenticated functions.
- Confirm rate limits return 429 without leaking request content or credentials.
- Verify Edge Function deployed versions and JWT verification settings in Supabase Dashboard. No `supabase/config.toml` is present in this repository branch, so dashboard/deployment gateway settings cannot be inferred from source.
- Review secrets in Supabase Function Secrets; never copy service-role or Gemini credentials into GitHub files, frontend bundles or logs.

## Known limitations / follow-up

- A read-only inspection of the connected Supabase project confirmed that the nine existing core tables (`user_workspaces`, `user_documents`, `ai_chat_messages`, `tasks`, `notes`, `projects`, `expenses`, `student_brain_note_embeddings`, `profiles`) have RLS enabled and forced, with authenticated SELECT grants. The nonexistent `user_profiles` table is intentionally excluded. Policy definitions were inspected, but their effective behavior has not been proven with two real user JWTs. The live two-account script checks bidirectional SELECT for these nine tables; cross-account UPDATE/DELETE checks are focused on disposable document metadata, and Storage cross-account read/overwrite/delete denial checks are included. The staging bucket has no SELECT policy, even for the owner, so owner readback is intentionally not tested.
- Two-account live tests have not been run because dedicated staging user JWTs were not supplied.
- The two-account script performs cross-user UPDATE/DELETE attempts for a disposable document metadata row and read/overwrite/delete attempts for a private Storage object. It does not yet perform mutation tests for every core table; this is not exhaustive CRUD proof.
- Source-level tests cannot verify production secrets, live CORS behavior, deployed function versions, provider quota or real request limits.
- The repository's separate security hardening checklist retains CDN Subresource Integrity/self-hosting work as an open item; exact SRI hashes must be computed from the deployed bytes, never guessed.
