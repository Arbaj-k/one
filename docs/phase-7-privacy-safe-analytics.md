# Phase 7.4 — Privacy-safe analytics

## Consent and collection

- Product analytics is **off by default**. No visitor identifier is created and no event is sent until a user explicitly opts in from the Analytics page.
- Opt-in permits only the existing allowlisted event names and page categories.
- Each event contains exactly three client-supplied fields: a random browser identifier, an allowlisted event name, and an allowlisted page key.
- Do not add prompt text, message contents, note/document text, file names, financial amounts, task titles, email, account IDs, IP addresses, or arbitrary metadata to analytics payloads.
- Personal workspace metrics remain calculated locally and are not sent to the admin analytics RPC.

## Withdrawal

- The user can turn analytics off from the same panel.
- Withdrawal stops future event writes and clears the local pseudonymous visitor identifier.
- Previously collected server-side events are not automatically deleted by this client control. A server-side deletion/retention process requires a separately reviewed owner/admin workflow.

## Retention and access

- Admin product analytics remains available only to sessions whose app_metadata.analytics_admin is true; personal workspace summary remains local.
- Date-range selection is limited to 7, 30 or 90 days in the UI.
- This change does not create a database retention policy or scheduled purge. Before production rollout, confirm the deployed one_analytics_events table RLS/grants and get_one_analytics_summary function privileges, then implement and verify a server-side retention schedule with an approved retention period.
- Pseudonymous visitor IDs are not anonymous in the strict legal sense; they can still be linkable over time until deleted/expired.

## Verification

Run:

    node tests/analytics-privacy-guardrails.cjs
    node --check analytics.js

The test verifies default-off behavior, opt-in, exact minimal payload shape, and withdrawal. It does not prove live Supabase policy configuration or server-side retention.
