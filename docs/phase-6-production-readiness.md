# Phase 6 — Production Readiness & Reliability

**Status:** In progress  
**Depends on:** Phase 5 AI evidence, privacy, and action-safety work (PR #102).  
**Release rule:** This phase does not authorize merging PR #102, deploying Edge Functions, changing production secrets, or enabling new production features.

Phase 6 turns the remaining manual verification gaps into repeatable release gates. A green unit/smoke suite is not a substitute for testing with real authenticated sessions and the deployed provider configuration.

## 1. Two-account privacy isolation

### Required test identities
Use two dedicated test accounts (A and B) with separate authenticated sessions. Never put passwords, access tokens, refresh tokens, service-role keys, or real user data in the repository or CI logs.

### Required checks
- A can read, create, update, and delete only A-owned rows.
- B can read, create, update, and delete only B-owned rows.
- Supplying the other user's UUID in filters, payloads, workspace selectors, or document references never grants access.
- Cross-account document metadata lookup and original-file download are denied.
- Private Storage objects cannot be listed, downloaded, overwritten, moved, or deleted by the other account, including guessed object paths.
- Signed URLs, if used, are short-lived and cannot be minted for another user's object.
- Anonymous/unauthenticated requests cannot access private workspace or document data.
- Edge Functions derive ownership from the verified JWT, never a client-supplied user ID.

### Evidence to retain
Record only test case IDs, HTTP status, allow/deny result, and sanitized request IDs. Do not record document contents, prompts, emails, tokens, or signed URLs.

## 2. Live Supabase + Gemini verification

### Positive cases
- Valid authenticated user, configured Gemini secret, and a short prompt returns a non-empty response.
- A workspace-grounded question uses only the authenticated user's eligible context.
- A document question uses only the explicitly retrieved/allowed document evidence.
- Returned citations are a subset of the request's allowed source labels.
- Read-only Ask AI requests do not mutate workspace records.

### Negative and resilience cases
- Missing, expired, malformed, and wrong-user JWTs are rejected.
- Missing Gemini secret produces a safe configuration error without exposing secret values.
- Provider 429, timeout, 5xx, malformed JSON, empty output, and invalid structured output are handled without corrupting user data.
- Rate limiting returns a controlled 429 and recovers after its configured window.
- Oversized request bodies and invalid inline file signatures are rejected.
- Primary/fallback model behavior is verified from sanitized logs; never assume fallback occurred merely because an answer was returned.

### Evidence to retain
Record function deployment version, timestamp, HTTP status, latency, provider outcome category, and request ID. Never log API keys, JWTs, raw prompts, file bytes, or extracted document text.

## 3. Browser and device release checks

- Fresh browser profile: guest mode opens without forced login.
- Guest data survives refresh and browser restart; export/import restores a verified workspace.
- Account sign-in and guest-to-account migration preserve data and do not duplicate records on retry.
- Offline edits queue safely and reconcile once connectivity returns; repeated taps do not duplicate writes.
- Two devices using one account do not silently overwrite newer data.
- PDF/image OCR is tested with real text PDFs, scanned PDFs, rotated images, Hindi/English mixed content, multi-page files, and unreadable files.
- Backup restore is tested with missing, corrupt, duplicate, and large attachments; rollback leaves the pre-restore workspace intact.

## 4. Operational and security gates

- Review every exposed table's RLS policies and every private Storage bucket policy.
- Confirm Edge Function JWT verification and approved CORS origins on the deployed project.
- Confirm Gemini and service-role secrets exist only in Supabase function secrets.
- Review Security Advisor warnings; document accepted residual risks and owners rather than marking warnings as cleared.
- Confirm rate-limit RPC failures fail closed for AI requests.
- Confirm logs are redacted and alerts exist for repeated 5xx, 429 spikes, and auth failures.
- Confirm backup/export limitations are clearly disclosed to users.
- Keep scheduled reminders, guaranteed cloud backup, and complete cross-device sync marked unavailable until implemented and tested.

## 5. Exit criteria

Phase 6 is not complete until all of the following are true:

- [ ] Two independent authenticated browser sessions pass cross-account CRUD and workspace isolation tests.
- [ ] Cross-account Storage and document download attempts are denied.
- [ ] Live Gemini positive, negative, timeout, quota, and fallback scenarios are verified against the deployed function version.
- [ ] Real-device OCR and backup/restore regression matrix passes.
- [ ] Supabase RLS, Storage, CORS, JWT, secret, and rate-limit checks are reviewed with evidence.
- [ ] Remaining warnings and product limitations are documented with explicit owners/mitigations.
- [ ] A release candidate passes the complete CI suite and manual acceptance checklist.

## Current known baseline

- Database-level authenticated-role simulation previously showed workspace/profile isolation in both directions. This is useful evidence, but it is not a substitute for two independent browser sessions.
- Supabase logs previously showed a successful authenticated `student-brain-ai` HTTP 200 response and a separate HTTP 502 response. This confirms the live endpoint has handled requests, but provider-specific success/fallback and failure recovery still need controlled tests.
- Do not mark Phase 6 complete based on endpoint availability or a single successful request.
