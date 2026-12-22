# Supabase production migration reconciliation

**Scope:** read-only comparison of the cleanup branch's SQL files with the linked production project's `supabase_migrations.schema_migrations` ledger and selected live schema facts.

**Safety:** no `db push`, migration repair, reset, migration-history rewrite, SQL DDL, data update, or Edge Function deployment was performed.

## Result

The production ledger contains 14 versions. The repository contains 9 migration files. They are not a one-to-one match. Only three local files have a content-equivalent production statement after removing SQL comments and whitespace:

| Local migration file | Production ledger match | Finding |
|---|---|---|
| `202611120001_one_push_deliveries.sql` | `20261112111228` — `one_push_delivery_ledger` | Normalized SQL content matches. Filename version/name differ. |
| `202611220001_group_trip_settlement.sql` | `20261121172258` — `group_trip_settlement` | Normalized SQL content matches. Production also has `20261121172231` with the same normalized statement content, so the ledger contains two versions for this migration name. |
| `202612050001_google_oauth_foundation.sql` | `20261203222721` — `google_oauth_foundation` | Normalized SQL content matches. Filename version differs. |

The remaining local files did not match any production ledger statement by normalized text:

| Local migration file | Live evidence / interpretation |
|---|---|
| `202611050001_user_profiles.sql` | `public.user_profiles` is absent in production. The app's active profile table is `public.profiles`. Do not apply this legacy profile migration. |
| `202611050002_cloud_data_foundation.sql` | No exact ledger match. Core objects such as `user_workspaces` and `ai_chat_messages` exist, but their production provenance is not established by this comparison. |
| `202611120000_one_push_subscriptions.sql` | No exact ledger match. The production subscription table exists; the production ledger's `one_push_notification_subscriptions` statement differs from the local file. Review grants and RLS policies before considering any mapping. |
| `202611210001_allow_heic_heif_documents.sql` | No exact ledger match. The live `one-user-documents` bucket already allows `image/heic` and `image/heif`; effect is present, migration provenance is unknown. |
| `202611220002_group_trip_member_approval.sql` | No exact ledger match. Local SQL permits `pending`, `approved`, and `rejected`; production's live check constraint permits only `pending` and `approved`. Do not mark this local file as applied. |
| `202611220003_security_isolation_rate_limits_document_quarantine.sql` | No exact ledger match. Production has two related security migrations (`20261121174138` and `20261121174339`); local file appears to combine/adjust this area. A statement-by-statement mapping and live policy/grant comparison are still required. |

## Production-only ledger entries

These production versions have no same-version local migration file in this branch:

- `20261016105559` — `whatsapp_multiuser_foundation`
- `20261016105632` — `lock_whatsapp_link_codes`
- `20261106034033` — `one_usage_analytics`
- `20261110195538` — `add_android_bank_sms_ingestion`
- `20261110200110` — `add_quick_note_widget_sync`
- `20261112111021` — `one_push_notification_subscriptions`
- `20261112111620` — `one_push_server_config_and_scheduler_extensions`
- `20261121172231` — `group_trip_settlement` (duplicate normalized statement content also recorded at `20261121172258`)
- `20261121173227` — `group_trip_member_approval`
- `20261121174138` — `security_isolation_rate_limits_and_document_quarantine`
- `20261121174339` — `fix_security_rate_limit_function_rls`

The production-only entries are not presumed missing features: several corresponding live tables/functions exist. They are missing from the local migration directory, so the repository does not currently contain a complete replayable history of production.

## Reconciliation decision

1. Keep the current migration files and production ledger unchanged.
2. Do not rename local files to production version numbers based only on similar names.
3. Do not use `supabase migration repair`, `supabase db push`, `--include-all`, reset, or destructive DDL to make the lists look aligned.
4. Recover the original SQL for production-only migrations from trusted backups/CI artifacts or an approved source-control history, then map every production version to its exact source.
5. Compare the security migration statement-by-statement, especially grants, RLS policies, storage policies, and the live Group Trip approval constraint.
6. Only after review, create a forward-only migration for any intentional schema change. Do not edit an already-applied migration to retrofit production history.

**Conclusion:** the ledger is reconciled at the evidence level, not rewritten. The production schema and local migration directory still have drift; this report records the safe mapping and the unresolved items.


## Source recovery investigation — 2026-12-22

The follow-up investigation checked the repository's migration-path commit history, the available branches (including `main`, WhatsApp, analytics, bank-import, push, security, and phase branches), relevant commit diffs, the production migration ledger, live table definitions, RLS policies, selected function definitions, and deployed Edge Function source.

This did **not** recover a complete original SQL file for each of the nine production-only migrations. The following evidence is useful for mapping, but a live definition or application source is not treated as the original migration.

| Production migration | Recovery result | Evidence and limitation |
|---|---|---|
| `20261016105559 whatsapp_multiuser_foundation` | **Not recovered** | Production has `whatsapp_connections` and `whatsapp_processed_messages`; their columns, constraints and RLS policies were inspected. No matching migration file or SQL-bearing Git commit was found in the searched repository history/branches. |
| `20261016105632 lock_whatsapp_link_codes` | **Not recovered** | Production has `whatsapp_link_codes` with hash, expiry and used-at fields plus a deny-client-access RLS policy. No original SQL or locking/consume function source was found. |
| `20261106034033 one_usage_analytics` | **Not recovered** | Production has `one_analytics_events` and its insert/admin-read policies. The separate phase branch contains a later 90-day retention migration, not the original usage-analytics foundation. |
| `20261110195538 add_android_bank_sms_ingestion` | **Partial evidence only** | The deployed `bank-sms-sync` Edge Function source and live `ingest_bank_sms_transaction` function definition were retrieved read-only. The table and deny-client-access policy were inspected. None of these is the original migration SQL. |
| `20261110200110 add_quick_note_widget_sync` | **Partial evidence only** | Live definitions for `add_workspace_note` and `append_workspace_note` were retrieved read-only. No original migration SQL or matching migration commit was found. |
| `20261112111021 one_push_notification_subscriptions` | **Partial candidate only** | The repository's `202611120000_one_push_subscriptions.sql` creates the table, but it is not content-equivalent to the production ledger entry. Live production columns and policies were inspected; do not rename or mark the local file as applied. |
| `20261112111620 one_push_server_config_and_scheduler_extensions` | **Partial evidence only** | Production has `one_push_server_config`; deployed `one-push` Edge Function source and `docs/android-push-setup.md` were inspected. The setup document includes scheduler SQL, but it is not a verified copy of the complete production migration. |
| `20261121174138 security_isolation_rate_limits_and_document_quarantine` | **Candidate source recovered; production mapping incomplete** | The repository's `202611220003_security_isolation_rate_limits_document_quarantine.sql` and its originating commit `7d35f40bc55878e504add01a50b6a59938381a5b` were recovered. Production's ledger splits this area across two versions, and live policy/grant/constraint details differ in places. This file is not certified as an exact copy of production version `20261121174138`. |
| `20261121174339 fix_security_rate_limit_function_rls` | **Not recovered** | The live `one_consume_rate_limit` function definition and current grants/policies were inspected. No original follow-up migration SQL or matching source-control commit was found. |

### Additional verified source

- The production `one-push-delivery-ledger` entry at `20261112111228` has a normalized SQL match in local `202611120001_one_push_deliveries.sql`. This is recovered evidence for the delivery-ledger migration, not a substitute for the separate push-subscription or scheduler migrations.
- The Group Trip approval source is present in local `202611220002_group_trip_member_approval.sql` and commit `62ededbc2d81c62244c62403c945414f2866153c`, but production's current check constraint permits only `pending` and `approved`, whereas the local source permits `rejected` too. It remains a mismatch, not a safe version mapping.
- The production `one-push` and `bank-sms-sync` function source was retrieved from Supabase read-only. These function files do not prove the original SQL that created their dependent tables, policies, or RPCs.

### Recovery gate

The nine requested migrations are **not fully recovered**. No migration was applied, repaired, renamed, rewritten, reset, or pushed; no production DDL or data was changed. Keep PR #151 in draft. Before reconciliation, obtain the original SQL from a trusted Supabase backup/export or the original deployment workstation/CI artifact, then verify its checksum and statement-by-statement equivalence against production. Do not reconstruct missing migrations from current schema snapshots.
