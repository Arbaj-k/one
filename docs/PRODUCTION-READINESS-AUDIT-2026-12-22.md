# One — production-readiness audit (2026-12-22)

Repository: https://github.com/Arbaj-k/one  
Working branch: `chore/full-project-cleanup-2026-12`  
Production Supabase project: `tcthrfpkydcmenxwajfg`

## Goal

Move One from an evolving MVP to a dependable app that real users can register for and use across supported devices. Preserve existing features and user data. Do not describe a feature as production-ready until its real user workflow, failure behavior, isolation, and recovery path have been verified.

## Safety boundary

This audit used read-only GitHub and Supabase inspection. No production SQL/DDL, data, Auth settings, migration ledger, Edge Function deployment, secrets, or production hosting configuration were changed. Do not run migration repair, db push, reset, or destructive schema changes to make repository history appear aligned.

## Current verified baseline

- The app is a static HTML/CSS/JavaScript web app; the root has no `package.json` build pipeline. The README's current run path is a static HTTP server.
- The README still describes One as an evolving MVP. It explicitly says browser-local data can be lost, cloud sync/cross-device merge is not a complete sync engine, original uploaded files may not be in JSON backups, and the app is not a hardened document vault.
- The production migration ledger contains 14 entries. The branch's migration directory does not contain a complete, replayable copy of the production history. See `SUPABASE-MIGRATION-RECONCILIATION.md`.
- The production project currently reports 13 active Edge Functions.
- The current PR head commit `de259d93104119eafca02b40d118e436bbce768b` has successful GitHub Actions runs for Student Brain quality checks, Student Brain regression smoke, and Secret safety scan. This verifies those workflows at that commit only; it is not proof that all user journeys or production integrations work.
- PR #151 remains draft. Keep it draft until migration provenance and the wider release-readiness gates are resolved.

## Supabase security findings — interpretation required

The Supabase project issue scan completed for security, performance, and health checks.

### Findings requiring action or explicit acceptance

1. **Leaked password protection disabled** — confirmed project-level warning. Enablement requires an Auth configuration change and should be handled as a separate, explicitly approved production setting change after reviewing the user impact.
2. **RLS enabled with no policies on eight tables** — these tables are currently deny-by-default for direct client access. The list is:
   - `google_integrations`
   - `google_oauth_states`
   - `one_api_rate_limits`
   - `one_trip_expenses`
   - `one_trip_groups`
   - `one_trip_members`
   - `one_trip_request_nonces`
   - `one_trip_transfers`

   This is not automatically a data leak. Verify which tables are intentionally accessed only through trusted Edge Functions/RPCs, and test that every function enforces caller identity and per-user/per-trip authorization. Do not add broad policies just to silence the advisor.
3. **Anonymous-access warning group** — 16 affected resources were reported. The inspected public policies show a mixture of authenticated-only owner policies, explicit deny policies for anon/authenticated clients, and a deliberate anonymous insert policy for usage analytics. Therefore the warning count must not be treated as 16 confirmed vulnerabilities. Complete policy/grant review for the remaining `cron` and `storage` resources and verify that anonymous analytics accepts only the intended minimal event payload.
4. **Unindexed foreign keys** — six findings, including Google OAuth state and Group Trip expense/group/transfer relationships. Assess query plans and add indexes only when the relationship and workload justify them.
5. **Unused indexes** — eleven findings. Do not remove indexes based only on an unused-index scan; low traffic and infrequent workflows can produce false candidates.

### Policies inspected

- Owner-scoped RLS policies were observed for notes, expenses, tasks, projects, profiles, user workspaces, user documents, AI chat messages, and semantic note embeddings.
- Document metadata policies bind rows to `auth.uid()`; insert/update checks also require a user-owned storage path.
- WhatsApp connection/message history is owner-scoped for reads; link codes are explicitly denied to direct anon/authenticated clients.
- Push delivery and push server configuration are explicitly denied to direct anon/authenticated clients.
- Push subscription policies inspected include owner-scoped SELECT and DELETE. Verify the create/update path through the deployed `one-push` function before considering the feature functional.
- Group Trip tables currently have no direct-client policies. The Edge Function authorization path is therefore a release-critical boundary, not an optional implementation detail.

## Edge Function authentication review

The deployed inventory includes functions with platform JWT verification disabled. This flag alone is not enough to conclude a function is public or unsafe: inspected `one-document-upload` and `student-brain-ai` versions explicitly parse a bearer token and call Supabase Auth `getUser(token)` before privileged work. Continue reviewing each function's method, CORS, webhook signature/cron secret, user identity, authorization scope, request limits, and service-role use. OAuth callbacks and provider webhooks may legitimately use non-user authentication, but must validate their own state/signature/secret.

No function was changed or redeployed during this review.

## Product-readiness gaps

The app cannot yet be represented as fully production-ready based on the available evidence. The following user journeys still need explicit end-to-end proof:

- New user signup, email verification, login, logout, password reset, session expiry, and account deletion.
- Two-user isolation: user A cannot read, update, delete, or infer user B's notes, tasks, projects, expenses, chat, workspace, documents, or push subscriptions.
- Workspace save/load, conflict handling, offline recovery, cross-device sync, and backup/restore without losing original uploaded files.
- Document upload quarantine, type/signature validation, OCR/JSON processing, retrieval, deletion, and failed-upload cleanup.
- AI responses with no matching context, invalid/expired sessions, rate limiting, oversized files, provider timeout/quota, and unavailable secrets.
- Group Trip creation, invite/join, approval, expense split, settlement, replay protection, and cross-trip isolation.
- Google OAuth connect/refresh/disconnect and token isolation.
- WhatsApp linking, webhook signature validation, duplicate-message handling, and account isolation.
- Android bank SMS ingestion, push subscription lifecycle, scheduler delivery, retries, and notification permission denial.
- Mobile and desktop navigation, keyboard/accessibility basics, PWA install/update, stale cache recovery, and visible errors instead of blank screens.
- Monitoring, privacy disclosures, retention/deletion behavior, and a recoverable support path.


## Backend mapping — first confirmed defect and correction

### Auth profile persistence

- The branch's `auth.js` called `user_profiles` after sign-in.
- A read-only production schema query confirmed there is no `public.user_profiles` table; production has `public.profiles` with `id`, `display_name`, `created_at`, `updated_at`, and `workspace_data`.
- Production has owner-scoped INSERT, SELECT, and UPDATE policies on `profiles` (authenticated role, `auth.uid() = id`).
- This means the sign-in profile upsert was targeting a nonexistent relation and could fail silently because the code only logged a redacted warning.
- **Correction committed on the cleanup branch:** `auth.js` now upserts `profiles`, preserving the existing payload and `onConflict: 'id'`. No production schema or data was changed.
- Commit: `38425eb0b9e2008e9184af55d245ba3c1c05990d`.
- CI has not yet reported a run for this commit; do not mark the fix verified until the auth/regression workflows pass.

### Edge Function auth boundary map — source inspection only

| Deployed function | Supabase JWT gateway | Additional source-level check observed | Next verification |
|---|---:|---|---|
| `student-brain-ai` | Off | Parses bearer token, validates with `auth.getUser`, applies per-user and IP rate limits | Live request tests, CORS/origin, provider failure and rate-limit tests |
| `one-group-trips` | Off | Create action validates a user bearer; trip member actions use hashed member tokens, device signatures, nonces and rate limits | Full invite/join/approval/settlement and cross-trip isolation tests |
| `one-document-upload` | Off | Validates bearer with `auth.getUser`, constrains user staging path, checks size and file signature, applies rate limit | Real upload/quarantine/retry/cleanup and storage-policy tests |
| `one-push` | Off | User actions validate bearer; dispatcher checks a stored cron secret; public-key config is separately rate-limited | Secret rotation, unauthorized dispatch, subscription lifecycle and delivery tests |
| `google-oauth-callback` | Off | OAuth callback is a GET callback; inspect state validation, redirect allowlist and token exchange on live provider test | Replay/state-expiry, CSRF, redirect and token-isolation tests |
| `whatsapp-webhook` | Off | Verifies Meta HMAC signature over raw request body | Invalid signature, replay/deduplication and account mapping tests |
| `google-integrations` | On | Validates bearer with `auth.getUser`; filters status/disconnect by authenticated user id | Provider lifecycle and encrypted-token access tests |
| `google-oauth-start` | On | Validates bearer with `auth.getUser` | OAuth state binding, expiry and redirect tests |
| `account-delete` | On | Validates bearer with `auth.getUser`; rate limits, revokes session and deletes user | Full data/storage cascade and restore/retention tests |
| `bank-sms-sync` | On | Validates bearer with `auth.getUser`; rate limits before ingestion RPC | Duplicate/replay and account-isolation tests |
| `document-json` | On | Validates bearer with `auth.getUser`; rate limits document conversion | MIME/size, provider failure, output validation and user isolation tests |
| `super-worker` | On | Validates bearer with `auth.getUser` | Enumerate all actions and verify per-action authorization |
| `smooth-endpoint` | On | Uses Supabase server wrapper with publishable/secret auth modes | Confirm whether this sample endpoint is intentionally deployed and whether it is referenced |

**Interpretation:** `verify_jwt = false` is not by itself proof of an unauthenticated vulnerability. Several functions implement their own bearer, device-token, cron-secret, OAuth-state, or webhook-signature validation. Conversely, a source-level check is not proof that all action branches are secure. Each action needs negative and cross-account tests.

### Remaining integration mapping

The homepage code directly invokes `one-document-upload`, `document-json`, and `one-push`; account flows invoke `account-delete`; Google integration module invokes `google-oauth-start` / `google-integrations`. Further mapping is still needed for all lazy-loaded modules and every RPC/table caller. No other backend behavior is certified by this partial pass.

## Release gates

1. Recover and verify the original SQL for the nine production-only migrations; do not reconstruct them from current schema snapshots.
2. Map every frontend call to its deployed Edge Function/RPC/table, including authentication and authorization requirements.
3. Complete two-account isolation tests against a non-production environment.
4. Complete the workflows listed above using browser automation and real configured test accounts/services; record unavailable integrations as blocked, not passed.
5. Resolve confirmed security findings and document intentional deny-by-default patterns.
6. Verify backup/restore and data-deletion behavior, including uploaded file storage.
7. Run the complete CI suite on the final candidate commit and separately verify deployed production behavior.
8. Only then prepare a release candidate. Production schema/Auth/function changes require a reviewed, reversible plan and explicit approval.

## Status

**Audit in progress — not production-ready certified.** The successful CI runs at the current PR head are a useful baseline, not a release sign-off. The next implementation work should prioritize migration provenance and backend authorization mapping, followed by two-account isolation and core user journeys.
## Two-account RLS probe — production rollback-only verification (2026-12-22)

A controlled SQL probe was run against the production database using two existing Auth user IDs and synthetic marker-only rows. All setup and probe operations were enclosed in an explicit transaction and ended with ROLLBACK. No user-owned content was selected or returned, and no synthetic rows were retained.

### Observed results

| Table | User A sees own synthetic row | User A cannot see User B rows | Cross-owner write attempt |
|---|---:|---:|---|
| notes | 1 | 0 | UPDATE returned 0 rows |
| tasks | 1 | 0 | DELETE returned 0 rows |
| expenses | 1 | 0 | UPDATE returned 0 rows |
| ai_chat_messages | 1 | 0 | DELETE returned 0 rows |
| user_documents | 1 | 0 | UPDATE returned 0 rows |
| user_workspaces | 1 | 0 | UPDATE and DELETE returned 0 rows |

The probe confirms the tested owner predicates prevented User A from reading or changing User B's synthetic rows in those tables. user_documents checks also include a user-prefixed storage path.

### Important limits

- This is a direct Postgres RLS/role simulation, not a browser-driven test using two independently authenticated sessions or a test of every deployed Edge Function.
- The profiles probe did not find a profile row for the selected workspace owners, so profile row visibility was not proven by this run. The live policy definition is owner-scoped; direct DELETE was denied at the SQL privilege layer. Profile creation/update still needs a real Auth-session test.
- The probe did not cover Storage object downloads, signed URLs, upload staging, push subscriptions, Google OAuth tokens, WhatsApp, Group Trip member-token flows, or service-role Edge Function paths.
- The production transaction was rolled back. No migration, policy, grant, Auth setting, Edge Function, or persistent row was changed.

**Result:** Core table-level owner isolation passed for the six listed tables in this limited probe. Full two-account release gate remains **incomplete** until separate browser sessions and all privileged/backend paths are tested in staging.
## Canonical-domain CORS correction — source committed, deployment pending

The app's domain redirect sends both the GitHub Pages project URL and the Cloudflare Pages preview domain to https://onebuddy.cv. The deployed source allowlists for student-brain-ai, one-document-upload, and document-json previously omitted that canonical origin while allowing the redirect source origins. This is a concrete configuration mismatch that can block browser requests from the canonical site at the CORS boundary.

Source correction committed on this branch: https://onebuddy.cv was added to all three Edge Function CORS allowlists. A regression assertion was also added to tests/dependency-audit.cjs so the canonical origin must remain present in each function and match the redirect target.

Commits: 50a261e (AI CORS), 4624ca8 (document upload CORS), 2e5cea8 (document JSON CORS), 1c6ce81 (regression guard).

**Not deployed:** Supabase Edge Functions were not redeployed. The source fix is not live until reviewed and deployed. GitHub Actions did not yet report workflow runs for the latest test-guard commit at the time of this update. Live browser verification from https://onebuddy.cv remains pending.
## Approved Edge Function deployment and workflow test handoff — 2026-12-22

The user explicitly approved production deployment of the three canonical-origin CORS corrections. The exact committed sources from PR branch head 42f049a5bb02e14c52ad72acc94cd62d7cbb51e6 were deployed to Supabase project tcthrfpkydcmenxwajfg:

| Function | Deployed version | Status |
|---|---:|---|
| student-brain-ai | 45 | ACTIVE |
| one-document-upload | 11 | ACTIVE |
| document-json | 24 | ACTIVE |

All three deployed sources were re-read from Supabase after deployment and confirmed to include https://onebuddy.cv in the CORS allowlist. Existing verify_jwt=false settings were preserved; the functions perform their own session validation in source. No secrets were read or changed.

### Workflow audit handoff

Frontend source confirms these production paths:
- Workspace sync: user_workspaces read/update/insert with owner ID filtering and revision handling.
- Document upload: browser uploads to private staging, invokes one-document-upload with the current access token, then checks the returned final storage path and syncs metadata.
- Document JSON: browser invokes document-json with the current access token.
- Ask One: invokes student-brain-ai; server validates the token, applies per-user/IP rate limits, and resolves any requested private document only under the authenticated user's storage prefix.

**Not yet end-to-end verified:** No live user-owned note/task/expense/document was created or modified in this phase. No two independent browser sessions were used. Gemini was not called with a real user request. Document upload/JSON conversion was not run against a real file. Workspace sync, local action mutation and cross-account Storage/signed-URL denial still need staging test accounts and disposable test fixtures. Therefore these workflow checks remain **pending**, not passed.

GitHub Actions had not reported a workflow run for the latest PR head at the time of this update. The PR remains draft; no database migration or Auth setting was changed.

## Auth profile schema reconciliation — 2026-12-23

A read-only production schema check confirmed that `public.profiles` exists with columns `id`, `display_name`, `created_at`, `updated_at`, and `workspace_data`. `public.user_profiles` is absent. The production migration ledger also does not contain version `202611050001`, although the repository contains `supabase/migrations/202611050001_user_profiles.sql`.

- Runtime auth profile upsert now targets the production `public.profiles` table.
- Authentication guardrails and cloud-sync regression assertions were aligned to the verified production schema.
- Do not apply the unrecorded `user_profiles` migration or change the migration ledger as a shortcut. First establish the provenance of the migration and whether the profile table was intentionally consolidated/renamed.
- This schema verification was read-only; no production DDL or user data was changed.
