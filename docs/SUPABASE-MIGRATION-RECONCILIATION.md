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
