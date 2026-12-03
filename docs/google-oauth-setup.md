# Google Workspace OAuth setup

This change adds the secure OAuth connection foundation for Google Calendar, Gmail and Drive.

## Google Cloud

Use a Google OAuth 2.0 client with application type **Web application**. Add this exact Authorized redirect URI:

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

1. Review and apply `supabase/migrations/202612050001_google_oauth_foundation.sql`.
2. Deploy `google-oauth-start` with JWT verification **ON**.
3. Deploy `google-oauth-callback` with JWT verification **OFF** (Google's redirect is not a Supabase user JWT; the callback validates one-time, expiring state).
4. Deploy `google-integrations` with JWT verification **ON**.
5. Confirm all three function secrets are present before enabling the UI.
6. Test with a non-production/test Google account: connect each provider, confirm the status belongs only to the signed-in One account, disconnect, and confirm status clears.

The callback URL is fixed in the function source. Do not enable the UI before the migration and all three functions are deployed.

## Current scope

This phase implements OAuth authorization, encrypted refresh-token storage, connection status and disconnect. It does **not** yet sync Calendar events, read Gmail messages, or import/export Drive files. Those API workflows should be added separately with explicit user-triggered actions and least-privilege handling.
