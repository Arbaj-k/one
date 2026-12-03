const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const app=fs.readFileSync('app.js','utf8');
const start=app.indexOf('function sanitizeBackupValue(');
const end=app.indexOf('\nfunction updateRestorePreview()',start);
assert.ok(start>=0&&end>start,'Backup sanitizer and parser must exist');
const source=app.slice(start,end);
const context={
 migrateData(value){
  const base={notes:[],tasks:[],projects:[],routines:[],people:[],expenses:[],moneyBudgets:[],messages:[],studySessions:[],documents:[],memories:[],notifications:[],followUps:[]};
  return {...base,...value};
 }
};
vm.runInNewContext(source+';this.sanitizeBackupValue=sanitizeBackupValue;this.parseBackupPayload=parseBackupPayload;this.validateBackupAttachments=validateBackupAttachments;',context);
const valid={app:'Student Brain',backupVersion:1,exportedAt:'2026-12-03T00:00:00.000Z',data:{notes:[{id:'n1',title:'Note'}],tasks:[{id:'t1',title:'Task'}],documents:[{id:'d1',name:'Lecture.pdf'}]}};
const parsed=context.parseBackupPayload(valid);
assert.equal(parsed.notes[0].id,'n1');
assert.equal(parsed.tasks[0].id,'t1');
assert.equal(parsed.documents[0].id,'d1');

assert.throws(()=>context.parseBackupPayload({app:'Student Brain',data:{notes:[],tasks:[],expenses:'not-an-array'}}),/damaged/);
assert.throws(()=>context.parseBackupPayload({notes:[],tasks:[],expenses:[null]}),/invalid expenses record/);
let deep={};let cursor=deep;for(let i=0;i<27;i++){cursor.next={};cursor=cursor.next}
assert.throws(()=>context.sanitizeBackupValue(deep),/nesting is too deep/);
assert.throws(()=>context.sanitizeBackupValue({huge:'x'.repeat(2*1024*1024+1)}),/field is too large/);
assert.throws(()=>context.sanitizeBackupValue(()=>{}),/unsupported data type/);

// The final declaration is the active function declaration in this classic script.
// Ensure the active restore path uses the validated parser, stages IndexedDB first,
// keeps a pre-restore recovery copy, and rolls back both local stores on failure.
const restoreStart=app.lastIndexOf('async function restoreData(){');
assert.ok(restoreStart>=0,'Active restore handler must be asynchronous');
const restoreEnd=app.indexOf('\nfunction clearData()',restoreStart);
assert.ok(restoreEnd>restoreStart,'Active restore handler must be bounded');
const restore=app.slice(restoreStart,restoreEnd);
assert.ok(restore.includes('parseBackupPayload(parsed)'),'Restore must use the strict schema parser');
assert.ok(restore.includes("'-pre-restore'") || restore.includes("+'-pre-restore'"),'Restore must save the pre-restore workspace');
assert.ok(restore.indexOf('await saveWorkspaceSnapshot(next)')<restore.indexOf('localStorage.setItem(key,serialized)'),'Durable IndexedDB snapshot must be staged before publishing active localStorage');
assert.ok(restore.includes('await saveWorkspaceSnapshot(previousData).catch'),'Failed restore must attempt to roll back the IndexedDB snapshot');
assert.ok(restore.includes("previousLastGood===null")&&restore.includes("localStorage.setItem(key+'-last-good',previousLastGood)"),'Failed restore must restore the last-known-good localStorage copy');
assert.ok(restore.includes('if(cloudReady&&cloudUser){')&&restore.includes('queueCloudSave()')&&restore.includes('syncOriginalDocumentToCloud(record,restoredFile)'),'Successful account restore must queue workspace and original-attachment cloud sync after local persistence');
assert.ok(restore.includes('file.size>48*1024*1024'),'Restore must enforce the 48 MB input limit');


const attachmentBackup={...valid,attachments:[{id:'d1',name:'Lecture.pdf',type:'application/pdf',size:5,sha256:'a'.repeat(64),base64:'aGVsbG8='}]};
const restoredAttachments=context.validateBackupAttachments(attachmentBackup,context.parseBackupPayload(attachmentBackup));
assert.equal(restoredAttachments.length,1);
assert.equal(restoredAttachments[0].id,'d1');
assert.throws(()=>context.validateBackupAttachments({...attachmentBackup,attachments:[{...attachmentBackup.attachments[0],size:6}]},context.parseBackupPayload(attachmentBackup)),/size or integrity/);
assert.throws(()=>context.validateBackupAttachments({...attachmentBackup,attachments:[{...attachmentBackup.attachments[0],base64:'not base64!'}]},context.parseBackupPayload(attachmentBackup)),/encoding/);
assert.throws(()=>context.validateBackupAttachments({...attachmentBackup,attachments:[{...attachmentBackup.attachments[0],id:'missing'}]},context.parseBackupPayload(attachmentBackup)),/does not match/);
assert.equal(context.validateBackupAttachments(valid,context.parseBackupPayload(valid)).length,0,'Legacy JSON backups without binary attachments remain importable');

assert.ok(app.includes('getOriginalDocument(doc.id)'),'Export must fetch each original binary attachment from IndexedDB');
assert.ok(app.includes('backupBlobSha256(blob)'),'Export and restore must calculate attachment SHA-256 hashes');
assert.ok(app.includes('await saveOriginalDocument(item.id,restoredFile)'),'Restore must persist verified original files into IndexedDB');
assert.ok(app.includes('previousFiles.set(item.id,await getOriginalDocument(item.id))'),'Restore must snapshot colliding original files before replacement');
assert.ok(app.includes('await removeOriginalDocument(oldDoc.id)'),'Successful restore must clean up originals removed by the imported workspace');
assert.ok(app.includes('file.size>48*1024*1024'),'Restore must enforce the 48 MB archive limit');

console.log('Backup/restore regression passed: schema validation, damaged collection rejection, nesting/field limits, durable-first restore, recovery snapshot and rollback guards.');
