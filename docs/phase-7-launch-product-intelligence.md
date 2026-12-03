# Phase 7 — Launch & Product Intelligence

Phase 7 improves launch confidence and day-to-day product quality without changing the guest-first/account-optional model.

## Workstreams

1. **Performance:** byte budgets, critical-asset integrity, then real-device Web Vitals (LCP, INP, CLS, TTFB).
2. **Reliability:** privacy-safe error handling; offline edits, reloads, tab restarts, interrupted restore, storage-quota failures, and API degraded modes.
3. **AI quality:** answer usefulness, source grounding, latency, and controlled failures using non-sensitive evaluation fixtures. Privacy settings and explicit action confirmation remain hard constraints.
4. **Privacy-safe analytics:** audit event allowlists, consent/opt-out, retention, and aggregation. Never collect prompts, note/document contents, personal identifiers, or financial values.
5. **UX/accessibility/mobile:** keyboard navigation, focus, labels, contrast, reduced motion, responsive layouts, and PWA install/update behavior.
6. **Release operations:** production HTML/assets/security headers, Supabase function versions, backups, rollback instructions, and sign-off.

## Sequence

- **7.1 Performance baseline:** byte budgets and local critical-asset checks in CI. This is a regression guard, not a substitute for real-device measurements.
- **7.2 Reliability:** interrupted restore and storage-quota regression coverage; strengthen offline recovery.
- **7.3 AI quality:** deterministic evaluation fixtures and manual staging acceptance. CI must not consume production Gemini quota.
- **7.4 Privacy analytics:** review consent, allowlists, retention, and admin access; document gaps.
- **7.5 Accessibility/mobile:** automated semantic checks plus manual keyboard/mobile checklist.
- **7.6 Release readiness:** production smoke, deployment/version verification, rollback, and sign-off.

## Initial CI byte budgets

Thresholds intentionally sit above current main to catch large regressions without pretending they are ideal performance targets.

| Resource | Current main baseline | Initial maximum |
|---|---:|---:|
| index.html | 11.4 KiB | 30 KiB |
| app.js | 416.4 KiB | 500 KiB |
| styles.css | 212.7 KiB | 250 KiB |
| kuro-theme.css | 107.5 KiB | 140 KiB |
| All local JS referenced by index | measured in CI | 600 KiB |
| All local CSS referenced by index | measured in CI | 450 KiB |

CI also verifies every local JavaScript and stylesheet referenced by index.html exists. Tighten budgets only after real-user/device measurements and a reviewed optimization pass.

## Release gates and honest status

- A passing static budget test does not prove fast rendering on a real device.
- CI does not prove Supabase isolation between two real accounts.
- Gemini staging smoke does not prove production fallback unless deployed function version and logs are checked.
- Offline browser tests do not prove cross-device sync or a full browser-process restart.
- No production deployment, Supabase schema change, or live customer-data mutation is part of Phase 7.1.

## Acceptance checklist

- [ ] CI byte-budget and critical-asset guard passes.
- [ ] Real-device Web Vitals sample recorded on desktop and mobile.
- [ ] Offline restore interruption and storage-quota behavior tested.
- [ ] AI staging evaluation passes with privacy-safe fixtures.
- [ ] Analytics opt-out and data-minimization behavior verified.
- [ ] Keyboard/mobile accessibility checklist completed.
- [ ] Production smoke and rollback checklist reviewed.
