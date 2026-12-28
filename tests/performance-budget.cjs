'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const htmlPath = path.join(root, 'index.html');
assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
const html = fs.readFileSync(htmlPath, 'utf8');

// The shared contrast layer adds a small global accessibility stylesheet; keep a 2 KiB allowance while retaining a strict total CSS cap.
const MAX = { html: 30 * 1024, appJs: 507 * 1024, stylesCss: 250 * 1024, kuroCss: 140 * 1024, totalJs: 625 * 1024, totalCss: 522 * 1024 };
const bytes = file => fs.statSync(file).size;
const assets = new Set();
const patterns = [
  /<script[^>]*src=["']([^"'#]+)["'][^>]*>/gi,
  /<link(?=[^>]*rel=["'][^"']*stylesheet[^"']*["'])[^>]*href=["']([^"'#]+)["'][^>]*>/gi
];

for (const pattern of patterns) {
  for (const match of html.matchAll(pattern)) {
    const raw = match[1].trim();
    if (raw.startsWith('//') || raw.startsWith('http:') || raw.startsWith('https:') || raw.startsWith('data:')) continue;
    let pathname = decodeURIComponent(raw.split('?')[0].split('#')[0]);
    if (pathname.startsWith('./')) pathname = pathname.slice(2);
    if (!pathname) continue;
    const resolved = path.resolve(root, pathname);
    assert.ok(resolved.startsWith(root + path.sep), 'Asset path must stay inside repository: ' + raw);
    assert.ok(fs.existsSync(resolved), 'Local entry asset referenced by index.html is missing: ' + pathname);
    if (pathname.endsWith('.js') || pathname.endsWith('.mjs') || pathname.endsWith('.css')) assets.add(pathname);
  }
}

const js = [...assets].filter(file => file.endsWith('.js') || file.endsWith('.mjs'));
const css = [...assets].filter(file => file.endsWith('.css'));
const total = files => files.reduce((sum, file) => sum + bytes(path.join(root, file)), 0);
const kib = value => (value / 1024).toFixed(1) + ' KiB';

assert.ok(bytes(htmlPath) <= MAX.html, 'index.html exceeds 30 KiB budget: ' + kib(bytes(htmlPath)));
if (fs.existsSync(path.join(root, 'app.js'))) assert.ok(bytes(path.join(root, 'app.js')) <= MAX.appJs, 'app.js exceeds 507 KiB budget');
if (fs.existsSync(path.join(root, 'styles.css'))) assert.ok(bytes(path.join(root, 'styles.css')) <= MAX.stylesCss, 'styles.css exceeds 250 KiB budget');
if (fs.existsSync(path.join(root, 'kuro-theme.css'))) assert.ok(bytes(path.join(root, 'kuro-theme.css')) <= MAX.kuroCss, 'kuro-theme.css exceeds 140 KiB budget');
assert.ok(total(js) <= MAX.totalJs, 'Referenced local JS exceeds 625 KiB budget: ' + kib(total(js)));
assert.ok(total(css) <= MAX.totalCss, 'Referenced local CSS exceeds 522 KiB budget: ' + kib(total(css)));

const scrollCss = fs.readFileSync(path.join(root, 'theme-contrast.css'), 'utf8');
assert.match(scrollCss, /body\.kuro \.topbar[\s\S]*?backdrop-filter:\s*none\s*!important/,
  'Sticky header must not continuously blur/composite while scrolling.');
assert.match(scrollCss, /html\s*\{\s*scrollbar-gutter:\s*stable;/,
  'Stable scrollbar gutter must prevent horizontal layout shifts.');
assert.match(scrollCss, /body\.kuro #page-content,[\s\S]*?overscroll-behavior-y:\s*contain/,
  'Main content and chat scrolling must contain overscroll.');

const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
assert.match(appSource, /const ONE_COLLECTION_BATCH=60/);
assert.match(appSource, /function collectionVisibleCount\(key,total\)/);
assert.match(appSource, /function observeCollectionLoadMore\(root\)/);
assert.match(appSource, /collectionMoreButton\('notes'/);
assert.match(appSource, /collectionMoreButton\('tasks-'/);
assert.match(appSource, /collectionMoreButton\('money'/);
assert.match(appSource, /function ensureOneRouteModules\(route\)/,
  'Secondary route modules must have an on-demand loader.');
for (const asset of ['integrations.js', 'google-integrations.js', 'collaboration.js', 'loan-sharing.js', 'profile.js']) {
  assert.ok(!html.includes('src="'+asset), 'Secondary route module must not be loaded in the initial shell: ' + asset);
}
assert.match(appSource, /cloudSaveDebounceTimer[\s\S]*?setTimeout\(\(\)=>\{/,
  'Rapid workspace updates must be coalesced before cloud snapshot writes.');
assert.match(appSource, /function scheduleWorkspaceSnapshot\(snapshot\)[\s\S]*?setTimeout\(\(\)=>\{/,
  'IndexedDB safety snapshots must be coalesced for rapid edits.');
assert.match(scrollCss, /\.task-entry\s*\{[\s\S]*?content-visibility:\s*auto/);
assert.match(scrollCss, /\.note-card\s*\{[\s\S]*?content-visibility:\s*auto/);
assert.match(scrollCss, /\.money-transaction-row\s*\{[\s\S]*?content-visibility:\s*auto/);

const serviceWorker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const precacheMatch = serviceWorker.match(/const PRECACHE=\[([\s\S]*?)\];/);
assert.ok(precacheMatch, 'PWA must define an explicit asset precache list');
const precached = new Set([...precacheMatch[1].matchAll(/"\.\/([^"]+)"/g)].map(match => match[1]));
const precacheEntries = [...precacheMatch[1].matchAll(/"\.\/([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(precacheEntries).size, precacheEntries.length, 'PWA precache entries must be unique');
for (const asset of [...js, ...css]) {
  assert.ok(precached.has(asset), 'Homepage entry asset must be available in the PWA asset cache: ' + asset);
}
for (const asset of ['workspace-upgrades.js', 'workspace-upgrades-core.js', 'ask-one-command-ui.js', 'ask-one-reply-actions.js', 'one-life-tools.js', 'one-life-tools.css']) {
  assert.ok(precached.has(asset), 'Lazy-loaded feature asset must be available in the PWA asset cache: ' + asset);
}
assert.ok(!assets.has('one-life-tools.css'), 'One Life Tools CSS should load with its feature instead of on the initial page');

console.log('Phase 7 performance guardrails passed.');
console.log('HTML: ' + kib(bytes(htmlPath)) + '; referenced JS: ' + kib(total(js)) + '; referenced CSS: ' + kib(total(css)));
console.log('Checked ' + js.length + ' local JS and ' + css.length + ' local CSS entry assets.');
