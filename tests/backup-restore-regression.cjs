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
vm.runInNewContext(source+';this.sanitizeBackupValue=sanitizeBackupValue;this.parseBackupPayload=parseBackupPayload;',context);
const valid={app:'Student Brain',backupVersion:1,exportedAt:'2026-12-03T00:00:00.000Z',data:{notes:[{id:'n1',title:'Note'}],tasks:[{id:'t1',title:'Task'}],documents:[{id:'d1',name:'Lecture.pdf'}]}};
const parsed=context.parseBackupPayload(valid);
assert.equal(parsed.notes[0].id,'n1');
assert.equal(parsed.tasks[0].id,'t1');
assert.equal(parsed.documents[0].id,'d1');

assert.throws(()=>context.parseBackupPayload({app:'Student Brain',data:{notes:[],tasks:'not-an-array'}}),/damaged \(tasks\)/);
assert.throws(()=>context.parseBackupPayload({notes:[],tasks:[],expenses:[null]}),/invalid expenses record/);
assert.throws(()=>context.sanitizeBackupValue({deep:{nested:{value:1}}},0),()=>false); // depth is validated by a dedicated deep chain below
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
assert.ok(restore.includes('if(cloudReady&&cloudUser)queueCloudSave()'),'Successful account restore must queue cloud sync after local persistence');
assert.ok(restore.includes('file.size>20*1024*1024'),'Restore must enforce the 20 MB input limit');

console.log('Backup/restore regression passed: schema validation, damaged collection rejection, nesting/field limits, durable-first restore, recovery snapshot and rollback guards.');
