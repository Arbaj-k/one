# Phase 7 clean integration status

Reviewed: 2026-12-04

## Integration base

- Integration branch: `phase-7-clean-integration`
- Base commit: `fda70f2ab69304a85d43625e6d8c764acd081b02` (current `main` after finance insights PR #124).
- The older `phase-7-release-candidate` branch is divergent from current main and is not safe to merge wholesale.
- This branch began as a clean copy of current main and now includes the uploaded Workspace Upgrades implementation (Focus Timer, task subtasks, habits/streaks, command palette, category budgets, receipt-to-expense helpers and Udhaar reminders). The separate Phase 7 release-candidate workstreams below have not yet been ported.

## Current integration status

- Workspace Upgrades are committed on this branch and proposed in [draft PR #125](https://github.com/Arbaj-k/one/pull/125).
- The timer countdown is browser-local and scoped to the active workspace; completed sessions are stored in the workspace data model.
- Habits, focus sessions and category budgets are included in migration, generic sync, deletion tracking and backup validation.
- CI now checks the upgrade runtime syntax, static feature contracts and the existing performance budget. Latest candidate checks are still running; manual browser/device acceptance remains pending.
- The Android SMS companion and its workflow were already present on current main, so the uploaded snapshot did not require a duplicate port of those files.

## Remaining Phase 7 integration sequence

1. Reconcile each Phase 7 feature against this current mainline rather than merging the stale stacked release-candidate branch.
2. Port and review independent performance and accessibility changes; update HTML/CSS integration points deliberately.
3. Port transactional backup/restore recovery changes and their tests; verify they preserve the current guest-first data model.
4. Port AI evaluation fixtures and static contract checks. Treat them as static guardrails only, not proof of live Gemini quality or fallback.
5. Port opt-in analytics changes and privacy checks. Verify the current production schema/RLS and admin RPC separately; client tests cannot establish server policy.
6. Reconcile release-readiness docs and rerun every required workflow on the final candidate SHA.

## Explicitly excluded

- The 90-day analytics retention migration and scheduled purge are excluded from this integration branch. Production migration, cron scheduling, and deletion require separate review and explicit approval.
- No Supabase production deployment, schema change, scheduled job, or customer-data mutation is authorized by this branch.
- Real two-account RLS isolation remains unverified because separate staging accounts/JWTs were not created.
- Production Gemini remains deployed as v37. Historical smoke returned the expected response through fallback, while the primary `gemini-3.8-flash` candidate returned HTTP 503; this does not establish primary-model availability.

## Release gate

Keep the candidate on HOLD until code is ported, conflicts are resolved, all CI checks pass on its exact head SHA, and manual staging/device checks are recorded. Merge and deployment remain separate approval steps.
