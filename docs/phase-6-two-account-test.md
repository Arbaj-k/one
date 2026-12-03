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
- `user_workspaces`, `user_documents`, `ai_chat_messages`, `tasks`, `notes`, `projects`, `expenses`, `student_brain_note_embeddings`, `profiles`, and `user_profiles` owner-scoped queries are filtered in both directions;
- A cannot insert document metadata with B's owner ID;
- A can upload one disposable PNG-signature object to its own private staging folder;
- B cannot retrieve that object;
- the disposable object is deleted by A in a `finally` block.

A successful run prints one PASS line per check and exits non-zero on any failed assertion.
It does not create, update, or delete a workspace or document belonging to either account. Mutation testing is currently performed against a disposable `user_documents` row and a private Storage object.
The staging object is the only temporary write; if cleanup itself fails, the exact object
path is printed in the assertion error for manual removal.

## Interpretation and limits

This verifies the deployed project's authenticated REST/Storage policy behavior using two
real user JWTs. It does not replace browser UI testing, test every table, or verify AI
Edge Function authorization. Run against a staging project first. Review the project
Storage policies and bucket configuration if the upload or cleanup preconditions fail.
