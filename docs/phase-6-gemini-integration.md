# Phase 6 — Gemini integration reliability checks

Run the static contract test from the repository root:

```sh
node tests/gemini-integration-guardrails.cjs
```

It checks that the deployed Edge Function source:
- discovers models enabled for the configured Gemini API key;
- tries subsequent available models after an individual model transport timeout;
- returns a controlled timeout only after no candidate produced a response;
- applies a bounded request timeout;
- maps quota, access, invalid request, missing model, and upstream failures to stable public error codes;
- avoids logging prompts, request payloads, API keys, and uploaded file contents.

## Important boundary

This is a source-level regression guard, not a live Gemini provider test. It does not prove that the current Supabase deployment has a valid Gemini key, available quota, enabled model, or that the latest branch code is deployed. Live checks require the Supabase project and Gemini API configuration, and should use a dedicated test account with a small, non-sensitive prompt. Do not put API keys or access tokens in GitHub files, chat, or logs.

## Live acceptance matrix

Run from a controlled environment against the intended Supabase project:

| Scenario | Expected result |
|---|---|
| Valid authenticated request | HTTP 200 with answer and allow-listed sources |
| Missing/invalid user JWT | HTTP 401 |
| Invalid JSON / empty question | HTTP 400 |
| User/IP rate limit exceeded | HTTP 429 |
| Gemini quota exhausted | HTTP 429, `GEMINI_QUOTA` |
| Gemini key/access rejected | HTTP 502, `GEMINI_KEY_OR_ACCESS` |
| One model times out, next model responds | HTTP 200 from fallback candidate |
| All candidates time out | HTTP 504, `GEMINI_TIMEOUT` |
| All candidates fail before HTTP response | HTTP 502, `GEMINI_NETWORK` |

Do not intentionally exhaust a production quota or generate repeated load. For timeout/fallback scenarios, use a controlled test harness or staging-only fault injection rather than manipulating production secrets or quota.

## Observed production telemetry (2026-12-03)

A read-only Supabase log review of the currently deployed `student-brain-ai` function (version 35) found 10 requests in the available log window: 9 HTTP 200 responses (average execution about 2.1 seconds; maximum about 4.8 seconds) and 1 HTTP 502 response.

The corresponding provider diagnostics for the failed request showed:
- Primary model `gemini-3.5-flash-lite`: HTTP 503 (upstream unavailable).
- Configured fallback `gemini-2.5-flash`: HTTP 404 / `NOT_FOUND` (model or endpoint unavailable to this key).

This confirms that the production endpoint has been serving successful requests, but also demonstrates a real fallback-model configuration failure. It does **not** prove that the latest Phase 6 branch is deployed or that fallback recovery now succeeds. The production function remains version 35 during this audit. Revalidate with a controlled staging request after an explicitly approved deployment; do not deploy from this draft PR automatically.
