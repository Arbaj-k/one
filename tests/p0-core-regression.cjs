'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = path => fs.readFileSync(path, 'utf8');
const index = read('index.html');
const app = read('app.js');
const voice = read('voice.js');
const commandAdapter = read('one-commands.js');
const auth = read('auth.js');
const supabase = read('supabase-client.js');
const collaboration = read('collaboration.js');
const backup = app.slice(app.indexOf('function parseBackupPayload('), app.indexOf('function updateRestorePreview('));
const cloud = app.slice(app.indexOf('function persist(){'), app.indexOf("window.addEventListener('offline'"));

/* Keep the small command parser preloaded; load the larger command adapter on demand. */
const commandsTag = index.indexOf('commands.js?v=20261228-flexible-budget3');
const appTag = index.indexOf('app.js?v=');
assert.ok(commandsTag >= 0 && appTag > commandsTag,
  'Core command parser must load before the app.');
assert.ok(!index.includes('one-commands.js?v=20261228-voice-start-fix2'),
  'Lazy voice command adapter must not be preloaded in the main app shell.');
assert.match(app, /function ensureOneCommandEngine\(\)[\s\S]*?loadAskScript\('one-commands\.js[\s\S]*?__oneCommandsAdapterLoaded/,
  'App must retain the on-demand voice command adapter loader.');
assert.ok(index.includes('voice.js?v=20261228-voice-live-transcript1'),
  'Voice UI must be loaded in the main app shell.');
assert.match(app, /onHeard:\(transcript\)=>[\s\S]*?window\.OneVoice\?\.setTranscript\?\.\(transcript\)/,
  'Interim speech must appear in the live transcript overlay.');
assert.match(app, /onVoiceSubmit:\(transcript\)=>[\s\S]*?input\.value=transcript[\s\S]*?sendChat\(transcript\)/,
  'Final voice transcript must populate the composer and submit to Ask One.');
assert.ok(voice.includes('aria-live="polite"'), 'Live voice transcript must be announced accessibly.');

/* Exercise the actual SpeechRecognition adapter with a deterministic fake browser API. */
let recognitionInstance = null;
class FakeSpeechRecognition {
  constructor() { recognitionInstance = this; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
const callbacks = { heard: [], submitted: [], listening: [] };
const window = {
  SpeechRecognition: FakeSpeechRecognition,
  OneCommands: {
    executeCommand: () => ({ answer: 'ok' }),
    parseCommand: () => ({}),
    hasPending: () => false,
    hasPendingReminder: () => false
  }
};
vm.runInNewContext(commandAdapter, { window, console, Array, String, RegExp, Promise, Set, Object });
const center = window.OneCommands.create({
  lang: 'hi-IN',
  onHeard: value => callbacks.heard.push(value),
  onVoiceSubmit: value => callbacks.submitted.push(value),
  onListening: value => callbacks.listening.push(value)
});
assert.equal(center.startVoice(), true, 'Voice recognition should start when browser support exists.');
assert.ok(recognitionInstance?.started, 'SpeechRecognition.start() must be called.');
recognitionInstance.onstart();
recognitionInstance.onresult({ results: [{ 0: { transcript: 'Mera task' }, isFinal: false }] });
assert.equal(callbacks.heard.at(-1), 'Mera task', 'Interim words must stream to the UI before the user finishes speaking.');
assert.equal(callbacks.submitted.length, 0, 'Interim transcript must not trigger an Ask One submission.');
recognitionInstance.onresult({ results: [{ 0: { transcript: 'Mera task kal' }, isFinal: true }] });
recognitionInstance.onresult({ results: [{ 0: { transcript: 'Mera task kal' }, isFinal: true }] });
assert.deepEqual(callbacks.submitted, ['Mera task kal'], 'Final transcript must submit exactly once.');
recognitionInstance.onend();
assert.deepEqual(callbacks.listening, [true, false], 'Listening state must close cleanly after recognition ends.');

/* Google OAuth must keep a stable refreshable session and recover the app route. */
assert.ok(supabase.includes('persistSession:true') && supabase.includes('autoRefreshToken:true') &&
  supabase.includes('detectSessionInUrl:true'), 'Google session must persist, refresh and recover OAuth redirects.');
assert.ok(supabase.includes("storageKey:'one-auth-session-v1'"), 'All app modules must use the same auth storage namespace.');
assert.ok(auth.includes("signInWithOAuth({provider:'google',options:{redirectTo:REDIRECT}})"),
  'Sign-in must use Google OAuth and return to the current app route.');
assert.ok(auth.includes('auth.auth.getSession()') && auth.includes('auth.auth.onAuthStateChange('),
  'Startup must restore an existing session and subscribe to later auth changes.');
assert.ok(auth.includes("if(session?.user){paintUser(session.user)"),
  'A restored session must reopen the signed-in workspace without another login prompt.');

/* Shared Workspace actions must use the secured database RPCs, not client-side membership writes. */
assert.ok(collaboration.includes("client.rpc(isCreate?'one_create_shared_space':'one_join_shared_space'"),
  'Create and join actions must use the secured RPCs.');
assert.ok(collaboration.includes("client.rpc('one_create_shared_space_invite'"),
  'Invite creation must use the secured invite RPC.');
assert.ok(collaboration.includes("data-invite=\"'+space.id+'"),
  'Invite action must be bound to the selected shared space.');
assert.ok(collaboration.includes('/collaboration/'), 'Invite links must return to the Shared Workspace route.');
assert.ok(collaboration.includes("!/^\\d{4}$/.test(code)"), 'Invite generation must validate the four-digit code.');

/* Backup restore must validate data, keep a pre-restore copy and preserve offline pending changes. */
assert.ok(backup.includes('sanitizeBackupValue') && backup.includes('parseBackupPayload'),
  'Backup restore must sanitize and validate the JSON payload before mutation.');
assert.ok(app.includes("snapshotKey=key+'-pre-restore'"), 'Restore must retain the previous workspace as a recovery snapshot.');
assert.ok(app.includes('saveWorkspaceSnapshot(data).catch'), 'Restored workspace must refresh its IndexedDB recovery copy.');
assert.ok(cloud.includes("'-pending-cloud'"), 'Offline changes must be queued locally until cloud sync succeeds.');
assert.ok(app.includes('async function restoreWorkspaceFromIndexedDB()'), 'Missing localStorage must recover from the IndexedDB safety copy.');
assert.ok(app.includes("window.addEventListener('online'"), 'Cloud sync must retry when the device reconnects.');
assert.ok(app.includes('refreshCloudWorkspace(ownerId).then(()=>{if(ownerId!==cloudUser?.id)return;return queueCloudSave()})'),
  'Reconnect must merge remote changes before retrying the local pending workspace.');

console.log('P0 core reliability guardrails passed: Quick Capture, live voice, Google session recovery, Shared Workspace, backup and offline sync.');
