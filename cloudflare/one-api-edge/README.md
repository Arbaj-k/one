# One Cloudflare API Edge

This Worker is a dedicated edge entry point for One / Student Brain. It is intentionally separate from all Hapn Workers and routes.

## Routes

- `GET /health`: non-sensitive liveness response.
- `POST /v1/ai`: validates the Supabase access token against Supabase Auth, then forwards the request to the existing `student-brain-ai` Edge Function.
- Other routes return 404.

## Required Worker secrets / variables

Set these in the Cloudflare Worker settings (never commit real values):

- `SUPABASE_URL`: `https://tcthrfpkydcmenxwajfg.supabase.co`
- `SUPABASE_ANON_KEY`: the project's public anon/publishable key.

These are used only server-side by the Worker. Do not add the Supabase service-role key, Gemini key, Google client secret, or OAuth encryption key to this Worker. The existing Supabase function remains responsible for service-role operations, rate limits, Gemini credentials, and data access.

## Security properties

- Browser origins are allowlisted for the GitHub Pages app and its existing Pages preview.
- Browser requests require a valid Supabase Bearer token; the upstream function independently validates it again.
- Request bodies are limited to 6 MiB and parsed as JSON before forwarding.
- No request-body logging, caching, or credential persistence is implemented.
- Supabase remains the source of truth and retains its existing JWT, RLS, and per-user/IP rate-limit checks.
- No wildcard CORS, public proxy, service-role credential, or provider API key is exposed.

## Deployment (not performed by this change)

Create a Worker named `one-api-edge` and deploy `cloudflare/one-api-edge/src/index.js`. Configure the two values above as Worker variables/secrets, then enable its `workers.dev` hostname. Do not attach a route or custom domain to `hapn.info`. Verify `GET https://one-api-edge.<account-subdomain>.workers.dev/health` before changing any frontend endpoint.

After deployment, the frontend can call `/v1/ai` with its current Supabase access token. Switch the app only in a separate reviewed change after a live authenticated smoke test.
