'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const pageKeys = new Set(['overview','tasks','notes','vault','projects','expenses','integrations','collaboration','ask','analytics','memory','settings','profile','study','planner','weekly','habits','search','splitBills','loans','backup']);

assert.match(html, /name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/,
  'Mobile viewport must allow user zoom for accessibility.');
assert.doesNotMatch(html, /name="viewport"[^>]*user-scalable\s*=\s*no/i,
  'The app must not disable pinch zoom.');
const more = html.match(/<div id="one-more-nav"[\s\S]*?<\/div>/)?.[0] || '';
assert.ok(more, 'The mobile More menu must exist.');
for (const [page,label] of [
  ['planner','Planner'],['weekly','Weekly Review'],['habits','Habits'],
  ['search','Search'],['splitBills','Split Bills'],['loans','Udhaar'],
  ['backup','Backup & Restore']
]) {
  assert.ok(more.includes('data-page="' + page + '"'), 'More menu must expose ' + label + '.');
}
for (const match of more.matchAll(/data-page="([^"]+)"/g)) {
  assert.ok(pageKeys.has(match[1]), 'More menu must route to a registered page: ' + match[1]);
}
assert.match(app, /const ONE_VALID_PAGES=\['overview',\.\.\.Object\.keys\(ONE_PAGE_PATHS\)\]/,
  'All navigation destinations must be registered as valid pages.');
console.log('P2 mobile navigation and accessibility guardrails passed.');
