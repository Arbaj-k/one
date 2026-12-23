# Google Workspace OAuth setup

This change adds the secure OAuth connection foundation for Google Calendar, Gmail and Drive.

## Google Cloud

Use a Google OAuth 2.0 client with application type **Web application**. Add `https://onebuddy.cv` as an Authorized JavaScript origin and add this exact Authorized redirect URI:

`https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/google-oauth-callback`

Enable Google Calendar API, Gmail API and Google Drive API. The app requests provider-specific scopes only when that provider is connected:
- Calendar: `https://www.googleapis.com/auth/calendar.events`
- Gmail: `https://www.googleapis.com/auth/gmail.readonly`
- Drive: `https://www.googleapis.com/auth/drive.file`

Gmail read access is a sensitive/restricted Google scope. Google may require OAuth verification and, depending on the app's use and distribution, additional security review before production use. Keep the OAuth consent screen in Testing and add test users until Google approves production access.

## Supabase Edge Function secrets

Keep these values in Supabase Dashboard → Edge Functions → Secrets. Never commit them or put them in browser code:
- `GOOGLE_CLIENT_ID`: Web application client ID.
- `GOOGLE_CLIENT_SECRET`: Web application client secret.
- `GOOGLE_TOKEN_ENCRYPTION_KEY`: base64 encoding of 32 cryptographically random bytes. Generate locally with `openssl rand -base64 32`; paste the output directly as the secret value. Do not send it in chat.

The encryption key protects Google refresh tokens at rest using AES-256-GCM. Back it up in your organization's secure secret manager. If lost, stored refresh tokens cannot be decrypted and users must reconnect. If rotated, implement a re-encryption migration before replacing the old key.

## Deploy order

1. Review and apply `supabase/migrations/20261203222721_google_oauth_foundation.sql` (already present in production migration history for this project).
2. Apply `supabase/migrations/20261223154722_google_calendar_event_map.sql` to create the private One-to-Google event mapping table.
3. Deploy `google-oauth-start` with JWT verification **ON**.
4. Deploy `google-oauth-callback` with JWT verification **OFF** (Google's redirect is not a Supabase user JWT; the callback validates one-time, expiring state).
5. Deploy `google-integrations` with JWT verification **ON**.
6. Confirm all three function secrets are present before enabling the UI.
7. Test with a non-production/test Google account: connect Google Calendar, sync a task/project/document date, edit the source record and sync again to confirm the same Calendar event is updated, then disconnect.

The callback URL is fixed in the function source. Do not enable the UI before the migration and all three functions are deployed.

## Google Calendar sync

The Integrations page now offers **Sync now** after Google Calendar is connected. Sync is one-way from One to the connected account's primary Google Calendar:
- Open tasks with due dates become timed events using the task reminder time and the device time zone.
- Active project target dates become all-day events.
- Document expiry dates become all-day events.
- Repeated syncs update the previously created One event rather than creating a new copy. Events unrelated to One are not modified.

The event map is stored in `google_calendar_event_map`, with RLS enabled and forced; only the service role can access it. Refresh tokens remain encrypted with AES-256-GCM and are decrypted only inside the Edge Function. Calendar sync requires the existing Calendar OAuth scope. If the account was connected without that scope, disconnect and reconnect Calendar.

## Reminder delivery

The existing `one-push` dispatcher runs every minute. It now sends individually deduplicated project deadline and document expiry notifications. New projects default to a 7-day lead time; each project can select 0, 1, 3, 7, 14 or 30 days before its target date. Older projects without a saved preference retain the 7-, 1- and 0-day default schedule. Document reminders use the saved expiry reminder lead-time selection. The user must enable device notifications in One on each device; no active push subscriptions means no device can receive push notifications yet.

Gmail and Drive still have OAuth connection/disconnect only; their message and file workflows are not implemented.
