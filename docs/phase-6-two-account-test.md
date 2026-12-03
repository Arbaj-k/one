# Phase 6: live two-account isolation check

Run this only against a non-production test project or with two dedicated test accounts.
The script uses each user's normal access token and the public anon key. **Never use
a service-role key**, and never commit tokens or put them in source control.

## Required environment

- `SUPABASE_URL`: project URL (HTTPS)
- `SUPABASE_ANON_KEY`: publishable/anon key
- `TEST_USER_A_ACCESS_TOKEN`: access token for test account A
- `TEST_USER_B_ACCESS_TOKEN`: access token for test account B

Both accounts must already exist and have valid, non-expired sessions.

## Run

```sh
node tests/two-account-live-isolation.mjs
```

The script checks:
- both tokens resolve to distinct Auth users;
- `user_workspaces`, `user_documents`, `ai_chat_messages`, `tasks`, `notes`, `projects`, `expenses`, `student_brain_note_embeddings` and `profiles` owner-scoped queries are filtered in both directions;
- A cannot insert document metadata with B's owner ID;
- A can upload one disposable PNG-signature object to its own private staging folder;
- B cannot retrieve that object;
- the disposable object is deleted by A in a `finally` block.

A successful run prints one PASS line per check and exits non-zero on any failed assertion.
It does not create, update, or delete a workspace or document belonging to either account. Mutation testing is currently performed against a disposable `user_documents` row and a private Storage object (without assuming a SELECT policy on the staging bucket).
The staging object is the only temporary write; if cleanup itself fails, the exact object
path is printed in the assertion error for manual removal.

## Interpretation and limits

This verifies the deployed project's authenticated REST/Storage policy behavior using two
real user JWTs. It does not replace browser UI testing, test every table, or verify AI
Edge Function authorization. Run against a staging project first. Review the project
Storage policies and bucket configuration if the upload or cleanup preconditions fail.

## Run securely from GitHub Actions

A manual-only workflow is available at `.github/workflows/two-account-staging.yml`. It runs the live test against staging and does not run on ordinary pushes or pull requests.

Before dispatching it, add these repository Actions secrets (Settings → Secrets and variables → Actions → New repository secret):

- `STAGING_SUPABASE_URL`: the staging project URL
- `STAGING_SUPABASE_ANON_KEY`: the staging project's anon/publishable key
- `STAGING_TEST_USER_A_ACCESS_TOKEN`: a fresh normal access token for disposable test account A
- `STAGING_TEST_USER_B_ACCESS_TOKEN`: a fresh normal access token for a different disposable test account B

Use staging accounts with disposable data only. Do not use a service-role key, production user tokens, or paste credentials into chat, issues, source files, workflow inputs, or logs. Tokens expire; refresh the secrets before dispatch if needed. Then open Actions → “Two-account Supabase staging isolation” → Run workflow and select `phase-6-production-readiness`.

The workflow checks that all four secrets are present and runs the script using only the two users' normal JWTs. It creates and cleans up temporary test data. A passing run is evidence for the tested staging project and schema at that time; it does not establish production isolation.
