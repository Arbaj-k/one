# ONE repository cleanup — audit and execution log

Date: 2026-12-22
Repository: https://github.com/Arbaj-k/one
Base: main at 052f3ef190b72bf7cc6990bbc7d0ebd0933d1422
Working branch: chore/full-project-cleanup-2026-12

## Safety boundary

This cleanup is isolated from `main`. No production deployment, database migration, Supabase function deployment, data deletion, secret rotation, or destructive asset deletion is authorized by this branch. Preserve existing user data, authentication, RLS, backups, integrations, PWA behavior, and all shipped product features.

## Phase 1 — repository inventory (completed)

- Recursive Git tree inventory: 196 tracked paths.
- Static root app, docs, Android companion, Cloudflare edge API, Supabase functions/migrations, and tests are present.
- Homepage loads 20 JavaScript entries and 12 stylesheets.
- Large shared files observed: `app.js` ~443 KB, `styles.css` ~218 KB, `kuro-theme.css` ~110 KB.
- CSS files have overlapping selectors and responsive/reduced-motion media queries. This is evidence of cascade overlap, not proof that any stylesheet is unused.
- Current root appears to be a static HTML/CSS/JS app; README says no root package install/build is required for basic frontend.

## Phase 1 — risk and dependency findings

### Homepage runtime dependencies

The current `index.html` references:
- `kuro-theme-init.js`
- `ga4.js`
- Supabase JS CDN UMD bundle
- `document-extractor.js`
- `supabase-client.js`
- `integrations.js`
- `google-integrations.js`
- `collaboration.js`
- `workspace-upgrades.js`
- `app.js`
- `workspace-intelligence.js`
- `analytics.js`
- `auth.js`
- `profile.js`
- `commands.js`
- `one-commands.js`
- `ask-one-command-ui.js`
- `voice.js`
- `kuro-shell.js`
- `pwa-init.js`

Do not remove these based on file names or apparent overlap. Each is loaded by the production entrypoint and requires symbol-level/runtime dependency tracing before any consolidation.

### CSS

The homepage references 12 stylesheets: `styles.css`, `integrations.css`, `collaboration.css`, `kuro-theme.css`, `ui-visibility.css`, `ask-one-page-fix.css`, `quality-guardrails.css`, `profile.css`, `workspace-upgrades.css`, `stitch-mobile-home.css`, `clean-flat-ui.css`, and `ask-one-ux.css`.

Several layers repeat selectors (especially Kuro shell, chat, cards, and responsive rules). They may intentionally override earlier rules. Consolidation must preserve computed styles in light/dark themes and mobile/desktop layouts. No stylesheet has been deleted in this audit.

### Backend inventory

Supabase migrations:
- 202611050001_user_profiles.sql
- 202611050002_cloud_data_foundation.sql
- 202611120000_one_push_subscriptions.sql
- 202611120001_one_push_deliveries.sql
- 202611210001_allow_heic_heif_documents.sql
- 202611220001_group_trip_settlement.sql
- 202611220002_group_trip_member_approval.sql
- 202611220003_security_isolation_rate_limits_document_quarantine.sql
- 202612040001_google_workspace_oauth.sql
- 202612050001_google_oauth_foundation.sql

Supabase Edge Functions:
- account-delete
- bank-sms-sync
- document-json
- google-integrations
- google-oauth-callback
- google-oauth-start
- google-oauth
- one-document-upload
- one-group-trips
- one-push
- student-brain-ai
- whatsapp-webhook

These are security- and data-sensitive. No migration or function was removed or rewritten without schema, invocation, RLS, and deployment evidence.

### Tests and automation

Existing tests include smoke, regression, browser regression, performance, SEO, auth guardrails, account-delete guardrails, cloud schema/sync, Google OAuth, Gemini fallback, WhatsApp webhook, document and workspace feature coverage, and Cloudflare edge tests.

Workflow files:
- android-sms-companion.yml
- pages-health.yml
- quality-checks.yml
- regression-smoke.yml
- secret-scan.yml

Latest observed workflow results associated with base commit 052f3ef190b72bf7cc6990bbc7d0ebd0933d1422:
- Secret safety scan: success.
- Student Brain quality checks: failure.
- Student Brain regression smoke: failure.

Failure logs must be inspected before claiming tests pass or changing assertions. Do not weaken/remove tests just to get a green result.


## Baseline CI failure root cause and first fix

The failing quality and regression workflows were traced to the same assertion in `tests/regression-smoke.mjs` (line 680): the index must use a CSP meta policy and must not contain a bare inline `<script>` bootstrap. The current index had a legacy inline domain redirect before its CSP meta tag. The surrounding security guardrails passed before this assertion.

A branch-only fix was applied:
- Added `domain-redirect.js` as a same-origin external script.
- Replaced the inline redirect in `index.html` with `<script src="domain-redirect.js"></script>`.
- Kept the existing redirect host/path/query/hash behavior.
- No test was weakened or removed.

The branch fix has not yet been validated by a new GitHub Actions run. Syntax and browser behavior must be confirmed before merging. In particular, verify the GitHub Pages `/one` path rewrite and canonical host redirects.

## Execution status

| Phase | Status | Notes |
|---|---|---|
| 1. Full repository inventory | Complete | Tree, entrypoint, CSS, backend and workflow inventories recorded |
| 2. JavaScript cleanup | Dependency audit added | All 24 root-level runtime JS files are reachable from the homepage, an explicit lazy loader, or the service-worker registration; a CI guard now prevents orphan root JS files. Full internal symbol-level deduplication remains |
| 3. CSS/HTML cleanup | Targeted duplicate removed | Removed one exact duplicate mobile topbar rule from ui-visibility.css; all 12 root stylesheets are referenced by index.html. CI now checks exact duplicate rules across separate stylesheets within the same media/layer context. Broader cascade redesign still needs visual regression |
| 4. Backend cleanup | Production migration evidence mapped | Added a content-level migration reconciliation report; no production schema/history changes. Remaining local/production migration drift is documented and blocked from unsafe repair/push |
| 5. Assets/dependencies | Partial | Homepage entrypoint and lazy modules checked against PWA precache; broader unused-asset and dependency audit remains |
| 6. Complete testing | Green on latest observed SHA | Quality, regression-smoke and secret-scan workflows passed on `7544b41688c9515012d4cf3f0db9f3b5d96ad1c8`; browser regression included |
| 7. PR/deployment | Draft PR open | No production deploy; continue remaining audits before marking ready or merging |

## Required next work

1. Retrieve failing workflow job logs and identify exact failing tests.
2. Build a reference graph for JS imports, globals, event handlers, HTML script order, CSS selectors, service-worker precache/runtime caching, manifest icons, and asset URLs.
3. Read all Supabase migrations and function sources; map every table, RPC, secret, trigger, and frontend caller.
4. Review all open PRs for overlap, stale branches, and dependencies before merging or closing anything.
5. Make small, reversible cleanup commits on this branch only.
6. Run existing tests plus syntax, link/asset, accessibility, mobile/desktop, theme, PWA update/offline, auth isolation, backup/restore, and integration tests.
7. Open a PR only after a meaningful tested diff exists. Production deploy and DB changes remain separate approvals.

## Explicit non-goals

- No feature removal or redesign.
- No changes to data formats or local-storage keys without a migration plan.
- No weakening auth, RLS, OAuth state/PKCE, webhook signature, rate-limit, account deletion, or document quarantine controls.
- No fake test success, no broad test skips, and no production deployment from an unverified branch.


## Follow-up execution findings (2026-12-22)

### PWA cache completeness

- Bumped the service-worker cache namespace from v44 to v45 so existing clients can receive the updated shell.
- Added same-origin assets referenced by the homepage but absent from the explicit precache list: domain redirect, integration/collaboration/theme-overrides stylesheets, integration and Google integration modules, collaboration, workspace-upgrades, Ask One command UI/reply actions, and GA4 bootstrap.
- Kept all existing cache strategies and security checks intact. This is a cache-coverage fix, not an offline guarantee for third-party APIs or authenticated Supabase data.

### Canonical domain consistency

- Confirmed the homepage and CNAME use `https://onebuddy.cv/`, while secondary public pages, sitemap, robots.txt and llms.txt still referenced the old GitHub Pages base URL.
- Updated the public feature, guide, comparison, legal and sitemap/crawler URLs to the canonical custom domain.
- Updated the SEO guardrail's expected base URL to the live canonical domain. The test remains enabled and continues checking page metadata, sitemap and crawler policy.

### Backend duplicate-candidate review

- The two Google OAuth migrations create parallel schema families: `one_google_oauth_states` / `one_google_connections` and `google_oauth_states` / `google_integrations`.
- Current browser code calls `google-oauth-start` and `google-integrations`; those functions use the `google_oauth_states` / `google_integrations` schema family. The separate `google-oauth` Edge Function uses the `one_google_*` schema family.
- This is a credible legacy/duplicate candidate, but it is **not safe to delete** from repository evidence alone: a deployed function may still be invoked by a client or external caller, and applied migrations must remain immutable. No migration or Edge Function has been removed. A production invocation/log and deployed schema check is required before any decommission plan.

### CI evidence and remaining blockers

- The regression-smoke workflow passed its static regression and account-delete guardrails on the first branch run, then stopped at SEO canonical checks. The stale expected base URL was corrected, and the rest of the public canonical URLs were aligned.
- The quality workflow passed app syntax, smoke, finance, CSV import, Google OAuth, and collaboration/widget checks, then failed the existing performance budget: homepage-referenced local JavaScript measured 603.9 KiB against the 600 KiB cap. The cap was not raised or bypassed.
- Secret safety scan passed on the observed branch runs.
- A complete green rerun is still required after the latest canonical fixes. The JavaScript size excess must be reduced through verified code removal or code-splitting without dropping any feature or weakening the performance guardrail.


### Lazy-loaded feature modules

- Removed `workspace-upgrades.js` from the blocking homepage script list. It now loads after the initial overview render (idle callback where supported), and before task-form rendering when needed; navigation contexts are refreshed after load.
- Removed `ask-one-command-ui.js` and `ask-one-reply-actions.js` from eager homepage loading. Both load when the user opens Ask One, where their MutationObservers and delegated actions are installed.
- Added the workspace-upgrades core file to the service-worker precache so the lazy module can initialize offline after a successful cache install.
- Updated workspace-upgrades guardrails to assert lazy loading and task-form initialization rather than requiring the module to block the initial page.
- The first quality workflow after this change advanced beyond the performance-budget step (previously 603.9 KiB, then 600.6 KiB after the first lazy split). A full run including browser regression is still pending; do not call the workflow green until it completes.


## Latest verified workflow result

At commit `7544b41688c9515012d4cf3f0db9f3b5d96ad1c8`:
- Student Brain quality checks: **success**, including performance budget, SEO, auth, cloud sync, Gemini fallback, workspace upgrades, and browser regression.
- Student Brain regression smoke: **success**.
- Secret safety scan: **success**.

This validates the changes through that commit. Later commits should be rechecked before merge. The PR remains a draft because the broader JS/CSS and backend decommission work is not complete.


### Verified unused legacy asset removal

- Removed `voice-assistant.js` after checking repository references: it was not loaded by any HTML entrypoint, imported by another script, referenced by tests, or used by the active `voice.js` path. The active voice preference helper is defined in `voice.js`.
- Removed the deleted file from the service-worker precache and bumped cache namespaces to v46.
- No active voice UI, voice capture, speech reply or user data path was removed.


### Supabase production read-only verification

- Confirmed the One Supabase project is healthy and inspected its deployed migration history, Edge Function inventory, public table/RLS metadata and database advisors. No production SQL, migrations, function deployments, secrets or settings were changed.
- Production contains the active `google-oauth-start`, `google-oauth-callback` and `google-integrations` functions. It does not contain the legacy `google-oauth` function. Production migration history does not contain the older parallel OAuth schema migration, and there are no Supabase development branches.
- Production has the active `google_oauth_states` and `google_integrations` tables, with RLS enabled and no direct client policies; the Edge Function service-role path is the intended access route. The un-deployed legacy `one_google_*` migration and legacy function source were removed from this cleanup branch.
- Owner-scoped data policies inspected for notes, tasks, projects, expenses, profiles, documents, workspaces, WhatsApp records and chat messages use `auth.uid() = user_id` (or profile ID). Analytics event insertion is intentionally available to `anon` and `authenticated`, while reads require the `analytics_admin` app-metadata claim.
- Supabase advisors report warnings for policies on the `authenticated` role that also admit anonymous-auth users, disabled leaked-password protection, six unindexed foreign keys, and eleven unused indexes. The owner predicates are present, so the anonymous-access lint is not by itself proof of cross-user access. Do not change Auth settings or drop indexes without confirming anonymous sign-in intent and checking real query plans/usage.
- Eight RLS-enabled tables (including Google integration/state and trip/rate-limit tables) have no client policies. This is consistent with service-role Edge Function access but should remain part of the security regression review.


### Deployed Edge Function authentication review

- Read-only inspection of deployed source confirms `one-group-trips`, `one-push`, `one-document-upload` and `student-brain-ai` perform their own Supabase user-token validation even though their platform `verify_jwt` setting is off.
- The deployed WhatsApp webhook validates the Meta webhook signature/token path; it is not a browser-user endpoint.
- Google OAuth start and integration endpoints have platform JWT verification enabled; the public callback is intentionally configured without JWT because Google redirects to it and the function validates one-time state.
- No deployed function was edited or redeployed during this audit.


### Migration-history drift — do not push

- The local migration filenames/versions do not line up one-to-one with the production migration history. For example, production records the active Google OAuth foundation as `20261203222721`, while the repository contains `202612050001_google_oauth_foundation.sql`; production also has separate push, group-trip and security migration versions not matching the repository's local filenames.
- The live schema confirms the current OAuth tables exist, but this does not establish that every local migration file is an exact content match for the applied production migration.
- **No migration push, repair, reset, schema change or migration-history rewrite was performed.** Do not run `supabase db push`, `migration repair`, or delete/rename other historical migrations until a content-level mapping is prepared and reviewed. This is an explicit remaining backend task.


## Targeted CSS and JavaScript dependency cleanup

- Removed the exact duplicate mobile topbar declaration from `ui-visibility.css` (the canonical rule remains in `kuro-theme.css` under the same `@media(max-width:800px)` context). Also removed a repeated file-metadata label rule from `ask-one-page-fix.css`, plus an adjacent duplicated document-preview style group from `styles.css`; canonical rules remain in place.
- Kept the other overlapping CSS selectors because they are layered overrides, responsive rules or theme-specific rules with different contexts/declarations. Removing them without screenshot comparison could change the mobile and desktop layouts.
- Verified all 12 root-level CSS files are referenced by `index.html`.
- Verified all 24 root-level JavaScript files are accounted for by direct homepage script tags, explicit lazy loaders (Group Trip, Workspace Upgrades, Ask One command/reply and Workspace Upgrades core), or service-worker registration. The nested Cloudflare Worker entrypoint is a separate deployment target and was not treated as a browser script.
- Added `tests/dependency-audit.cjs` and wired it into the quality workflow; the workflow also runs `node --check` over every root-level browser JavaScript file. It rejects orphan root JS/CSS assets, exact duplicate CSS rules repeated across separate stylesheets in the same media/layer context, and guards the file-metadata label and document-preview style rules against reintroduction. Other repeated rules within a stylesheet are retained where cascade order may be intentional.

## Migration reconciliation report

See `docs/SUPABASE-MIGRATION-RECONCILIATION.md` for the production ledger comparison. Three local files have normalized SQL matches in production (push delivery ledger, Group Trip settlement and Google OAuth foundation). The other six local files do not match production statements; production also contains eleven versions without same-version local files. Live evidence confirms the local Group Trip approval migration differs from production's current check constraint (`pending`, `approved` only), and the legacy `user_profiles` table is absent. No migrations were pushed, repaired, renamed or rewritten.


## Latest follow-up validation

At commit `f668a45af7b7a8724a38d059bab8268e6e1ab211`:
- Student Brain quality checks: **passed**, including the new asset dependency/CSS duplicate audit, syntax checks across all root-level JavaScript files, and browser regression.
- Student Brain regression smoke: **passed**.
- Secret safety scan: **passed**.
- The subsequent change only corrected a documentation sentence; no application code or tests changed after the validated commit.
