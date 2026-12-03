'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const release=read('docs/phase-7-release-readiness.md');
const workflow=read('.github/workflows/quality-checks.yml');
const pagesHealth=read('.github/workflows/pages-health.yml');
const html=read('index.html');
const app=read('app.js');

for(const heading of [
  '## Current release state',
  '## Gate 1 — Source and CI',
  '## Gate 2 — Data safety and privacy',
  '## Gate 3 — AI and service integrations',
  '## Gate 4 — Accessibility, usability and performance',
  '## Gate 5 — Production deployment',
  '## Rollback plan',
  '### Cloudflare Pages static app',
  '### Supabase Edge Functions',
  '### Database and user data',
  '## Release record template'
]) assert.ok(release.includes(heading),'Release checklist missing: '+heading);

assert.match(release,/\*\*Status: HOLD — do not release yet\.\*\*/,'Release must remain blocked until gates are evidenced.');
assert.match(release,/two-account Supabase isolation remains skipped/i,'Two-account test must not be reported as passed without evidence.');
assert.match(release,/Gemini fallback verification remains pending/i,'Live Gemini fallback must remain a release gate.');
assert.match(release,/Merge the stacked Phase 7 PRs in dependency order/i,'Stacked PR merge order must be explicit.');
assert.match(release,/Cloudflare Pages deployment history/i,'Static-site rollback procedure must be documented.');
assert.match(release,/last-known-good function source/i,'Edge Function rollback procedure must be documented.');
assert.match(app,/data-page="backup">Backup &amp; restore<\/button>/,'Users must be able to open Backup & Restore from Settings.');
assert.match(html,/id="page-content"/,'The main application mount must remain present.');
assert.match(pagesHealth,/https:\/\/one-7na\.pages\.dev\//,'Production health check must target the canonical Pages site.');
console.log('Phase 7.6 release readiness guardrails passed.');
