const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const auth=fs.readFileSync('auth.js','utf8');
const start=app.indexOf('function workspaceTimestamp(');
const end=app.indexOf('let workspaceChannel=',start);
assert.ok(start>=0&&end>start,'Workspace merge helpers must exist');
const starter=()=>({schemaVersion:4,notes:[],tasks:[],projects:[],routines:[],people:[],expenses:[],moneyBudgets:[],messages:[],studySessions:[],documents:[],memories:[],notifications:[],deletedRecords:[],deletedCloudDocuments:[]});
const context={
 DATA_SCHEMA_VERSION:4,
 starter,
 migrateData(raw){const next={...starter(),...(raw&&typeof raw==='object'?raw:{})};for(const key of ['notes','tasks','projects','routines','people','expenses','moneyBudgets','messages','studySessions','documents','memories','notifications','deletedRecords','deletedCloudDocuments'])if(!Array.isArray(next[key]))next[key]=[];next.schemaVersion=4;return next;}
};
vm.runInNewContext(app.slice(start,end)+'\nthis.mergeWorkspaceSnapshots=mergeWorkspaceSnapshots;this.trackWorkspaceDeletionTombstones=trackWorkspaceDeletionTombstones;this.baseMonthlyBudgetForMonth=baseMonthlyBudgetForMonth;',context);
const local={tasks:[{id:'local-new',title:'Local task',updated:200}],notes:[{id:'same',title:'Local version',updated:300}],deletedRecords:[{collection:'tasks',id:'deleted-task',deletedAt:400}]};
const remote={tasks:[{id:'remote-new',title:'Remote task',updated:150},{id:'deleted-task',title:'Stale remote task',updated:999}],notes:[{id:'same',title:'Remote version',updated:100}],deletedRecords:[]};
const merged=context.mergeWorkspaceSnapshots(local,remote);
assert.deepEqual(Array.from(merged.tasks.map(x=>x.id)).sort(),['local-new','remote-new']);
assert.equal(merged.notes[0].title,'Local version');

// Base Budget is stored in both moneySettings and the month-keyed moneyBudgets
// record. The newest edit must win in both places after a two-device merge.
const localBudgetNewer={
 moneySettings:{currentBalance:1200,baseMonthlyBudget:9000,baseMonthlyBudgetUpdatedAt:300},
 moneyBudgets:[{id:'budget-2027-01',month:'2027-01',amount:9000,adjustments:[],updated:300}]
};
const remoteBudgetOlder={
 moneySettings:{currentBalance:1200,baseMonthlyBudget:5000,baseMonthlyBudgetUpdatedAt:100},
 moneyBudgets:[{id:'budget-2027-01',month:'2027-01',amount:5000,adjustments:[],updated:100}]
};
const budgetLocalWins=context.mergeWorkspaceSnapshots(localBudgetNewer,remoteBudgetOlder);
assert.equal(budgetLocalWins.moneySettings.baseMonthlyBudget,9000,'Newer local base budget must survive a stale cloud snapshot');
assert.equal(budgetLocalWins.moneyBudgets.find(x=>x.month==='2027-01').amount,9000,'Newer local monthly budget record must survive a stale cloud snapshot');
const localBudgetOlder={
 moneySettings:{currentBalance:1200,baseMonthlyBudget:5000,baseMonthlyBudgetUpdatedAt:100},
 moneyBudgets:[{id:'budget-2027-01',month:'2027-01',amount:5000,adjustments:[],updated:100}]
};
const remoteBudgetNewer={
 moneySettings:{currentBalance:1200,baseMonthlyBudget:12000,baseMonthlyBudgetUpdatedAt:500},
 moneyBudgets:[{id:'budget-2027-01',month:'2027-01',amount:12000,adjustments:[],updated:500}]
};
const budgetRemoteWins=context.mergeWorkspaceSnapshots(localBudgetOlder,remoteBudgetNewer);
assert.equal(budgetRemoteWins.moneySettings.baseMonthlyBudget,12000,'Newer cloud base budget must win over stale local data');
assert.equal(budgetRemoteWins.moneyBudgets.find(x=>x.month==='2027-01').amount,12000,'Newer cloud monthly budget record must win over stale local data');

// For the current month, the canonical Base Budget setting must remain visible
// even if adding extra money later updates the month record's timestamp.
assert.equal(
 context.baseMonthlyBudgetForMonth('2027-01',{amount:5000,updated:900},{baseMonthlyBudget:9000},'2027-01'),
 9000,
 'Current-month Base Budget must come from moneySettings, not a stale month amount whose timestamp was bumped by extra-budget edits'
);
assert.equal(
 context.baseMonthlyBudgetForMonth('2026-12',{amount:5000,updated:900},{baseMonthlyBudget:9000},'2027-01'),
 5000,
 'Historical months must continue using their own month-keyed budget amount'
);
assert.equal(
 context.baseMonthlyBudgetForMonth('2027-01',{amount:5000,updated:900},{baseMonthlyBudget:null},'2027-01'),
 5000,
 'Legacy current-month data must fall back to its month-keyed budget amount'
);
assert.ok(merged.deletedRecords.some(x=>x.collection==='tasks'&&x.id==='deleted-task'));
// The Today dashboard must use the same canonical Base Budget calculation as the Budget page.
assert.match(app,/baseLimit=baseMonthlyBudgetForMonth\(month,budget,data\.moneySettings,today\(\)\.slice\(0,7\)\)/,'Dashboard Money summary must use the canonical Base Budget source of truth');
const lifeToolsLocal={
 lifeTools:{
  scratchpad:[{id:'capture-local',content:'Saved on this device',created:500},{id:'capture-conflict',content:'Local newer capture',created:600}],
  items:[{id:'item-local',title:'Local life item',created:500}],
  daily:{'2027-01-01':{mood:'focused',updated:500}}
 }
};
const lifeToolsRemote={
 lifeTools:{
  scratchpad:[{id:'capture-remote',content:'Saved on another device',created:450},{id:'capture-conflict',content:'Remote older capture',created:400}],
  items:[{id:'item-remote',title:'Remote life item',created:450}],
  daily:{'2026-12-31':{mood:'calm',updated:450}}
 }
};
const lifeToolsMerged=context.mergeWorkspaceSnapshots(lifeToolsLocal,lifeToolsRemote);
assert.deepEqual(Array.from(lifeToolsMerged.lifeTools.scratchpad.map(x=>x.id)).sort(),['capture-conflict','capture-local','capture-remote'],'Quick Captures from both devices must survive cloud merge');
assert.equal(lifeToolsMerged.lifeTools.scratchpad.find(x=>x.id==='capture-conflict').content,'Local newer capture','Newest Quick Capture version must win');
assert.deepEqual(Array.from(lifeToolsMerged.lifeTools.items.map(x=>x.id)).sort(),['item-local','item-remote'],'Life Tools items must survive cloud merge');
assert.deepEqual(Object.keys(lifeToolsMerged.lifeTools.daily).sort(),['2026-12-31','2027-01-01'],'Daily Life Tools entries must merge without dropping other days');
const localMoney={moneySettings:{currentBalance:18500,currentBalanceUpdatedAt:700,baseMonthlyBudget:12000,baseMonthlyBudgetUpdatedAt:500}};
const remoteMoney={moneySettings:{currentBalance:16000,currentBalanceUpdatedAt:600,baseMonthlyBudget:15000,baseMonthlyBudgetUpdatedAt:800}};
const moneyMerged=context.mergeWorkspaceSnapshots(localMoney,remoteMoney);
assert.equal(moneyMerged.moneySettings.currentBalance,18500,'Newer local available balance must survive cloud merge');
assert.equal(moneyMerged.moneySettings.baseMonthlyBudget,15000,'Newer remote base budget must survive cloud merge independently');
assert.equal(moneyMerged.moneySettings.currentBalanceUpdatedAt,700,'Balance timestamp must be preserved independently');
assert.equal(moneyMerged.moneySettings.baseMonthlyBudgetUpdatedAt,800,'Budget timestamp must be preserved independently');
const balanceThenBudget=context.mergeWorkspaceSnapshots(
 {moneySettings:{currentBalance:21000,currentBalanceUpdatedAt:900,baseMonthlyBudget:10000,baseMonthlyBudgetUpdatedAt:850}},
 {moneySettings:{currentBalance:18000,currentBalanceUpdatedAt:800,baseMonthlyBudget:9000,baseMonthlyBudgetUpdatedAt:700}}
);
assert.equal(balanceThenBudget.moneySettings.currentBalance,21000,'Saving budget after balance must not revert balance');
assert.equal(balanceThenBudget.moneySettings.baseMonthlyBudget,10000,'Saving balance before budget must not revert budget');

const localCurrencyNewer={moneySettings:{displayCurrency:'USD',currencyPreferenceUpdatedAt:900}};
const remoteCurrencyOlder={moneySettings:{displayCurrency:'INR',currencyPreferenceUpdatedAt:500}};
const currencyLocalWins=context.mergeWorkspaceSnapshots(localCurrencyNewer,remoteCurrencyOlder);
assert.equal(currencyLocalWins.moneySettings.displayCurrency,'USD','Newer local currency preference must survive a stale cloud snapshot');
const localCurrencyOlder={moneySettings:{displayCurrency:'EUR',currencyPreferenceUpdatedAt:300}};
const remoteCurrencyNewer={moneySettings:{displayCurrency:'GBP',currencyPreferenceUpdatedAt:800}};
const currencyRemoteWins=context.mergeWorkspaceSnapshots(localCurrencyOlder,remoteCurrencyNewer);
assert.equal(currencyRemoteWins.moneySettings.displayCurrency,'GBP','Newer account currency preference must restore on another device');
assert.equal(currencyRemoteWins.moneySettings.currencyPreferenceUpdatedAt,800,'Currency preference revision timestamp must survive cloud merge');
const localeLocalNewer=context.mergeWorkspaceSnapshots(
 {moneySettings:{displayLocale:'fr-FR',localePreferenceUpdatedAt:900}},
 {moneySettings:{displayLocale:'en-IN',localePreferenceUpdatedAt:500}}
);
assert.equal(localeLocalNewer.moneySettings.displayLocale,'fr-FR','Newer local locale preference must survive a stale cloud snapshot');
const localeRemoteNewer=context.mergeWorkspaceSnapshots(
 {moneySettings:{displayLocale:'de-DE',localePreferenceUpdatedAt:300}},
 {moneySettings:{displayLocale:'ja-JP',localePreferenceUpdatedAt:800}}
);
assert.equal(localeRemoteNewer.moneySettings.displayLocale,'ja-JP','Newer account locale preference must restore on another device');
assert.equal(localeRemoteNewer.moneySettings.localePreferenceUpdatedAt,800,'Locale preference revision timestamp must survive cloud merge');
assert.match(app,/displayCurrency:currency,currencyPreferenceUpdatedAt:Date\.now\(\)/,'Changing display currency must write the preference into the synced workspace snapshot');
assert.match(app,/\['displayCurrency','currencyPreferenceUpdatedAt'\]/,'Currency preferences must use timestamp-aware conflict resolution');
assert.match(app,/\['displayLocale','localePreferenceUpdatedAt'\]/,'Locale preferences must use timestamp-aware conflict resolution');
assert.match(app,/one-global-locale/,'Users must be able to choose a regional date and number format.');
assert.match(app,/Intl\.supportedValuesOf\('currency'\)/,'Currency choices should use the browser-supported ISO currency list when available.');
assert.match(app,/await activateCloudWorkspace\(nextUserId\);[\s\S]*if\(!data\.moneySettings\?\.displayCurrency\)/,'Legacy browser currency must migrate only when the signed-in account has no preference');

const previous=JSON.stringify({tasks:[{id:'removed',title:'Old task'}],notes:[{id:'kept',title:'Keep'}]});
const next=context.trackWorkspaceDeletionTombstones(previous,{tasks:[],notes:[{id:'kept',title:'Keep'}]});
assert.ok(next.deletedRecords.some(x=>x.collection==='tasks'&&x.id==='removed'),'Local deletion must create a cloud tombstone');
const after=context.mergeWorkspaceSnapshots(next,{tasks:[{id:'removed',title:'Stale task',updated:999999}],notes:[],deletedRecords:[]});
assert.equal(after.tasks.some(x=>x.id==='removed'),false,'A deleted record must not resurrect from a stale remote snapshot');
assert.ok(after.notes.some(x=>x.id==='kept'),'Unchanged records must survive merge');
const has=(needle,label)=>assert.ok(app.includes(needle),label);
const appSource=fs.readFileSync('app.js','utf8');
const secureUploadStart=appSource.indexOf('async function syncOriginalDocumentToCloud');
const secureUploadEnd=appSource.indexOf('\nasync function syncCloudDocumentMetadata',secureUploadStart);
const secureUpload=appSource.slice(secureUploadStart,secureUploadEnd);
assert.ok(secureUpload.includes("record.cloudUploadStatus='local_only'") && secureUpload.includes('return false'), 'Original document bytes must remain browser-local and never be uploaded');
assert.ok(appSource.includes("documentRecord.cloudUploadStatus='local_only'"), 'New document records must clearly be marked local-only');
const aiSource=fs.readFileSync('supabase/functions/student-brain-ai/index.ts','utf8');
assert.ok(!/json\(req,[^;\n]*,undefined,req\)/.test(aiSource), 'AI response helper must only receive supported arguments');
has("storage.from('one-user-documents').download","Documents must be downloadable on a second signed-in device");
has("storage.from('one-user-documents').remove","Document deletion must remove the private cloud object");
assert.ok(appSource.includes('Do not retry or enqueue original-file uploads'), 'Background sync must not enqueue local-only originals');
has(".eq('revision',expectedRevision)","Workspace snapshot writes must use optimistic revision checks");
has("const mimeType=normalizedDocumentMime(file),isPdf=mimeType==='application/pdf';","Document OCR must use normalized MIME values");
has("const needsPdf=valid.some(file=>normalizedDocumentMime(file)==='application/pdf');","PDF library loading must recognize extension-only PDFs");
has("doc.mimeType=mimeType;","OCR retry must preserve the normalized MIME type");
has('async function syncCloudDocumentMetadata(record){','Cloud document OCR/JSON metadata must have a retryable sync path');
has("if(record.storagePath){",'Already-uploaded documents must refresh cloud OCR/JSON metadata after extraction');
has('record.cloudMetadataSyncedAt=Date.now()','Cloud metadata sync completion must be recorded');
assert.ok(app.includes('return named?.doc?.id||(ranked.length===1?ranked[0].doc.id:null);'),'Ask One must not silently select an unrelated newest document when several files are saved');
assert.ok(auth.includes("from('profiles').upsert(profile"),'Authentication must upsert the deployed public.profiles table');
const logoutStart=auth.indexOf('async function logout(){'),logoutEnd=auth.indexOf('\n  async function deleteAccount()',logoutStart),logoutSource=auth.slice(logoutStart,logoutEnd);
assert.ok(logoutSource.indexOf('auth.signOut()')<logoutSource.indexOf('purgeUserLocalData?.(user.id)'), 'Logout must not erase local workspace data until sign-out succeeds');
assert.ok(logoutSource.includes('Your local data was kept'), 'Logout failure must preserve user data and explain recovery');
// Document retrieval scope: generic queries must not fall back to unrelated OCR content.
const docEvidenceStart=app.indexOf('function aiBuildDocumentEvidence(');
const docEvidenceEnd=app.indexOf('\nfunction askOneNormalize(query){',docEvidenceStart);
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
const refreshStart=app.indexOf('async function refreshCloudWorkspace(');
const refreshEnd=app.indexOf('function subscribeWorkspaceRealtime(',refreshStart);
assert.ok(refreshStart>=0&&refreshEnd>refreshStart,'Cloud refresh function must exist');
const refreshSource=app.slice(refreshStart,refreshEnd);
const docsFetch=refreshSource.indexOf("from('user_documents')");
const rebaseAfterFetch=refreshSource.indexOf('const merged=mergeWorkspaceSnapshots(data,row.workspace_data||{});',docsFetch);
const replaceLocal=refreshSource.indexOf('data=merged;',rebaseAfterFetch);
assert.ok(docsFetch>=0&&rebaseAfterFetch>docsFetch&&replaceLocal>rebaseAfterFetch,'Cloud refresh must re-read latest local state after awaited document fetch before replacing workspace data');

// Ask One chat retention: keep the latest 48 hours and expire older turns.
const retentionStart=app.indexOf('const ASK_CHAT_RETENTION_MS=48*60*60*1000;');
const retentionEnd=app.indexOf('\nfunction migrateData(',retentionStart);
assert.ok(retentionStart>=0&&retentionEnd>retentionStart,'48-hour chat retention helpers must exist');
const retentionSource=app.slice(retentionStart,retentionEnd);
const retentionHarness={Date};
vm.runInNewContext(retentionSource+';this.pruneAskChatHistory=pruneAskChatHistory;',retentionHarness);
const retentionNow=Date.now();
const retentionResult=retentionHarness.pruneAskChatHistory([
 {id:'recent',role:'user',createdAt:retentionNow-47*60*60*1000},
 {id:'boundary',role:'assistant',createdAt:retentionNow-48*60*60*1000},
 {id:'expired',role:'user',createdAt:retentionNow-49*60*60*1000},
 {id:'legacy-unknown',role:'assistant',content:'Keep unknown timestamp rather than deleting blindly'}
],retentionNow);
assert.deepEqual(Array.from(retentionResult.messages).map(message=>message.id),['recent','boundary','legacy-unknown'],'Only chat messages older than 48 hours should be removed');
assert.deepEqual(Array.from(retentionResult.removed).map(message=>message.id),['expired'],'Expired chat turns should be identified for deletion');
assert.match(app,/pruneChatHistory\(\);\s*let previousRaw=null;/,'Every workspace persist must prune expired chat and create deletion tombstones');
assert.ok(app.includes('setInterval(()=>{if(pruneChatHistory())persist()},60*1000);'),'Open app must enforce chat retention even without another user action');
assert.ok(app.includes('Chat history is kept for 48 hours; messages older than 48 hours are automatically deleted.'),'Ask One must disclose the 48-hour chat retention policy');

console.log('Cloud sync regression passed: concurrent merge, deletion tombstones, browser-local originals, legacy cloud document download/delete, metadata retry hooks, MIME handling and profile schema.');

// Phase 3 upload format guardrails.
for (const mime of ['image/heic','image/heif']) assert.ok(app.includes("'"+mime+"'"), 'Client upload pipeline must recognize '+mime);
assert.ok(app.includes('documentFileForOcr(file)'), 'HEIC/HEIF OCR must use a browser conversion path while retaining the original upload');

// Phase 4: local pending snapshot is retained for offline recovery.
assert.ok(app.includes("'-pending-cloud'"), 'Offline workspace changes must retain a local pending-cloud snapshot');
const activationStart=app.indexOf('async function activateCloudWorkspace(');
const activationEnd=app.indexOf('function initCloud()',activationStart);
assert.ok(activationStart>=0&&activationEnd>activationStart,'Cloud activation function must exist');
const activationSource=app.slice(activationStart,activationEnd);
const pendingRecovery=activationSource.indexOf("localStorage.getItem(workspaceStorageKey()+'-pending-cloud')");
const cloudRefresh=activationSource.indexOf('await refreshCloudWorkspace(userId)');
assert.ok(pendingRecovery>=0&&cloudRefresh>pendingRecovery,'Sign-in must restore matching pending local snapshot before refreshing from cloud');
assert.ok(activationSource.includes('pending?.ownerId===userId'),'Pending snapshot recovery must be scoped to the signed-in account');
assert.ok(app.includes('async function restoreWorkspaceFromIndexedDB()'), 'Missing/corrupt localStorage must recover from the IndexedDB workspace safety copy');
assert.ok(app.includes("workspaceStorageKey()+'-local-saved-at'"), 'Successful browser-local writes must record a timestamp for stale-copy detection');
assert.ok(app.includes("Number(indexedCopy.savedAt||0)>localSavedAt"), 'A newer encrypted IndexedDB snapshot must recover over a stale localStorage copy after quota failures');
assert.ok(app.includes("Saved to encrypted local workspace storage; browser storage is full."), 'A successful IndexedDB save must not be reported as a failed save when localStorage is full');
assert.ok(app.includes("if(!saved&&!recoveredFromIndexedDB)recoveredFromIndexedDB=await restoreWorkspaceFromIndexedDB()"), 'Account startup must attempt IndexedDB recovery when no usable local copy exists');
assert.ok(app.includes('data=await restoreWorkspaceFromIndexedDB()||starter()'), 'Corrupt local workspace data must attempt IndexedDB recovery before starting empty');

assert.ok(app.includes("window.addEventListener('online'"), 'Workspace sync must retry when connectivity returns');
assert.ok(app.includes('return queueCloudSave()'), 'Reconnect handler must queue a fresh merged workspace snapshot');
