const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const auth=fs.readFileSync('auth.js','utf8');
const start=app.indexOf('function mergeWorkspaceSnapshots(');
const end=app.indexOf('let workspaceChannel=',start);
assert.ok(start>=0&&end>start,'Workspace merge helpers must exist');
const starter=()=>({schemaVersion:4,notes:[],tasks:[],projects:[],routines:[],people:[],expenses:[],moneyBudgets:[],messages:[],studySessions:[],documents:[],memories:[],notifications:[],deletedRecords:[],deletedCloudDocuments:[]});
const context={
 DATA_SCHEMA_VERSION:4,
 starter,
 migrateData(raw){const next={...starter(),...(raw&&typeof raw==='object'?raw:{})};for(const key of ['notes','tasks','projects','routines','people','expenses','moneyBudgets','messages','studySessions','documents','memories','notifications','deletedRecords','deletedCloudDocuments'])if(!Array.isArray(next[key]))next[key]=[];next.schemaVersion=4;return next;}
};
vm.runInNewContext(app.slice(start,end)+'\nthis.mergeWorkspaceSnapshots=mergeWorkspaceSnapshots;this.trackWorkspaceDeletionTombstones=trackWorkspaceDeletionTombstones;',context);
const local={tasks:[{id:'local-new',title:'Local task',updated:200}],notes:[{id:'same',title:'Local version',updated:300}],deletedRecords:[{collection:'tasks',id:'deleted-task',deletedAt:400}]};
const remote={tasks:[{id:'remote-new',title:'Remote task',updated:150},{id:'deleted-task',title:'Stale remote task',updated:999}],notes:[{id:'same',title:'Remote version',updated:100}],deletedRecords:[]};
const merged=context.mergeWorkspaceSnapshots(local,remote);
assert.deepEqual(Array.from(merged.tasks.map(x=>x.id)).sort(),['local-new','remote-new']);
assert.equal(merged.notes[0].title,'Local version');
assert.ok(merged.deletedRecords.some(x=>x.collection==='tasks'&&x.id==='deleted-task'));
const previous=JSON.stringify({tasks:[{id:'removed',title:'Old task'}],notes:[{id:'kept',title:'Keep'}]});
const next=context.trackWorkspaceDeletionTombstones(previous,{tasks:[],notes:[{id:'kept',title:'Keep'}]});
assert.ok(next.deletedRecords.some(x=>x.collection==='tasks'&&x.id==='removed'),'Local deletion must create a cloud tombstone');
const after=context.mergeWorkspaceSnapshots(next,{tasks:[{id:'removed',title:'Stale task',updated:999999}],notes:[],deletedRecords:[]});
assert.equal(after.tasks.some(x=>x.id==='removed'),false,'A deleted record must not resurrect from a stale remote snapshot');
assert.ok(after.notes.some(x=>x.id==='kept'),'Unchanged records must survive merge');
const has=(needle,label)=>assert.ok(app.includes(needle),label);
const uploadFn=fs.readFileSync('supabase/functions/one-document-upload/index.ts','utf8');
has("storage.from('one-document-staging').upload","Documents must upload to an owner-scoped private staging bucket");
has("CLOUD_URL+'/functions/v1/one-document-upload'","Staged documents must pass through server-side validation before promotion");
assert.ok(uploadFn.includes('signature(bytes,mime)'),'Server must verify file signatures before promotion');
assert.ok(uploadFn.includes('from("user_documents").upsert'),'Document metadata must be persisted by the trusted server');
assert.ok(uploadFn.includes('one_consume_rate_limit'),'Document promotion must be rate limited');
const appSource=fs.readFileSync('app.js','utf8');
const secureUploadStart=appSource.indexOf('async function syncOriginalDocumentToCloud');
const secureUploadEnd=appSource.indexOf('\nasync function syncCloudDocumentMetadata',secureUploadStart);
const secureUpload=appSource.slice(secureUploadStart,secureUploadEnd);
assert.ok(secureUpload.includes('Network interrupted during secure upload'), 'Network failures during document promotion must show a recoverable message');
assert.ok(secureUpload.includes("from('one-document-staging').remove([stagingPath]).catch"), 'Failed secure uploads must clean up their staged file');
const aiSource=fs.readFileSync('supabase/functions/student-brain-ai/index.ts','utf8');
assert.ok(!/json\(req,[^;\n]*,undefined,req\)/.test(aiSource), 'AI response helper must only receive supported arguments');
has("storage.from('one-user-documents').download","Documents must be downloadable on a second signed-in device");
has("storage.from('one-user-documents').remove","Document deletion must remove the private cloud object");
has("await syncPendingDocumentFiles();","Pending document uploads must retry after workspace activation");
has("then(()=>syncPendingDocumentFiles())","Pending document uploads must retry after reconnect");
has(".eq('revision',expectedRevision)","Workspace snapshot writes must use optimistic revision checks");
has("const mimeType=normalizedDocumentMime(file),isPdf=mimeType==='application/pdf';","Document OCR must use normalized MIME values");
has("const needsPdf=valid.some(file=>normalizedDocumentMime(file)==='application/pdf');","PDF library loading must recognize extension-only PDFs");
has("doc.mimeType=mimeType;","OCR retry must preserve the normalized MIME type");
has('async function syncCloudDocumentMetadata(record){','Cloud document OCR/JSON metadata must have a retryable sync path');
has("if(record.storagePath){",'Already-uploaded documents must refresh cloud OCR/JSON metadata after extraction');
has('record.cloudMetadataSyncedAt=Date.now()','Cloud metadata sync completion must be recorded');
assert.ok(app.includes('return named?.doc?.id||(ranked.length===1?ranked[0].doc.id:null);'),'Ask One must not silently select an unrelated newest document when several files are saved');
assert.ok(auth.includes("from('user_profiles').upsert(profile"),'Authentication must upsert the deployed user_profiles table');
const logoutStart=auth.indexOf('async function logout(){'),logoutEnd=auth.indexOf('\n  async function deleteAccount()',logoutStart),logoutSource=auth.slice(logoutStart,logoutEnd);
assert.ok(logoutSource.indexOf('auth.signOut()')<logoutSource.indexOf('purgeUserLocalData?.(user.id)'), 'Logout must not erase local workspace data until sign-out succeeds');
assert.ok(logoutSource.includes('Your local data was kept'), 'Logout failure must preserve user data and explain recovery');
// Document retrieval scope: generic queries must not fall back to unrelated OCR content.
const docEvidenceStart=app.indexOf('function aiBuildDocumentEvidence(');
const docEvidenceEnd=app.indexOf('\nasync function buildStudentBrainAIRequest',docEvidenceStart);
assert.ok(docEvidenceStart>=0&&docEvidenceEnd>docEvidenceStart,'Document evidence helper must be present');
const docEvidenceSource=app.slice(docEvidenceStart,docEvidenceEnd);
const docHarness={aiDocumentExtractedText:doc=>String(doc?.extractedJson?.extracted_text||doc?.extractedText||doc?.ocrText||doc?.summary||''),aiQueryIntent:()=>({terms:[]}),splitDocumentIntoChunks:t=>String(t).split(/\n/).map((text,index)=>({text,index,page:null})),aiRankDocumentChunks:chunks=>chunks.map((chunk,index)=>({...chunk,index,score:0})),aiChunkIntentScore:()=>0,aiTextScore:()=>0};
vm.runInNewContext(docEvidenceSource+';this.aiBuildDocumentEvidence=aiBuildDocumentEvidence;',docHarness);
const sampleDocs=[{id:'doc-a',name:'File A',extractedText:'alpha content from document A'},{id:'doc-b',name:'File B',extractedText:'beta content from document B'}];
const unscoped=docHarness.aiBuildDocumentEvidence(sampleDocs,'uploaded information please');
assert.equal(unscoped.evidence.length,0,'Unscoped question cannot use generic fallback from any document');
const scoped=docHarness.aiBuildDocumentEvidence(sampleDocs,'uploaded information please','doc-a');
assert.equal(scoped.evidence.length,1,'Selected document may fall back to its own text');
assert.equal(scoped.evidence[0].doc.id,'doc-a','Selected-file fallback remains scoped to requested file');

const switchStart=app.indexOf('function switchAccountWorkspace(');
const switchEnd=app.indexOf('\nwindow.OneWorkspace=',switchStart);
assert.ok(switchStart>=0&&switchEnd>switchStart,'Account workspace switching function must exist');
const switchSource=app.slice(switchStart,switchEnd);
assert.match(switchSource,/stopWorkspaceRealtime\(\);[\s\S]*Promise\.allSettled\(\[\.\.\.cloudRefreshInFlight\.values\(\)\]\)/,'Account switching must stop realtime and drain in-flight cloud refreshes before changing storage scope');
assert.match(switchSource,/const currentAuthUserId=window\.OneAuth\?\.getUser\?\.\(\)\?\.id\|\|null;[\s\S]*if\(nextUserId!==currentAuthUserId\)return;/,'Stale queued auth events must be ignored before touching workspace storage');
assert.ok(switchSource.indexOf('await syncQueue')<switchSource.indexOf('activeWorkspaceUserId=nextUserId'),'Account storage scope must not change until queued cloud writes finish');
assert.ok(switchSource.indexOf('await Promise.allSettled([...cloudRefreshInFlight.values()])')<switchSource.indexOf('activeWorkspaceKey=nextUserId?KEY'),'Account storage scope must not change until in-flight cloud refreshes settle');
const queueStart=app.indexOf('function queueCloudSave(){');
const queueEnd=app.indexOf('async function saveCloudSnapshot',queueStart);
const queueSource=app.slice(queueStart,queueEnd);
assert.ok(queueSource.includes('const ownerId=cloudUser.id'),'Every queued snapshot must capture its initiating account ID');
assert.ok(queueSource.includes('workspaceStorageKey()+\'-pending-cloud\''),'Pending cloud marker must be written under the active account workspace key');
assert.ok(queueSource.includes('saveCloudSnapshot(snapshot,ownerId)'),'Queued cloud write must retain its captured account ID');
const saveStart=app.indexOf('async function saveCloudSnapshot(');
const saveEnd=app.indexOf('async function refreshCloudWorkspace',saveStart);
const saveSource=app.slice(saveStart,saveEnd);
assert.ok((saveSource.match(/ownerId!==cloudUser\?\.id/g)||[]).length>=3,'Cloud writes must re-check account ownership before reads, retries and local application');
assert.ok(saveSource.includes('if(ownerId!==cloudUser?.id)return;\\n    const mergedCurrent='),'A completed remote write must not apply its merged snapshot to a different active account');
assert.ok(saveSource.includes('if(cloudReady&&cloudUser?.id===ownerId&&navigator.onLine)queueCloudSave()'),'Delayed retry must re-check the same account before replaying a queued write');
const refreshStart=app.indexOf('async function refreshCloudWorkspace(');
const refreshEnd=app.indexOf('function subscribeWorkspaceRealtime(',refreshStart);
const refreshSource=app.slice(refreshStart,refreshEnd);
const metadataFetch=refreshSource.indexOf(".select('storage_path,file_name,mime_type,byte_size,extracted_text,metadata,updated_at')");
const metadataGuard=refreshSource.indexOf('if(ownerId!==cloudUser?.id||!cloudReady)return;',metadataFetch);
const applySnapshot=refreshSource.indexOf('data=merged;',metadataFetch);
assert.ok(metadataFetch>=0&&metadataGuard>metadataFetch&&applySnapshot>metadataGuard,'Cloud refresh must re-check account ownership after the awaited document metadata query and before applying joined data');

console.log('Cloud sync regression passed: concurrent merge, deletion tombstones, private document upload/download/delete, retry hooks, MIME handling and profile schema.');

// Phase 3 upload format guardrails.
for (const mime of ['image/heic','image/heif']) assert.ok(app.includes("'"+mime+"'"), 'Client upload pipeline must recognize '+mime);
assert.ok(app.includes('documentFileForOcr(file)'), 'HEIC/HEIF OCR must use a browser conversion path while retaining the original upload');

// Phase 4: local pending snapshot is retained for offline recovery.
assert.ok(app.includes("'-pending-cloud'"), 'Offline workspace changes must retain a local pending-cloud snapshot');
assert.ok(app.includes("window.addEventListener('online'"), 'Workspace sync must retry when connectivity returns');
assert.ok(app.includes('return queueCloudSave()'), 'Reconnect handler must queue a fresh merged workspace snapshot');
const reconnectHandlers=app.match(/window\.addEventListener\('online',\(\)=>\{if\(cloudReady&&cloudUser\)/g)||[];
assert.equal(reconnectHandlers.length,1,'Workspace cloud sync must have one reconnect handler to avoid racing stale writes against refresh');
const reconnectStart=app.indexOf("window.addEventListener('online',()=>{if(cloudReady&&cloudUser){\n const ownerId=cloudUser.id;");
const reconnectEnd=app.indexOf("window.addEventListener('focus'",reconnectStart);
assert.ok(reconnectStart>=0&&reconnectEnd>reconnectStart,'Refresh-first reconnect recovery handler must exist');
const reconnectSource=app.slice(reconnectStart,reconnectEnd);
assert.ok(reconnectSource.indexOf('refreshCloudWorkspace(ownerId)')<reconnectSource.indexOf('queueCloudSave()'),'Reconnect must refresh/merge remote state before replaying queued local changes');
