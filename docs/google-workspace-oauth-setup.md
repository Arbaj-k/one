# Google Workspace OAuth setup

This change adds the server-side OAuth foundation for Google Calendar, Gmail and Drive. It is deliberately not deployed and does not alter production data.

## Redirect URI to register in Google Cloud

`https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/google-oauth`

Authorized JavaScript origin for the static app:
`https://arbaj-k.github.io`

## Supabase Edge Function secrets

Set these only in Supabase Edge Function secrets (never in GitHub or browser code):

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_TOKEN_ENCRYPTION_KEY`: base64 encoding of exactly 32 cryptographically random bytes

The function also uses Supabase's standard `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` runtime secrets.

## Database

Review and manually apply `supabase/migrations/202612040001_google_workspace_oauth.sql`. Both tables have RLS enabled and no client policies; only the Edge Function service role can access them. Access and refresh tokens are AES-256-GCM encrypted before storage.

## Current scope

Calendar events read-only, Gmail read-only, and Drive read-only. The first implementation intentionally avoids sending email, creating calendar events, or editing/deleting Drive files. Provider access is not reported as connected until the OAuth callback exchanges the code and persists encrypted credentials.

## Deploy sequence (requires separate approval)

1. Apply the reviewed migration.
2. Set the three Google secrets in Supabase.
3. Deploy `google-oauth` with the platform JWT-verification toggle **disabled** because Google redirects to the unauthenticated GET callback. The function manually validates the user's Supabase JWT on every POST action, and validates the callback with a one-time, expiring, random state bound to the initiating user and provider.
4. Register the redirect URI above in Google Cloud OAuth client.
5. Test OAuth, status, refresh, listing, disconnect and cross-user isolation before enabling broadly.

Until deployment and secrets are configured, buttons will report that server setup is pending. Google OAuth consent screen may remain in Testing; add test accounts in Google Auth Platform while testing.
