'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = fs.readFileSync('app.js', 'utf8');
const note = app.slice(app.indexOf('function notesOnly(){'), app.indexOf('function safeNoteUrl(', app.indexOf('function notesOnly(){')));
const knowledge = app.slice(app.indexOf('function knowledge(){'), app.indexOf('function uploadedItems(){'));
const uploads = app.slice(app.indexOf('function uploadedItems(){'), app.indexOf('function isUploadedKnowledgeNote('));
assert.match(app, /function storageLocationNote\(\)/, 'A shared storage explanation must be available.');
for (const [label, source] of [['Notes', note], ['Knowledge', knowledge], ['Uploaded Items', uploads]]) {
  assert.ok(source.includes('storageLocationNote()'), label + ' must use the shared storage explanation.');
}
assert.match(app, /A local copy is kept on this device\. Signed-in workspaces also sync across devices; guest workspaces remain on this device\./,
  'Storage copy must accurately distinguish local and signed-in workspaces.');
const acceptLists = [...app.matchAll(/<input id="document-upload" type="file" accept="([^"]+)"/g)].map(match => match[1]);
assert.equal(acceptLists.length, 2, 'Notes/Knowledge and Uploaded Items must each expose one upload input.');
assert.equal(acceptLists[0], acceptLists[1], 'Upload formats must match across Knowledge and Uploaded Items.');
assert.ok(acceptLists[0].includes('.heic') && acceptLists[0].includes('.heif') && acceptLists[0].includes('image/heic') && acceptLists[0].includes('image/heif'),
  'Both upload surfaces must accept HEIC and HEIF files.');
console.log('Notes, Knowledge and Uploaded Items storage consistency checks passed.');
