const fs = require('node:fs');
const assert = require('node:assert/strict');

const app = fs.readFileSync('app.js', 'utf8');
const auth = fs.readFileSync('auth.js', 'utf8');
const sw = fs.readFileSync('service-worker.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

function has(source, pattern, message) {
  assert.match(source, pattern, message);
}

// Guest mode must load from a browser-local key without waiting for Supabase.
has(app, /let activeWorkspaceUserId=null;\s*let activeWorkspaceKey=KEY\+'-guest';/, 'Fresh installs must start in the guest workspace');
has(app, /function workspaceStorageKey\(\)\{return activeWorkspaceKey;\}/, 'Workspace storage must resolve to the active local key');
has(app, /function loadData\(\)\{\s*try\{return migrateData\(JSON\.parse\(localStorage\.getItem\(workspaceStorageKey\(\)\)\|\|'\{\}'\)\)\}/, 'Guest workspace must load synchronously from localStorage');
has(auth, /one-continue-guest[\s\S]*?Continue without signing in/, 'Auth UI must expose an explicit guest continuation');
has(auth, /function close\(\)\{const root=\$\('#one-auth-root'\);if\(root\)root\.hidden=true;document\.body\.classList\.remove\('one-auth-open','one-auth-required'\)\}/, 'Closing auth must not block guest access');

// Cloud queue must be account-gated. Guest writes remain local and do not enqueue cloud requests.
has(app, /function queueCloudSave\(\)\{\s*if\(!cloudReady\|\|!cloudUser\|\|!cloudClient\)return Promise\.resolve\(\);/, 'Cloud snapshot queue must be disabled for guests');
has(app, /localStorage\.setItem\(workspaceStorageKey\(\)\+'-pending-cloud',JSON\.stringify\(\{ownerId,snapshot,queuedAt:Date\.now\(\)\}\)\)/, 'Signed-in cloud writes must persist a recoverable pending snapshot before upload');
has(app, /window\.addEventListener\('offline',[\s\S]*?Changes are saved on this device and will sync after reconnecting/, 'Offline transition must retain local changes and surface status');
has(app, /window\.addEventListener\('online',[\s\S]*?refreshCloudWorkspace\(ownerId\)[\s\S]*?queueCloudSave\(\)[\s\S]*?syncPendingDocumentDeletes\(\)[\s\S]*?syncPendingDocumentFiles\(\)/, 'Reconnect must refresh, merge, save, and retry pending document work');

// Recovery and persistence guardrails.
has(app, /workspaceStorageKey\(\)\+'-last-good'/, 'A last-known-good local snapshot must be available for recovery');
has(app, /indexedDB\.open\(AI_FILES_DB,2\)/, 'Original document blobs must be persisted in IndexedDB');
has(app, /tx\.objectStore\('files'\)\.put\(\{id,name:file\.name,type:file\.type\|\|'',size:file\.size,blob:file,updated:Date\.now\(\)\}\)/, 'Document originals must be stored as local IndexedDB blobs');
has(app, /navigator\.storage\.persist\(\)/, 'App must request persistent browser storage where supported');

// PWA offline shell: navigation falls back to cached index, and assets use cache-first on network failure.
has(sw, /const OFFLINE_PAGE="\.\/index\.html"/, 'Offline navigation fallback must be the app shell');
has(sw, /if\(r\.mode==="navigate"\|\|r\.destination==="document"\)[\s\S]*?catch\{return\(await caches\.match\(r\)\)\|\|\(await caches\.match\(OFFLINE_PAGE\)\)\|\|Response\.error\(\)\}/, 'Navigation requests must fall back to the cached app shell');
has(sw, /if\(\/\\\.\(\?:css\|js\|mjs\|json\|svg\|png\|webp\|ico\|woff2\?\)\$\/i\.test\(u\.pathname\)\)[\s\S]*?catch\{return\(await c\.match\(r\)\)\|\|\(await caches\.match\(r\)\)\|\|Response\.error\(\)\}/, 'Core static assets must fall back to their cache while offline');
has(sw, /const PRECACHE=\[[\s\S]*?\.\/app\.js[\s\S]*?\.\/auth\.js/, 'PWA install must precache app and auth scripts');
has(html, /service-worker\.js|pwa-init\.js/, 'PWA registration bootstrap must be present in the app shell');

// Switching accounts must drain writes/reads before changing local workspace ownership.
has(app, /stopWorkspaceRealtime\(\);\s*try\{\s*await workspaceWriteQueue;\s*await syncQueue;\s*await Promise\.allSettled\(\[\.\.\.cloudRefreshInFlight\.values\(\)\]\)/, 'Account switch must drain in-flight operations before switching storage scope');

console.log('Guest/offline reliability guardrails passed: local-first boot, guest cloud isolation, pending snapshot recovery, IndexedDB originals, reconnect sync, PWA offline shell and account-switch queue safety.');
