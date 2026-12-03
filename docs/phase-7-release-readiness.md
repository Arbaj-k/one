# Phase 7.6 — Release Readiness

Last reviewed: 2026-12-04

This checklist is a release gate, not a statement that production is ready. A checkbox is complete only when its evidence is recorded for the exact candidate commit.

## Current release state

**Status: HOLD — do not release yet.**

- Phase 7 PRs #108–#112 are closed and merged in their dependency chain; #108 is on `main`, while #109–#112 were merged into the successive Phase 7 branches. PR #113 consolidates the release candidate for review against `main`.
- PR #113 was last compared with `main` at commit `fda70f2ab69304a85d43625e6d8c764acd081b02`: its branch is 33 commits ahead and 41 behind. Reconcile the candidate with current `main` and resolve conflicts before treating it as merge-ready.
- The final checks recorded for the Phase 7.5–7.6 chain passed, but PR #113's current head must receive fresh required checks after integration updates.
- Live two-account Supabase isolation remains skipped by user choice; distinct staging Account A/B JWTs were not supplied. Do not mark this gate passed.
- Production `student-brain-ai` is deployed as v37. The exact Gemini smoke prompt returned the expected response through fallback, while the primary `gemini-3.8-flash` candidate returned HTTP 503. Primary-model availability remains unresolved; dedicated staging fallback verification is still pending.
- Real-device mobile, screen-reader, keyboard-only and reduced-motion acceptance is pending.
- Supabase analytics retention/purge behavior and dashboard Auth settings remain unverified.

## Gate 1 — Source and CI

- [ ] Review the exact release commit and its complete diff.
- [ ] Merge the stacked Phase 7 PRs in dependency order; do not bypass a failing or skipped dependency.
- [ ] All required CI jobs pass on the final candidate SHA: syntax, smoke, performance budgets, AI contract, analytics privacy, auth, SEO, cloud sync, accessibility/mobile, browser regression and secret scan.
- [ ] Confirm no workflow was skipped because its target base branch is absent from the workflow trigger list.
- [ ] Confirm the production Pages build is for the intended main commit and completes successfully.
- [ ] No unresolved merge conflicts, stale test assertions or unreviewed generated files.

## Gate 2 — Data safety and privacy

- [ ] Export a fresh backup and verify that it can be parsed before release.
- [ ] Run restore success and quota-failure browser tests; verify the previous workspace remains recoverable.
- [ ] Test a real low-storage device/browser where practical; CI quota simulation alone is not equivalent.
- [ ] Run authenticated two-account RLS and private Storage isolation tests with two distinct staging users.
- [ ] Verify Storage ownership, account switching, guest mode, offline recovery and cross-device sync on staging.
- [ ] Verify analytics consent is off by default, opt-out blocks future events, and server-side retention/deletion behavior is documented and verified.
- [ ] Confirm no service-role key or Gemini secret is present in client assets or repository history.

## Gate 3 — AI and service integrations

- [ ] Deploy reviewed Edge Function code to a dedicated staging Supabase project first.
- [ ] Configure staging Gemini secret through Supabase secrets; never commit or paste secrets into chat.
- [ ] Run the staging Gemini smoke test and separately verify model discovery, fallback after 404/5xx, timeout recovery, quota handling and safe error messages.
- [ ] Verify authenticated requests, CORS allowlist, rate limits, file-size/MIME checks and redacted logs.
- [ ] Confirm production function version and model availability before any production Edge Function update.
- [ ] Do not claim live fallback success from static guardrails or historical HTTP 200 requests.

## Gate 4 — Accessibility, usability and performance

- [ ] Complete keyboard-only navigation, visible focus and skip-link checks.
- [ ] Test screen-reader labels, navigation landmarks, dynamic status announcements and dialogs.
- [ ] Test mobile widths, touch targets, safe-area insets, theme controls and More navigation on real iOS/Android browsers.
- [ ] Verify reduced-motion and forced-colors modes.
- [ ] Check production asset budgets and compare real-device loading, interaction latency and memory against baseline.
- [ ] Confirm no critical console errors or broken routes in the production smoke pass.

## Gate 5 — Production deployment

1. Freeze the candidate commit and record its SHA.
2. Confirm a successful preview deployment for that exact SHA.
3. Run the full CI and staging acceptance gates above.
4. Export/verify a current backup and confirm the rollback owner and communication plan.
5. Merge only after explicit approval; deploy only after explicit approval.
6. Verify production HTML, security headers, critical assets, sign-in, Guest Mode, backup/restore, navigation and one read-only AI request.
7. Record deployment ID, URL, commit SHA, timestamps, test results and any known limitations.

## Rollback plan

### Cloudflare Pages static app
- Keep the last known-good production deployment ID and commit SHA in the release record before deploying.
- If production smoke checks fail, use Cloudflare Pages deployment history to roll back/promote the last known-good deployment; do not rebuild an unreviewed branch as a rollback.
- Re-run the production health workflow and confirm the restored HTML and critical assets.

### Supabase Edge Functions
- Do not deploy Edge Functions as part of a static Pages rollback.
- Before changing a function, retain the exact last-known-good source/version and environment configuration reference.
- If a function update fails acceptance, redeploy the last-known-good function source through the approved Supabase deployment process, then verify its deployed version and logs.
- Never put service-role keys or Gemini secrets in source control or rollback notes.

### Database and user data
- Prefer backward-compatible, additive migrations. Do not assume a Pages rollback reverses a database migration.
- Do not run destructive schema/data changes as part of a front-end release.
- Preserve user backups and validate recovery before any schema rollback. For irreversible data changes, stop and use a reviewed recovery plan rather than improvising SQL in production.

## Release record template

Record the following for each production release:

- Candidate commit SHA:
- Pages deployment ID / URL:
- Supabase Edge Function versions changed:
- CI run links and final conclusions:
- Staging two-account test evidence:
- Gemini fallback test evidence:
- Backup/restore evidence:
- Accessibility/mobile evidence:
- Production smoke result:
- Rollback deployment ID:
- Known limitations and approver:

## Consolidated release candidate

- Integration review: [PR #113](https://github.com/Arbaj-k/one/pull/113), targeting `main`.
- It consolidates Phase 7.1–7.6 in dependency order so the complete release candidate can be tested as one diff.
- The underlying Phase 7.5–7.6 branch's final CI run passed, including browser regression tests and the secret safety scan.
- PR #113 itself must receive fresh required checks on its own head SHA before it can be considered merge-ready.
- This integration PR is review-only: no merge or production deployment is implied.
