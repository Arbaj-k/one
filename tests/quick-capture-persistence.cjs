'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = fs.readFileSync('app.js', 'utf8');
const life = fs.readFileSync('one-life-tools.js', 'utf8');
assert.match(app, /one-life-tools\.js\?v=20261228-quick-capture-durable-save2/,
  'The durable Quick Capture implementation must use a fresh cache-busted asset URL.');
const capture = life.slice(life.indexOf('async function persistQuickCapture('), life.indexOf('\nfunction save()', life.indexOf('async function persistQuickCapture(')));
assert.ok(capture.indexOf('await window.OneLifeTools.saveCapture(capture)') < capture.indexOf("await C.persist()"),
  'Quick Capture must write its dedicated device record before the larger workspace snapshot.');
assert.match(capture, /if\(!workspaceSaved&&!deviceBackup\)[\s\S]*?throw/,
  'Quick Capture must only report failure when both durable save paths fail.');
assert.match(life, /result\.deviceBackup\?\(result\.workspaceSaved\?'Saved on this device and in your One workspace\.'\s*:\s*'Saved on this device\. The main workspace copy could not be updated\.'\)/,
  'Quick Capture must accurately report which storage layer succeeded.');
assert.match(app, /async function saveForm\(e\)/, 'Note form saving must await persistence.');
assert.match(app, /const persistResult=await persist\(\);if\(formType==='note'&&!persistResult\.localSaved&&!persistResult\.indexedDbSaved\)/,
  'Notes must not claim success when both local persistence paths fail.');
assert.match(app, /Note was not saved\. Device storage is unavailable; your draft is still open\./,
  'A failed note save must keep the draft open and tell the user.');
console.log('Quick Capture and Notes durable-save regression checks passed.');
