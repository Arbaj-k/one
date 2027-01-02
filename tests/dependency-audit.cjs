'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const rootFiles = fs.readdirSync(root);
const jsFiles = rootFiles.filter(file => file.endsWith('.js'));
const cssFiles = rootFiles.filter(file => file.endsWith('.css'));
const html = read('index.html');
const app = read('app.js');
const upgrades = read('workspace-upgrades.js');
const pwa = read('pwa-init.js');
const quickLists = read('shared-quick-lists.js');
const groupTrip = read('group-trip.js');
const shareLinks = read('one-share-links.js');

const directScripts = new Set(
  [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)]
    .map(match => match[1].split('?')[0].replace(/^\.\//, ''))
);
const dynamicScripts = new Set([
  'group-trip.js',
  'workspace-upgrades.js',
  'ask-one-command-ui.js',
  'ask-one-reply-actions.js',
  'workspace-upgrades-core.js',
  'commands.js',
  'one-commands.js',
  'one-life-tools.js',
  'integrations.js',
  'google-integrations.js',
  'collaboration.js',
  'shared-quick-lists.js',
  'loan-sharing.js',
  'profile.js',
  'analytics.js',
  'habits.js',
  'engagement.js',
  'document-extractor.js'
]);
assert.ok(/script\.src='group-trip\.js(?:\?v=[^']*)?'/.test(app), 'Group Split must remain lazy-loaded by the app');
assert.ok(html.indexOf('src="one-share-links.js') >= 0 && html.indexOf('src="one-share-links.js') < html.indexOf('src="app.js'), 'Shared link core must load before lazy feature modules');
assert.ok(shareLinks.includes('randomHex') && shareLinks.includes('sha256Hex') && shareLinks.includes('buildUrl'), 'Shared link core must provide token, hash and URL helpers');
assert.ok(quickLists.includes('window.OneShareLinks') && groupTrip.includes('window.OneShareLinks'), 'Quick Lists and Group Split must reuse the same secure link core');
assert.ok(app.includes("script.src='workspace-upgrades.js?v="), 'Workspace upgrades must remain lazy-loaded');
assert.ok(app.includes("script.src='one-life-tools.js?v="), 'Life Tools must remain lazy-loaded');
assert.ok(/loadAskScript\(['"]ask-one-command-ui\.js(?:\?[^'"]*)?['"]/.test(app) && /loadAskScript\(['"]ask-one-reply-actions\.js(?:\?[^'"]*)?['"]/.test(app), 'Ask One command/reply modules must remain lazy-loaded through the shared script loader');
assert.ok(app.includes('function ensureOneRouteModules(route)'), 'Secondary page modules must be lazy-loaded through the route loader');
assert.ok(app.includes("script.src='document-extractor.js?v=") && app.includes('await ensureOneDocumentExtractor();'), 'Document extraction code must load on demand before upload processing');
const loanModuleRefs = [...app.matchAll(/loan-sharing\.js\?v=([^'\"]+)/g)].map(match => match[1]);
assert.ok(loanModuleRefs.length > 0 && new Set(loanModuleRefs).size === 1, 'All Money routes must use one canonical loan-sharing module cache version');
assert.ok(upgrades.includes('workspace-upgrades-core.js'), 'Workspace upgrades core must remain lazy-loaded');
assert.ok(pwa.includes('navigator.serviceWorker.register("./service-worker.js"'), 'PWA bootstrap must register the service worker');

// The custom domain is the canonical app origin and is the destination of
// domain-redirect.js. Browser-facing Edge Functions must allow that exact
// origin or authenticated AI/document requests fail at the CORS boundary.
const canonicalOrigin = 'https://onebuddy.cv';
assert.ok(read('domain-redirect.js').includes(canonicalOrigin), 'The canonical app domain must match the redirect target');
for (const edgeFunction of [
  'supabase/functions/student-brain-ai/index.ts',
  'supabase/functions/one-document-upload/index.ts',
  'supabase/functions/document-json/index.ts'
]) {
  assert.ok(read(edgeFunction).includes(canonicalOrigin), 'Canonical CORS origin is missing from ' + edgeFunction);
}

const excludedRuntimeFiles = new Set(['service-worker.js']);
for (const file of jsFiles) {
  if (excludedRuntimeFiles.has(file)) continue;
  assert.ok(directScripts.has(file) || dynamicScripts.has(file), 'Root JavaScript file is not reachable from the homepage: ' + file);
}
const lazyStylesheets = new Set(['one-life-tools.css', 'integrations.css', 'profile.css', 'engagement.css', 'collaboration.css', 'workspace-upgrades.css', 'universal-search.css']);
for (const file of cssFiles) {
  const directlyLoaded = html.includes(file);
  const loadedWithFeature = file === 'one-life-tools.css'
    ? app.includes("link.href='one-life-tools.css?v=")
    : file === 'integrations.css'
      ? /ensureOneStylesheet\(['"]integrations\.css(?:\?v=[^'"]+)?['"],['"]integrations['"]\)/.test(app)
      : file === 'profile.css'
        ? /route==='profile'\?ensureOneStylesheet\(['"]profile\.css['"],['"]profile['"]\)/.test(app)
        : file === 'engagement.css'
        ? /route==='engagement'\?ensureOneStylesheet\(['"]engagement\.css(?:\?v=[^'"]+)?['"],['"]engagement['"]\)/.test(app)
        : file === 'collaboration.css'
          ? /route==='collaboration'\?ensureOneStylesheet\(['"]collaboration\.css(?:\?v=[^'"]+)?['"],['"]collaboration['"]\)/.test(app)
          : file === 'workspace-upgrades.css' ? /ensureOneStylesheet\(['"]workspace-upgrades\.css(?:\?v=[^'"]+)?['"],['"]workspace-upgrades['"]\)/.test(app)
          : file === 'universal-search.css' && /route==='search'\?ensureOneStylesheet\(['"]universal-search\.css(?:\?v=[^'"]+)?['"],['"]universal-search['"]\)/.test(app);
  assert.ok(directlyLoaded || loadedWithFeature, 'Root stylesheet is not reachable from the homepage: ' + file);
  if (lazyStylesheets.has(file)) {
    const serviceWorker = read('service-worker.js');
    const precached = serviceWorker.includes('./' + file);
    const runtimeCached = /c\.put\(r,response\.clone\(\)\)/.test(serviceWorker) && /c\.match\(r,\{ignoreSearch:true\}\)/.test(serviceWorker);
    assert.ok(precached || runtimeCached, 'Lazy-loaded stylesheet must be available through precache or runtime caching: ' + file);
  }
}
assert.ok(jsFiles.includes('service-worker.js'), 'Service worker source must exist');
assert.ok(cssFiles.includes('styles.css'), 'Base stylesheet must exist');

function parseRules(source, context = '') {
  source = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let cursor = 0;
  while (cursor < source.length) {
    const open = source.indexOf('{', cursor);
    if (open < 0) break;
    const prelude = source.slice(cursor, open).trim();
    let depth = 1;
    let end = open + 1;
    while (end < source.length && depth) {
      if (source[end] === '{') depth++;
      else if (source[end] === '}') depth--;
      end++;
    }
    if (depth) throw new Error('Unclosed CSS block near: ' + prelude.slice(0, 80));
    const body = source.slice(open + 1, end - 1).trim();
    if (prelude.startsWith('@')) {
      rules.push(...parseRules(body, context + prelude.replace(/\s+/g, ' ') + ' '));
    } else if (prelude && body && !body.includes('{')) {
      const selector = prelude.replace(/\s+/g, ' ');
      const declarations = body.replace(/\s+/g, ' ').replace(/\s*;\s*/g, ';').replace(/\s*:\s*/g, ':');
      rules.push({ context: context.trim(), selector, declarations });
    }
    cursor = end;
  }
  return rules;
}

const fileMetaLabelRule = parseRules(read('ask-one-page-fix.css')).filter(rule =>
  rule.selector === '#modal-root .create-form-screen[data-form-type="fileMeta"] .field label' &&
  rule.declarations === 'font-size:15px!important;line-height:1.4!important;letter-spacing:0!important'
);
assert.equal(fileMetaLabelRule.length, 1, 'File metadata label styling must have one canonical rule');

const baseStyles = parseRules(read('styles.css'));
const canonicalDocumentRules = [
  ['.json-preview', 'max-height:300px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f9fc;border:1px solid var(--line);border-radius:9px;padding:12px;font:11px/1.6 ui-monospace,monospace;color:var(--ink)'],
  ['.document-card .actions', 'margin-top:10px'],
  ['.document-card .actions .btn', 'flex:1']
];
for (const [selector, declarations] of canonicalDocumentRules) {
  assert.equal(baseStyles.filter(rule => rule.selector === selector && rule.declarations === declarations).length, 1, 'Base document preview rule must have one canonical declaration: ' + selector);
}

const seen = new Map();
for (const file of cssFiles) {
  for (const rule of parseRules(read(file))) {
    const key = [rule.context, rule.selector, rule.declarations].join('\u0000');
    if (!seen.has(key)) seen.set(key, new Set());
    seen.get(key).add(file);
  }
}
for (const [key, files] of seen) {
  assert.ok(files.size <= 1, 'Identical CSS rule is duplicated across stylesheets in the same media/layer context: ' + [...files].join(', ') + ' (' + key.split('\u0000')[1] + ')');
}
console.log('Dependency audit passed: all homepage JS/CSS assets are reachable and no exact CSS rule is duplicated across stylesheets in the same media/layer context.');
