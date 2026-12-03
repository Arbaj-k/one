const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const auth=fs.readFileSync('auth.js','utf8');
const section=(start,end,label)=>{
 const a=app.indexOf(start),b=app.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,label+' must exist');
 return app.slice(a,b);
};
const has=(value,label)=>assert.ok(app.includes(value),label);

// Guest-first UX: account creation is an optional cloud-sync upgrade.
assert.ok(auth.includes('id="one-continue-guest"'),"Authentication UI must offer a clear local guest path");
assert.ok(auth.includes("$('#one-continue-guest')?.addEventListener('click',close)"),"Choosing guest mode must close the auth overlay without signing in");
assert.ok(auth.includes("Sign in only to enable cloud sync across devices"),"Login copy must explain that accounts are optional");
assert.ok(auth.includes("signInButton.textContent='Enable cloud sync'"),"The header action must present account mode as optional cloud sync");

// Guest-to-account migration must be explicit, backed up, and non-destructive.
const guestMigrationSource=section("function migrateGuestWorkspaceToAccount(userId,accountKey){","function switchAccountWorkspace(user){","Guest workspace migration");
assert.ok(guestMigrationSource.includes("const markerKey=KEY+'-guest-migration-'+userId"),"Guest migration must be tracked independently per account");
assert.ok(guestMigrationSource.includes("if(!confirm('You have data in this browser’s Guest workspace."),"Guest data must never migrate without explicit consent");
assert.ok(guestMigrationSource.includes("localStorage.setItem(accountKey+'-pre-guest-merge-'+userId"),"The account workspace must be backed up before merging guest data");
assert.ok(guestMigrationSource.includes("mergeWorkspaceSnapshots(accountSnapshot,guestSnapshot)"),"Guest and account data must use the conflict-aware workspace merge");
assert.ok(guestMigrationSource.includes("localStorage.setItem(accountKey,serialized)"),"Merged data must be saved under the signed-in account key");
assert.ok(guestMigrationSource.includes("localStorage.setItem(markerKey,'merged')"),"Successful migration must be idempotently marked");
assert.ok(!guestMigrationSource.includes("removeItem(guestKey"),"Guest source workspace must never be deleted during migration");
assert.ok(guestMigrationSource.includes("localStorage.setItem(markerKey,'skipped')"),"Declined migration must not repeatedly prompt on every sign-in");

// Durable local-first storage and recovery.
has("const DATA_SCHEMA_VERSION=4;","Workspace schema version must be explicit");
has("localStorage.setItem(workspaceStorageKey()+'-last-good',snapshot)","Every local save must retain a last-good recovery snapshot");
has("saveWorkspaceSnapshot(data)","Workspace saves must also persist to IndexedDB");
has("navigator.storage.persist","Request persistent browser storage where supported");
has("workspaceStorageKey()+'-pending-cloud'","Offline cloud writes must be queued per workspace");
has("ownerId!==cloudUser?.id","Queued writes must never cross signed-in account boundaries");
has("if(!navigator.onLine)throw Error('Device is offline","Cloud sync must retain offline-first behavior");
has(".eq('revision',expectedRevision)","Cloud snapshot updates must use optimistic revision checks");
has("if(!updated)continue;","Revision conflicts must retry rather than silently overwrite");
has("Your workspace changed on another device","Exhausted conflict retries must be visible to the user");
has("refreshCloudWorkspace(ownerId).then","Reconnect must refresh remote state before replaying queued local writes");
has("mergeWorkspaceSnapshots(data,row.workspace_data||{})","Cloud refresh must merge rather than blindly replace local state");
has("trackWorkspaceDeletionTombstones(previousRaw,data)","Local deletions must create tombstones to prevent resurrection");
has("localStorage.removeItem(workspaceStorageKey()+'-pending-cloud')","Pending queue marker must clear only after successful cloud save");

// Exercise the actual merge function: newer edits must beat stale tombstones,
// while a later deletion must continue to suppress stale remote copies.
const mergeSource=section("function mergeWorkspaceSnapshots(","function trackWorkspaceDeletionTombstones","Workspace conflict merge");
const mergeContext={
 migrateData(raw){return {...raw,notes:Array.isArray(raw.notes)?raw.notes:[],deletedRecords:Array.isArray(raw.deletedRecords)?raw.deletedRecords:[]};}
};
vm.runInNewContext(mergeSource+"\\nthis.mergeWorkspaceSnapshots=mergeWorkspaceSnapshots;",mergeContext);
const revived=mergeContext.mergeWorkspaceSnapshots(
 {notes:[],deletedRecords:[{collection:'notes',id:'n1',deletedAt:1000}]},
 {notes:[{id:'n1',title:'Newer edit',updated:2000}],deletedRecords:[]}
);
assert.equal(revived.notes.length,1,"A newer edit must survive an older tombstone");
assert.equal(revived.notes[0].title,'Newer edit');
assert.equal(revived.deletedRecords.length,0,"A superseded tombstone must be discarded");
const deleted=mergeContext.mergeWorkspaceSnapshots(
 {notes:[{id:'n2',title:'Stale copy',updated:1000}],deletedRecords:[{collection:'notes',id:'n2',deletedAt:2000}]},
 {notes:[{id:'n2',title:'Remote stale copy',updated:1500}],deletedRecords:[]}
);
assert.equal(deleted.notes.length,0,"A newer tombstone must suppress stale edits");
assert.equal(deleted.deletedRecords.length,1,"The winning tombstone must remain for future syncs");

// Abandoned cloud document uploads must recover after a tab/browser interruption.
const documentSyncSource=section("async function syncPendingDocumentFiles(){","async function syncPendingDocumentDeletes(){","Pending document upload retry flow");
assert.ok(documentSyncSource.includes("record.cloudUploadStatus==='uploading'"),"Document sync must recognize interrupted uploads");
assert.ok(documentSyncSource.includes("Number(record.cloudUploadStartedAt)||0"),"Upload recovery must inspect the start timestamp");
assert.ok(documentSyncSource.includes("Date.now()-startedAt<5*60*1000"),"Active uploads must have a bounded five-minute lease");
assert.ok(documentSyncSource.includes("record.cloudUploadStatus='pending';delete record.cloudUploadStartedAt"),"Expired upload leases must return to pending state");
assert.ok(documentSyncSource.includes("record.cloudUploadStartedAt=Date.now()"),"Starting an upload must record its lease timestamp");
assert.ok(documentSyncSource.includes("delete record.cloudUploadStartedAt;record.cloudUploadError"),"Failed uploads must clear their lease for retry");

// Backup validation and restore safety.
const sanitizeSource=section("function sanitizeBackupValue(","function updateRestorePreview","Backup sanitization and parsing helpers");
assert.ok(sanitizeSource.includes("depth>24"),"Backup nesting depth must be bounded");
assert.ok(sanitizeSource.includes("value.length>2*1024*1024"),"Backup string fields must be bounded");
assert.ok(sanitizeSource.includes("value.length>50000"),"Backup arrays must be bounded");
assert.ok(sanitizeSource.includes("['__proto__','prototype','constructor']"),"Prototype-pollution keys must be removed");
assert.ok(sanitizeSource.includes("clean?.app==='Student Brain'"),"Versioned app backups must be recognized");
assert.ok(sanitizeSource.includes("Array.isArray(payload.notes)")&&sanitizeSource.includes("Array.isArray(payload.tasks)"),"Backup core collections must be validated");
assert.ok(sanitizeSource.includes("payload[key]!==undefined&&!Array.isArray(payload[key])"),"Optional collections must be type-checked");
assert.ok(sanitizeSource.includes("'splitBills'")&&sanitizeSource.includes("'deletedRecords'"),'Backup validation must cover split bills and deletion tombstones');
assert.ok(sanitizeSource.includes("typeof record.collection!=='string'")&&sanitizeSource.includes("Number.isFinite(Number(record.deletedAt))"),'Deletion tombstones must have a valid collection, ID, and deletion timestamp');
assert.ok(sanitizeSource.includes("'deletedCloudDocuments'"),'Backup validation must preserve pending cloud document deletion records');
assert.ok(sanitizeSource.includes("typeof record.storagePath!=='string'")&&sanitizeSource.includes("typeof record.ownerId!=='string'")&&sanitizeSource.includes("typeof record.documentId!=='string'"),'Cloud document deletion records must validate owner, storage path, and document ID');
assert.ok(sanitizeSource.includes("Object.values(payload.aiPrivacy).some(value=>typeof value!=='boolean')"),"AI privacy settings must be validated");
const backupContext={
 migrateData(raw){return {...raw,schemaVersion:4,notes:Array.isArray(raw.notes)?raw.notes:[],tasks:Array.isArray(raw.tasks)?raw.tasks:[]};}
};
vm.runInNewContext(sanitizeSource+"\nthis.parseBackupPayload=parseBackupPayload;this.sanitizeBackupValue=sanitizeBackupValue;",backupContext);
const valid=backupContext.parseBackupPayload({app:'Student Brain',backupVersion:1,data:{notes:[{id:'n1'}],tasks:[{id:'t1'}]}});
assert.equal(valid.notes.length,1);
assert.equal(valid.tasks.length,1);
const queuedDelete={storagePath:'user-1/docs/doc-1.pdf',ownerId:'user-1',documentId:'doc-1',deletedAt:123};
const backupWithQueuedDelete=backupContext.parseBackupPayload({notes:[],tasks:[],deletedCloudDocuments:[queuedDelete]});
assert.deepEqual(JSON.parse(JSON.stringify(backupWithQueuedDelete.deletedCloudDocuments)),[queuedDelete],'Backup restore must preserve pending cloud document deletion work');
assert.throws(()=>backupContext.parseBackupPayload({notes:[],tasks:[],deletedCloudDocuments:[{storagePath:'x',ownerId:'user-1',documentId:'doc-1',deletedAt:'bad'}]}),/invalid cloud document deletion record/);
assert.throws(()=>backupContext.parseBackupPayload({notes:{},tasks:[]}),/valid One backup/);
assert.throws(()=>backupContext.sanitizeBackupValue({a:'x'.repeat(2*1024*1024+1)},0),/too large/);
const poisoned=backupContext.sanitizeBackupValue(JSON.parse('{"__proto__":{"polluted":true},"safe":1}'));
assert.equal(poisoned.safe,1);
assert.equal(Object.prototype.polluted,undefined);
const restoreSource=section("function restoreData(){","function clearData(){","Restore flow");
assert.ok(restoreSource.includes("parseBackupPayload(parsed)"),"Restore must use the shared validated parser");
assert.ok(restoreSource.includes("f.size>20*1024*1024"),"Restore upload size must be bounded");
assert.ok(restoreSource.indexOf("'-pre-restore'")<restoreSource.indexOf("data=next"),"Recovery snapshot must be saved before replacing workspace data");
assert.ok(restoreSource.includes('const restoreStorageKey=workspaceStorageKey()'),'Backup restore must capture the initiating account workspace before asynchronous file reading');
assert.ok((restoreSource.match(/restoreStorageKey!==workspaceStorageKey\(\)/g)||[]).length>=2,'Backup restore must abort if the active account changes before confirmation or replacement');
assert.ok(restoreSource.includes("localStorage.setItem(restoreStorageKey+'-pre-restore'"),'Pre-restore recovery snapshot must be written to the captured account key, not a mutable active workspace key');
assert.ok(restoreSource.includes("persist();page='overview';render()"),"Successful restore must persist and refresh the workspace");
const exportSource=section("function exportData(){","function sanitizeBackupValue(","Export flow");
assert.ok(exportSource.includes("data:migrateData(data)"),"Export must serialize the normalized workspace schema");
assert.ok(exportSource.includes("student-brain-backup-"),"Export must have a recognizable dated filename");
console.log('Phase 3 data architecture guardrails passed.');
