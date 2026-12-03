# Phase 6 — Module 6 Release Readiness

## Release decision

**Current decision: NOT READY FOR PRODUCTION RELEASE.**

The Phase 6 branch contains additional code and automated regression guards, but several release-critical checks require live Supabase/Gemini credentials, two isolated staging users, and real browser/device validation. Do not treat a green source-level CI run as production sign-off.

## Current verification matrix

| Area | Repository / automated evidence | Live acceptance | Status |
|---|---|---|---|
| Guest-first startup | `guest-offline-regression.cjs` | Fresh browser profile, reload and storage persistence | Automated source guard; browser suite pending |
| Optional account/cloud sync | `cloud-sync-regression.cjs`, `guest-offline-regression.cjs` | Sign-in, sign-out, account switch, reconnect and multi-device | Partial; real accounts/devices pending |
| Offline recovery | Source guard + browser regression | Edit offline, close/reopen browser, reconnect and verify no lost/duplicate writes | Not fully verified |
| Backup/restore | `backup-restore-regression.cjs` | Restore real export, malformed backup, attachment hashes, low-storage and interrupted write | JSON export now embeds original files (32 MB aggregate / 12 MB per file) with SHA-256 verification; real browser storage/quota tests pending |
| AI citations/privacy | Phase 5 regression tests | Test real uploaded documents with privacy toggles and two accounts | Staging pending |
| Gemini integration | `gemini-integration-guardrails.cjs` | Valid key, quota, timeout fallback and deployed function version | Live pending |
| RLS/account isolation | `security-audit-regression.cjs`, `two-account-live-isolation.mjs` | Two-account live SELECT checks across nine existing core tables; document metadata INSERT/UPDATE/DELETE denial and private Storage cross-account read/overwrite/delete denial checks | Static guards pass; live SQL inspection confirmed RLS enabled/forced and authenticated SELECT grants on nine tables; two-account JWT test remains pending |
| Edge Function security | Security source guard | JWT expiry, CORS origins, rate limits, deployed secrets and logs | Source audit only |
| Browser/mobile UX | Playwright browser regression | Real Android/iOS and desktop smoke checks | CI browser run pending; real devices pending |
| Release/deployment | PR and workflow metadata | Review, approve, merge, deploy, smoke test, rollback readiness | Not approved / not deployed |

## Mandatory release blockers

Do not mark the release ready until all of these are completed:

1. **CI green on the final PR head.** Every quality-check job, including Playwright browser regression, must finish successfully. Secret safety scan must also pass on the same SHA.
2. **Two-account isolation.** Use two dedicated staging accounts. Verify cross-account SELECT, forged INSERT, UPDATE and DELETE are denied for every user-owned table in scope, and private Storage objects cannot be read, overwritten or deleted by the other account.
3. **Live Supabase verification.** Inspect applied RLS policies, table grants, storage bucket visibility, RPC execution grants, Edge Function deployed versions and JWT verification settings.
4. **Live Gemini verification.** Confirm a valid authenticated request, missing JWT, invalid input, rate limit, controlled timeout/fallback and provider error handling against staging.
5. **Browser recovery.** Test guest data after reload, offline edits followed by reconnect, duplicate prevention, account switching, browser restart, and storage quota failure.
6. **Backup integrity.** Test an actual export/restore cycle with original binary attachments, verify SHA-256 hashes, and exercise interrupted writes and low-storage rollback.
7. **Security operations.** Confirm secrets exist only in the intended server-side secret store; inspect redacted logs; verify CORS from both approved origins and rejection of unapproved and `null` origins.
8. **Human release approval.** Review the diff and known risks, then explicitly approve merge and deployment. Neither is authorized by this checklist.

## Pre-release smoke test

Use a clean staging deployment and a disposable test account.

- [ ] Open the app in a fresh browser profile without signing in.
- [ ] Create a note, task and project; reload and confirm local data remains.
- [ ] Sign in and verify only that account's workspace is loaded.
- [ ] Go offline, edit records, close/reopen the app, reconnect and confirm changes sync once.
- [ ] Switch accounts and confirm no workspace content crosses account boundaries.
- [ ] Export a backup, restore it into a clean test workspace, and compare record counts and attachment hashes.
- [ ] Upload a harmless test document and ask an AI question with file sharing enabled; verify citations resolve to that document.
- [ ] Disable Files and extracted text; repeat the question and verify the app blocks document context and citations.
- [ ] Verify a second account cannot access the first account's workspace, document metadata or Storage object.
- [ ] Verify browser console and server logs contain no API keys, bearer tokens, prompts or private document content.
- [ ] Check desktop and mobile layout, PWA install, offline shell and primary navigation.
- [ ] Confirm rollback procedure and previous known-good deployment are available.

## Known risks not closed by Phase 6 source changes

- JSON backup version 2 includes original binary document attachments as Base64 with SHA-256 verification (32 MB aggregate / 12 MB per file, 48 MB JSON cap). Large archives can consume substantial browser memory; verify on target devices and storage quotas before release.
- Restore rollback is best-effort across browser storage APIs; it cannot guarantee atomicity if rollback itself fails or storage is exhausted. Attachment restore is staged in IndexedDB and prior colliding file blobs are retained for rollback.
- Two-account live test covers cross-account SELECT filtering for nine existing core owner-scoped tables, forged metadata INSERT, disposable document-metadata UPDATE/DELETE denial, and private Storage cross-account read/overwrite/delete denial. Mutation tests are not exhaustive across every table. A read-only production SQL inspection confirmed RLS is enabled and forced and authenticated SELECT grants exist on those nine tables, but effective policy behavior still requires the staging test with two valid user tokens.
- No live Supabase policy/grant inspection or two-account run has been completed in this work.
- Gemini source guards do not prove deployed credentials, model availability, quota or fallback behavior.
- CI passing does not replace real Android/iOS testing, browser crash/reconnect testing or a staging acceptance run.
- CDN Subresource Integrity/self-hosting work remains open in the security hardening checklist; never use guessed SRI hashes.

## Final handoff

When blockers are closed, record the final commit SHA, CI run URLs, staging test date, Supabase migration state, deployed Edge Function versions, browser/device matrix, and approver. Only then change the release decision to READY. This document itself does not authorize merge or deployment.
