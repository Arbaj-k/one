# Phase 7.3 — AI quality evaluation

## Purpose

This adds a repeatable, non-sensitive acceptance set for Ask One. The fixtures cover workspace evidence, missing answers, document page citations, privacy opt-out, document retrieval isolation, table integrity, action safety, and provider fallback.

## How to use the evaluation set

For each case in `tests/ai-quality-evaluation.json`:

1. Use only the stated synthetic evidence in a dedicated staging workspace.
2. Submit the question through the staging Ask One UI/API.
3. Compare the answer with every `must` and `must_not` rubric item.
4. Record pass/fail, observed answer quality, source labels, model, and latency. Do not store real user prompts, documents, names, or financial data in evaluation artifacts.
5. For the privacy-opt-out case, verify no file text or file citation is sent/returned; the expected behavior is a clear opt-out explanation.
6. For the degraded-mode case, use a staging-only provider test double or a controlled staging key/model configuration. Do not intentionally exhaust production quota.

## CI guard

`tests/ai-quality-guardrails.cjs` validates fixture structure and critical implementation contracts: evidence absence behavior, page references, no implicit actions, exact source allowlisting, document opt-out filtering, and Gemini model fallback iteration.

A passing CI check proves only that the reviewed contracts and fixtures remain present. It does not measure Gemini factual accuracy, answer helpfulness, live provider fallback, latency, or deployed Edge Function version.

## Staging acceptance

- [ ] Run the 10 synthetic cases in a dedicated staging project.
- [ ] Record pass/fail per rubric without retaining user content.
- [ ] Verify one eligible fallback candidate succeeds after a controlled primary failure.
- [ ] Verify timeouts and quota errors are surfaced safely.
- [ ] Confirm deployed function version and sanitized logs.
- [ ] Repeat privacy opt-out and source-citation cases after any prompt/retrieval change.

Production Gemini has not been called by this CI suite.
