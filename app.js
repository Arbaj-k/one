/* Defensive DOM sink guard: keep the existing template UI while removing executable markup and unsafe URL schemes. */
(function installOneDomGuard(){
 'use strict';
 const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 if(!descriptor?.get||!descriptor?.set||Element.prototype.__oneDomGuard)return;
 const nativeSet=descriptor.set,nativeGet=descriptor.get,nativeInsert=Element.prototype.insertAdjacentHTML;
 const safeUrl=(value,kind)=>{
  const raw=String(value||'').trim();
  if(!raw||/^(?:javascript|vbscript|data):/i.test(raw))return false;
  try{const url=new URL(raw,location.href);if(!['http:','https:'].includes(url.protocol))return false;
   if(kind==='form'&&url.origin!==location.origin)return false;
   return true;
  }catch(_){return false}
 };
 function clean(root){
  root.querySelectorAll('script,iframe,object,embed,base,meta,link,foreignObject').forEach(node=>node.remove());
  root.querySelectorAll('*').forEach(node=>{
   for(const attr of [...node.attributes]){
    const name=attr.name.toLowerCase(),value=attr.value;
    if(name.startsWith('on')||name==='srcdoc'||name==='srcset'||name==='xlink:href'){node.removeAttribute(attr.name);continue}
    if(name==='href'&&!safeUrl(value,'link')){node.removeAttribute(attr.name);continue}
    if(name==='action'||name==='formaction'){if(!safeUrl(value,'form'))node.removeAttribute(attr.name);continue}
    if(['src','poster'].includes(name)){
     if(!safeUrl(value,'resource')&&!/^(?:data:image\/(?:png|jpeg|gif|webp|svg\+xml);|blob:)/i.test(value)){node.removeAttribute(attr.name);continue}
    }
    if(name==='style'&&/(?:url\s*\(|expression\s*\(|@import|behavior\s*:|-moz-binding)/i.test(value))node.removeAttribute(attr.name);
   }
   if(node.tagName==='A'&&node.target==='_blank'){node.rel='noopener noreferrer'}
  });
 }
 Object.defineProperty(Element.prototype,'innerHTML',{...descriptor,set(value){
  const template=document.createElement('template');
  nativeSet.call(template,String(value??''));
  clean(template.content);
  this.replaceChildren(template.content.cloneNode(true));
 }});
 Element.prototype.insertAdjacentHTML=function(position,value){
  const template=document.createElement('template');
  nativeSet.call(template,String(value??''));clean(template.content);
  return nativeInsert.call(this,position,nativeGet.call(template));
 };
 Object.defineProperty(Element.prototype,'__oneDomGuard',{value:true});
 window.OneSafeUrl=value=>{try{const url=new URL(String(value||''),location.href);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''}catch(_){return ''}};
})();
let oneLifeToolsLoad=null,oneLifeToolsCssLoad=null,oneLifeToolsContext=null;
function ensureOneLifeToolsCss(){
 if(document.querySelector('link[data-one-life-tools-css]'))return Promise.resolve(true);
 if(!oneLifeToolsCssLoad)oneLifeToolsCssLoad=new Promise(resolve=>{const link=document.createElement('link');link.rel='stylesheet';link.href='one-life-tools.css?v=20261225-lazy1';link.dataset.oneLifeToolsCss='true';link.onload=()=>resolve(true);link.onerror=()=>{oneLifeToolsCssLoad=null;link.remove();resolve(false)};document.head.appendChild(link)});
 return oneLifeToolsCssLoad;
}
function ensureOneLifeTools(context){
 if(context)oneLifeToolsContext=context;
 if(window.OneLifeTools){window.OneLifeTools.enhance?.(oneLifeToolsContext||context);return Promise.resolve(true)}
 if(!oneLifeToolsLoad)oneLifeToolsLoad=ensureOneLifeToolsCss().then(()=>new Promise(resolve=>{const script=document.createElement('script');script.src='one-life-tools.js?v=20270102-global-currency1';script.onload=()=>resolve(true);script.onerror=()=>resolve(false);document.head.appendChild(script)})).then(ok=>{if(!ok){oneLifeToolsLoad=null;return false}window.OneLifeTools?.enhance?.(oneLifeToolsContext);return true});
 return oneLifeToolsLoad;
}
let oneUpgradesLoad=null,oneUpgradesContext=null,askCommandUiLoad=null;
function ensureOneUpgrades(context){
 if(context)oneUpgradesContext=context;
 if(window.OneUpgrades){window.OneUpgrades.enhance?.(oneUpgradesContext);return Promise.resolve(true)}
 if(!oneUpgradesLoad)oneUpgradesLoad=ensureOneStylesheet('workspace-upgrades.css?v=20261204-workspace1','workspace-upgrades').then(ok=>ok?new Promise(resolve=>{const script=document.createElement('script');script.src='workspace-upgrades.js?v=20261204-workspace1';script.onload=()=>resolve(true);script.onerror=()=>resolve(false);document.head.appendChild(script)}):false).then(ok=>{if(!ok){oneUpgradesLoad=null;return false}window.OneUpgrades?.enhance?.(oneUpgradesContext);return true});
 return oneUpgradesLoad;
}
function loadAskScript(src,flag){
 if(window[flag])return Promise.resolve(true);
 return new Promise(resolve=>{const script=document.createElement('script');script.src=src;script.onload=()=>{window[flag]=true;resolve(true)};script.onerror=()=>resolve(false);document.head.appendChild(script)});
}
const oneRouteModuleLoads=new Map();
const oneRouteModuleAssets={
 integrations:[['integrations.js?v=20261229-whatsapp-connect1','__oneIntegrationsLoaded'],['google-integrations.js','__oneGoogleIntegrationsLoaded']],
 collaboration:[['collaboration.js?v=20270102-quick-lists1','__oneCollaborationLoaded'],['shared-quick-lists.js?v=20270103-live-lists78','__oneSharedQuickListsLoaded']],
 profile:[['profile.js','__oneProfileLoaded']],
 analytics:[['analytics.js','__oneAnalyticsLoaded']],
 expenses:[['loan-sharing.js?v=20270102-english-loans2','__oneLoanSharingLoaded']],
 spending:[['loan-sharing.js?v=20270102-english-loans2','__oneLoanSharingLoaded']],
 income:[['loan-sharing.js?v=20270102-english-loans2','__oneLoanSharingLoaded']],
 udhaar:[['loan-sharing.js?v=20270102-english-loans2','__oneLoanSharingLoaded']],
 loans:[['loan-sharing.js?v=20270102-english-loans2','__oneLoanSharingLoaded']],
 habits:[['habits.js?v=20270102-habit-copy1','__oneHabitsLoaded']],
 weekly:[['habits.js?v=20270102-habit-copy1','__oneHabitsLoaded']],
 engagement:[['engagement.js?v=20261229-focus-overdue1','__oneEngagementLoaded']]
};
function ensureOneStylesheet(href,marker){
 let link=document.querySelector('link[data-one-style="'+marker+'"]');
 if(link)return Promise.resolve(true);
 return new Promise(resolve=>{link=document.createElement('link');link.rel='stylesheet';link.href=href;link.dataset.oneStyle=marker;link.onload=()=>resolve(true);link.onerror=()=>{link.remove();resolve(false)};document.head.appendChild(link)});
}
function ensureOneRouteModules(route){
 const styleLoad=route==='integrations'?ensureOneStylesheet('integrations.css?v=20261229-whatsapp-connect1','integrations'):route==='collaboration'?ensureOneStylesheet('collaboration.css?v=20270102-quick-lists3','collaboration'):route==='profile'?ensureOneStylesheet('profile.css','profile'):route==='engagement'?ensureOneStylesheet('engagement.css?v=20261229-focus-overdue1','engagement'):route==='search'?ensureOneStylesheet('universal-search.css?v=20270102-search-route-lazy1','universal-search'):Promise.resolve(true);
 const assets=oneRouteModuleAssets[route]||[];
 if(!assets.length&&route!=='search')return Promise.resolve(true);
 if(!oneRouteModuleLoads.has(route)){
  const load=styleLoad.then(ok=>ok?assets.reduce((chain,[src,flag])=>chain.then(loaded=>loaded?loadAskScript(src,flag):false),Promise.resolve(true)):false);
  oneRouteModuleLoads.set(route,load.then(ok=>{if(!ok)oneRouteModuleLoads.delete(route);return ok}));
 }
 return oneRouteModuleLoads.get(route);
}
let oneCommandEngineLoad=null;
function ensureOneCommandEngine(){
 if(window.OneCommands&&window.OneCommands.create)return Promise.resolve(true);
 if(!oneCommandEngineLoad)oneCommandEngineLoad=loadAskScript('commands.js?v=20261228-flexible-budget3','__oneCommandsEngineLoaded').then(ok=>ok?loadAskScript('one-commands.js?v=20270101-workspace-navigation3','__oneCommandsAdapterLoaded'):false).then(ok=>{if(!ok)oneCommandEngineLoad=null;return ok});
 return oneCommandEngineLoad;
}
function ensureAskCommandUi(){
 // The command picker is a core Ask One UI element; never hide it when the
 // optional command adapter fails to load. Load the engine and UI independently.
 if(!askCommandUiLoad)askCommandUiLoad=Promise.all([
  ensureOneCommandEngine(),
  loadAskScript('ask-one-command-ui.js?v=20261227-command-picker1','__oneAskCommandUiLoaded'),
  loadAskScript('ask-one-reply-actions.js?v=20261227-reply-actions1','__oneAskReplyActionsLoaded')
 ]).then(results=>{const ok=results.slice(1).every(Boolean);if(!ok)askCommandUiLoad=null;return ok});
 return askCommandUiLoad;
}
const KEY='student-brain-data-v1';
let activeWorkspaceUserId=null;
let activeWorkspaceKey=KEY+'-guest';
const LEGACY_OWNER_KEY=KEY+'-legacy-claimed-by';
function workspaceStorageKey(){return activeWorkspaceKey;}
function workspaceIndexedDBKey(){return 'workspace:'+activeWorkspaceKey;}
const DATA_SCHEMA_VERSION=4;
const starter=()=>({schemaVersion:DATA_SCHEMA_VERSION,notes:[],tasks:[],projects:[],routines:[],people:[],expenses:[],splitBills:[],moneyBudgets:[],moneySettings:{currentBalance:null},upcomingBills:[],messages:[],studySessions:[],documents:[],memories:[],notifications:[],reminderPrefs:{enabled:true,quietHoursEnabled:false,quietStart:'22:00',quietEnd:'08:00',maxTaskAlertsPerDay:10},deletedRecords:[],deletedCloudDocuments:[],habits:[],wellnessLogs:[],focusSessions:[],categoryBudgets:[],aiPrivacy:{notes:true,tasks:true,projects:true,documents:true,money:false,memories:true,people:false}});
const ASK_CHAT_RETENTION_MS=48*60*60*1000;
function askChatMessageTime(message){
 const raw=message?.createdAt??message?.created_at??message?.timestamp??message?.created;
 if(raw===undefined||raw===null||raw==='')return null;
 if(typeof raw==='number'||/^\\d+(?:\\.\\d+)?$/.test(String(raw).trim())){
  const numeric=Number(raw);if(!Number.isFinite(numeric)||numeric<=0)return null;
  return numeric<1e12?numeric*1000:numeric;
 }
 const parsed=Date.parse(String(raw));return Number.isFinite(parsed)?parsed:null;
}
function pruneAskChatHistory(messages,now=Date.now()){
 const cutoff=now-ASK_CHAT_RETENTION_MS;
 const kept=[],removed=[];
 for(const message of Array.isArray(messages)?messages:[]){
  const timestamp=askChatMessageTime(message);
  if(timestamp!==null&&timestamp<cutoff)removed.push(message);else kept.push(message);
 }
 return {messages:kept,removed};
}
function pruneChatHistory(now=Date.now()){
 const result=pruneAskChatHistory(data.messages,now);
 if(!result.removed.length)return 0;
 data.messages=result.messages;
 return result.removed.length;
}
function migrateData(raw){
 const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const next={...starter(),...source};
 for(const key of ['notes','tasks','projects','routines','people','expenses','splitBills','moneyBudgets','messages','studySessions','documents','memories','notifications','deletedRecords','deletedCloudDocuments','habits','wellnessLogs','focusSessions','categoryBudgets'])if(!Array.isArray(next[key]))next[key]=[];
 next.moneySettings={currentBalance:source.moneySettings&&Number.isFinite(Number(source.moneySettings.currentBalance))?Number(source.moneySettings.currentBalance):null,...(source.moneySettings&&typeof source.moneySettings==='object'?source.moneySettings:{})};
 next.upcomingBills=Array.isArray(source.upcomingBills)?source.upcomingBills:[];
 next.reminderPrefs={enabled:true,quietHoursEnabled:false,quietStart:'22:00',quietEnd:'08:00',maxTaskAlertsPerDay:10,...(source.reminderPrefs&&typeof source.reminderPrefs==='object'?source.reminderPrefs:{})};
 next.aiPrivacy={notes:true,tasks:true,projects:true,documents:true,money:false,memories:true,people:false,...(source.aiPrivacy&&typeof source.aiPrivacy==='object'?source.aiPrivacy:{})};
 next.schemaVersion=DATA_SCHEMA_VERSION;
 return next;
}
try{if(!localStorage.getItem(LEGACY_OWNER_KEY)&&!localStorage.getItem(KEY+'-guest')&&localStorage.getItem(KEY))localStorage.setItem(KEY+'-guest',localStorage.getItem(KEY))}catch(error){console.warn("Operation failed; diagnostic details redacted.")}
const ONE_FEATURE_DEEP_LINKS={tasks:'tasks',expenses:'expenses',documents:'vault',notes:'notes',assistant:'ask',projects:'projects'};
const ONE_PAGE_PATHS={ask:'ask',search:'search',weekly:'weekly',habits:'habits',knowledge:'knowledge',vault:'vault',uploads:'uploads',notes:'notes',planner:'planner',tasks:'tasks',study:'study',backup:'backup',projects:'projects',expenses:'expenses',spending:'spending',income:'income',udhaar:'udhaar',splitBills:'split-bills',budget:'budget',reports:'reports',loans:'loans',settings:'settings',integrations:'integrations',collaboration:'collaboration',profile:'profile',memory:'memory',analytics:'analytics'};
const ONE_PATH_PAGES=Object.fromEntries(Object.entries(ONE_PAGE_PATHS).map(([key,path])=>[path,key]));
const ONE_OPEN_PARAM=new URLSearchParams(location.search).get('open');
const ONE_URL_PATH=location.pathname.replace(/^\/+|\/+$/g,'').toLowerCase();
const ONE_ROUTE_PARAM=String(new URLSearchParams(location.search).get('route')||'').replace(/^\/+|\/+$/g,'').toLowerCase();
const ONE_URL_PAGE=new URLSearchParams(location.search).get('page')||ONE_PATH_PAGES[ONE_URL_PATH]||ONE_PATH_PAGES[ONE_ROUTE_PARAM]||null;
const ONE_VALID_PAGES=['overview',...Object.keys(ONE_PAGE_PATHS)];
let ONE_REQUESTED_FEATURE=ONE_FEATURE_DEEP_LINKS[ONE_OPEN_PARAM]?ONE_OPEN_PARAM:null;
// Preserve the destination across Google's full-page OAuth redirect.
try{if(ONE_REQUESTED_FEATURE)sessionStorage.setItem('one:pending-feature',ONE_REQUESTED_FEATURE);else{const pending=sessionStorage.getItem('one:pending-feature');if(ONE_FEATURE_DEEP_LINKS[pending])ONE_REQUESTED_FEATURE=pending;sessionStorage.removeItem('one:pending-feature');}}catch(error){console.warn('Feature destination could not be restored from this browser session.');}
let ONE_REQUESTED_PAGE=ONE_VALID_PAGES.includes(ONE_URL_PAGE)?ONE_URL_PAGE:null;
try{if(ONE_REQUESTED_PAGE)sessionStorage.setItem('one:pending-page',ONE_REQUESTED_PAGE);else{const pendingPage=sessionStorage.getItem('one:pending-page');if(ONE_VALID_PAGES.includes(pendingPage))ONE_REQUESTED_PAGE=pendingPage;sessionStorage.removeItem('one:pending-page');}}catch(error){console.warn('Workspace page could not be restored from this browser session.');}
let data=loadData(),page=ONE_FEATURE_DEEP_LINKS[ONE_REQUESTED_FEATURE]||ONE_REQUESTED_PAGE||'overview',chatBusy=false,pendingAction=null,pendingReminderClarification=null,activeAskTurnId=null;
window.OneI18nInitialLanguage=String(data.moneySettings?.uiLanguage||'').trim()||null;if(window.OneI18nInitialLanguage)window.OneI18n?.setLanguage(window.OneI18nInitialLanguage);
if(ONE_FEATURE_DEEP_LINKS[ONE_OPEN_PARAM]){const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete('open');history.replaceState(history.state||{},'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);}
let lastAskSubmission={query:'',at:0};
let cloudClient=null,cloudUser=null,cloudReady=false;
const CLOUD_URL='https://tcthrfpkydcmenxwajfg.supabase.co';
const CLOUD_KEY='sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT';

const AI_FILES_DB='student-brain-files-v1';
let studentBrainAIClient=null,studentBrainAITokenPromise=null;
function getStudentBrainAIClient(){
 if(studentBrainAIClient)return studentBrainAIClient;
 if(!window.supabase?.createClient)throw new Error('Supabase client did not load. Refresh and try again.');
 studentBrainAIClient=window.getOneSupabaseClient();
 return studentBrainAIClient;
}
async function getStudentBrainAIToken(){
 const client=getStudentBrainAIClient(),current=await client.auth.getSession();
 if(current.error)throw current.error;
 if(current.data.session?.access_token)return current.data.session.access_token;
 if(studentBrainAITokenPromise)return studentBrainAITokenPromise;
 studentBrainAITokenPromise=(async()=>{
  throw new Error('Please sign in to use One.');
 })();
 try{return await studentBrainAITokenPromise}finally{studentBrainAITokenPromise=null}
}
async function purgeUserLocalData(userId){
 if(!userId)return false;
 const key=KEY+'-user-'+userId;
 let snapshot={};try{snapshot=JSON.parse(localStorage.getItem(key)||'{}')}catch(_){}
 const fileIds=(snapshot.documents||[]).map(d=>d?.id).filter(Boolean);
 try{
  const db=await openAIFileDB();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(['files','workspace'],'readwrite');
   const files=tx.objectStore('files');for(const id of fileIds)files.delete(id);
   tx.objectStore('workspace').delete('workspace:'+key);
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });db.close();
 }catch(error){console.warn("Operation failed; diagnostic details redacted.");throw error}
 for(const suffix of ['', '-last-good','-pending-cloud','-local-saved-at','-idb-migrated-at','-sync-meta','-sync-meta-'+userId]){try{localStorage.removeItem(key+suffix)}catch(_){}}
 return true;
}
function openAIFileDB(){
 return new Promise((resolve,reject)=>{
  if(!('indexedDB' in window)){reject(new Error('This browser does not support local file storage.'));return}
  const req=indexedDB.open(AI_FILES_DB,2);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('files'))db.createObjectStore('files',{keyPath:'id'});if(!db.objectStoreNames.contains('workspace'))db.createObjectStore('workspace',{keyPath:'key'})};
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error('Could not open local file storage.'));
 });
}
async function getLocalDocumentEncryptionKey(){
 if(!globalThis.crypto?.subtle)throw new Error('Secure local encryption is unavailable in this browser.');
 const db=await openAIFileDB();
 try{
  const existing=await new Promise((resolve,reject)=>{
   const tx=db.transaction('workspace','readonly'),req=tx.objectStore('workspace').get('local-document-encryption-key-v1');
   req.onsuccess=()=>resolve(req.result?.value||null);req.onerror=()=>reject(req.error);
  });
  if(existing)return existing;
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('workspace','readwrite');
   tx.objectStore('workspace').put({key:'local-document-encryption-key-v1',value:key,updated:Date.now()});
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  return key;
 }finally{db.close()}
}
async function saveOriginalDocument(id,file){
 const key=await getLocalDocumentEncryptionKey();
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await file.arrayBuffer());
 const encryptedBlob=new Blob([encrypted],{type:'application/octet-stream'});
 const db=await openAIFileDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('files','readwrite');
  tx.objectStore('files').put({id,name:file.name,type:file.type||'',size:file.size,blob:encryptedBlob,iv:Array.from(iv),encrypted:true,updated:Date.now()});
  tx.oncomplete=()=>{db.close();resolve(true)};
  tx.onerror=()=>{const err=tx.error||new Error('Could not save encrypted original file.');db.close();reject(err)};
  tx.onabort=()=>{const err=tx.error||new Error('Encrypted local file save was cancelled.');db.close();reject(err)};
 });
}
async function getOriginalDocument(id){
 const db=await openAIFileDB();
 let record;
 try{
  record=await new Promise((resolve,reject)=>{
   const tx=db.transaction('files','readonly'),req=tx.objectStore('files').get(id);
   req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error||new Error('Could not read original file.'));
  });
 }finally{db.close()}
 if(!record?.blob)return record||null;
 if(record.encrypted){
  const key=await getLocalDocumentEncryptionKey();
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv||[])},key,await record.blob.arrayBuffer());
  return {...record,blob:new Blob([plain],{type:record.type||''})};
 }
  const legacyBlob=record.blob;
 await saveOriginalDocument(id,new File([legacyBlob],record.name||'document',{type:record.type||''}));
 return {...record,encrypted:true,blob:legacyBlob};
}
async function removeOriginalDocument(id){
 try{const db=await openAIFileDB();await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}catch(err){console.warn("Operation failed; diagnostic details redacted.")}
}

function normalizedDocumentMime(file){
 const name=String(file?.name||'').toLowerCase(),type=String(file?.type||'').toLowerCase();
 if(type==='application/pdf'||name.endsWith('.pdf'))return 'application/pdf';
 if(type==='image/png'||name.endsWith('.png'))return 'image/png';
 if(type==='image/webp'||name.endsWith('.webp'))return 'image/webp';
 if(type==='image/heic'||name.endsWith('.heic'))return 'image/heic';
 if(type==='image/heif'||name.endsWith('.heif'))return 'image/heif';
 if(type==='image/jpeg'||type==='image/jpg'||/\.(?:jpe?g)$/.test(name))return 'image/jpeg';
 return type;
}
async function documentFileForOcr(file){
 const mimeType=normalizedDocumentMime(file);
 if(!['image/heic','image/heif'].includes(mimeType))return file;
 if(typeof createImageBitmap!=='function')throw new Error('This browser cannot decode HEIC/HEIF for OCR. The original file can still be saved.');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch(_){throw new Error('HEIC/HEIF decoding is not supported by this browser. The original file can still be saved.')}
 try{
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const context=canvas.getContext('2d');if(!context)throw new Error('Image conversion is unavailable.');
  context.drawImage(bitmap,0,0);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not convert HEIC image for OCR.')),'image/jpeg',0.92));
  return new File([blob],String(file.name||'image').replace(/\.heic$|\.heif$/i,'.jpg'),{type:'image/jpeg',lastModified:file.lastModified||Date.now()});
 }finally{bitmap.close?.()}
}
async function syncOriginalDocumentToCloud(record,file){
 // Original PDF/image bytes are browser-local only and are never uploaded.
 if(record){record.cloudUploadStatus='local_only';record.cloudUploadError='Original file stays in this browser only.';}
 return false;
}

async function syncCloudDocumentMetadata(record){
 if(!record?.storagePath||!cloudReady||!cloudUser?.id||!cloudClient||!navigator.onLine){if(record)record.cloudMetadataSyncStatus='pending';return false}
 const ownerId=cloudUser.id;
 try{
  const {data:updated,error}=await cloudClient.from('user_documents').update({
   extracted_text:String(record.extractedText||'').slice(0,180000),
   metadata:{workspace_doc_id:record.id,display_name:String(record.name||record.originalName||'Document').slice(0,255),original_name:String(record.originalName||record.name||'Document').slice(0,255),type:record.type||'file',mime_type:record.mimeType||'',file_size:Number(record.size)||0,ocr_status:record.ocrStatus||'pending',ocr_quality:Number(record.ocrQuality)||0,ocr_completed_at:record.ocrCompletedAt||null,json_status:record.jsonStatus||'pending',json_converted_at:record.jsonConvertedAt||null,structured_data_available:!!record.extractedJson,extracted_json:record.extractedJson||null,extracted_text_chars:String(record.extractedText||'').length,extraction_completed_at:record.extractionCompletedAt||record.ocrCompletedAt||record.jsonConvertedAt||null,summary:String(record.summary||'').slice(0,4000)},
   updated_at:new Date().toISOString()
  }).eq('user_id',ownerId).eq('storage_path',record.storagePath).select('id').maybeSingle();
  if(error)throw error;
  if(ownerId!==cloudUser?.id)return false;
  if(!updated){record.cloudMetadataSyncStatus='pending';return false}
  record.cloudMetadataSyncedAt=Date.now();record.cloudMetadataSyncStatus='synced';record.cloudMetadataSyncError='';
  return true;
 }catch(error){
  if(ownerId===cloudUser?.id){record.cloudMetadataSyncStatus='pending';record.cloudMetadataSyncError=String(error.message||'Cloud metadata sync failed').slice(0,240)}
  console.warn('Document metadata sync failed; details redacted.');return false;
 }
}
async function syncPendingDocumentFiles(){
 // Do not retry or enqueue original-file uploads. Only local IndexedDB copies are retained.
 for(const record of (data.documents||[])){
  if(record?.id&&!record.storagePath){
   record.cloudUploadStatus='local_only';
   record.cloudUploadError='Original file stays in this browser only.';
  }
 }
}

async function syncPendingDocumentDeletes(){
 if(!cloudReady||!cloudUser?.id||!cloudClient||!navigator.onLine)return;
 for(const item of (Array.isArray(data.deletedCloudDocuments)?data.deletedCloudDocuments:[])){
  if(!item?.storagePath||item.ownerId!==cloudUser.id)continue;
  const {error:storageError}=await cloudClient.storage.from('one-user-documents').remove([item.storagePath]);if(storageError)throw storageError;
  const {error:metadataError}=await cloudClient.from('user_documents').delete().eq('user_id',cloudUser.id).eq('storage_path',item.storagePath);if(metadataError)throw metadataError;
  data.deletedCloudDocuments=data.deletedCloudDocuments.filter(entry=>entry.storagePath!==item.storagePath);persist();
 }
}

async function fileToBase64(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>{const value=String(reader.result||''),comma=value.indexOf(',');resolve(comma>=0?value.slice(comma+1):'')};reader.onerror=()=>reject(reader.error||new Error('Could not read original file.'));reader.readAsDataURL(blob);
 });
}

let workspaceWriteQueue=Promise.resolve();
function saveWorkspaceSnapshot(snapshot){
 const safeCopy=JSON.parse(JSON.stringify(migrateData(snapshot)));
 const snapshotKey=workspaceIndexedDBKey();
 workspaceWriteQueue=workspaceWriteQueue.catch(()=>{}).then(async()=>{
  const db=await openAIFileDB();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('workspace','readwrite');
   tx.objectStore('workspace').put({key:snapshotKey,data:safeCopy,savedAt:Date.now(),schemaVersion:DATA_SCHEMA_VERSION});
   tx.oncomplete=()=>{db.close();resolve(true)};
   tx.onerror=()=>{const err=tx.error||new Error('IndexedDB write failed');db.close();reject(err)};
   tx.onabort=()=>{const err=tx.error||new Error('IndexedDB write was aborted');db.close();reject(err)};
  });
 });
 return workspaceWriteQueue;
}
let workspaceSnapshotTimer=null,workspaceSnapshotPending=null,workspaceSnapshotWaiters=[];
function scheduleWorkspaceSnapshot(snapshot){
 workspaceSnapshotPending=snapshot;
 const promise=new Promise((resolve,reject)=>workspaceSnapshotWaiters.push({resolve,reject}));
 if(workspaceSnapshotTimer)clearTimeout(workspaceSnapshotTimer);
 workspaceSnapshotTimer=setTimeout(()=>{
  workspaceSnapshotTimer=null;
  const latest=workspaceSnapshotPending,waiters=workspaceSnapshotWaiters;
  workspaceSnapshotPending=null;workspaceSnapshotWaiters=[];
  saveWorkspaceSnapshot(latest).then(value=>waiters.forEach(waiter=>waiter.resolve(value)),error=>waiters.forEach(waiter=>waiter.reject(error)));
 },180);
 return promise;
}
async function readWorkspaceSnapshot(){
 const db=await openAIFileDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('workspace','readonly'),req=tx.objectStore('workspace').get(workspaceIndexedDBKey());
  req.onsuccess=()=>{db.close();resolve(req.result||null)};
  req.onerror=()=>{const err=req.error||new Error('IndexedDB read failed');db.close();reject(err)};
 });
}
async function restoreWorkspaceFromIndexedDB(){
 try{
  const saved=await readWorkspaceSnapshot();
  if(!saved?.data||typeof saved.data!=='object')return null;
  const restored=migrateData(saved.data),serialized=JSON.stringify(restored);
  // Recover only when the active localStorage copy is missing or unreadable.
  // The IndexedDB snapshot is a safety copy, not a replacement for a newer readable copy.
  try{
   localStorage.setItem(workspaceStorageKey(),serialized);
   localStorage.setItem(workspaceStorageKey()+'-last-good',serialized);
   localStorage.setItem(workspaceStorageKey()+'-local-saved-at',String(saved.savedAt||Date.now()));
  }catch(storageError){
   window.studentBrainStorageHealth={state:'recovered',message:'Workspace recovered from encrypted local storage; browser storage is full.'};
   return restored;
  }
  window.studentBrainStorageHealth={state:'recovered',message:'Workspace recovered from its local safety copy'};
  return restored;
 }catch(err){
  console.warn("Operation failed; diagnostic details redacted.");
  return null;
 }
}
async function migrateWorkspaceToIndexedDB(){
 try{
  const saved=await readWorkspaceSnapshot();
  const current=JSON.parse(localStorage.getItem(workspaceStorageKey())||'{}');
  const currentData=migrateData(current);
  // Only seed/migrate if the IndexedDB copy is absent or older. Never overwrite
  // a newer durable copy with stale localStorage content.
  if(!saved||Number(saved.savedAt||0)<Number(localStorage.getItem(workspaceStorageKey()+'-idb-migrated-at')||0)){
   await saveWorkspaceSnapshot(currentData);
  }
  localStorage.setItem(workspaceStorageKey()+'-idb-migrated-at',String(Date.now()));
  window.studentBrainStorageHealth={state:'ready',message:'IndexedDB safety copy active'};
 }catch(err){
  console.warn("Operation failed; diagnostic details redacted.");
  window.studentBrainStorageHealth={state:'warning',message:err.message||'IndexedDB unavailable'};
 }
}
async function requestWorkspaceStoragePersistence(){
 try{
  if(navigator.storage?.persist)window.studentBrainStoragePersistent=await navigator.storage.persist();
  if(navigator.storage?.estimate)window.studentBrainStorageEstimate=await navigator.storage.estimate();
 }catch(err){console.warn("Operation failed; diagnostic details redacted.")}
}
function loadData(){
 try{return migrateData(JSON.parse(localStorage.getItem(workspaceStorageKey())||'{}'))}
 catch(primaryError){
  try{const lastGood=localStorage.getItem(workspaceStorageKey()+'-last-good');if(lastGood){console.warn("Operation failed; diagnostic details redacted.");return migrateData(JSON.parse(lastGood))}}
  catch(recoveryError){console.warn("Operation failed; diagnostic details redacted.")}
  console.warn("Operation failed; diagnostic details redacted.");return starter();
 }
}
let syncQueue=Promise.resolve();
let cloudRetryTimer=null,cloudRetryDelay=1500,lastSyncedAt=null,cloudMode='offline',cloudLastError='';
function syncMetaKey(ownerId=cloudUser?.id){return workspaceStorageKey()+'-sync-meta'+(ownerId?'-'+ownerId:'')}
function saveSyncMeta(){try{localStorage.setItem(syncMetaKey(),JSON.stringify({lastSyncedAt,pending:!!(cloudReady&&cloudUser&&cloudMode!=='synced'),updatedAt:Date.now()}))}catch(error){console.warn("Operation failed; diagnostic details redacted.")}}
function restoreSyncMeta(ownerId=cloudUser?.id){try{const meta=JSON.parse(localStorage.getItem(syncMetaKey(ownerId))||'{}');lastSyncedAt=meta.lastSyncedAt||null}catch{lastSyncedAt=null}}
function cloudStatus(message){
 const offlineBanner=document.querySelector('#offline-status-banner');
 if(offlineBanner)offlineBanner.hidden=navigator.onLine;
 const el=document.querySelector('#cloud-status');
 if(el){
  const label=cloudMode==='synced'?'Synced':cloudMode==='offline'?(cloudReady&&cloudUser?'Pending sync':'Saved locally'):cloudMode==='error'?'Sync issue':cloudMode==='syncing'?'Syncing…':cloudMode==='loading'?'Restoring…':'Saved locally';
  const time=lastSyncedAt?' · '+new Date(lastSyncedAt).toLocaleString():'';
  const waiting=cloudReady&&cloudUser&&cloudMode!=='synced'&&cloudMode!=='offline'?' · Changes waiting to sync':'';
  el.textContent=label+time+waiting;
  el.title=cloudMode==='offline'?(cloudReady&&cloudUser?'Your entries are saved on this device and waiting to sync when you are back online.':'Your entries are saved locally on this device. Sign in to sync across devices.'):(cloudLastError||message||'Signed-in workspaces sync securely across devices. Guest data stays on this device.');
  el.dataset.state=cloudMode;
 }
}
function setCloudMode(mode,error=''){cloudMode=mode;cloudLastError=error;cloudStatus();saveSyncMeta()}
function writeLocalWorkspace(snapshot){
 const serialized=JSON.stringify(migrateData(snapshot));
 try{
  localStorage.setItem(workspaceStorageKey(),serialized);
  localStorage.setItem(workspaceStorageKey()+'-last-good',serialized);
  localStorage.setItem(workspaceStorageKey()+'-local-saved-at',String(Date.now()));
 }catch(storageError){
  window.studentBrainStorageHealth={state:'warning',message:'Browser storage is full; using the encrypted IndexedDB workspace copy.'};
 }
 return saveWorkspaceSnapshot(JSON.parse(serialized));
}
function workspaceTimestamp(value){
 const numeric=Number(value);
 if(Number.isFinite(numeric)&&numeric>0)return numeric;
 const parsed=Date.parse(value||'');
 return Number.isFinite(parsed)?parsed:0;
}
function mergeWorkspaceSnapshots(localSnapshot,remoteSnapshot){
  const local=migrateData(localSnapshot),remote=migrateData(remoteSnapshot),merged={...remote};
  const keys=new Set([...Object.keys(local),...Object.keys(remote)]);
  for(const key of keys){
   if(key==='deletedRecords')continue;
   if(Array.isArray(local[key])&&Array.isArray(remote[key])){
    const records=new Map();
    const stamp=item=>Math.max(workspaceTimestamp(item?.updated),workspaceTimestamp(item?.created),...['updated_at','updatedAt','modified_at','modifiedAt','created_at','createdAt'].map(k=>workspaceTimestamp(item?.[k])));
    const identity=item=>key==='moneyBudgets'&&item?.month?'month:'+item.month:(item?.id??JSON.stringify(item));
    const addRecord=item=>{const id=identity(item),existing=records.get(id);if(!existing||stamp(item)>=stamp(existing))records.set(id,item)};
    for(const item of remote[key])addRecord(item);
    for(const item of local[key])addRecord(item);
    merged[key]=Array.from(records.values());
   }else if(key==='lifeTools'){
    const localTools=local.lifeTools&&typeof local.lifeTools==='object'?local.lifeTools:{};
    const remoteTools=remote.lifeTools&&typeof remote.lifeTools==='object'?remote.lifeTools:{};
    const mergedTools={...remoteTools,...localTools};
    for(const collection of ['scratchpad','items']){
     const localRecords=Array.isArray(localTools[collection])?localTools[collection]:[];
     const remoteRecords=Array.isArray(remoteTools[collection])?remoteTools[collection]:[];
     const records=new Map();
     const stamp=item=>Math.max(workspaceTimestamp(item?.updated),workspaceTimestamp(item?.created),...['updated_at','updatedAt','modified_at','modifiedAt','created_at','createdAt'].map(k=>workspaceTimestamp(item?.[k])));
     const identity=item=>item?.id??JSON.stringify(item);
     const addRecord=item=>{const id=identity(item),existing=records.get(id);if(!existing||stamp(item)>=stamp(existing))records.set(id,item)};
     for(const item of remoteRecords)addRecord(item);
     for(const item of localRecords)addRecord(item);
     mergedTools[collection]=Array.from(records.values());
    }
    mergedTools.daily={...(remoteTools.daily&&typeof remoteTools.daily==='object'?remoteTools.daily:{}),...(localTools.daily&&typeof localTools.daily==='object'?localTools.daily:{})};
    merged.lifeTools=mergedTools;
   }else if(key==='aiPrivacy'){
    // Privacy toggles are user-controlled settings. Preserve the newest local
    // choice during cloud merges instead of letting an older remote opt-out
    // silently switch a checkbox back off.
    const localPrivacy=local.aiPrivacy&&typeof local.aiPrivacy==='object'?local.aiPrivacy:{};
    const remotePrivacy=remote.aiPrivacy&&typeof remote.aiPrivacy==='object'?remote.aiPrivacy:{};
    merged.aiPrivacy={...remotePrivacy,...localPrivacy};
   }else if(key==='moneySettings'){
    const localSettings=local.moneySettings&&typeof local.moneySettings==='object'?local.moneySettings:{};
    const remoteSettings=remote.moneySettings&&typeof remote.moneySettings==='object'?remote.moneySettings:{};
    const settings={...remoteSettings,...localSettings};
    for(const [field,stampField] of [['currentBalance','currentBalanceUpdatedAt'],['baseMonthlyBudget','baseMonthlyBudgetUpdatedAt'],['displayCurrency','currencyPreferenceUpdatedAt'],['displayLocale','localePreferenceUpdatedAt'],['uiLanguage','uiLanguageUpdatedAt']]){
     const localHas=Object.prototype.hasOwnProperty.call(localSettings,field);
     const remoteHas=Object.prototype.hasOwnProperty.call(remoteSettings,field);
     const localStamp=workspaceTimestamp(localSettings[stampField]),remoteStamp=workspaceTimestamp(remoteSettings[stampField]);
     if(remoteHas&&(!localHas||remoteStamp>localStamp))settings[field]=remoteSettings[field];
     else if(localHas&&(!remoteHas||localStamp>=remoteStamp))settings[field]=localSettings[field];
     const winningStamp=Math.max(localStamp,remoteStamp);
     if(winningStamp)settings[stampField]=winningStamp;
    }
    merged.moneySettings=settings;
   }else if(!(key in merged))merged[key]=local[key];
  }
  const tombstones=new Map();
  for(const item of [...(remote.deletedRecords||[]),...(local.deletedRecords||[])]){
   if(!item||typeof item.collection!=='string'||typeof item.id!=='string'||!item.id)continue;
   const key=item.collection+':'+item.id,existing=tombstones.get(key);
   if(!existing||Number(item.deletedAt||0)>Number(existing.deletedAt||0))tombstones.set(key,item);
  }
  merged.deletedRecords=Array.from(tombstones.values());
  for(const tombstone of merged.deletedRecords){
   if(Array.isArray(merged[tombstone.collection]))merged[tombstone.collection]=merged[tombstone.collection].filter(record=>record?.id!==tombstone.id);
  }
  merged.schemaVersion=Math.max(Number(local.schemaVersion)||1,Number(remote.schemaVersion)||1);
  return migrateData(merged);
 }
 function baseMonthlyBudgetForMonth(month,budget,settings,currentMonth){
 if(month===currentMonth){
  const raw=settings?.baseMonthlyBudget,amount=Number(raw);
  if(raw!==null&&raw!==undefined&&raw!==''&&Number.isFinite(amount)&&amount>0)return amount;
 }
 return budget&&Number(budget.amount)>0?Math.max(0,Number(budget.amount)||0):0;
}
function trackWorkspaceDeletionTombstones(previousRaw,nextSnapshot){
  const next=migrateData(nextSnapshot);
  if(!previousRaw)return next;
  let previous;
  try{previous=migrateData(JSON.parse(previousRaw))}catch(_){return next}
  const collections=['notes','tasks','projects','routines','people','expenses','splitBills','moneyBudgets','messages','studySessions','documents','memories','notifications','followUps','habits','wellnessLogs','focusSessions','categoryBudgets'];
  const tombstones=new Map();
  for(const item of next.deletedRecords||[])if(item?.collection&&item?.id)tombstones.set(item.collection+':'+item.id,item);
  const deletedAt=Date.now();
  for(const collection of collections){
   const currentIds=new Set((next[collection]||[]).map(record=>record?.id).filter(Boolean));
   for(const record of previous[collection]||[]){
    if(!record?.id||currentIds.has(record.id))continue;
    const key=collection+':'+record.id;
    if(!tombstones.has(key))tombstones.set(key,{collection,id:record.id,deletedAt});
   }
  }
  next.deletedRecords=Array.from(tombstones.values());
  return next;
 }
let workspaceChannel=null;const cloudRefreshInFlight=new Map();
function stopWorkspaceRealtime(){
 if(workspaceChannel&&cloudClient)cloudClient.removeChannel(workspaceChannel).catch(()=>{});
 workspaceChannel=null;
}
function persist(){
  pruneChatHistory();
  let previousRaw=null;try{previousRaw=localStorage.getItem(workspaceStorageKey())}catch(_){}
  data=trackWorkspaceDeletionTombstones(previousRaw,data);
  const snapshot=JSON.stringify(data);
  let localSaved=false,storageError=null;
  try{
   localStorage.setItem(workspaceStorageKey(),snapshot);
   localStorage.setItem(workspaceStorageKey()+'-local-saved-at',String(Date.now()));
   localSaved=true;
   try{localStorage.setItem(workspaceStorageKey()+'-last-good',snapshot)}catch(_){try{localStorage.removeItem(workspaceStorageKey()+'-last-good')}catch(__){}}
  }catch(firstError){
   storageError=firstError;
   try{
    localStorage.removeItem(workspaceStorageKey()+'-last-good');
    localStorage.setItem(workspaceStorageKey(),snapshot);
    localStorage.setItem(workspaceStorageKey()+'-local-saved-at',String(Date.now()));
    localSaved=true;storageError=null;
   }catch(retryError){storageError=retryError}
  }
  if(localSaved){
   if(cloudReady&&cloudUser)setCloudMode(navigator.onLine?'syncing':'offline');
   else setCloudMode('offline','Saved on this device. Recovery copy may need refreshing.');
  }
  const indexedDbSave=scheduleWorkspaceSnapshot(data).then(()=>true).catch(err=>{
   console.warn("Operation failed; diagnostic details redacted.");
   window.studentBrainStorageHealth={state:'warning',message:err.message||'IndexedDB copy failed'};
   return false;
  });
  if(cloudReady&&cloudUser)queueCloudSave();
  return indexedDbSave.then(indexedDbSaved=>{
   if(localSaved){
    if(cloudReady&&cloudUser)setCloudMode(navigator.onLine?'syncing':'offline');
    else setCloudMode('offline','Saved on this device.');
   }else if(indexedDbSaved){
    window.studentBrainStorageHealth={state:'recovered',message:'Saved to encrypted local workspace storage; browser storage is full.'};
    setCloudMode('offline','Saved locally. Browser storage is full; encrypted local storage is active.');
    toast('Saved on this device. Browser storage is full, so One used its encrypted local backup.');
   }else{
    console.warn("Operation failed; diagnostic details redacted.");
    setCloudMode('error',storageError&&storageError.message||'Browser storage is unavailable.');
    toast('Could not save this change locally. Export a backup or free site storage, then try again.');
   }
   return {localSaved,indexedDbSaved};
  });
}
window.OneAddExpenseFromSharedList = async function({itemId,title,amount,category='Groceries',date}={}){
 const cleanTitle=String(title||'').trim();
 const value=Number(amount);
 if(!cleanTitle||!Number.isFinite(value)||value<=0||value>10000000)throw new Error('Enter a valid expense amount.');
 if(!Array.isArray(data.expenses))data.expenses=[];
 if(data.expenses.some(entry=>entry.source==='shared_quick_list'&&entry.sharedQuickListItemId===String(itemId)))throw new Error('This item has already been added to Money.');
 const now=Date.now();
 const expense={id:typeof uid==='function'?uid():crypto.randomUUID(),description:'Shared list · '+cleanTitle,amount:Number(value.toFixed(2)),kind:'expense',category:String(category||'Groceries').trim().slice(0,60)||'Groceries',date:String(date||today()),source:'shared_quick_list',sharedQuickListItemId:String(itemId),created:now,updated:now};
 data.expenses.unshift(expense);
 const saved=await persist();
 if(!saved?.localSaved&&!saved?.indexedDbSaved){data.expenses=data.expenses.filter(entry=>entry.id!==expense.id);throw new Error('Could not save this expense on this device.');}
 render();
 toast('Added to Money.');
 return expense;
};
window.OneHasGroupTripExpense = function({tripId,expenseId}={}){const key=String(tripId||'')+':'+String(expenseId||'');return Array.isArray(data.expenses)&&data.expenses.some(entry=>entry.source==='group_trip'&&entry.groupTripExpenseKey===key);};
window.OneAddGroupTripExpense = async function({tripId,expenseId,title,amount,date,silent=false}={}){
 const cleanTitle=String(title||'').trim(),value=Number(amount),key=String(tripId||'')+':'+String(expenseId||'');
 if(!tripId||!expenseId||!cleanTitle||!Number.isFinite(value)||value<=0||value>10000000)throw new Error('The group share details are invalid.');
 if(!Array.isArray(data.expenses))data.expenses=[];
 if(data.expenses.some(entry=>entry.source==='group_trip'&&entry.groupTripExpenseKey===key))throw new Error('Your share is already in Money.');
 const now=Date.now(),expense={id:typeof uid==='function'?uid():crypto.randomUUID(),description:'Group split · '+cleanTitle,amount:Number(value.toFixed(2)),kind:'expense',category:'Shared expenses',date:String(date||today()),source:'group_trip',groupTripExpenseKey:key,created:now,updated:now};
 data.expenses.unshift(expense);
 const saved=await persist();
 if(!saved?.localSaved&&!saved?.indexedDbSaved){data.expenses=data.expenses.filter(entry=>entry.id!==expense.id);throw new Error('Could not save your share on this device.');}
 if(!silent){render();toast('Your share was added to Money / Expenses.');}return expense;
};
let cloudSaveDebounceTimer=null,cloudSavePending=null,cloudSaveWaiters=[];
function queueCloudSave(){
 if(!cloudReady||!cloudUser||!cloudClient)return Promise.resolve();
 const ownerId=cloudUser.id;
 cloudSavePending={ownerId,queuedAt:Date.now()};
 setCloudMode(navigator.onLine?'syncing':'offline');
 const promise=new Promise((resolve,reject)=>cloudSaveWaiters.push({resolve,reject}));
 if(cloudSaveDebounceTimer)clearTimeout(cloudSaveDebounceTimer);
 cloudSaveDebounceTimer=setTimeout(()=>{
  cloudSaveDebounceTimer=null;
  const pending=cloudSavePending,waiters=cloudSaveWaiters;
  cloudSavePending=null;cloudSaveWaiters=[];
  if(!pending||pending.ownerId!==cloudUser?.id){waiters.forEach(waiter=>waiter.resolve(false));return}
  const snapshot=JSON.parse(JSON.stringify(data));
  try{localStorage.setItem(workspaceStorageKey()+'-pending-cloud',JSON.stringify({...pending,snapshot}))}catch(error){console.warn("Operation failed; diagnostic details redacted.")}
  syncQueue=syncQueue.catch(()=>{}).then(()=>saveCloudSnapshot(snapshot,pending.ownerId));
  syncQueue.then(value=>waiters.forEach(waiter=>waiter.resolve(value)),error=>waiters.forEach(waiter=>waiter.reject(error)));
 },320);
 return promise;
}
async function saveCloudSnapshot(snapshot,ownerId=cloudUser?.id){
  try{
   if(!navigator.onLine)throw Error('Device is offline; changes are saved locally and will sync when online.');
   if(!ownerId||ownerId!==cloudUser?.id||!cloudClient)return;
   // Optimistic revision checks prevent two devices from silently overwriting
   // each other's workspace snapshots. Re-read and merge after a concurrent write.
   for(let attempt=0;attempt<5;attempt++){
    if(ownerId!==cloudUser?.id)return;
    const {data:remote,error:readError}=await cloudClient.from('user_workspaces')
     .select('workspace_data,revision').eq('user_id',ownerId).maybeSingle();
    if(readError)throw readError;
    const merged=remote?mergeWorkspaceSnapshots(snapshot,remote.workspace_data||{}):migrateData(snapshot);
    const updatedAt=new Date().toISOString();
    if(remote){
     const expectedRevision=Number(remote.revision)||1;
     const {data:updated,error:updateError}=await cloudClient.from('user_workspaces')
      .update({workspace_data:merged,schema_version:DATA_SCHEMA_VERSION,revision:expectedRevision+1,updated_at:updatedAt})
      .eq('user_id',ownerId).eq('revision',expectedRevision).select('revision').maybeSingle();
     if(updateError)throw updateError;
     if(!updated)continue;
    }else{
     const {error:insertError}=await cloudClient.from('user_workspaces').insert({
      user_id:ownerId,workspace_data:merged,schema_version:DATA_SCHEMA_VERSION,revision:1,updated_at:updatedAt
     });
     if(insertError?.code==='23505')continue;
     if(insertError)throw insertError;
    }
    if(ownerId!==cloudUser?.id)return;
    const mergedCurrent=mergeWorkspaceSnapshots(data,merged);
    if(JSON.stringify(mergedCurrent)!==JSON.stringify(data)){
     data=mergedCurrent;
     await writeLocalWorkspace(data);
    }
    cloudRetryDelay=1500;lastSyncedAt=updatedAt;
    try{localStorage.removeItem(workspaceStorageKey()+'-pending-cloud')}catch{}
    setCloudMode('synced');
    return;
   }
   throw new Error('Your workspace changed on another device. Sync could not settle after five attempts; retry shortly.');
  }catch(err){
   console.warn("Operation failed; diagnostic details redacted.");
   if(ownerId!==cloudUser?.id)return;
   setCloudMode(navigator.onLine?'error':'offline',err.message);
   if(cloudRetryTimer)clearTimeout(cloudRetryTimer);
   cloudRetryTimer=setTimeout(()=>{if(cloudReady&&cloudUser?.id===ownerId&&navigator.onLine)queueCloudSave()},cloudRetryDelay);
   cloudRetryDelay=Math.min(cloudRetryDelay*2,60000);
  }
 }
async function refreshCloudWorkspace(ownerId=cloudUser?.id){
 if(!cloudReady||!cloudClient||!ownerId||ownerId!==cloudUser?.id||!navigator.onLine)return;
 if(cloudRefreshInFlight.has(ownerId))return cloudRefreshInFlight.get(ownerId);
 const refreshPromise=(async()=>{
  const {data:row,error}=await cloudClient.from('user_workspaces').select('workspace_data,updated_at,revision').eq('user_id',ownerId).maybeSingle();
  if(error)throw error;
  if(ownerId!==cloudUser?.id)return;
  if(!row){await saveCloudSnapshot(data,ownerId);return}
  // Rebase again after the document query: local edits may arrive while this
  // refresh is awaiting the network and must not be overwritten by its stale snapshot.
  const {data:cloudDocs,error:cloudDocsError}=await cloudClient.from('user_documents')
   .select('storage_path,file_name,mime_type,byte_size,extracted_text,metadata,updated_at')
   .eq('user_id',ownerId);
  if(cloudDocsError)throw cloudDocsError;
  const merged=mergeWorkspaceSnapshots(data,row.workspace_data||{});
  const cloudByWorkspaceId=new Map((cloudDocs||[]).map(record=>[String(record.metadata?.workspace_doc_id||''),record]).filter(([id])=>id));
  merged.documents=(merged.documents||[]).map(doc=>{
   const cloudDoc=cloudByWorkspaceId.get(String(doc.id||''));
   if(!cloudDoc)return doc;
   const metadata=cloudDoc.metadata||{};
   const cloudText=String(cloudDoc.extracted_text||'').trim();
   const localText=String(doc.extractedText||'').trim();
    const placeholder=localText.toLowerCase().startsWith('[text extraction is processing');
   return {
    ...doc,
    storagePath:cloudDoc.storage_path||doc.storagePath||'',
    originalName:doc.originalName||metadata.original_name||cloudDoc.file_name||doc.name,
    mimeType:doc.mimeType||cloudDoc.mime_type||metadata.mime_type||'',
    size:Number(doc.size||cloudDoc.byte_size||metadata.file_size||0),
    extractedText:(!localText||placeholder)&&cloudText?cloudText:doc.extractedText,
    extractedJson:doc.extractedJson||metadata.extracted_json||null,
    ocrStatus:metadata.ocr_status||doc.ocrStatus||'pending',
    ocrQuality:Number(metadata.ocr_quality??doc.ocrQuality??0),
    ocrCompletedAt:metadata.ocr_completed_at?new Date(metadata.ocr_completed_at).getTime():doc.ocrCompletedAt||null,
    jsonStatus:metadata.json_status||doc.jsonStatus||'pending',
    jsonConvertedAt:metadata.json_converted_at?new Date(metadata.json_converted_at).getTime():doc.jsonConvertedAt||null,
    cloudUploadStatus:'synced'
   };
  });
  const mergedText=JSON.stringify(merged),remoteText=JSON.stringify(migrateData(row.workspace_data||{}));
  data=merged;
  await writeLocalWorkspace(data);
  render();
  if(mergedText!==remoteText)await saveCloudSnapshot(merged,ownerId);
  else{lastSyncedAt=row.updated_at||new Date().toISOString();setCloudMode('synced')}
 })().catch(error=>{
  console.warn("Operation failed; diagnostic details redacted.");
  if(ownerId===cloudUser?.id)setCloudMode('error',error.message||'Could not restore cloud data.');
 }).finally(()=>{cloudRefreshInFlight.delete(ownerId)});
 cloudRefreshInFlight.set(ownerId,refreshPromise);
 return refreshPromise;
}
function subscribeWorkspaceRealtime(ownerId){
 stopWorkspaceRealtime();
 if(!cloudClient||!ownerId)return;
 workspaceChannel=cloudClient.channel('one-workspace-'+ownerId)
  .on('postgres_changes',{event:'*',schema:'public',table:'user_workspaces',filter:'user_id=eq.'+ownerId},payload=>{
   if(ownerId!==cloudUser?.id||!cloudReady||!payload.new?.workspace_data)return;
   const remote=payload.new.workspace_data,merged=mergeWorkspaceSnapshots(data,remote);
   const remoteText=JSON.stringify(migrateData(remote));
   data=merged;
   writeLocalWorkspace(data).then(()=>render()).catch(error=>console.warn("Operation failed; diagnostic details redacted."));
   if(JSON.stringify(merged)!==remoteText)queueCloudSave();
   else{lastSyncedAt=payload.new.updated_at||new Date().toISOString();setCloudMode('synced')}
  }).subscribe(status=>{
   if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn("Operation failed; diagnostic details redacted.");
  });
}
async function activateCloudWorkspace(userId){
 restoreSyncMeta(userId);
 if(!cloudClient)throw new Error('Cloud sync client is unavailable.');
 const {data:sessionData,error:sessionError}=await cloudClient.auth.getSession();
 if(sessionError)throw sessionError;
 if(sessionData.session?.user?.id!==userId)throw new Error('Your sign-in session is not ready for cloud sync. Please sign in again.');
 cloudUser=sessionData.session.user;cloudReady=true;setCloudMode('loading');
 // Re-apply a previously queued snapshot before reading cloud state. This
 // protects local edits that were pending when the browser closed or went offline.
 try{
  const pendingRaw=localStorage.getItem(workspaceStorageKey()+'-pending-cloud');
  const pending=pendingRaw?JSON.parse(pendingRaw):null;
  if(pending?.ownerId===userId&&pending.snapshot&&typeof pending.snapshot==='object'){
   data=mergeWorkspaceSnapshots(data,pending.snapshot);
   await writeLocalWorkspace(data);
  }
 }catch(error){console.warn("Operation failed; diagnostic details redacted.");}
 await refreshCloudWorkspace(userId);
 await syncPendingDocumentDeletes();
 await syncPendingDocumentFiles();
 subscribeWorkspaceRealtime(userId);
 // Recover older uploads with missing/failed OCR automatically after private cloud files sync.
 setTimeout(()=>recoverLegacyDocumentText().catch(()=>{}),1800);
}
function initCloud(){
 try{
  if(!window.supabase?.createClient)throw new Error('Supabase client did not load.');
  cloudClient=window.getOneSupabaseClient();
  setCloudMode('offline','Guest workspaces are device-only. Sign in to enable secure cloud sync.');
 }catch(error){console.warn("Operation failed; diagnostic details redacted.");setCloudMode('error',error.message)}
}
window.addEventListener('offline',()=>{if(cloudReady&&cloudUser)setCloudMode('offline','You are offline. Changes are saved on this device and will sync after reconnecting.');else cloudStatus('You are offline. Guest changes remain saved on this device.')});
window.addEventListener('online',()=>{cloudStatus('Connection restored.');if(cloudReady&&cloudUser){
 const ownerId=cloudUser.id;
 setCloudMode('syncing','Connection restored. Recovering queued workspace changes.');
 refreshCloudWorkspace(ownerId).then(()=>{if(ownerId!==cloudUser?.id)return;return queueCloudSave()}).then(()=>syncPendingDocumentDeletes()).then(()=>syncPendingDocumentFiles()).catch(error=>{if(ownerId===cloudUser?.id)setCloudMode('error',error.message||'Cloud recovery sync failed');console.warn('Cloud recovery sync failed; details redacted.')});
}});
window.addEventListener('focus',()=>{if(cloudReady&&cloudUser)refreshCloudWorkspace(cloudUser.id)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cloudReady&&cloudUser)refreshCloudWorkspace(cloudUser.id)});


function recordNoteVoice(){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){toast('Voice dictation is not supported in this browser');return}
 const target=document.querySelector('#modal-root textarea[name="content"],#modal-root #content');
 const status=document.querySelector('#note-voice-status'),button=document.querySelector('[data-action="record-note-voice"]');
 if(!target){toast('Open a note first');return}
 const recognition=new Speech();recognition.lang=navigator.language||'en-US';recognition.interimResults=false;recognition.maxAlternatives=1;
 if(button){button.disabled=true;button.textContent='Listening…'}if(status)status.textContent='Listening — speak now.';
 recognition.onresult=event=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim();if(transcript){target.value=(target.value.trim()?target.value.trim()+'\\n':'')+transcript;target.dispatchEvent(new Event('input',{bubbles:true}));if(status)status.textContent='Voice text added. Review it before saving.'}else if(status)status.textContent='No speech detected. Try again.'};
 recognition.onerror=event=>{if(status)status.textContent=event.error==='not-allowed'?'Allow microphone access to use voice dictation.':'Voice dictation failed. Try again.'};
 recognition.onend=()=>{if(button){button.disabled=false;button.textContent='🎙 Add by voice'}};
 try{recognition.start()}catch(_){if(button){button.disabled=false;button.textContent='🎙 Add by voice'};toast('Could not start voice dictation')}
}
function quickCaptureVoice(){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){toast('Voice capture is not supported in this browser');return}
 const recognition=new Speech();recognition.lang=document.querySelector('#one-voice-language')?.value||navigator.language||'en-US';recognition.interimResults=false;recognition.maxAlternatives=1;
 const button=document.querySelector('#quick-capture-voice');if(button){button.disabled=true;button.textContent='Listening…'}
 recognition.onresult=event=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim();if(!transcript){toast('I could not hear that clearly');return}page='ask';render();sendChat(transcript)};
 recognition.onerror=event=>toast(event.error==='not-allowed'?'Allow microphone access to capture by voice':'Voice capture failed. Try again.');
 recognition.onend=()=>{if(button?.isConnected){button.disabled=false;button.textContent='🎙 Voice'}};
 try{recognition.start()}catch(error){toast('Could not start voice capture');if(button){button.disabled=false;button.textContent='🎙 Voice'}}
}
async function consumeOneShareInbox(){
 const params=new URLSearchParams(location.search);if(params.get('shared')!=='1')return;
 history.replaceState(history.state||{sbPage:page},'',location.pathname);
 try{
  const ready=await ensureOneLifeTools(oneUpgradesContext);
  if(!ready||!window.OneLifeTools?.consumeShareInbox)throw new Error('Quick Capture is not ready.');
  await window.OneLifeTools.consumeShareInbox();
 }catch(error){console.warn("Operation failed; diagnostic details redacted.");toast('Could not open the shared item. Try sharing again.')}
}
function formatChatText(value=''){
 let text=String(value??'').replace(/\\n/g,'\n').replace(/\/n/g,'\n').replace(/\r\n?/g,'\n');
 return text.split('\n').map(line=>{
  const safe=esc(line);
  const match=line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.+)$/);
  return match?'<div class="chat-list-item"><span class="chat-list-marker">'+esc((line.match(/^\s*(?:[-*•]|\d+[.)])/)||['•'])[0].trim())+'</span><span>'+esc(match[1])+'</span></div>':safe;
 }).join('<br>');
}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function oneAutomaticCurrency(){
 let locale='';try{locale=navigator.languages?.[0]||navigator.language||Intl.DateTimeFormat().resolvedOptions().locale||'en'}catch(_){locale=navigator.language||'en'}
 let region='';try{region=new Intl.Locale(locale).maximize().region||''}catch(_){region=(locale.match(/-([A-Z]{2}|[0-9]{3})(?:-|$)/i)||[])[1]?.toUpperCase()||''}
 const currencies={US:'USD',GB:'GBP',IN:'INR',CA:'CAD',AU:'AUD',NZ:'NZD',IE:'EUR',DE:'EUR',FR:'EUR',ES:'EUR',IT:'EUR',NL:'EUR',BE:'EUR',AT:'EUR',PT:'EUR',FI:'EUR',GR:'EUR',LU:'EUR',CY:'EUR',MT:'EUR',EE:'EUR',LV:'EUR',LT:'EUR',SK:'EUR',SI:'EUR',HR:'EUR',JP:'JPY',CN:'CNY',TW:'TWD',HK:'HKD',KR:'KRW',SG:'SGD',MY:'MYR',ID:'IDR',TH:'THB',PH:'PHP',VN:'VND',BD:'BDT',PK:'PKR',LK:'LKR',NP:'NPR',AE:'AED',SA:'SAR',QA:'QAR',KW:'KWD',BH:'BHD',OM:'OMR',EG:'EGP',ZA:'ZAR',NG:'NGN',KE:'KES',TZ:'TZS',GH:'GHS',MA:'MAD',CH:'CHF',NO:'NOK',SE:'SEK',DK:'DKK',PL:'PLN',CZ:'CZK',HU:'HUF',RO:'RON',BG:'BGN',TR:'TRY',RU:'RUB',UA:'UAH',BR:'BRL',MX:'MXN',AR:'ARS',CL:'CLP',CO:'COP',PE:'PEN',UY:'UYU',IL:'ILS',IR:'IRR'};
 return currencies[region]||'USD';
}
function oneMoneyPreferences(){
 let legacy={};try{legacy=JSON.parse(localStorage.getItem('one-global-preferences')||'{}')}catch(_){}
 const settings=data?.moneySettings&&typeof data.moneySettings==='object'?data.moneySettings:{};
 return {currency:settings.displayCurrency||legacy.currency||oneAutomaticCurrency(),locale:settings.displayLocale||legacy.locale||''};
}
function globalCurrencyOptionList(selected){
 const fallback='AED AUD BDT BHD BRL CAD CHF CLP CNY COP CZK DKK EGP EUR GBP HKD HUF IDR ILS INR JPY KRW KWD LKR MAD MXN MYR NGN NOK NPR NZD PHP PKR PLN QAR RON RUB SAR SEK SGD THB TRY TWD TZS UAH USD VND ZAR'.split(' ');
 let codes=fallback;try{if(typeof Intl.supportedValuesOf==='function'){const supported=Intl.supportedValuesOf('currency');if(Array.isArray(supported)&&supported.length)codes=Array.from(new Set([...supported,...fallback])).sort()}}catch(_){}
 let names;try{names=new Intl.DisplayNames([oneMoneyPreferences().locale||'en'],{type:'currency'})}catch(_){}
 if(!codes.includes(selected))codes.push(selected);
 return codes.sort().map(code=>{let name='';try{name=names?.of(code)||''}catch(_){}return '<option value="'+code+'" '+(code===selected?'selected':'')+'>'+code+(name&&name!==code?' · '+esc(name):'')+'</option>'}).join('');
}
function oneCurrencyCode(){const c=String(oneMoneyPreferences().currency||'INR').toUpperCase();return /^[A-Z]{3}$/.test(c)?c:'INR'}
function oneCurrencySymbol(){const currency=oneCurrencyCode(),locale=oneMoneyPreferences().locale||undefined;try{return new Intl.NumberFormat(locale,{style:'currency',currency,currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).formatToParts(0).find(part=>part.type==='currency')?.value||currency}catch(_){return currency}}
function updateMoneyNavigationIcon(){const symbol=oneCurrencySymbol();document.querySelectorAll('.one-money-nav-symbol').forEach(node=>{node.textContent=symbol;node.setAttribute('aria-label',oneCurrencyCode()+' currency')});}
function money(n){const prefs=oneMoneyPreferences(),currency=oneCurrencyCode();let locale=String(prefs.locale||'').trim();if(!locale){try{locale=Intl.DateTimeFormat().resolvedOptions().locale||'en'}catch(_){locale='en'}}try{return new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(Number(n)||0)}catch(_){return new Intl.NumberFormat('en',{style:'currency',currency,maximumFractionDigits:2}).format(Number(n)||0)}}
function currencyFieldLabel(label){return label+' ('+oneCurrencyCode()+')'}
window.OneGlobalPreferences={get:function(){return {currency:oneCurrencyCode(),language:String(data.moneySettings?.uiLanguage||window.OneI18n?.language?.()||'en')}}};
// Topbar and Settings use the same delegated change handler below, avoiding duplicate writes/renders.
document.addEventListener('change',event=>{
 const target=event.target;
 if(target?.id==='one-ui-language'||target?.id==='one-topbar-language'){
  const language=String(target.value||'en').toLowerCase();
  if(!/^(en|hi|es|fr|de|pt|ar|ja)$/.test(language)){toast('Choose a supported interface language.');return}
  data.moneySettings={...(data.moneySettings||{}),uiLanguage:language,uiLanguageUpdatedAt:Date.now()};
  persist();window.OneI18n?.setLanguage(language);render();
  toast(cloudReady&&cloudUser?'Interface language saved and syncing to your One account.':'Interface language saved on this device. Sign in to sync across devices.');
  return;
 }
 if(target?.id==='one-global-currency'||target?.id==='one-topbar-currency'){
  const currency=String(target.value||'USD').toUpperCase();
  if(!/^[A-Z]{3}$/.test(currency)){toast('Choose a valid ISO currency code.');return}
  data.moneySettings={...(data.moneySettings||{}),displayCurrency:currency,currencyPreferenceUpdatedAt:Date.now()};
 }else if(target?.id==='one-global-locale'){
  const locale=String(target.value||'').trim();
  if(locale&&!/^[a-z]{2,3}(?:-[A-Z0-9]{2,8})*$/.test(locale)){toast('Choose a valid language and region.');return}
  data.moneySettings={...(data.moneySettings||{}),displayLocale:locale,localePreferenceUpdatedAt:Date.now()};
 }else return;
 persist();render();
 try{window.dispatchEvent(new CustomEvent('one:preferences-changed'))}catch(_){}
 toast(cloudReady&&cloudUser?'Regional preference saved and syncing to your One account.':'Regional preference saved on this device. Sign in to sync across devices.');
});
function workspaceTimezone(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch(_){return 'UTC'}}
function dateFmt(d){if(!d)return 'No date';const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d));if(!match)return d;const x=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])));if(x.getUTCFullYear()!==Number(match[1])||x.getUTCMonth()!==Number(match[2])-1||x.getUTCDate()!==Number(match[3]))return d;return new Intl.DateTimeFormat(oneMoneyPreferences().locale||undefined,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(x)}
function today(){const parts=new Intl.DateTimeFormat('en-US',{timeZone:workspaceTimezone(),year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const values=Object.fromEntries(parts.filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));return values.year+'-'+values.month+'-'+values.day}
function showOneCommandUndo(){const t=document.querySelector('#toast');if(!t)return;t.innerHTML='Saved · <button type="button" id="one-command-undo" style="border:0;background:transparent;color:inherit;text-decoration:underline;font:inherit;font-weight:700;cursor:pointer">Undo</button>';t.classList.add('show');t.querySelector('#one-command-undo')?.addEventListener('click',()=>{window.OneCommandsUndo?.();t.classList.remove('show');toast('Action undone')},{once:true});clearTimeout(window._toast);window._toast=setTimeout(()=>t.classList.remove('show'),4000)}window.OneCommandsShowUndo=showOneCommandUndo;
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(window._toast);window._toast=setTimeout(()=>t.classList.remove('show'),2300)}
function friendlyAIError(error){
 const raw=String(error?.message||error||'').toLowerCase();
 if(/comment.{0,30}limit|rate.?limit|quota|too many requests|limit exceeded|429/.test(raw))return 'AI is busy right now. Please wait a little and try again. Your saved data is safe.';
 if(/gemini|model|version|endpoint|not found|404/.test(raw))return 'The AI service is temporarily unavailable while it reconnects. Please try again shortly. Your saved data is safe.';
 if(/api key|authentication|access was rejected|configuration|secret/.test(raw))return 'The AI service is temporarily unavailable. Please try again later. Your saved data is safe.';
 if(/too large|size limit|processing limit|413/.test(raw))return 'This file or request is too large to process at once. Try a smaller file or a shorter question.';
 if(/network|fetch|connection|timed out|timeout|http \d{3}/.test(raw))return 'Could not connect to the AI service. Check your internet and try again. Your saved data is safe.';
 return 'Something went wrong while preparing the AI reply. Please try again. Your saved data is safe.';
}

function updateNotificationBell(){
 const badge=document.querySelector('#notification-unread-count');
 if(!badge)return;
 const count=(data.notifications||[]).filter(item=>!item.read).length;
 badge.textContent=count>99?'99+':String(count);badge.hidden=count===0;
}
function addAppNotification({title,body,type='reminder',taskId=null,tag=null,relatedType=null,relatedId=null}){
 data.notifications=Array.isArray(data.notifications)?data.notifications:[];
 const key=tag||type+'-'+(taskId||'')+'-'+Math.floor(Date.now()/60000);
 if(data.notifications.some(item=>item.tag===key))return null;
 const item={id:uid(),title:String(title||'One reminder'),body:String(body||''),type,taskId,relatedType,relatedId,tag:key,read:false,createdAt:Date.now()};
 data.notifications.unshift(item);data.notifications=data.notifications.slice(0,100);
 persist();updateNotificationBell();return item;
}
function snoozeTaskReminder(taskId,minutes){
 const task=(data.tasks||[]).find(t=>t.id===taskId);if(!task||task.done){toast('This reminder is no longer active');return}
 task.snoozedUntil=new Date(Date.now()+minutes*60000).toISOString();task.updated=Date.now();
 (data.notifications||[]).filter(n=>n.taskId===taskId&&!n.read).forEach(n=>{n.read=true;n.snoozedUntil=task.snoozedUntil});
 persist();notificationCentre();toast('Reminder snoozed for '+(minutes===1440?'1 day':minutes===60?'1 hour':'10 minutes'));
}
function nextReminderDate(task,fromDate=task?.due||today()){
 const [y,m,d]=String(fromDate).split('-').map(Number),rule=task?.repeatRule||'none';
 const x=new Date(Date.UTC(y,m-1,d));
 if(rule==='daily')x.setUTCDate(x.getUTCDate()+1);
 else if(rule==='weekly')x.setUTCDate(x.getUTCDate()+7);
 else if(rule==='monthly'){const anchor=String(task?.repeatAnchorDate||task?.due||fromDate).split('-').map(Number),targetMonth=x.getUTCMonth()+1,year=x.getUTCFullYear()+Math.floor(targetMonth/12),month=targetMonth%12,last=new Date(Date.UTC(year,month+1,0)).getUTCDate();x.setUTCFullYear(year,month,Math.min(anchor[2]||d,last))}
 return x.toISOString().slice(0,10);
}
function nextFutureReminderDate(task,todayDate=today()){
 let next=nextReminderDate(task,task?.due||todayDate);
 if(!task?.due||next>todayDate)return next;
 const rule=task.repeatRule||'none';
 if(rule==='daily'||rule==='weekly'){
  const [y,m,d]=next.split('-').map(Number),[ty,tm,td]=todayDate.split('-').map(Number);
  const gap=Math.floor((Date.UTC(ty,tm-1,td)-Date.UTC(y,m-1,d))/86400000),step=rule==='daily'?1:7;
  const jumps=Math.floor(gap/step)+1,date=new Date(Date.UTC(y,m-1,d+jumps*step));
  return date.toISOString().slice(0,10);
 }
 if(rule==='monthly'){
  let guard=0;
  while(next<=todayDate&&guard++<2400)next=nextReminderDate(task,next);
 }
 return next;
}
function completeTaskRecord(task){
 if(!task)return false;
 const now=Date.now(),rule=task.repeatRule||'none';
 if(rule!=='none'&&task.due){
  task.repeatAnchorDate=task.repeatAnchorDate||task.due;task.lastCompletedAt=now;task.lastCompletedOccurrence=task.due;task.completionCount=(Number(task.completionCount)||0)+1;
  task.due=nextFutureReminderDate(task);task.done=false;delete task.completedAt;delete task.snoozedUntil;
 }else{task.done=true;task.completedAt=now}
 task.updated=now;return true;
}
function reminderDuplicate(task,excludeId=null){
 const norm=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const title=norm(task?.title);
 return (data.tasks||[]).find(x=>x.id!==excludeId&&!x.done&&!x.paused&&norm(x.title)===title&&String(x.due||'')===String(task?.due||'')&&String(x.reminderTime||'09:00')===String(task?.reminderTime||'09:00')&&(x.repeatRule||'none')===(task?.repeatRule||'none'));
}
function reminderOccurrenceOn(task,date){
 if(!task?.due||date<task.due)return false;
 const rule=task.repeatRule||'none';if(rule==='none')return date===task.due;
 const [y,m,d]=task.due.split('-').map(Number),[cy,cm,cd]=date.split('-').map(Number);
 const start=Date.UTC(y,m-1,d),current=Date.UTC(cy,cm-1,cd),days=Math.round((current-start)/86400000);
 if(rule==='daily')return days>=0;
 if(rule==='weekly')return days>=0&&days%7===0;
 if(rule==='monthly'){const anchorDay=Number(String(task.repeatAnchorDate||task.due).split('-')[2]||d),lastDay=new Date(Date.UTC(cy,cm,0)).getUTCDate();return cd===Math.min(anchorDay,lastDay)}
 return date===task.due;
}
function notificationCentre(){
 const items=Array.isArray(data.notifications)?data.notifications:[];
 const unread=items.filter(item=>!item.read).length;
 const body='<div class="notification-centre-head"><span>'+items.length+' notifications</span><button type="button" class="btn small" data-action="mark-all-notifications-read" '+(unread?'':'disabled')+'>Mark all read</button></div>'+
 (items.length?'<div class="notification-list">'+items.map(item=>'<article class="notification-item '+(item.read?'is-read':'is-unread')+'"><span class="notification-item-icon">'+(item.type==='task'?'✓':'🔔')+'</span><div class="notification-item-copy"><b>'+esc(item.title)+'</b><p>'+esc(item.body)+'</p><small>'+esc(new Date(item.createdAt||Date.now()).toLocaleString(oneMoneyPreferences().locale||undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+'</small>'+(item.taskId?'<div class="notification-actions"><button type="button" class="btn small" data-action="snooze-task-10" data-id="'+esc(item.taskId)+'">Snooze 10m</button><button type="button" class="btn small" data-action="snooze-task-60" data-id="'+esc(item.taskId)+'">1h</button><button type="button" class="btn small" data-action="snooze-task-1440" data-id="'+esc(item.taskId)+'">1d</button><button type="button" class="btn small" data-action="reschedule-notification-task" data-id="'+esc(item.taskId)+'">Reschedule</button><button type="button" class="btn small" data-action="complete-notification-task" data-id="'+esc(item.taskId)+'">Complete</button></div>':'')+(item.relatedType==='note'?'<button type="button" class="btn small" data-action="open-notification-note" data-id="'+esc(item.id)+'">Open note</button>':'')+(item.relatedType==='document'?'<button type="button" class="btn small" data-action="open-notification-document" data-id="'+esc(item.id)+'">Open document</button>':'')+'</div><div class="notification-item-controls"><button type="button" class="notification-read-action" data-action="mark-notification-read" data-id="'+esc(item.id)+'" aria-label="Mark as read" title="Mark as read">'+(item.read?'✓':'•')+'</button><button type="button" class="notification-delete-action" data-action="delete-notification" data-id="'+esc(item.id)+'" aria-label="Delete notification" title="Delete notification">×</button></div></article>').join('')+'</div>':'<div class="notification-empty"><span>♧</span><b>You are all caught up</b><p>Task reminders and important updates will appear here.</p></div>');
 modal('Notifications',body,'Close');
 const save=document.querySelector('#edit-form .modal-save-button');if(save){save.type='button';save.dataset.action='close-modal';}
}

function empty(msg,icon='✧'){return `<div class="empty"><div class="empty-symbol">${icon}</div>${esc(msg)}</div>`}
function backHomeButton(){return '<button type="button" class="back-home-icon" data-page="overview" aria-label="Back to Home" title="Back to Home">←</button>'}
function titleBlock(kicker,title,sub,button=''){return `<div class="row" style="align-items:flex-start"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p class="subtitle">${sub}</p></div>${button}</div>`}
function btn(label,action,primary=false,small=false){return `<button class="btn ${primary?'primary':''} ${small?'small':''}" data-action="${action}">${label}</button>`}
function stat(label,num,note,icon,target){return `<div class="card stat-card" ${target?`data-page="${target}" role="button" tabindex="0" title="Open ${esc(label)}"`:''}><div class="row"><span class="stat-label">${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${num}</div><div class="stat-note">${note}${target?'<span class="stat-open-hint"> · View details →</span>':''}</div></div>`}
function homeComingTaskRow(t){const overdue=!t.done&&t.due&&t.due<today(),dueLabel=t.paused?'Paused':t.due?(overdue?'Overdue · ':'Due · ')+dateFmt(t.due):'No due date',notes=String(t.notes||'').trim(),showNotes=notes&&!/^created through ask one reminder command\.?$/i.test(notes);return `<article class="home-upcoming-task ${overdue?'is-overdue':''} ${t.done?'is-complete':''}"><button type="button" class="planner-check-circle ${t.done?'checked':''}" data-action="toggle-task" data-id="${t.id}" aria-label="${t.done?'Mark incomplete':'Mark complete'}">${t.done?'✓':''}</button><button type="button" class="home-upcoming-task-main" data-action="edit-task" data-id="${t.id}"><b>${esc(t.title)}</b><span class="home-upcoming-meta"><span class="task-category">${esc(t.category||'General')}</span><span class="home-upcoming-due ${overdue?'is-overdue':''}">${dueLabel}</span></span>${showNotes?'<small>'+esc(notes)+'</small>':''}</button><button class="task-complete-action ${t.done?'checked':''}" type="button" data-action="toggle-task" data-id="${t.id}">${t.done?'✓ Done':'Complete'}</button></article>`;}
function taskRow(t){const completedLabel=t.done?(t.completedAt?`Completed · ${new Date(t.completedAt).toLocaleString(oneMoneyPreferences().locale||undefined,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}`:'Completed · time not recorded') : '';const overdue=!t.done&&t.due&&t.due<today(),dueLabel=t.paused?'Paused · '+(t.due?dateFmt(t.due):'No date'):t.due?(overdue?'Overdue · ':'Due · ')+dateFmt(t.due):'No due date';return `<div class="list-item planner-task ${overdue?'is-overdue':''} ${t.done?'is-complete':''}"><button type='button' class='planner-check-circle ${t.done?"checked":""}' data-action='toggle-task' data-id='${t.id}' aria-label='${t.done?"Mark incomplete":"Mark complete"}' title='${t.done?"Mark incomplete":"Mark complete"}'>${t.done?"✓":""}</button><button type="button" class="planner-task-open" data-action="edit-task" data-id="${t.id}" aria-label="Open task details for ${esc(t.title)}"><span class="list-copy"><b class="${t.done?'task-done':''}">${esc(t.title)}</b><small class="task-meta"><span class="task-category">${esc(t.category||'General')}</span><span class="task-meta-separator"> · </span><span class="task-due">${dueLabel}</span>${!t.done&&t.due&&t.reminderTime&&!t.paused?'<span class="task-reminder-meta"> · Reminder '+esc(t.reminderTime)+'</span>':''}${!t.done&&(t.repeatRule||'none')!=='none'?'<span class="task-repeat-meta"> · '+({daily:'Repeats daily',weekly:'Repeats weekly',monthly:'Repeats monthly'}[t.repeatRule]||'Repeats')+'</span>':''}${t.done?`<span class="task-completed-at"> · ${esc(completedLabel)}</span>`:''}</small>${t.notes&&String(t.notes).trim()&&!/^created through ask one reminder command\.?$/i.test(String(t.notes).trim())?`<span class="task-notes">${esc(String(t.notes).trim())}</span>`:''}</span></button><button class="task-complete-action ${t.done?'checked':''}" type="button" data-action="toggle-task" data-id="${t.id}" title="${t.done?'Mark incomplete':'Mark complete'}" aria-label="${t.done?'Mark incomplete':'Mark complete'}">${t.done?'✓':'Complete'}</button></div>`;}function noteRow(n){return `<div class="list-item"><div class="list-icon">▤</div><div class="list-copy"><b>${esc(n.title)}</b><small>${esc(n.subject||'General')} · ${new Date(n.updated).toLocaleDateString(oneMoneyPreferences().locale||undefined)}</small></div><button class="btn small" data-action="edit-note" data-id="${n.id}">Open</button></div>`}
function projectRelatedItems(project){
 const terms=aiQueryTerms([project.name,project.description,project.status].join(' ')).slice(0,30),rows=[];
 const add=(item,type,title,body,detail='')=>{const explicit=item.projectId===project.id||item.relatedProjectId===project.id||(Array.isArray(item.projectIds)&&item.projectIds.includes(project.id));const score=aiTextScore([title,body].join(' '),terms);if(explicit||score>=2)rows.push({id:item.id,type,title,detail,score:score+(explicit?100:0),explicit})};
 (data.notes||[]).forEach(x=>add(x,'Note',x.title||'Untitled note',[x.subject,x.tags,x.content].join(' '),x.subject||'Saved note'));
 (data.documents||[]).forEach(x=>add(x,'Document',x.name||'Uploaded document',[x.extractedText,x.summary,JSON.stringify(x.extractedJson||{})].join(' '),x.type||'Uploaded file'));
 (data.tasks||[]).forEach(x=>add(x,'Task',x.title||'Untitled task',[x.category,x.notes].join(' '),x.done?'Completed':x.due?'Due '+dateFmt(x.due):'Task'));
 return rows.sort((a,b)=>b.score-a.score).slice(0,8);
}
function relatedItemsMarkup(items){
 if(!items.length)return '<p class="muted" style="font-size:12px">No related notes, files or tasks found yet. Add project details to improve suggestions.</p>';
 return '<div class="related-items-list">'+items.map(item=>'<button type="button" class="list-item related-item" data-action="open-vault-result" data-id="'+esc(item.id)+'"><span><b>'+esc(item.title)+'</b><small class="muted">'+esc(item.type)+' · '+esc(item.detail)+(item.explicit?' · Linked':' · Suggested')+'</small></span><span>↗</span></button>').join('')+'</div>';
}
function projectCard(p){
 const tasks=data.tasks.filter(t=>t.projectId===p.id),done=tasks.filter(t=>t.done).length,projectExpenses=(data.expenses||[]).filter(e=>e.projectId===p.id&&(e.kind||'expense')==='expense'),projectSpent=projectExpenses.reduce((n,e)=>n+Math.max(0,Number(e.amount)||0),0),projectBudget=Number(p.budgetAmount)||0,projectBudgetPct=projectBudget?Math.min(100,Math.round(projectSpent/projectBudget*100)):0,related=projectRelatedItems(p),milestones=Array.isArray(p.milestones)?p.milestones:[],milestonesDone=milestones.filter(m=>m.done).length,progress=milestones.length?Math.round(milestonesDone/milestones.length*100):(tasks.length?Math.round(done/tasks.length*100):0);
 const milestoneRows=milestones.map((m,i)=>'<div class="project-milestone-row"><label><input type="checkbox" data-action="toggle-project-milestone" data-id="'+esc(p.id)+'" data-index="'+i+'" '+(m.done?'checked':'')+'><span style="'+(m.done?'text-decoration:line-through;opacity:.65':'')+'">'+esc(m.title)+'</span></label><button type="button" class="btn small" data-action="delete-project-milestone" data-id="'+esc(p.id)+'" data-index="'+i+'" aria-label="Delete milestone">×</button></div>').join('');
 return '<div class="card project-card"><div class="row"><span class="stat-icon">▣</span><span class="tag '+(p.status==='Completed'?'green':'blue')+'">'+esc(p.status||'In progress')+'</span></div><h3 style="margin-top:17px">'+esc(p.name)+'</h3><p class="muted" style="font-size:12px;line-height:1.6;min-height:38px">'+esc(p.description||'No description yet.')+'</p><div class="row"><small class="muted">'+tasks.length+' tasks · '+dateFmt(p.targetDate)+'</small><button class="btn small" data-action="edit-project" data-id="'+esc(p.id)+'">Edit</button></div><div class="project-progress-meta"><small class="muted">Progress</small><strong>'+progress+'%</strong></div><div class="progress"><span style="width:'+progress+'%"></span></div>'+(projectBudget?'<section class="project-budget-summary"><div class="row"><b>Project budget</b><strong>'+money(projectSpent)+' / '+money(projectBudget)+'</strong></div><div class="progress"><span style="width:'+projectBudgetPct+'%"></span></div><small class="muted">'+money(Math.max(0,projectBudget-projectSpent))+' remaining'+(projectSpent>projectBudget?' · '+money(projectSpent-projectBudget)+' over budget':'')+'</small></section>':'<p class="muted project-budget-empty">No project budget set · <button type="button" data-action="edit-project" data-id="'+esc(p.id)+'">Set budget</button></p>')+'<section class="project-milestones"><div class="row"><b>Milestones</b><small class="muted">'+milestonesDone+'/'+milestones.length+' complete</small></div>'+(milestones.length?milestoneRows:'<p class="muted" style="font-size:12px">Add milestones to break this project into clear checkpoints.</p>')+'<div class="project-milestone-add"><input type="text" maxlength="120" id="project-milestone-'+esc(p.id)+'" placeholder="Add a milestone…" aria-label="New milestone"><button type="button" class="btn small" data-action="add-project-milestone" data-id="'+esc(p.id)+'">Add</button></div></section><details class="project-related"><summary>Related items · '+related.length+'</summary>'+relatedItemsMarkup(related)+'</details></div>';
}
function scrollChatToBottom(){const chat=document.querySelector('#chat-messages');if(!chat||chat.dataset.followBottom!=='true')return;const scroll=()=>{if(chat.isConnected&&chat.dataset.followBottom==='true')chat.scrollTop=chat.scrollHeight;};scroll();requestAnimationFrame(()=>requestAnimationFrame(scroll));}
function render(){try{updateMoneyNavigationIcon();const routeUrl=new URL(location.href);if(page==='overview'){routeUrl.pathname='/';routeUrl.searchParams.delete('page');}else{routeUrl.pathname='/'+(ONE_PAGE_PATHS[page]||page)+'/';routeUrl.searchParams.delete('page');}history.replaceState({...history.state,sbPage:page},'',routeUrl.pathname+routeUrl.search+routeUrl.hash);const previousChat=page==='ask'?document.querySelector('#chat-messages'):null;const previousChatTop=previousChat?previousChat.scrollTop:0;const chatWasAtBottom=!previousChat||(previousChat.scrollHeight-previousChat.clientHeight-previousChat.scrollTop<48);document.body.classList.toggle('home-page',page==='overview');document.body.classList.toggle('ask-page',page==='ask');const desktopScroll=window.innerWidth>760&&page!=='ask';const scrollTargets=[document.documentElement,document.body,document.querySelector('.app'),document.querySelector('.main'),document.querySelector('#page-content')].filter(Boolean);scrollTargets.forEach(el=>{if(desktopScroll){el.style.setProperty('overflow-y','auto','important');if(el===document.documentElement||el===document.body||el.classList.contains('app')||el.classList.contains('main')||el.id==='page-content')el.style.setProperty('height','auto','important');if(el.classList.contains('app')||el.classList.contains('main')||el.id==='page-content')el.style.setProperty('overflow','visible','important');}else{el.style.removeProperty('overflow-y');el.style.removeProperty('height');el.style.removeProperty('overflow');}});document.querySelectorAll('.main > .topbar,.main > .workspace-shortcuts').forEach(el=>{if(page==='ask'){el.dataset.askHidden='1';el.style.setProperty('display','none','important');el.setAttribute('aria-hidden','true');}else if(el.dataset.askHidden==='1'){el.style.removeProperty('display');el.removeAttribute('aria-hidden');delete el.dataset.askHidden;}});document.body.classList.toggle('has-page-back',page!=='overview'&&page!=='ask');const profileGate=page==='profile'&&!window.OneAuth?.getUser?.();const moneyParentActive=['expenses','spending','income','udhaar','splitBills','loans','budget','reports'].includes(page);document.querySelectorAll('.kuro-nav [data-page]').forEach(button=>{const activePage=moneyParentActive?'expenses':page==='planner'?'tasks':page;const active=!profileGate&&button.dataset.page===activePage;button.classList.toggle('active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')});const activeDockPage=page==='planner'?'tasks':page==='overview'||page==='tasks'||page==='ask'||page==='expenses'?page:'';document.querySelectorAll('.today-bottom-dock [data-page]').forEach(button=>{if(button.dataset.page===activeDockPage)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')});let c=document.querySelector('#page-content');if(!c)throw Error('Main page container is missing');const pages={overview,ask,search:universalSearchPage,weekly:weeklyReviewPage,habits:habitPage,knowledge,vault:documentVault,uploads:uploadedItems,notes:notesOnly,planner,tasks:planner,study:studyPlanner,backup:backupRestore,projects,expenses:()=>{window.moneyTab='spending';return expenses()},spending:()=>{window.moneyTab='spending';return expenses()},income:()=>{window.moneyTab='income';return expenses()},udhaar:()=>{window.moneyTab='udhaar';return expenses()},budget:()=>{window.moneyTab='budget';return expenses()},reports:()=>{window.moneyTab='reports';return expenses()},splitBills:splitBillsPage,loans:()=>{window.moneyTab='udhaar';return expenses()},settings,integrations:()=>window.OneIntegrations?.page()||'<section class="card"><h2>Integrations</h2><p>Integrations are loading…</p></section>',collaboration:()=>window.OneCollab?.page()||'<section class="card">Shared workspace is loading…</section>',profile:()=>window.OneProfile?.page()||'<section class="card">Profile is loading…</section>',memory:personalMemory,analytics:()=>window.OneAnalytics?.dashboardHTML()||'<section class="card">Analytics is loading…</section>'};const lazyRoute=['integrations','collaboration','profile','analytics','expenses','spending','income','udhaar','loans','habits','weekly'].includes(page)?page:null;if(lazyRoute&&!(lazyRoute==='integrations'?window.OneIntegrations:lazyRoute==='collaboration'?window.OneCollab:lazyRoute==='profile'?window.OneProfile:lazyRoute==='analytics'?window.OneAnalytics:(lazyRoute==='habits'||lazyRoute==='weekly'?window.OneHabits:window.__oneLoanSharingLoaded))){const requestedRoute=lazyRoute;c.innerHTML='<section class="card" aria-live="polite"><p>Loading this workspace…</p></section>';ensureOneRouteModules(requestedRoute).then(ok=>{if(page===requestedRoute){if(ok)render();else c.innerHTML='<section class="card"><h2>Page could not load</h2><p>Check your connection and try again.</p></section>'}});return;}c.innerHTML=(pages[page]||overview)();window.OneI18n?.apply(document.body);if(page==='overview')ensureOneRouteModules('engagement').then(ok=>{if(ok&&page==='overview')window.OneEngagement?.mount({root:c,page,data,today,esc,persist,render,navigate:p=>{page=p;render()},openForm})});if(page==='collaboration')queueMicrotask(()=>{window.OneCollabMount?.();window.OneQuickListsMount?.();});const upgradeContext={root:c,page,data,getData:()=>data,persist,render,toast,openForm,workspaceKey:workspaceStorageKey(),processUploadedDocuments,runImageOCR,openForm,sendChat,navigate:(p,tab)=>{page=p;if(tab)window.moneyTab=tab;render();},money,dateFmt,today,uid,esc};oneUpgradesContext=upgradeContext;if(window.OneUpgrades)window.OneUpgrades.enhance?.(upgradeContext);else if(page==='overview'){if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(()=>ensureOneUpgrades(),{timeout:1500});else setTimeout(()=>ensureOneUpgrades(),250)}else ensureOneUpgrades(upgradeContext);if(['overview','projects','expenses','spending','income','udhaar','splitBills','budget','reports','loans'].includes(upgradeContext.page))ensureOneLifeTools(upgradeContext);if(page==='ask')ensureAskCommandUi();updateNotificationBell();if(window.OneAnalytics)window.OneAnalytics.trackPage(page);if(page!=='overview'&&page!=='tasks'&&page!=='planner')c.insertAdjacentHTML('afterbegin',backHomeButton());observeCollectionLoadMore(c);if(page==='ask'){const currentChat=document.querySelector('#chat-messages');if(currentChat){currentChat.dataset.followBottom=chatWasAtBottom?'true':'false';currentChat.addEventListener('scroll',()=>{currentChat.dataset.followBottom=String(currentChat.scrollHeight-currentChat.clientHeight-currentChat.scrollTop<48)},{passive:true});if(chatWasAtBottom)scrollChatToBottom();else currentChat.scrollTop=previousChatTop;}}document.querySelector('.floating-create-button')?.remove();/* Home stays focused: create actions live inside their relevant sections/pages. */}catch(err){console.warn("Operation failed; diagnostic details redacted.");const c=document.querySelector('#page-content');if(c)c.innerHTML='<section class="card"><h2>Workspace could not load</h2><p>Refresh the page. If this continues, export your backup before clearing browser data, then share the browser console error.</p><small></small></section>';const msg=document.querySelector('#page-content small');if(msg)msg.textContent=String(err?.message||err)}}
function closeQuickAddMenu(){
 const root=document.querySelector('#modal-root');
 root?.querySelector('.create-radial-backdrop')?.remove();
 root?.querySelector('.create-radial-menu')?.remove();
 const fab=document.querySelector('.floating-create-button');
 if(fab){fab.classList.remove('is-open');fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-label','Create new item');fab.innerHTML='<span aria-hidden="true">＋</span> Create'}
}
function openQuickAdd(){
 const root=document.querySelector('#modal-root');
 const fab=document.querySelector('.floating-create-button');
 if(!root||!fab)return;
 if(root.querySelector('.create-radial-menu')){closeQuickAddMenu();return}
 const rect=fab.getBoundingClientRect();
 const radiusX=Math.min(138,Math.max(104,(window.innerWidth-88)/2));
 const radiusY=112;
 const centerX=window.innerWidth>760?Math.min(rect.left+rect.width/2,window.innerWidth-radiusX-40):rect.left+rect.width/2;
 const options=[
  {action:'new-knowledge-entry',icon:'✧',label:'Note',hint:'Knowledge Entry'},
  {action:'new-task',icon:'☑',label:'Task',hint:'Add a task'},
  {action:'new-study',icon:'📚',label:'Study',hint:'Study session'},
  {action:'new-expense',icon:oneCurrencySymbol(),label:'Money',hint:'Money record'},
  {action:'new-project',icon:'▣',label:'Project',hint:'Create project'},
  {action:'quick-add-upload',icon:'↥',label:'Upload',hint:'Upload PDF or image'}
 ];
 const angles=[160,132,104,76,48,20];
 const menu=document.createElement('div');
 menu.className='create-radial-menu';
 menu.setAttribute('role','menu');
 menu.setAttribute('aria-label','Create something');
 menu.style.left=centerX+'px';
 menu.style.top=rect.top+'px';
 menu.innerHTML=options.map((o,i)=>{
  const radians=angles[i]*Math.PI/180;
  const x=Math.round(Math.cos(radians)*radiusX);
  const y=Math.round(Math.sin(radians)*radiusY);
  return `<button type="button" class="create-radial-option" role="menuitem" data-action="${o.action}" aria-label="${o.hint}" title="${o.hint}" style="--arc-x:${x}px;--arc-y:${y}px;--arc-delay:${i*55}ms"><span class="create-radial-icon" aria-hidden="true">${o.icon}</span><span class="create-radial-label">${o.label}</span></button>`;
 }).join('');
 const backdrop=document.createElement('div');
 backdrop.className='create-radial-backdrop';
 backdrop.setAttribute('aria-hidden','true');
 root.querySelector('.create-radial-backdrop')?.remove();
 root.appendChild(backdrop);
 root.appendChild(menu);
 if(!root.querySelector('#quick-add-file-upload')){
  const storage=document.createElement('div');
  storage.className='create-quick-upload-storage';
  storage.innerHTML='<input id="quick-add-file-upload" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,.gif,.bmp,.tif,.tiff,application/pdf,image/*" multiple hidden><div id="quick-add-upload-status" role="status" aria-live="polite">Choose a PDF or image (up to 12 MB each).</div>';
  root.appendChild(storage);
 }
 fab.classList.add('is-open');
 fab.setAttribute('aria-expanded','true');
 fab.setAttribute('aria-label','Close create menu');
 fab.innerHTML='<span aria-hidden="true">×</span> Close';
}function smartWeekSummary(){
 const end=today(),startDate=new Date(end+'T00:00:00');startDate.setDate(startDate.getDate()-6);
 const start=startDate.getFullYear()+'-'+String(startDate.getMonth()+1).padStart(2,'0')+'-'+String(startDate.getDate()).padStart(2,'0');
 const inRange=date=>!!date&&date>=start&&date<=end;
 const expenses=(data.expenses||[]).filter(e=>inRange(e.date));
 const sum=kind=>expenses.filter(e=>(e.kind||'expense')===kind).reduce((total,e)=>total+Number(e.amount||0),0);
 const completed=(data.tasks||[]).filter(t=>t.done&&Number(t.completedAt||0)>=startDate.getTime()).length;
 const overdue=(data.tasks||[]).filter(t=>!t.done&&t.due&&t.due<end).length;
 const dueSoon=(data.tasks||[]).filter(t=>!t.done&&t.due&&t.due>=end&&t.due<=addDaysToDate(end,7)).length;
 return {start,end,spent:sum('expense'),income:sum('income'),completed,overdue,dueSoon};
}
function habitDateKeys(habit){
 const values=Array.isArray(habit.completedDates)?habit.completedDates:Array.isArray(habit.logs)?habit.logs.filter(x=>x&&x.completed).map(x=>x.date):[];
 return [...new Set(values.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(String(x))))].sort();
}
function habitScheduledOn(habit,date){
 const day=new Date(date+'T12:00:00').getDay(),schedule=habit.schedule||'daily';
 return schedule==='daily'||(schedule==='weekdays'&&day>=1&&day<=5)||(schedule==='weekends'&&(day===0||day===6));
}
function habitFreezeDates(habit){
 return Array.isArray(habit.streakFreezes)?habit.streakFreezes.filter(item=>item&&/^\d{4}-\d{2}-\d{2}$/.test(String(item.date||''))):[];
}
function habitIsFrozen(habit,date){return habitFreezeDates(habit).some(item=>item.date===date)}
function habitStreak(habit,from=today()){
 const dates=new Set(habitDateKeys(habit)),freezes=new Set(habitFreezeDates(habit).map(item=>item.date));
 let cursor=(dates.has(from)||freezes.has(from))?from:addDaysToDate(from,-1),count=0,guard=0;
 while(guard++<3660){
  if(!habitScheduledOn(habit,cursor)){cursor=addDaysToDate(cursor,-1);continue}
  if(dates.has(cursor)||freezes.has(cursor)){count++;cursor=addDaysToDate(cursor,-1);continue}
  break;
 }
 return count;
}
function habitBestStreak(habit,through=today()){
 const dates=habitDateKeys(habit),freezes=habitFreezeDates(habit),all=dates.concat(freezes.map(item=>item.date)).sort();
 const start=all[0]||through;let best=0,current=0;
 for(let date=start;date<=through;date=addDaysToDate(date,1)){
  if(!habitScheduledOn(habit,date))continue;
  if(dates.includes(date)||habitIsFrozen(habit,date)){current++;best=Math.max(best,current)}
  else current=0;
 }
 return best;
}
function habitAnalyticsMarkup(habits){
 if(!habits.length)return '';
 const now=today(),month=now.slice(0,7),monthStart=month+'-01';
 const end=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
 let scheduled=0,completed=0,recovered=0,missed=0,best=0,active=0;
 const weekdayMisses=[0,0,0,0,0,0,0],ranked=[];
 habits.forEach(h=>{
  const dates=new Set(habitDateKeys(h)),freezes=new Set(habitFreezeDates(h).map(item=>item.date));
  let hScheduled=0,hDone=0,hRecovered=0,hMissed=0;
  for(let day=1;day<=Math.min(end,Number(now.slice(8,10)));day++){
   const date=month+'-'+String(day).padStart(2,'0');
   if(!habitScheduledOn(h,date))continue;
   hScheduled++;
   if(dates.has(date))hDone++;
   else if(freezes.has(date))hRecovered++;
   else if(date<now){hMissed++;weekdayMisses[new Date(date+'T12:00:00').getDay()]++}
  }
  scheduled+=hScheduled;completed+=hDone;recovered+=hRecovered;missed+=hMissed;
  const b=habitBestStreak(h,now),a=habitStreak(h,now);best=Math.max(best,b);active=Math.max(active,a);
  ranked.push({name:h.title||h.name||'Habit',rate:hScheduled?Math.round(hDone/hScheduled*100):0,done:hDone,scheduled:hScheduled});
 });
 ranked.sort((a,b)=>b.rate-a.rate||b.done-a.done);
 const consistency=scheduled?Math.round(completed/scheduled*100):0;
 const peak=weekdayMisses.indexOf(Math.max(...weekdayMisses));
 const weekdayLabels=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const top=ranked[0];
 return '<section class="habit-analytics-panel" style="display:grid;gap:14px;padding:16px;border:1px solid var(--today-line,var(--k-line,#deded8));border-radius:16px;background:var(--today-card,var(--k-card,#fff))"><header style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><p class="eyebrow">YOUR HABIT INSIGHTS</p><h2 style="margin:3px 0;font-size:17px">Progress at a glance</h2><small>'+new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1).toLocaleDateString(oneMoneyPreferences().locale||undefined,{month:'long',year:'numeric'})+'</small></div><span style="font-size:10px;font-weight:750">This month</span></header><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px" class="habit-analytics-stats">'+[[consistency+'%','Consistency'],[completed,'Check-ins'],[best,'Best streak'],[active,'Active streak']].map(item=>'<article style="display:grid;gap:4px;padding:11px 9px;border-radius:11px;background:var(--today-surface,var(--k-bg,#f5f6f2))"><b style="font-size:21px">'+item[0]+'</b><small>'+item[1]+'</small></article>').join('')+'</div><div style="display:grid;gap:8px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b style="font-size:11px">Scheduled days</b><span style="font-size:10px">'+completed+' completed · '+recovered+' recovered · '+missed+' missed</span></div><div style="display:flex;height:9px;overflow:hidden;border-radius:99px;background:var(--today-surface,var(--k-bg,#f5f6f2))"><i style="width:'+(scheduled?completed/scheduled*100:0)+'%;background:#5b9a70"></i><i style="width:'+(scheduled?recovered/scheduled*100:0)+'%;background:#9b80d0"></i></div></div><div style="display:grid;gap:4px;padding:11px 12px;border-radius:11px;background:var(--today-surface,var(--k-bg,#f5f6f2))"><b style="font-size:12px">'+(missed?weekdayLabels[peak]+' is your most-missed day':'Great consistency so far')+'</b><span style="font-size:10px">'+(missed?weekdayMisses[peak]+' missed check-in'+(weekdayMisses[peak]===1?'':'s')+' fell on '+weekdayLabels[peak]+'.':'No missed scheduled days this month yet.')+'</span></div>'+(top?'<div style="display:grid;gap:4px;padding:11px 12px;border-radius:11px;background:var(--today-surface,var(--k-bg,#f5f6f2))"><span style="font-size:10px">Most consistent habit</span><b style="font-size:12px">'+esc(top.name)+'</b><small>'+top.rate+'% · '+top.done+'/'+top.scheduled+' check-ins</small></div>':'')+'<p style="margin:0;font-size:10px;line-height:1.5">Freeze days protect a streak but are not included as completed check-ins in the consistency percentage.</p></section>';
}
function saveWellnessCheckin(form){return window.OneHabits?.saveWellness(form,{data:data,today:today,addDaysToDate:addDaysToDate,esc:esc,uid:uid,persist:persist,render:render,toast:toast,habitDateKeys:habitDateKeys,habitStreak:habitStreak,habitFreezeDates:habitFreezeDates,habitIsFrozen:habitIsFrozen,dateFmt:dateFmt,habitAnalyticsMarkup:habitAnalyticsMarkup,smartWeekSummary:smartWeekSummary,habitScheduledOn:habitScheduledOn,money:money,smartProjectProgress:smartProjectProgress})}
function wellnessTrackerMarkup(){return window.OneHabits?.page({data:data,today:today,addDaysToDate:addDaysToDate,esc:esc,uid:uid,persist:persist,render:render,toast:toast,habitDateKeys:habitDateKeys,habitStreak:habitStreak,habitFreezeDates:habitFreezeDates,habitIsFrozen:habitIsFrozen,dateFmt:dateFmt,habitAnalyticsMarkup:habitAnalyticsMarkup,smartWeekSummary:smartWeekSummary,habitScheduledOn:habitScheduledOn,money:money,smartProjectProgress:smartProjectProgress})||'<section class="card">Loading habits…</section>'}
 function habitPage(){return window.OneHabits?.page({data:data,today:today,addDaysToDate:addDaysToDate,esc:esc,uid:uid,persist:persist,render:render,toast:toast,habitDateKeys:habitDateKeys,habitStreak:habitStreak,habitFreezeDates:habitFreezeDates,habitIsFrozen:habitIsFrozen,dateFmt:dateFmt,habitAnalyticsMarkup:habitAnalyticsMarkup,smartWeekSummary:smartWeekSummary,habitScheduledOn:habitScheduledOn,money:money,smartProjectProgress:smartProjectProgress})||'<section class="card">Habits are loading…</section>'}
// Weekly Review implementation lives in habits.js and reuses const week=smartWeekSummary(); It includes Completed tasks, Next 7 days, Spending breakdown, and Project progress.
function weeklyReviewPage(){return window.OneHabits?.weekly({data:data,today:today,addDaysToDate:addDaysToDate,esc:esc,uid:uid,persist:persist,render:render,toast:toast,habitDateKeys:habitDateKeys,habitStreak:habitStreak,habitFreezeDates:habitFreezeDates,habitIsFrozen:habitIsFrozen,dateFmt:dateFmt,habitAnalyticsMarkup:habitAnalyticsMarkup,smartWeekSummary:smartWeekSummary,habitScheduledOn:habitScheduledOn,money:money,smartProjectProgress:smartProjectProgress})||'<section class="card">Weekly review is loading…</section>'}
function addDaysToDate(date,days){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));if(!match)return String(date||'');
 const d=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])));if(!Number.isFinite(d.getTime()))return String(date||'');
 d.setUTCDate(d.getUTCDate()+Number(days||0));
 return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0');
}
function smartProjectProgress(){
 return (data.projects||[]).filter(p=>(p.status||'In progress')!=='Completed').map(project=>{
  const tasks=(data.tasks||[]).filter(t=>t.projectId===project.id),done=tasks.filter(t=>t.done).length;
  return {project,total:tasks.length,done,percent:tasks.length?Math.round(done/tasks.length*100):0};
 }).sort((a,b)=>(a.project.targetDate||'9999').localeCompare(b.project.targetDate||'9999')).slice(0,3);
}
function upcomingUdhaar(){
 const rows=(data.expenses||[]).filter(e=>['lent','borrowed'].includes(e.kind)&&e.dueDate&&e.dueDate<=addDaysToDate(today(),7));
 return rows.filter(entry=>{
  const same=(data.expenses||[]).filter(e=>normalizeLoanPerson(e.person)===normalizeLoanPerson(entry.person)&&((entry.kind==='lent'&&['lent','lent_repayment'].includes(e.kind))||(entry.kind==='borrowed'&&['borrowed','borrowed_repayment'].includes(e.kind))));
  const original=same.filter(e=>e.kind===entry.kind).reduce((n,e)=>n+Number(e.amount||0),0);
  const repaid=same.filter(e=>e.kind===(entry.kind==='lent'?'lent_repayment':'borrowed_repayment')).reduce((n,e)=>n+Number(e.amount||0),0);
  return original-repaid>0;
 }).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,4);
}
function oneWelcomeGreeting(){
 const account=activeWorkspaceUserId||'guest';
 const key='one-last-visit-'+account,sessionKey='one-session-welcomed-'+account;
 let lastVisit='';try{lastVisit=localStorage.getItem(key)||''}catch(_){}
 let first=!lastVisit;
 try{if(sessionStorage.getItem(sessionKey))first=false;else sessionStorage.setItem(sessionKey,'1')}catch(_){}
 try{localStorage.setItem(key,new Date().toISOString())}catch(_){}
 const name=cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'';
 return {heading:first?'Welcome to One':'Good to see you again',name};
}
function homeAttentionSection(){
 const todayKey=today(),openTasks=(data.tasks||[]).filter(t=>!t.done&&t.due&&t.due<todayKey).sort((a,b)=>a.due.localeCompare(b.due));
 const loanGroups=new Map();
 for(const entry of (data.expenses||[])){
  if(!['lent','borrowed','lent_repayment','borrowed_repayment'].includes(entry.kind))continue;
  const kind=entry.kind==='lent'||entry.kind==='lent_repayment'?'lent':'borrowed',person=String(entry.person||'Unknown').trim()||'Unknown',key=kind+'|'+normalizeLoanPerson(person);
  const row=loanGroups.get(key)||{kind,person,principal:0,repaid:0,overdueDate:''};
  if(entry.kind===kind){row.principal+=Number(entry.amount||0);if(entry.dueDate&&entry.dueDate<todayKey&&(!row.overdueDate||entry.dueDate<row.overdueDate))row.overdueDate=entry.dueDate}
  else row.repaid+=Number(entry.amount||0);
  loanGroups.set(key,row);
 }
 const overdueLoans=[...loanGroups.values()].map(row=>({...row,balance:Math.max(0,row.principal-row.repaid)})).filter(row=>row.balance>0.009&&row.overdueDate).sort((a,b)=>a.overdueDate.localeCompare(b.overdueDate));
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim().toLowerCase();
 const pendingSplits=(data.splitBills||[]).map(bill=>{
  const ledger=(data.expenses||[]).filter(e=>e.splitBillId===bill.id),payerIsUser=String(bill.payer||'').trim().toLowerCase()===userName||String(bill.payer||'').trim().toLowerCase()==='you';
  const outstanding=(bill.participants||[]).reduce((total,participant)=>{
   const isUser=String(participant.name||'').trim().toLowerCase()===userName||String(participant.name||'').trim().toLowerCase()==='you';
   if(payerIsUser&&isUser)return total;
   const person=payerIsUser?participant.name:bill.payer,records=ledger.filter(e=>String(e.person||'')===String(person||''));
   const lent=records.filter(e=>e.kind==='lent').reduce((n,e)=>n+Number(e.amount||0),0)-records.filter(e=>e.kind==='lent_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
   const borrowed=records.filter(e=>e.kind==='borrowed').reduce((n,e)=>n+Number(e.amount||0),0)-records.filter(e=>e.kind==='borrowed_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
   return total+(payerIsUser?Math.max(0,lent):isUser?Math.max(0,borrowed):0);
  },0);
  return {...bill,outstanding,payerIsUser};
 }).filter(bill=>bill.outstanding>0.009).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const count=openTasks.length+overdueLoans.length+pendingSplits.length;
 return '<section class="card home-attention" aria-labelledby="home-attention-title"><div class="home-section-heading"><div><div class="eyebrow">YOUR NEXT STEPS</div><h2 id="home-attention-title">Up next</h2><p class="muted">'+(count?count+' to check':'You’re all caught up. Anything important will appear here.')+'</p></div>'+(count?'<span class="tag amber">'+count+' pending</span>':'<span class="tag green">All clear</span>')+'</div>'+
  (openTasks.length?'<div class="home-attention-group"><div class="home-attention-label"><b>Overdue tasks</b><span>'+openTasks.length+'</span></div><div class="list">'+openTasks.slice(0,3).map(taskRow).join('')+'</div>'+(openTasks.length>3?'<button class="btn small" type="button" data-action="go-planner">View '+(openTasks.length-3)+' more tasks →</button>':'')+'</div>':'')+
  (overdueLoans.length?'<div class="home-attention-group"><div class="home-attention-label"><b>Overdue repayments</b><span>'+overdueLoans.length+'</span></div><div class="list">'+overdueLoans.slice(0,3).map(row=>'<div class="list-item"><div class="list-copy"><b>'+(row.kind==='lent'?esc(row.person)+' owes you':'You owe '+esc(row.person))+'</b><small>Due '+dateFmt(row.overdueDate)+' · Outstanding balance</small></div><b>'+money(row.balance)+'</b></div>').join('')+'</div><button class="btn small" type="button" data-action="go-udhaar">Review Loans & Repayments →</button></div>':'')+
  (pendingSplits.length?'<div class="home-attention-group"><div class="home-attention-label"><b>Pending split-bill settlements</b><span>'+pendingSplits.length+'</span></div><div class="list">'+pendingSplits.slice(0,3).map(bill=>'<div class="list-item"><div class="list-copy"><b>'+esc(bill.title||'Group bill')+'</b><small>'+(bill.payerIsUser?'Others owe you':'You owe '+esc(bill.payer))+' · '+dateFmt(bill.date)+'</small></div><b>'+money(bill.outstanding)+'</b></div>').join('')+'</div><button class="btn small" type="button" data-action="go-split-bills">View bills →</button></div>':'')+
 '</section>';
}
function dailyBriefingMarkup(todayDate){
 const tasks=(data.tasks||[]).filter(t=>!t.done),overdue=tasks.filter(t=>t.due&&t.due<todayDate).sort((x,y)=>x.due.localeCompare(y.due)),todayTasks=tasks.filter(t=>t.due===todayDate).sort((x,y)=>({high:0,urgent:0,medium:1,normal:2,low:3}[String(x.priority||'').toLowerCase()]??2)-({high:0,urgent:0,medium:1,normal:2,low:3}[String(y.priority||'').toLowerCase()]??2)),tomorrow=addDaysToDate(todayDate,1),reminders=tasks.filter(t=>(t.isReminder||t.taskType==='reminder')&&t.due&&t.due>=todayDate&&t.due<=tomorrow).sort((x,y)=>(x.due+' '+(x.reminderTime||'09:00')).localeCompare(y.due+' '+(y.reminderTime||'09:00'))),docExpiries=(data.documents||[]).filter(d=>d.expiresOn&&d.expiresOn>=todayDate&&d.expiresOn<=addDaysToDate(todayDate,30)).sort((x,y)=>x.expiresOn.localeCompare(y.expiresOn)),projectDeadlines=(data.projects||[]).filter(p=>p.targetDate&&p.targetDate>=todayDate&&p.targetDate<=addDaysToDate(todayDate,7)&&!p.completed&&!p.archived&&String(p.status||'').toLowerCase()!=='completed').sort((x,y)=>x.targetDate.localeCompare(y.targetDate)),spent=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense'&&e.date===todayDate).reduce((n,e)=>n+Number(e.amount||0),0);
 const items=[];
 overdue.slice(0,2).forEach(t=>items.push({icon:'!',tone:'urgent',title:t.title,meta:'Overdue · '+dateFmt(t.due),page:'tasks'}));
 todayTasks.slice(0,2).forEach(t=>items.push({icon:'✓',tone:'today',title:t.title,meta:'Due today'+(t.time?' · '+t.time:''),page:'tasks'}));
 if(!todayTasks.length&&!overdue.length)items.push({icon:'✓',tone:'calm',title:'No overdue or due-today tasks',meta:'You have room to focus on what matters.',page:'tasks'});
 reminders.slice(0,2).forEach(t=>items.push({icon:'⏰',tone:'reminder',title:t.title,meta:(t.due===todayDate?'Today':'Tomorrow')+' · '+(t.reminderTime||'09:00'),page:'tasks'}));
 docExpiries.slice(0,1).forEach(d=>items.push({icon:'▤',tone:'document',title:d.name||d.title||'Document renewal',meta:'Expires '+dateFmt(d.expiresOn),page:'vault'}));
 projectDeadlines.slice(0,1).forEach(p=>items.push({icon:'▱',tone:'project',title:p.name||'Project deadline',meta:'Target '+dateFmt(p.targetDate),page:'projects'}));
 const summary=overdue.length?overdue.length+' overdue':todayTasks.length?todayTasks.length+' due today':'No urgent tasks';
 return '<section class="today-card daily-briefing" aria-label="Daily briefing"><header><div><h2>✦ Your daily briefing</h2><p>What deserves your attention today</p></div><span>'+esc(summary)+'</span></header><div class="daily-briefing-highlights"><div><b>'+todayTasks.length+'</b><small>Due today</small></div><div><b>'+reminders.length+'</b><small>Reminders today & tomorrow</small></div><div><b>'+money(spent)+'</b><small>Spent today</small></div></div><div class="daily-briefing-list">'+items.slice(0,5).map(item=>'<button type="button" class="daily-briefing-item tone-'+item.tone+'" data-page="'+item.page+'"><span class="daily-briefing-icon" aria-hidden="true">'+item.icon+'</span><span class="daily-briefing-copy"><b>'+esc(item.title)+'</b><small>'+esc(item.meta)+'</small></span><span class="daily-briefing-arrow" aria-hidden="true">↗</span></button>').join('')+'</div><footer><span>Based on your saved tasks, reminders, documents and expenses.</span><button type="button" data-page="tasks">Review day →</button></footer></section>';
}
function overview(){
 const greeting=oneWelcomeGreeting(),todayDate=today(),month=todayDate.slice(0,7);
 const open=(data.tasks||[]).filter(t=>!t.done);
 const due=open.filter(t=>t.due&&t.due>=todayDate).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
 const overdue=open.filter(t=>t.due&&t.due<todayDate).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,2);
 const localDateKey=value=>{const d=new Date(Number(value));return Number.isFinite(d.getTime())?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):''};
 const completedToday=(data.tasks||[]).filter(t=>localDateKey(t.completedAt||t.lastCompletedAt)===todayDate);
 const todayTaskMap=new Map();
 (data.tasks||[]).filter(t=>t.due===todayDate).forEach(t=>todayTaskMap.set(t.id,t));
 completedToday.forEach(t=>todayTaskMap.set(t.id,t));
 const todayTaskTotal=todayTaskMap.size,todayTaskDone=[...todayTaskMap.values()].filter(t=>localDateKey(t.completedAt||t.lastCompletedAt)===todayDate).length;
 const todayProgressPct=todayTaskTotal?Math.round(todayTaskDone/todayTaskTotal*100):0;
 const todayProgressMessage=todayTaskTotal===0?'Choose one useful task to get started.':todayTaskDone===todayTaskTotal?'You’re done for today. You can stop here.':(todayTaskTotal-todayTaskDone)+' task'+(todayTaskTotal-todayTaskDone===1?'':'s')+' left in today’s plan.';
 
 const spend=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense'&&e.date?.startsWith(month)).reduce((n,e)=>n+Number(e.amount||0),0);
 const budget=(data.moneyBudgets||[]).find(x=>x.month===month),baseLimit=baseMonthlyBudgetForMonth(month,budget,data.moneySettings,today().slice(0,7)),limit=baseLimit+(Array.isArray(budget?.adjustments)?budget.adjustments.reduce((n,x)=>n+Math.max(0,Number(x.amount)||0),0):0),budgetPct=limit?Math.min(100,Math.round(spend/limit*100)):0;
 const unpaid=(data.upcomingBills||[]).filter(b=>!b.paid),billTotal=unpaid.reduce((n,b)=>n+Math.max(0,Number(b.amount)||0),0);
 const balance=Number(data.moneySettings?.currentBalance),hasBalance=data.moneySettings?.currentBalance!==null&&data.moneySettings?.currentBalance!==''&&Number.isFinite(balance);
 const safe=hasBalance?balance-billTotal:null,followups=(data.expenses||[]).filter(e=>['lent','borrowed'].includes(e.kind)&&e.dueDate&&e.dueDate<=addDaysToDate(todayDate,7)).map(entry=>{const related=(data.expenses||[]).filter(e=>e.person===entry.person&&((entry.kind==='lent'&&['lent','lent_repayment'].includes(e.kind))||(entry.kind==='borrowed'&&['borrowed','borrowed_repayment'].includes(e.kind))));const principal=related.filter(e=>e.kind===entry.kind).reduce((n,e)=>n+Number(e.amount||0),0),repaid=related.filter(e=>e.kind===(entry.kind==='lent'?'lent_repayment':'borrowed_repayment')).reduce((n,e)=>n+Number(e.amount||0),0);return {...entry,amount:Math.max(0,principal-repaid)}}).filter(e=>e.amount>0.009).sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate)));
 const tasksMarkup=due.length?due.map(t=>'<article class="today-task-row"><button type="button" class="today-task-check" data-action="toggle-task" data-id="'+esc(t.id)+'" aria-label="Complete '+esc(t.title)+'">○</button><span class="today-task-copy"><b>'+esc(t.title)+'</b><small>'+esc(t.due?dateFmt(t.due):'No due date')+(t.priority?' · '+esc(t.priority):'')+'</small></span><span class="today-task-time">'+(t.time?esc(t.time):'Upcoming')+'</span></article>').join(''):'<p class="today-empty">Nothing scheduled. You’re clear for now.</p>';
 const followMarkup=followups.length?followups.slice(0,2).map(x=>'<article class="today-follow-row"><span class="today-follow-avatar" aria-hidden="true">'+esc((x.person||'?').slice(0,1).toUpperCase())+'</span><span class="today-task-copy"><b>'+esc(x.person||'Contact')+'</b><small>'+(x.kind==='lent'?'They owe you':'You owe them')+' · Due '+dateFmt(x.dueDate)+'</small></span><strong>'+money(x.amount)+'</strong></article>').join(''):'<p class="today-empty">No repayments due in the next 7 days.</p>';
 const todaySpend=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense'&&e.date===todayDate).reduce((n,e)=>n+Number(e.amount||0),0);
 const reminders=open.filter(t=>(t.isReminder||t.taskType==='reminder')&&t.due&&t.due>=todayDate).sort((a,b)=>(a.due+' '+(a.reminderTime||'09:00')).localeCompare(b.due+' '+(b.reminderTime||'09:00'))).slice(0,3);
 const reminderMarkup=reminders.length?reminders.map(t=>'<article class="today-task-row"><span class="today-task-alert" aria-hidden="true">⏰</span><span class="today-task-copy"><b>'+esc(t.title)+'</b><small>'+dateFmt(t.due)+' · '+esc(t.reminderTime||'09:00')+'</small></span></article>').join(''):'<p class="today-empty">No upcoming reminders. Add one from Ask One or Tasks.</p>';
 const dateLabel=new Date(todayDate+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});

 const monthExpenses=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense'&&String(e.date||'').startsWith(month));
 const monthCompleted=(data.tasks||[]).filter(t=>{const stamp=t.completedAt||t.lastCompletedAt;if(!stamp)return false;const d=new Date(Number(stamp));return Number.isFinite(d.getTime())&&d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')===month;}).length;
 const expenseGroups=new Map();monthExpenses.forEach(e=>{const label=String(e.category||e.title||e.description||'Other').trim()||'Other';expenseGroups.set(label,(expenseGroups.get(label)||0)+Math.max(0,Number(e.amount)||0));});
 const topExpense=[...expenseGroups.entries()].sort((a,b)=>b[1]-a[1])[0];
 const longestStreak=Math.max(0,...(data.habits||[]).map(h=>habitBestStreak(h,todayDate)));
 const recapMonth=new Date(todayDate+'T12:00:00').toLocaleDateString(undefined,{month:'long'});
 const recapText=recapMonth+' Recap: '+monthCompleted+' Tasks Done, Top Expense: '+(topExpense?topExpense[0]+' ('+money(topExpense[1])+')':'No expenses logged')+', Longest Streak: '+longestStreak+' Days! · Made with OneBuddy';

 return `<div class="home-dashboard today-mobile-dashboard">
  <section class="today-greeting"><div class="today-greeting-top"><div><p class="today-date">${esc(dateLabel)}</p><h1>${esc(greeting.heading)}${greeting.name?', '+esc(greeting.name):''}</h1></div><button type="button" class="today-search-launch" data-page="search" aria-label="Search everything in One"><span aria-hidden="true">⌕</span><span>Search anything</span><kbd>Ctrl K</kbd></button></div></section>\n  <section class="today-card today-progress-card" aria-label="Today’s progress">
   <header><div><h2>Today’s progress</h2><p>${todayProgressMessage}</p></div><strong>${todayProgressPct}%</strong></header>
   <div class="today-progress-track" role="progressbar" aria-label="Tasks completed today" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${todayProgressPct}"><span style="width:${todayProgressPct}%"></span></div>
   <footer><span>${todayTaskDone} of ${todayTaskTotal} completed</span><button type="button" data-page="tasks">${todayTaskTotal&&todayTaskDone===todayTaskTotal?'Review completed tasks':'Open today’s plan'} →</button></footer>
  </section>
  <div id="daily-briefing-panel" hidden>${dailyBriefingMarkup(todayDate)}</div>
  <section class="today-stat-grid today-hero-stats" aria-label="Your day at a glance">
   <button type="button" class="stat-card" data-page="tasks"><span class="stat-card-top"><span class="stat-label">Tasks remaining</span><span class="stat-icon" aria-hidden="true">✓</span></span><strong class="stat-number">${open.length}</strong><span class="stat-note">${overdue.length} overdue</span></button>
   <button type="button" class="stat-card" data-action="show-daily-briefing" aria-controls="daily-briefing-panel" aria-expanded="false"><span class="stat-card-top"><span class="stat-label">Daily briefing</span><span class="stat-icon" aria-hidden="true">✦</span></span><strong class="stat-number">✦</strong></button>
   <button type="button" class="stat-card" data-page="expenses"><span class="stat-card-top"><span class="stat-label">Spent today</span><span class="stat-icon" aria-hidden="true">${esc(oneCurrencySymbol())}</span></span><strong class="stat-number">${money(todaySpend)}</strong></button>
   <button type="button" class="stat-card" data-page="vault"><span class="stat-card-top"><span class="stat-label">Documents</span><span class="stat-icon" aria-hidden="true">▣</span></span><strong class="stat-number">${(data.documents||[]).length}</strong></button>
  </section>
  <section class="today-card today-up-next" aria-label="Today's priorities">
   <header><h2>Today's priorities</h2><span>${due.length+overdue.length}</span></header>
   ${overdue.map(t=>'<article class="today-task-row is-overdue"><span class="today-task-alert">!</span><span class="today-task-copy"><b>'+esc(t.title)+'</b><small>Overdue · '+dateFmt(t.due)+'</small></span></article>').join('')}
   ${tasksMarkup}
   <button type="button" class="today-view-all" data-page="tasks">View all tasks →</button>
  </section>
  ${reminders.length?`<section class="today-card today-reminders" aria-label="Upcoming reminders"><header><h2>Reminders</h2><span>${reminders.length}</span></header>${reminderMarkup}<button type="button" class="today-view-all" data-action="open-notifications">View all →</button></section>`:""}
  <section class="today-ask" aria-label="Ask One">
   <form class="home-brain-search today-ask-form" id="home-brain-search"><span class="today-ask-spark" aria-hidden="true">✦</span><input id="home-brain-query" aria-label="Ask One or log an expense" placeholder="Ask a question or type 'Spent ₹50 on coffee'" autocomplete="off"><button type="submit" class="today-ask-submit">Ask</button></form>

  </section>
  <section class="today-quick-grid" aria-label="Quick actions">
   <button type="button" data-action="new-task"><span class="today-quick-icon" aria-hidden="true">+</span><b>Add task</b></button>
   <button type="button" data-action="new-expense"><span class="today-quick-icon" aria-hidden="true">${esc(oneCurrencySymbol())}</span><b>Log expense</b></button>
   <button type="button" data-action="new-note"><span class="today-quick-icon" aria-hidden="true">▤</span><b>Save note</b></button>
   <button type="button" data-action="quick-add-upload"><span class="today-quick-icon" aria-hidden="true">↑</span><b>Upload</b></button>
  </section>
  <section class="today-card today-money-card">
   <header><div><h2>Money pulse</h2><p>Spent in ${esc(new Date(todayDate+'T12:00:00').toLocaleDateString(undefined,{month:'short'}))}</p></div><strong>${money(spend)}</strong></header>
   ${limit?'<div class="today-budget-track"><span style="width:'+budgetPct+'%"></span></div>':''}
   <footer><span>${limit?money(Math.max(0,limit-spend))+' left in '+money(limit)+' budget':'No monthly budget set'}</span><button type="button" data-page="expenses">Money details ↗</button></footer>
   ${safe!==null?'<p class="today-safe-spend">Safe to spend: <b>'+money(safe)+'</b> <small>after unpaid bills</small></p>':''}
  </section>
  ${followups.length?`<section class="today-card today-followups"><header><h2>Loans & repayments</h2><span>${followups.length}</span></header>${followMarkup}<button type="button" class="today-view-all" data-action="go-udhaar">Open Loans & Repayments →</button></section>`:""}
  <section class="today-card today-monthly-recap" aria-label="Monthly recap">
   <header><div><h2>${esc(recapMonth)} recap</h2><p>Your month, in a few highlights.</p></div><span class="today-recap-spark" aria-hidden="true">✦</span></header>
   <div class="today-recap-stats"><div><strong>${monthCompleted}</strong><span>Tasks done</span></div><div><strong>${topExpense?money(topExpense[1]):'—'}</strong><span>Top expense · ${esc(topExpense?topExpense[0]:'No data')}</span></div><div><strong>${longestStreak} days</strong><span>Longest habit streak</span></div></div>
   <button type="button" class="today-view-all" data-action="share-monthly-recap" data-recap="${esc(recapText)}">Share monthly story ↗</button>
  </section>
 </div>`;
}
async function autoProcessDocumentInsights(id){
 const current=(data.documents||[]).find(x=>x.id===id);if(!current||current.ocrStatus==='failed'||!String(current.extractedText||'').trim()||/^\[No readable text/.test(current.extractedText))return;
 const suggestions=oneExtractActionCandidates(current.extractedText,current.name||'Uploaded document');current.expiryCandidates=oneExtractExpiryCandidates(current.extractedText);if(current.expiryCandidates.length)persist();
 if(suggestions.length){
  current.detectedActionItems=suggestions.map(item=>({...item}));
  current.actionItemsDetectedAt=Date.now();persist();
  if(page==='vault'){window.oneActionReview={kind:'document',id,suggestions};const rows=suggestions.map((x,i)=>'<label class="field full" style="display:flex;align-items:flex-start;gap:10px"><input type="checkbox" name="oneActionPick" value="'+i+'" checked style="width:auto;margin-top:4px"><span><b>'+esc(x.title)+'</b><small class="muted" style="display:block">'+(x.due?'Suggested due date · '+dateFmt(x.due):'No clear date detected')+'</small></span></label>').join('');modal('Review detected tasks & dates','<p class="muted">One found '+suggestions.length+' possible task(s) or important date(s) in '+esc(current.name)+'. Confirm before adding anything to your planner.</p>'+rows,'Create selected tasks')}
 }
}
function openVaultResult(id){
 const doc=(data.documents||[]).find(x=>x.id===id);
 if(doc){page='vault';window.vaultDocumentQuery='';render();requestAnimationFrame(()=>document.getElementById('vault-document-'+CSS.escape(id))?.scrollIntoView({behavior:'smooth',block:'center'}));return}
 const note=(data.notes||[]).find(x=>x.id===id);
 if(note){page='notes';window.noteQuery=note.title||'';render();return}
 const task=(data.tasks||[]).find(x=>x.id===id);
 if(task){page='planner';render();requestAnimationFrame(()=>openForm('task',id));return}
 const project=(data.projects||[]).find(x=>x.id===id);
 if(project){page='projects';render();requestAnimationFrame(()=>document.querySelector('[data-action="edit-project"][data-id="'+CSS.escape(id)+'"]')?.closest('.project-card')?.scrollIntoView({behavior:'smooth',block:'center'}));return}
 const memory=(data.memories||[]).find(x=>x.id===id);
 if(memory){page='memory';render();return}
 const expense=(data.expenses||[]).find(x=>x.id===id);
 if(expense){page='expenses';render();return}
 toast('This record is no longer available');
}
function documentRelatedNotes(doc){
 const linked=new Set(Array.isArray(doc.relatedNoteIds)?doc.relatedNoteIds:[]),terms=aiQueryTerms([doc.name,doc.extractedText,doc.summary].join(' ')).slice(0,24);
 return (data.notes||[]).map(note=>({note,score:aiTextScore([note.title,note.subject,note.tags,note.content].join(' '),terms),linked:linked.has(note.id)})).filter(x=>x.linked||x.score>0).sort((a,b)=>Number(b.linked)-Number(a.linked)||b.score-a.score).slice(0,4);
}
function documentExtractionStats(doc){
 const candidates=[doc?.extractedText,doc?.extractedJson?.extracted_text,doc?.ocrText].filter(value=>typeof value==='string'&&value.trim());
 const isPlaceholder=value=>/^\[(?:Text extraction is processing|No readable text|Text extraction(?: could not| failed)?|No selectable text|Original file is saved)/i.test(String(value||'').trim());
 const raw=String(candidates.find(value=>!isPlaceholder(value))||'');
 const clean=raw.replace(/\[Page\s+\d+\]/gi,' ').replace(/\[(?:No selectable text detected on this page\.|No readable text[^\]]*|OCR|Extraction limited[^\]]*)\]/gi,' ').replace(/\s+/g,' ').trim();
 const chars=[...clean].filter(ch=>/[\p{L}\p{N}]/u.test(ch)).length;
 const words=(clean.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)||[]).length;
 const markers=[...raw.matchAll(/\[Page\s+(\d+)\]/gi)].map(m=>Number(m[1])).filter(Number.isFinite);
 const pageTexts=raw.split(/\[Page\s+\d+\]/i).slice(1);
 const pagesWithText=pageTexts.length?pageTexts.filter(part=>part.replace(/\[(?:No selectable text detected on this page\.|OCR|Extraction limited[^\]]*)\]/gi,'').replace(/\s/g,'').length>=3).length:(doc?.type==='pdf'?0:(chars?1:0));
 const totalPages=Math.max(Number(doc?.pageCount)||0,markers.length,doc?.type==='pdf'?0:1);
 const quality=chars?Math.round(documentTextQuality(clean)*100):null;
 return {chars,words,pagesWithText,totalPages,quality,hasText:chars>0};
}
function documentExtractionStatus(doc){
 if(doc?.ocrStatus==='processing'||doc?.jsonStatus==='processing')return 'Extraction in progress…';
 const stats=documentExtractionStats(doc);
 if(!stats.hasText&&doc?.extractedJson?.extraction_status==='no_text')return 'No readable text extracted · Structured data empty';
 if(!stats.hasText)return 'No text extracted yet · Original file recovery required';
 const pageLabel=stats.totalPages? ' · '+stats.pagesWithText+'/'+stats.totalPages+' pages with text':'';
 const qualityLabel=stats.quality===null?' · Readability unavailable':' · Readability estimate '+stats.quality+'%';
 const struct=doc?.jsonStatus==='saved_to_knowledge'?' · Structured data ready':doc?.jsonStatus==='no_text'?' · No readable text or structured data recovered':doc?.jsonStatus==='error'?' · Structuring failed: '+(doc.jsonError||'Retry available'):doc?.jsonStatus==='processing'?' · Structuring data…':'';
 return 'Extracted '+stats.words.toLocaleString(oneMoneyPreferences().locale||undefined)+' words · '+stats.chars.toLocaleString(oneMoneyPreferences().locale||undefined)+' characters'+pageLabel+qualityLabel+struct;
}
function documentsCards(){
 const docs=(data.documents||[]).filter(d=>{const q=String(window.vaultDocumentQuery||'').trim().toLowerCase();return !q||[d.name,d.originalName,(d.tags||[]).join(' '),d.note,d.extractedText,d.summary,JSON.stringify(d.extractedJson||{})].join(' ').toLowerCase().includes(q)}).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(b.created||0)-(a.created||0));
 return '<div class="grid item-grid document-grid">'+(docs.length?docs.map(d=>{
  const related=documentRelatedNotes(d),noteOptions=(data.notes||[]).map(n=>'<option value="'+esc(n.id)+'" '+(Array.isArray(d.relatedNoteIds)&&d.relatedNoteIds.includes(n.id)?'selected':'')+'>'+esc(n.title||'Untitled note')+'</option>').join('');
  return '<article class="card document-card '+(d.pinned?'document-pinned':'')+'" id="vault-document-'+esc(d.id)+'">'+
   '<div class="row document-card-top"><span class="tag blue">'+(d.type==='pdf'?'PDF':'Image')+'</span><span class="muted">'+(d.pinned?'★ Pinned':'')+'</span><div class="spacer"></div><button class="btn small '+(d.pinned?'primary':'')+'" data-action="toggle-document-pin" data-id="'+esc(d.id)+'">'+(d.pinned?'Unpin':'Pin')+'</button><button class="btn small" data-action="ask-document" data-id="'+esc(d.id)+'">Ask AI</button><button class="btn small danger" data-action="delete-document" data-id="'+esc(d.id)+'">Delete</button></div>'+
   '<h3>'+esc(d.name)+'</h3><p class="muted">'+esc(d.originalName||'')+' · '+(d.size?Math.ceil(d.size/1024)+' KB':'')+' · '+(d.createdAt||d.created?new Date(d.createdAt||d.created).toLocaleDateString(oneMoneyPreferences().locale||undefined):'Date unavailable')+'</p>'+(d.tags?.length?'<p class="muted">'+d.tags.map(tag=>'#'+esc(tag)).join(' ')+'</p>':'')+(d.note?'<p>'+esc(d.note)+'</p>':'')+'<div class="actions"><button class="btn small primary" data-action="open-uploaded-file" data-id="'+esc(d.id)+'">View</button><details class="document-more-menu"><summary aria-label="More file options">⋯</summary><div class="document-more-options"><button class="btn small" data-action="download-uploaded-file" data-id="'+esc(d.id)+'">Download</button><button class="btn small" data-action="rename-uploaded-file" data-id="'+esc(d.id)+'">Rename</button></div></details></div>'+
   (d.expiryCandidates?.length&&!d.expiresOn?'<div class="document-expiry-suggestions"><b>Possible expiry date found</b>'+d.expiryCandidates.map((candidate,index)=>'<p>'+esc(dateFmt(candidate.date))+(candidate.page?' · Page '+candidate.page:'')+' <small>'+esc(candidate.line)+'</small> <button class="btn small" data-action="confirm-expiry-candidate" data-id="'+esc(d.id)+'" data-index="'+index+'">Review & use</button></p>').join('')+'</div>':'')+'<div class="document-vault-expiry"><label for="document-expiry-'+esc(d.id)+'">Expiry / renewal date</label><div class="row"><input type="date" id="document-expiry-'+esc(d.id)+'" value="'+esc(d.expiresOn||'')+'" aria-label="Expiry date for '+esc(d.name)+'"><select id="document-expiry-reminder-'+esc(d.id)+'" aria-label="Remind before expiry"><option value="0" '+(Number(d.expiryReminderDays?.[0]??7)===0?'selected':'')+'>On expiry date</option><option value="1" '+(Number(d.expiryReminderDays?.[0]??7)===1?'selected':'')+'>1 day before</option><option value="7" '+(Number(d.expiryReminderDays?.[0]??7)===7?'selected':'')+'>7 days before</option><option value="14" '+(Number(d.expiryReminderDays?.[0]??7)===14?'selected':'')+'>14 days before</option><option value="30" '+(Number(d.expiryReminderDays?.[0]??7)===30?'selected':'')+'>30 days before</option></select><button class="btn small" data-action="save-document-expiry" data-id="'+esc(d.id)+'">Save date</button></div><small class="muted">'+(d.expiresOn?'Reminder enabled · '+dateFmt(d.expiresOn):'Add a date to receive expiry reminders')+'</small></div>'+
   '<details class="document-advanced-menu"><summary>Advanced options</summary><div class="actions"><button class="btn small" data-action="refresh-document-summary" data-id="'+esc(d.id)+'">Refresh AI summary</button>'+(d.ocrStatus==='failed'?'<p class="muted">Text extraction failed. Retry OCR with a clearer file.</p>':'')+'<button class="btn small" data-action="retry-document-ocr" data-id="'+esc(d.id)+'">Retry OCR / Re-upload</button></div></details>'+
   
   '<section class="document-related"><b>Related notes</b>'+(related.length?'<ul>'+related.map(x=>'<li>'+esc(x.note.title||'Untitled note')+(x.linked?' · Connected':' · Suggested')+'</li>').join('')+'</ul>':'<p class="muted">No related notes found yet.</p>')+(data.notes.length?'<div class="row"><select data-document-note-select="'+esc(d.id)+'" aria-label="Choose a note to connect"><option value="">Connect a note…</option>'+noteOptions+'</select><button class="btn small" data-action="connect-document-note" data-id="'+esc(d.id)+'">Connect</button></div>':'')+'</section>'+
   '<section class="document-related"><b>Project</b><p class="muted">'+(d.projectId&&data.projects.find(p=>p.id===d.projectId)?'Connected to '+esc(data.projects.find(p=>p.id===d.projectId).name):'Connect this file to a project to keep its reference material together.')+'</p>'+(data.projects.length?'<div class="row"><select data-document-project-select="'+esc(d.id)+'" aria-label="Choose a project for this document"><option value="">Choose project…</option>'+data.projects.map(p=>'<option value="'+esc(p.id)+'" '+(d.projectId===p.id?'selected':'')+'>'+esc(p.name||p.title||'Untitled project')+'</option>').join('')+'</select><button class="btn small" data-action="connect-document-project" data-id="'+esc(d.id)+'">Save project</button></div>':'<small class="muted">Create a project first to connect documents.</small>')+'</section>'+
   '<small class="muted">'+esc(documentExtractionStatus(d))+'</small>'+(d.extractedJson?'<details><summary>Structured data · '+esc(d.extractedJson.document_type||'document')+'</summary><pre class="json-preview">'+esc(JSON.stringify(d.extractedJson,null,2).slice(0,12000))+'</pre></details>':'')+'<details><summary>Read extracted text</summary><p class="document-extract">'+esc((d.extractedText||'').slice(0,12000))+((d.extractedText||'').length>12000?'…':'')+'</p></details></article>';
 }).join(''):'<div class="card" style="grid-column:1/-1">'+empty(window.vaultDocumentQuery?'No uploaded documents match this search.':'No documents yet. Upload a PDF or image to start your vault.','📄')+'</div>')+'</div>';
}
function normalizeDocumentDigits(value){
 const map={'०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9'};
 return String(value||'').replace(/[०-९]/g,ch=>map[ch]||ch);
}
function oneExtractDate(line){
 const s=normalizeDocumentDigits(line);
 const valid=(year,month,day)=>{
  if(year<2000||year>2100||month<1||month>12||day<1||day>31)return '';
  const d=new Date(year,month-1,day);
  return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day?year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'):'';
 };
 let m=s.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
 if(m)return valid(Number(m[1]),Number(m[2]),Number(m[3]));
 m=s.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
 if(m){let year=Number(m[3]);if(year<100)year+=2000;return valid(year,Number(m[2]),Number(m[1]));}
 const months={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12,'जनवरी':1,'फरवरी':2,'मार्च':3,'अप्रैल':4,'मई':5,'जून':6,'जुलाई':7,'अगस्त':8,'सितंबर':9,'सितम्बर':9,'अक्टूबर':10,'नवंबर':11,'नवम्बर':11,'दिसंबर':12,'दिसम्बर':12};
 m=s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर)(?:,?\s+(20\d{2}))?/i);
 if(m){const month=months[m[2].toLowerCase()]||months[m[2]],year=Number(m[3]||0);if(month&&year)return valid(year,month,Number(m[1]));}
 m=s.match(/\b([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(20\d{2})/i);
 if(m){const month=months[m[1].toLowerCase()];if(month)return valid(Number(m[3]),month,Number(m[2]));}
 if(/\b(tomorrow|कल|आने वाले कल)\b/i.test(s)){const d=new Date(today()+'T00:00:00');d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 if(/\b(today|आज)\b/i.test(s))return today();
 return '';
}
function oneExtractExpiryCandidates(text){
 const cue=/(expiry|expires?|expiration|valid\s*(?:until|till|through)|validity|renew(?:al)?\s*(?:date|by|before)?|last\s*date|due\s*date|deadline|समाप्ति|समाप्त|वैधता|वैध\s*तक|नवीनीकरण|नवीकरण|अंतिम\s*तिथि|आखिरी\s*तारीख|जमा\s*करने\s*की\s*अंतिम)/i;
 const lines=String(text||'').split(/\n/),out=[],seen=new Set();let page=null;
 for(const raw of lines){
  const pageMatch=raw.match(/^\s*\[Page\s+(\d+)\]/i);if(pageMatch){page=Number(pageMatch[1]);continue;}
  const line=raw.trim();if(!line||!cue.test(line))continue;
  const date=oneExtractDate(line);if(!date)continue;
  const key=date+'|'+line.toLowerCase();if(seen.has(key))continue;seen.add(key);
  out.push({date,line:line.slice(0,240),page,confidence:/expiry|expires?|expiration|valid\s*(?:until|till)|समाप्ति|वैधता|अंतिम\s*तिथि/i.test(line)?'high':'review'});
  if(out.length>=8)break;
 }
 return out;
}

function oneExtractActionCandidates(text,sourceLabel){
 const lines=String(text||'').replace(/\r/g,'').split(/\n|(?<=[.!?])\s+(?=[A-Z])/).map(x=>x.replace(/^\s*(?:[-•*]|\d+[.)])\s*/,'').trim()).filter(x=>x.length>=8&&x.length<=280);
 const cue=/\b(submit|complete|finish|prepare|study|revise|review|pay|renew|register|apply|upload|send|email|call|meet|attend|book|collect|visit|deadline|due|assignment|project|exam|presentation|report|remind|schedule|follow.?up|pending|must|need to|have to|should)\b|करना है|करें|करना|जमा|भेजना|याद दिलाना|पूरा करना|पढ़ना|पढ़ाई|नवीनीकरण|नवीकरण|अंतिम तिथि|आखिरी तारीख|समाप्ति/i;
 const seen=new Set(),out=[];for(const line of lines){if(!cue.test(line))continue;const title=line.replace(/\s+/g,' ').trim();const key=title.toLowerCase();if(seen.has(key))continue;seen.add(key);out.push({title:title.slice(0,140),due:oneExtractDate(line),source:sourceLabel});if(out.length>=15)break}return out;
}
function reviewOneExtractedActions(kind,id){
 const source=kind==='document'?(data.documents||[]).find(x=>x.id===id):(data.notes||[]).find(x=>x.id===id);if(!source)return;
 const label=source.name||source.title||'Source item';const raw=kind==='document'?source.extractedText:source.content;const suggestions=oneExtractActionCandidates(raw,label);
 if(!suggestions.length){toast('No clear action items found. Try a document with readable text or OCR.');return}
 window.oneActionReview={kind,id,suggestions};
 const rows=suggestions.map((x,i)=>'<label class="field full" style="display:flex;align-items:flex-start;gap:10px"><input type="checkbox" name="oneActionPick" value="'+i+'" checked style="width:auto;margin-top:4px"><span><b>'+esc(x.title)+'</b><small class="muted" style="display:block">'+(x.due?'Suggested due date · '+dateFmt(x.due):'No clear date detected')+'</small></span></label>').join('');
 modal('Review suggested action items','<p class="muted">Found '+suggestions.length+' possible action item(s) in '+esc(label)+'. Select what you want to add. Nothing is saved until you confirm.</p>'+rows,'Create selected tasks');
}
function saveOneExtractedActions(form){
 const review=window.oneActionReview;if(!review)return;const picks=[...form.querySelectorAll('[name="oneActionPick"]:checked')].map(x=>Number(x.value));if(!picks.length){toast('Select at least one suggestion');return}
 let added=0,duplicates=0;for(const i of picks){const item=review.suggestions[i];if(!item)continue;const duplicate=(data.tasks||[]).some(t=>!t.done&&String(t.title||'').trim().toLowerCase()===item.title.trim().toLowerCase()&&String(t.due||'')===String(item.due||''));if(duplicate){duplicates++;continue}
 data.tasks.push({id:uid(),title:item.title,category:'Other',due:item.due||'',reminderTime:'09:00',repeatRule:'none',notifyBeforeMinutes:0,priority:'Medium',relatedDocumentId:review.kind==='document'?review.id:'',relatedNoteId:review.kind==='note'?review.id:'',notes:'Extracted from '+(review.kind==='document'?'document':'note')+': '+(item.source||''),sourceReference:{type:review.kind,id:review.id},done:false,created:Date.now(),updated:Date.now()});added++;}
 if(added)persist();window.oneActionReview=null;document.querySelector('#modal-root').innerHTML='';page='planner';render();toast(added+' task(s) created'+(duplicates?' · '+duplicates+' duplicate(s) skipped':''));
}
function universalSearchScore(query,title,body){
 const terms=[...new Set(aiNormalizeQuery(query).filter(token=>token.length>1&&!AI_STOP_WORDS.has(token)))];if(!terms.length)return 0;
 const tw=new Set(aiNormalizeQuery(title)),bw=new Set(aiNormalizeQuery(body)),all=new Set([...tw,...bw]);
 const matched=terms.filter(term=>all.has(term)||[...all].some(word=>term.length>=5&&word.startsWith(term)&&word.length-term.length<=2));
 const coverage=matched.length/terms.length,phrase=terms.length>1&&(aiNormalizeQuery(title).join(' ')+' '+aiNormalizeQuery(body).join(' ')).includes(terms.join(' '));
 if(!phrase&&coverage<(terms.length===1?1:0.75))return 0;
 return matched.reduce((n,term)=>n+(tw.has(term)?7:bw.has(term)?2:1),0)+(phrase?10:0)+(coverage*5);
}
function universalSearchSnippet(text,query){
 const clean=String(text||'').replace(/\\s+/g,' ').trim();if(!clean)return '';
 const terms=aiNormalizeQuery(query).filter(token=>token.length>1&&!AI_STOP_WORDS.has(token)),lower=clean.toLowerCase();let at=-1;
 for(const term of terms){const p=lower.indexOf(term);if(p>=0&&(at<0||p<at))at=p;}
 if(at<0)return clean.slice(0,135);const start=Math.max(0,at-48),end=Math.min(clean.length,at+105);
 return (start?'…':'')+clean.slice(start,end)+(end<clean.length?'…':'');
}
function phase5SearchResults(query){
 const results=[],add=(id,title,type,body,detail='')=>{const score=universalSearchScore(query,title,body);if(score>0)results.push({id,title,type,detail:detail||universalSearchSnippet(body,query),score});};
 (data.tasks||[]).forEach(x=>add(x.id,x.title||'Untitled task','Task',[x.category,x.notes,x.due,x.priority,x.status].join(' '),x.done?'Completed':x.due?'Due '+dateFmt(x.due):'Open'));
 (data.notes||[]).forEach(x=>add(x.id,x.title||'Untitled note','Note',[x.subject,x.tags,x.content].join(' '),universalSearchSnippet(x.content||x.subject,query)));
 (data.memories||[]).forEach(x=>add(x.id,x.title||'Saved memory','Memory',[x.category,x.content].join(' '),universalSearchSnippet(x.content||x.category,query)));
 (data.projects||[]).forEach(x=>add(x.id,x.name||x.title||'Project','Project',[x.description,x.status].join(' '),x.status||universalSearchSnippet(x.description,query)));
 (data.documents||[]).forEach(x=>{
  const structuredValues=value=>{
   const out=[],walk=(item,depth=0,key='')=>{
    if(depth>5||out.length>500||/^(?:extraction_?notes?|ocr_?status|json_?status|processing_?status|error|warning|debug)$/i.test(key))return;
    if(item==null)return;
    if(typeof item==='string'||typeof item==='number'||typeof item==='boolean'){out.push(String(item));return}
    if(Array.isArray(item)){item.forEach(child=>walk(child,depth+1,key));return}
    if(typeof item==='object')Object.entries(item).forEach(([childKey,child])=>walk(child,depth+1,childKey));
   };walk(value);return out;
  };
  const name=String(x.name||x.originalName||'Uploaded document');
  const readable=[x.extractedText,x.ocrText,x.summary,x.tags,structuredValues(x.extractedJson).join(' ')].filter(Boolean).join(' ');
  const body=[name,readable].join(' ');
  const hasReadableContent=String(readable).trim().length>0;
  if(!hasReadableContent&&!universalSearchScore(query,name,''))return;
  add(x.id,name,'Document',body,[x.type||'File',x.expiresOn?'Expires '+dateFmt(x.expiresOn):'',hasReadableContent?universalSearchSnippet(readable,query):'Filename match only · no readable text extracted'].filter(Boolean).join(' · '));
 });
 (data.expenses||[]).forEach(x=>add(x.id,x.description||x.person||'Money record','Money',[x.category,x.person,x.kind,x.amount,x.date,x.dueDate].join(' '),[x.kind||'expense',money(x.amount),universalSearchSnippet([x.description,x.person,x.category].join(' '),query)].filter(Boolean).join(' · ')));
 return results.sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title));
}
function universalSearchConversationIsNoise(text){
 const value=String(text||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
 if(!value||value.length<28)return true;
 const generic=[
  /^(?:hello|hi|hey|namaste)\b/,
  /^(?:main|mein) one hoon\b/,
  /^(?:i am|i m) one\b/,
  /^(?:aapki|your) (?:personal )?(?:workspace )?(?:assistant|personal assistant)\b/,
  /^(?:main|mein) aapki (?:personal )?(?:workspace )?(?:assistant|madadgar)\b/,
  /^(?:notes|tasks|reminders|documents|spending|workspace)(?: aur|,| ya| ko| manage)\b/,
  /^(?:how can i help|aaj main aapki kya madad|aapki kya madad kar sakta|aapki kya madad kar sakti)\b/,
  /^(?:kripya apne workspace|please ask a question|i couldn t find a strong match|the saved material does not contain|mujhe iske baare mein kuch nahi mila)\b/
 ];
 return generic.some(pattern=>pattern.test(value)) ||
  /^(?:hello|hi|hey|namaste)[!. ]+(?:main|mein|i am|i m) one\b/.test(value) ||
  /(?:main|mein) aapke (?:notes|tasks|reminders|documents) manage karne mein madad kar(?:ta|ti) hoon/.test(value);
}
function universalSearchResults(query){
 const q=String(query||'').trim();if(!q)return [];
 const results=phase5SearchResults(q),seenConversation=new Set();
 (data.messages||[]).forEach((message,index)=>{
  const body=String(message.content||'').trim();
  if(universalSearchConversationIsNoise(body))return;
  const normalized=body.toLowerCase().replace(/\\s+/g,' ').trim();
  if(seenConversation.has(message.role+':'+normalized))return;
  const score=universalSearchScore(q,body,body);
  if(score<=0)return;
  seenConversation.add(message.role+':'+normalized);
  const snippet=universalSearchSnippet(body,q);
  results.push({id:'conversation-'+index,title:(message.role==='user'?'You asked: ':'Ask One: ')+snippet,type:'Conversation',detail:message.role==='user'?'Your question':'Relevant assistant reply',score:score+(message.role==='user'?2:0)});
 });
 results.sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title));
 const visible=results.slice(0,40);visible.totalMatches=results.length;
 visible.typeCounts=results.reduce((out,item)=>(out[item.type]=(out[item.type]||0)+1,out),{});
 return visible;
}
function universalSearchFilteredResults(query){
 const all=universalSearchResults(query),type=String(window.oneUniversalSearchType||'All');
 return {all,items:type==='All'?all:all.filter(x=>x.type===type),type};
}
function universalSearchResultMarkup(query){
 const state=universalSearchFilteredResults(query),counts=state.all.typeCounts||{},chips=[['All',state.all.totalMatches||0],...Object.entries(counts)];
 return '<div class="universal-search-filters">'+chips.map(([type,count])=>'<button type="button" class="universal-search-filter'+(state.type===type?' is-active':'')+'" data-action="filter-universal-search" data-type="'+esc(type)+'" aria-pressed="'+(state.type===type?'true':'false')+'">'+esc(type)+' <b>'+count+'</b></button>').join('')+'</div><div id="one-universal-results" class="universal-search-results">'+(state.items.length?state.items.map(item=>'<button type="button" class="universal-search-result" data-action="open-universal-result" data-id="'+esc(item.id)+'"><span class="universal-search-result-icon">'+({Task:'✓',Note:'▤',Memory:'✧',Project:'▣',Document:'▧',Money:'₹',Conversation:'✦'}[item.type]||'⌕')+'</span><span class="universal-search-result-copy"><b>'+esc(item.title)+'</b><small>'+esc(item.type)+' · '+esc(item.detail||'')+'</small></span><span class="universal-search-open">Open <span aria-hidden="true">↗</span></span></button>').join(''):'<div class="universal-search-empty"><b>No '+(state.type==='All'?'':esc(state.type).toLowerCase()+' ')+'matches</b><span>Choose another category or try a different keyword.</span></div>')+'</div>';
}
const ONE_SEARCH_ICON_OPTIONS=[['✓','Check'],['☑','Task'],['✦','Spark'],['▤','Note'],['▧','Document'],['▣','Folder'],['◇','Diamond'],['○','Circle'],['★','Star'],['⌕','Search'],['↗','Arrow'],['◷','Clock']];
function oneSearchIconPreferences(){try{const value=JSON.parse(localStorage.getItem('one-search-icons-v1')||'{}');return value&&typeof value==='object'?value:{}}catch(_){return {}}}
function oneSearchScopeMarkup(groups){
 const prefs=oneSearchIconPreferences();
 return groups.map(([name,defaultIcon,description])=>{
  const icon=name==='Money'?oneCurrencySymbol():(prefs[name]||defaultIcon);
  const options=name==='Money'?'<option selected>Auto</option>':ONE_SEARCH_ICON_OPTIONS.map(([symbol,label])=>'<option value="'+esc(symbol)+'" '+(icon===symbol?'selected':'')+'>'+label+'</option>').join('');
  return '<div class="universal-search-scope-item"><span class="universal-search-scope-icon" aria-hidden="true">'+esc(icon)+'</span><span class="universal-search-scope-copy"><b>'+name+'</b><small>'+description+'</small></span><label class="universal-search-icon-control"><select '+(name==='Money'?'disabled ':'')+'data-one-search-icon="'+name+'" aria-label="'+(name==='Money'?'Money icon follows currency':'Choose '+name+' icon')+'">'+options+'</select></label></div>';
 }).join('');
}
document.addEventListener('change',event=>{
 const picker=event.target.closest?.('[data-one-search-icon]');
 if(!picker)return;
 const name=picker.dataset.oneSearchIcon;
 if(!['Tasks','Notes','Documents','Projects','Ask One'].includes(name))return;
 const prefs=oneSearchIconPreferences();
 if(ONE_SEARCH_ICON_OPTIONS.some(([symbol])=>symbol===picker.value))prefs[name]=picker.value;else delete prefs[name];
 try{localStorage.setItem('one-search-icons-v1',JSON.stringify(prefs));const card=picker.closest('.universal-search-scope-item');const icon=card?.querySelector('.universal-search-scope-icon');if(icon)icon.textContent=prefs[name]||'✓';toast(name+' icon updated');}catch(_){toast('Could not save icon preference on this device.');}
});
function universalSearchPage(){
 const query=String(window.oneUniversalSearchQuery||'');
 const results=query?universalSearchResults(query):[];
 const groups=[['Tasks','✓','Due dates, priorities and completed work'],['Notes','▤','Ideas, lists and saved knowledge'],['Documents','▧','PDFs, images and extracted text'],['Projects','▣','Plans, milestones and project details'],['Money','₹','Spending, budgets and lending records'],['Ask One','✦','Questions and useful conversations']];
 const countLabel=query?(results.totalMatches>results.length?'Showing '+results.length+' of '+results.totalMatches+' matches':results.totalMatches+' matches'):'Search is private to this device';
 return '<section class="universal-search-page"><div class="universal-search-command-head"><div class="universal-search-heading"><div class="eyebrow"><span class="universal-search-live-dot"></span> ONE · COMMAND CENTRE</div><h1>Everything, within reach.</h1><p>Search your workspace and jump straight to the information or conversation you need.</p></div><div class="universal-search-shortcut"><kbd>CTRL</kbd><span>+</span><kbd>K</kbd><small>Quick open</small></div></div><label class="universal-search-box"><span class="universal-search-symbol" aria-hidden="true">⌕</span><input id="one-universal-search" type="search" value="'+esc(query)+'" placeholder="Search anything — tasks, notes, files, spending…" autocomplete="off" aria-label="Search everything in One"><kbd>ESC</kbd></label><div class="universal-search-status"><span class="universal-search-meta">'+countLabel+'</span><span class="universal-search-status-right"><i></i> Workspace search</span></div>'+(query?'<div class="universal-search-results-panel"><div class="universal-search-section-head"><div><span class="eyebrow">MATCHING ITEMS</span><h2>Search results</h2></div><span class="universal-search-total">'+results.totalMatches+' found</span></div>'+universalSearchResultMarkup(query)+'</div>':'<div class="universal-search-home-grid"><section class="universal-search-suggestions"><div class="universal-search-section-head"><div><span class="eyebrow">GET STARTED</span><h2>Try a search</h2></div><span class="universal-search-soft-icon">✳</span></div><div class="universal-search-example-list"><span>“overdue tasks”</span><span>“math notes”</span><span>“monthly spending”</span><span>“passport”</span></div><p>Use everyday language. One will look for relevant items across your workspace.</p></section><section class="universal-search-scope"><div class="universal-search-section-head"><div><span class="eyebrow">YOUR WORKSPACE</span><h2>Search across</h2></div></div><div class="universal-search-scope-grid">'+oneSearchScopeMarkup(groups)+'</div></section></div>')+'<div class="universal-search-footer"><span>⌘ / Ctrl + K</span><span>Open search from anywhere</span><span class="universal-search-footer-lock">◈ Search stays on this device</span></div></section>';
}
function openUniversalSearchResult(id){
 if(String(id).startsWith('conversation-')){page='ask';render();return}
 openVaultResult(id);
}
function personalTimeline(){
 const rows=[],add=(date,type,title,detail,id)=>{if(date&&Number.isFinite(Number(date)))rows.push({date:Number(date),type,title,detail,id})};
 (data.documents||[]).forEach(x=>{add(x.created,'Document',x.name||'Uploaded document','Added to your vault',x.id);if(x.expiresOn)add(new Date(x.expiresOn+'T09:00:00').getTime(),'Expiry',x.name||'Document','Expiry / renewal date',x.id);if(x.summaryUpdatedAt)add(x.summaryUpdatedAt,'Summary',x.name||'Document','AI summary generated',x.id)});
 (data.notes||[]).forEach(x=>add(x.created||x.updated,'Note',x.title||'Note saved','Personal note',x.id));(data.memories||[]).forEach(x=>add(x.created,'Memory',x.title||'Saved memory','Personal memory',x.id));(data.tasks||[]).forEach(x=>add(x.created,'Task',x.title||'Task added',x.done?'Completed':'Task created',x.id));(data.projects||[]).forEach(x=>add(x.created,'Project',x.name||'Project','Project added',x.id));
 return rows.sort((a,b)=>b.date-a.date).slice(0,60);
}
function documentPrivacyNotice(){return '<aside class="document-security-notice" role="note"><span class="document-security-icon" aria-hidden="true">🔒</span><div><b>Keep sensitive files safe</b><p>Documents can contain personal or financial information. Upload only files you trust, protect your device and OneBuddy account with a strong screen lock and password, and avoid uploading highly sensitive files on shared devices. Your original files may be stored on this device and, when account cloud sync is active, in your private OneBuddy account. AI-assisted extraction may send document content to the configured AI service to process your request. Do not treat this vault as encrypted storage or a substitute for a secure password manager.</p></div></aside>'}
function documentVault(){
 const query=String(window.vaultSearchQuery||''),results=query?phase5SearchResults(query):[],timeline=personalTimeline();
 return titleBlock('PERSONAL KNOWLEDGE','Document Vault','Search your One workspace, manage important files, and keep track of document dates.',btn('+ Upload files','quick-add-upload',true))+documentPrivacyNotice()+'<section class="card vault-search-card"><div class="eyebrow">UNIVERSAL SEARCH</div><h2>Find anything in One</h2><input id="vault-search" class="search" type="search" placeholder="Search notes, tasks, memories, projects and document contents…" value="'+esc(query)+'"><small class="muted">Search includes extracted PDF and image text, summaries and structured data.</small>'+(query?'<div class="vault-search-results">'+(results.length?results.map(x=>'<button class="vault-search-result" type="button" data-action="open-vault-result" data-id="'+esc(x.id)+'" data-type="'+esc(x.type)+'"><span><b>'+esc(x.title)+'</b><small>'+esc(x.type)+' · '+esc(x.detail)+'</small></span><span>Open ↗</span></button>').join(''):'<p class="muted">No matching records found.</p>')+'</div>':'')+'</section>'+
 '<section class="card document-upload-card"><div><h2>Your document library</h2><p class="muted">PDF and image uploads · text extraction and OCR · expiry tracking</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn primary upload-label" for="document-upload">＋ Upload PDF / image</label><button class="btn" data-action="enable-reminders">Enable reminders</button></div><input id="document-upload" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden><small id="document-upload-status" class="muted">PDF and images · max 12 MB each · scanned pages use OCR when available</small></section>'+
 '<div class="row vault-section-heading"><h2>Documents</h2><span class="muted">'+(data.documents||[]).length+' saved</span></div><input id="vault-document-search" class="search" type="search" placeholder="Search within uploaded documents…" value="'+esc(window.vaultDocumentQuery||'')+'"><div id="vault-documents">'+documentsCards()+'</div>'+
 '<section class="card vault-timeline"><div class="row"><div><div class="eyebrow">YOUR HISTORY</div><h2>Personal timeline</h2></div><span class="muted">'+timeline.length+' events</span></div>'+(timeline.length?'<ol>'+timeline.map(x=>'<li><span class="timeline-dot"></span><div><small class="muted">'+new Date(x.date).toLocaleString(oneMoneyPreferences().locale||undefined)+' · '+esc(x.type)+'</small><b>'+esc(x.title)+'</b><span>'+esc(x.detail)+'</span></div></li>').join('')+'</ol>':empty('Your notes, documents, memories and projects will appear here as you add them.','◷'))+'</section>';
}
function knowledge(){return `${titleBlock('YOUR KNOWLEDGE','My Knowledge','Save notes, upload exam date sheets and ask questions from your files.',btn('+ New note','new-note',true))}`+documentPrivacyNotice()+`<div class="card document-upload-card"><div><h2>Upload a notice or date sheet</h2><p class="muted">Upload a PDF or image. After extraction, ask about it from the main Ask My Brain page.</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn primary upload-label" for="document-upload">＋ Upload PDF / image</label><button class="btn" data-action="go-ask">Ask My Brain ↗</button></div><input id="document-upload" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif" hidden><small id="document-upload-status" class="muted">PDF and image files · max 12 MB each</small></div>${documentsCards()}<div class="toolbar"><input class="search" id="note-search" placeholder="Search notes, subjects, tags…" value="${esc(window.noteQuery||'')}"><select id="subject-filter" class="search" style="max-width:190px"><option value="">All subjects</option>${[...new Set(data.notes.map(n=>n.subject).filter(Boolean))].map(s=>`<option ${window.subjectFilter===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div><div id="notes-list" class="grid item-grid">${notesCards()}</div><p class="muted" style="font-size:11px;margin-top:18px">MVP note: notes are saved in your current browser, not synced to an online account.</p>`}
function uploadedItems(){return `${titleBlock('YOUR LIBRARY','Uploaded Items','PDFs and images you have uploaded to your knowledge base.',btn('Ask My Brain ↗','go-ask',true))}`+documentPrivacyNotice()+`<input id="vault-document-search" class="search" type="search" placeholder="Search files by name, tags or note…" value="${esc(window.vaultDocumentQuery||'')}"><div class="card document-upload-card"><div><h2>Upload a notice or date sheet</h2><p class="muted">Upload a PDF or image. After extraction, ask about it from the main Ask My Brain page.</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn primary upload-label" for="document-upload">＋ Upload PDF / image</label><button class="btn" data-action="go-ask">Ask My Brain ↗</button></div><input id="document-upload" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/jpeg,image/png,image/webp" hidden><small id="document-upload-status" class="muted">PDF and image files · max 12 MB each</small></div>${documentsCards()}`}
function isUploadedKnowledgeNote(note){const tags=String(note?.tags||'').toLowerCase().split(/[;,]/).map(value=>value.trim());return String(note?.subject||'').trim().toLowerCase()==='image knowledge'||(tags.includes('auto-extracted')&&tags.includes('uploaded-file'));}
const ONE_COLLECTION_BATCH=60;
function collectionVisibleCount(key,total){const limits=window.oneCollectionLimits||(window.oneCollectionLimits={});return Math.min(total,Math.max(ONE_COLLECTION_BATCH,Number(limits[key])||ONE_COLLECTION_BATCH))}
function collectionMoreButton(key,total,shown){return total>shown?'<div class="collection-load-more-wrap"><button type="button" class="btn collection-load-more" data-action="load-more-collection" data-id="'+esc(key)+'">Show '+Math.min(ONE_COLLECTION_BATCH,total-shown)+' more · '+(total-shown)+' remaining</button></div>':''}
let oneCollectionObserver=null;
function observeCollectionLoadMore(root){
 if(!root||typeof IntersectionObserver==='undefined')return;
 if(oneCollectionObserver)oneCollectionObserver.disconnect();
 oneCollectionObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){if(!entry.isIntersecting)continue;const button=entry.target;oneCollectionObserver.unobserve(button);if(button.isConnected)button.click()}
 },{root:null,rootMargin:'360px 0px',threshold:0});
 root.querySelectorAll('.collection-load-more').forEach(button=>oneCollectionObserver.observe(button));
}
function notesOnly(){const visibleNotes=(data.notes||[]).filter(note=>!isUploadedKnowledgeNote(note));return `${titleBlock('YOUR NOTES','Note','Your personal notes, neatly organised. Uploaded PDFs and images live in Uploaded Items.',btn('+ New note','new-note',true))}<div class="toolbar"><input class="search" id="note-search" placeholder="Search notes, subjects, tags…" value="${esc(window.noteQuery||'')}"><select id="subject-filter" class="search" style="max-width:190px"><option value="">All subjects</option>${[...new Set(visibleNotes.map(n=>n.subject).filter(Boolean))].map(s=>`<option ${window.subjectFilter===s?'selected':''}>${esc(s)}</option>`).join('')}</select><select id="note-tag-filter" class="search" style="max-width:190px"><option value="">All tags</option>${[...new Set(visibleNotes.flatMap(n=>(Array.isArray(n.tags)?n.tags:String(n.tags||'').split(',')).map(tag=>String(tag).trim()).filter(Boolean)))].sort().map(tag=>`<option value="${esc(tag)}" ${String(window.noteTagFilter||'')===tag?'selected':''}>${esc(tag)}</option>`).join('')}</select></div><div id="notes-list" class="grid item-grid">${notesCards()}</div><p class="muted" style="font-size:11px;margin-top:18px">Your notes stay in your One workspace and remain searchable by Ask One.</p>`}
function safeNoteUrl(value){try{const url=new URL(String(value||'').trim());return ['http:','https:'].includes(url.protocol)?url.href:''}catch(_){return ''}}
function noteContentMarkup(value){return esc(String(value||'')).replace(/(https?:\/\/[^\\s<]+)/gi,function(match){const clean=match.replace(/[),.;!?]+$/,''),tail=match.slice(clean.length);return `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer" class="note-content-link">${esc(clean)}</a>${esc(tail)}`})}
function notesCards(){let q=(window.noteQuery||'').toLowerCase(),s=window.subjectFilter||'',tag=String(window.noteTagFilter||'').toLowerCase();let ns=[...(data.notes||[])].filter(n=>{const tags=Array.isArray(n.tags)?n.tags:String(n.tags||'').split(',');return !isUploadedKnowledgeNote(n)&&(!s||n.subject===s)&&(!tag||tags.some(value=>String(value).trim().toLowerCase()===tag))&&(!q||[n.title,n.content,n.subject,n.tags].join(' ').toLowerCase().includes(q))}).sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0));if(!ns.length)return `<div class="card notes-empty-card" style="grid-column:1/-1">${empty(q?'No notes match your search.':'No notes yet. Add a thought, idea or reminder to keep it here.','▤')}${btn('+ Create a note','new-note',true)}</div>`;const shown=collectionVisibleCount('notes',ns.length);return ns.slice(0,shown).map(n=>`<article class="card note-card"><div class="note-card-head"><span class="tag blue">${esc(n.subject||'General')}</span><button class="btn small" data-action="edit-note" data-id="${n.id}">Edit</button></div><div class="note-title">${esc(n.title||'Untitled note')}</div><p>${noteContentMarkup(n.content)}</p><div class="note-card-foot"><small class="muted">${esc(n.tags||'No tags')}</small><div class="note-card-actions"><button class="btn small" data-action="extract-note-actions" data-id="${n.id}">Find action items</button><button class="btn small danger" data-action="delete-note" data-id="${n.id}">Delete</button></div></div></article>`).join('')+collectionMoreButton('notes',ns.length,shown)}
function tasks(){const all=[...(data.tasks||[])].sort((a,b)=>{if(a.done!==b.done)return a.done?1:-1;return (a.due||'9999').localeCompare(b.due||'9999')});const open=all.filter(t=>!t.done),done=all.filter(t=>t.done),expanded=window.taskSectionExpanded||'open';const scheduled=open.filter(t=>t.due&&t.reminderTime&&!t.paused),repeating=open.filter(t=>(t.repeatRule||'none')!=='none'&&t.due&&!t.paused);const reminderOverview='<section class="task-schedule-overview" aria-label="Reminder and repeating task overview"><article class="task-schedule-card"><span class="task-schedule-icon" aria-hidden="true">◷</span><div><b>Scheduled reminders</b><strong>'+scheduled.length+'</strong><small>Tasks with a date and reminder time</small></div></article><article class="task-schedule-card"><span class="task-schedule-icon" aria-hidden="true">↻</span><div><b>Repeating tasks</b><strong>'+repeating.length+'</strong><small>Daily, weekly or monthly</small></div></article></section>';const renderGroup=(title,items,key)=>{const shown=collectionVisibleCount('tasks-'+key,items.length);return `<section class="card task-accordion"><button class="row task-section-toggle" type="button" data-action="toggle-task-section" data-id="${key}" aria-expanded="${expanded===key}" style="width:100%;border:0;background:transparent;text-align:left;cursor:pointer;padding:0"><h2>${title}</h2><span class="muted">${items.length}</span><span aria-hidden="true">${expanded===key?'▾':'▸'}</span></button>${expanded===key?`<div class="list" style="margin-top:14px">${items.length?items.slice(0,shown).map(t=>`<article class="task-entry">${taskRow(t)}<div class="task-row-actions"><button class="btn small task-reminder-action" data-action="edit-task" data-id="${t.id}">⏰ Set reminder</button><details class="task-share-menu"><summary class="btn small">↗ Share</summary><div class="task-share-menu-pop"><button type="button" data-action="share-task-whatsapp" data-id="${t.id}">WhatsApp</button><button type="button" data-action="share-task-telegram" data-id="${t.id}">Telegram</button><button type="button" data-action="share-task-copy" data-id="${t.id}">Copy text</button></div></details><button class="btn small" data-action="edit-task" data-id="${t.id}">Edit task</button><button class="btn small danger" data-action="delete-task" data-id="${t.id}">Delete</button></div></article>`).join('')+collectionMoreButton('tasks-'+key,items.length,shown):empty('No open tasks yet. Add a task to get started.','☑')}</div>`:''}</section>`};const total=all.length,progress=total?Math.round(done.length/total*100):0;return `<section class="tasks-page">${titleBlock('YOUR TASKS','Tasks','Manage your daily to-dos and upcoming deadlines.','<div class="tasks-page-actions">'+btn('+ Add task','new-task',true)+btn('Reminders','enable-reminders',false,true)+'</div>')}<div class="planner-summary"><div><b>${open.length}</b><span>Open tasks</span></div><div class="overdue-summary"><b>${open.filter(t=>t.due&&t.due<today()).length}</b><span>Overdue</span></div><div><b>${done.length}</b><span>Completed</span></div></div><section class="task-progress-panel" aria-label="Task completion progress"><div class="task-progress-copy"><strong>Progress</strong><span>${done.length}/${total} complete · ${progress}%</span></div><progress class="task-progress-native" max="100" value="${progress}" aria-label="Tasks completed"></progress></section>${reminderOverview}${renderGroup('Open tasks',open,'open')}${renderGroup('Completed',done,'completed')}</section>`;}
function plannerCalendar(){
 const base=window.plannerMonth||today().slice(0,7),[year,month]=base.split('-').map(Number),first=new Date(year,month-1,1),offset=(first.getDay()+6)%7,days=new Date(year,month,0).getDate(),selected=window.plannerSelectedDate||today();
 const monthLabel=first.toLocaleDateString(oneMoneyPreferences().locale||undefined,{month:'long',year:'numeric'});
 const cells=Array.from({length:42},(_,i)=>{const day=i-offset+1;if(day<1||day>days)return '<span class="planner-calendar-day is-blank" aria-hidden="true"></span>';const date=year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'),tasks=(data.tasks||[]).filter(t=>t.due===date),moneyRows=(data.expenses||[]).filter(e=>e.date===date||e.dueDate===date),projects=(data.projects||[]).filter(p=>p.targetDate===date&&String(p.status||'').toLowerCase()!=='completed'),documents=(data.documents||[]).filter(d=>d.expiresOn===date),classes=['planner-calendar-day'];if(date===today())classes.push('is-today');if(date===selected)classes.push('is-selected');return '<button type="button" class="'+classes.join(' ')+'" data-action="planner-date" data-id="'+date+'" aria-label="'+date+', '+tasks.length+' tasks, '+moneyRows.length+' money records, '+projects.length+' project deadlines, '+documents.length+' document expiries" aria-pressed="'+(date===selected)+'"><span class="planner-calendar-number">'+day+'</span><span class="planner-calendar-markers">'+(tasks.length?'<i class="task-marker" title="'+tasks.length+' tasks"></i>':'')+(moneyRows.length?'<i class="money-marker" title="'+moneyRows.length+' money records"></i>':'')+(projects.length?'<i class="project-marker" title="'+projects.length+' project deadlines"></i>':'')+(documents.length?'<i class="document-marker" title="'+documents.length+' document expiries"></i>':'')+'</span></button>'}).join('');
 const taskRows=(data.tasks||[]).filter(t=>t.due===selected).sort((a,b)=>Number(a.done)-Number(b.done));
 const moneyRows=(data.expenses||[]).filter(e=>e.date===selected||e.dueDate===selected).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 const projectRows=(data.projects||[]).filter(p=>p.targetDate===selected&&String(p.status||'').toLowerCase()!=='completed');
 const documentRows=(data.documents||[]).filter(doc=>doc.expiresOn===selected);
 const taskMarkup=taskRows.length?taskRows.map(t=>'<button type="button" class="planner-date-record" data-action="edit-task" data-id="'+esc(t.id)+'"><span class="planner-date-record-icon task-record-icon">'+(t.done?'✓':'☑')+'</span><span><b>'+esc(t.title||'Untitled task')+'</b><small>'+(t.done?'Completed':t.due===today()?'Due today':'Task due')+' · '+esc(t.category||'General')+'</small></span><span class="planner-date-record-value">'+(t.done?'Done':'Open')+'</span></button>').join(''):'<p class="planner-date-empty">No tasks scheduled for this date.</p>';
 const moneyMarkup=moneyRows.length?moneyRows.map(e=>{const kind=e.kind||'expense',label=({expense:'Expense',income:'Income',lent:'Lent',borrowed:'Borrowed',lent_repayment:'Repayment received',borrowed_repayment:'Repayment made'})[kind]||'Money';return '<button type="button" class="planner-date-record" data-action="edit-expense" data-id="'+esc(e.id)+'"><span class="planner-date-record-icon money-record-icon">'+esc(oneCurrencySymbol())+'</span><span><b>'+esc(e.description||label)+'</b><small>'+label+(e.dueDate===selected&&e.date!==selected?' · Repayment due':' · '+(e.category||'Money'))+'</small></span><span class="planner-date-record-value">'+money(e.amount)+'</span></button>'}).join(''):'<p class="planner-date-empty">No money activity recorded for this date.</p>';
 const projectMarkup=projectRows.length?projectRows.map(p=>'<button type="button" class="planner-date-record" data-action="open-vault-result" data-id="'+esc(p.id)+'"><span class="planner-date-record-icon project-record-icon">▣</span><span><b>'+esc(p.name||p.title||'Project')+'</b><small>Project deadline · '+esc(p.status||'In progress')+'</small></span><span class="planner-date-record-value">Open ↗</span></button>').join(''):'<p class="planner-date-empty">No project deadlines for this date.</p>';
 const documentMarkup=documentRows.length?documentRows.map(doc=>'<button type="button" class="planner-date-record" data-action="open-vault-result" data-id="'+esc(doc.id)+'"><span class="planner-date-record-icon document-record-icon">▤</span><span><b>'+esc(doc.name||'Document')+'</b><small>Document expiry / renewal</small></span><span class="planner-date-record-value">Review ↗</span></button>').join(''):'<p class="planner-date-empty">No document expiries for this date.</p>';
 const selectedLabel=new Date(selected+'T12:00:00').toLocaleDateString(oneMoneyPreferences().locale||undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 return '<section class="card daily-calendar" aria-label="Calendar"><div class="planner-calendar-controls"><button type="button" data-action="planner-month" data-id="prev" aria-label="Previous month">‹</button><h2>'+esc(monthLabel)+'</h2><button type="button" data-action="planner-month" data-id="next" aria-label="Next month">›</button><button type="button" class="planner-calendar-today" data-action="planner-month" data-id="today">Today</button></div><div class="planner-calendar-grid planner-calendar-weekdays">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<span class="planner-calendar-weekday">'+x+'</span>').join('')+'</div><div class="planner-calendar-grid">'+cells+'</div><div class="planner-calendar-legend"><span><i class="task-marker"></i> Tasks</span><span><i class="money-marker"></i> Money activity</span><span><i class="project-marker"></i> Project deadlines</span><span><i class="document-marker"></i> Document expiry</span></div></section><section class="card planner-selected-date"><div class="planner-selected-date-heading"><div><div class="eyebrow">SELECTED DAY</div><h2>'+esc(selectedLabel)+'</h2></div><button type="button" class="btn small" data-action="new-task">＋ Task</button></div><div class="planner-date-section"><h3>Tasks <span>'+taskRows.length+'</span></h3>'+taskMarkup+'</div><div class="planner-date-section"><h3>Projects <span>'+projectRows.length+'</span></h3>'+projectMarkup+'</div><div class="planner-date-section"><h3>Document expiries <span>'+documentRows.length+'</span></h3>'+documentMarkup+'</div><div class="planner-date-section"><h3>Money activity <span>'+moneyRows.length+'</span></h3>'+moneyMarkup+'</div></section>';
}
function planner(){
 const now=today(),all=[...(data.tasks||[])],open=all.filter(t=>!t.done),done=all.filter(t=>t.done);
 const addDays=n=>{const d=new Date(now+'T00:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const weekEnd=addDays(7),overdue=open.filter(t=>t.due&&t.due<now).sort((a,b)=>a.due.localeCompare(b.due));
 const dueWeek=open.filter(t=>t.due&&t.due>=now&&t.due<=weekEnd).sort((a,b)=>a.due.localeCompare(b.due));
 const later=open.filter(t=>t.due&&t.due>weekEnd).sort((a,b)=>a.due.localeCompare(b.due));
 const noDate=open.filter(t=>!t.due).sort((a,b)=>(a.created||0)-(b.created||0));
 const view=window.plannerView||'All',categoryFilter=window.plannerCategoryFilter||'All',completedView=view==='Completed';
 const completedTasks=done.slice().sort((a,b)=>(b.completedAt||0)-(a.completedAt||0));
 const total=all.length,doneCount=done.length,progress=total?Math.round(doneCount/total*100):0;
 const categories=[...new Set(all.map(t=>String(t.category||'General').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const dueCount=open.filter(t=>!!t.due).length;
 const card=t=>'<article class="daily-task-card '+(t.done?'is-complete':'')+'"><div class="daily-task-main"><button class="daily-task-check '+(t.done?'checked':'')+'" type="button" data-action="toggle-task" data-id="'+t.id+'" aria-label="'+(t.done?'Mark incomplete':'Mark complete')+'" title="'+(t.done?'Mark incomplete':'Mark complete')+'">'+(t.done?'✓':'')+'</button><button class="daily-task-open" type="button" data-action="edit-task" data-id="'+t.id+'"><span class="daily-task-title">'+esc(t.title||'Untitled task')+'</span><span class="daily-task-meta"><span class="daily-task-category">'+esc(t.category||'General')+'</span><span class="daily-task-due">'+(t.due?'Due · '+esc(dateFmt(t.due)):'No due date')+'</span></span></button></div><footer class="daily-task-footer"><button class="daily-reminder-btn" type="button" data-action="edit-task" data-id="'+t.id+'"><span aria-hidden="true">◴</span> Set reminder</button><div class="daily-task-tools"><span class="daily-task-timer" title="Focus timer" aria-hidden="true">◴</span><details class="daily-task-menu"><summary aria-label="More actions for '+esc(t.title||'task')+'" title="More actions">⋮</summary><div class="daily-task-menu-pop"><button type="button" data-action="share-task-whatsapp" data-id="'+t.id+'">Share on WhatsApp</button><button type="button" data-action="share-task-telegram" data-id="'+t.id+'">Share on Telegram</button><button type="button" data-action="share-task-copy" data-id="'+t.id+'">Copy task</button><button type="button" data-action="edit-task" data-id="'+t.id+'">Edit task</button><button class="menu-delete" type="button" data-action="delete-task" data-id="'+t.id+'">Delete</button></div></details></div></footer></article>';
 const filtered=items=>items.filter(t=>categoryFilter==='All'||String(t.category||'General')===categoryFilter);
 let items;
 if(completedView)items=filtered(completedTasks);
 else if(view==='Overdue')items=filtered(overdue);
 else if(view==='Today')items=filtered(open.filter(t=>t.due===now||t.due&&t.due<now));
 else if(view==='Tomorrow')items=filtered(open.filter(t=>t.due===addDays(1)));
 else if(view==='Upcoming')items=filtered([...dueWeek,...later,...noDate]);
 else items=filtered([...open].sort((a,b)=>{if(a.due&&b.due)return a.due.localeCompare(b.due);if(a.due)return -1;if(b.due)return 1;return (b.created||0)-(a.created||0)}));
 const chips=['All',...categories];
 const taskCollectionKey=completedView?'tasks-completed':'tasks-open',shown=collectionVisibleCount(taskCollectionKey,items.length);const content=items.length?'<div class="daily-task-stack">'+items.slice(0,shown).map(card).join('')+'</div>'+collectionMoreButton(taskCollectionKey,items.length,shown):(completedView?empty('No completed tasks yet. Your finished tasks will appear here.','✓'):categoryFilter==='All'?'<div class="daily-task-empty-state">'+empty('No open tasks yet. Add a task to get started.','✓')+'<button class="daily-empty-add-task" type="button" data-action="new-task">Add task</button></div>':empty('No tasks in this category.','✓'));
 return '<div class="daily-planner-redesign daily-planner-reference"><header class="daily-planner-topbar daily-planner-heading daily-planner-reference-heading"><div class="daily-task-title"><button type="button" class="back-home-icon" data-page="overview" aria-label="Back to Home" title="Back to Home">←</button><div><h1>My Tasks</h1><p class="subtitle">'+open.length+' pending · '+dueCount+' with due date</p></div></div><span class="daily-reference-progress" aria-label="'+doneCount+' of '+total+' tasks completed"><span aria-hidden="true">✓</span> '+doneCount+'/'+total+'</span><div class="daily-task-header-actions"><button class="daily-show-open-tasks" type="button" data-action="planner-view" data-id="All">Show all tasks</button><button class="daily-new-task-primary" type="button" data-action="new-task">Add task</button></div></header><nav class="planner-tabs daily-filter-tabs daily-category-chips" aria-label="Task categories">'+chips.map(x=>'<button class="planner-tab '+(!completedView&&categoryFilter===x?'active':'')+'" data-action="planner-category" data-id="'+esc(x)+'" aria-pressed="'+(!completedView&&categoryFilter===x)+'">'+esc(x==='All'?'All ('+open.length+')':x+' ('+all.filter(t=>String(t.category||'General')===x&&!t.done).length+')')+'</button>').join('')+(doneCount?'<button class="planner-tab '+(completedView?'active':'')+'" data-action="planner-view" data-id="Completed" aria-pressed="'+completedView+'">Completed ('+doneCount+')</button>':'')+'</nav><div class="daily-planner-content">'+content+'</div><button class="daily-reference-fab" type="button" data-action="new-task" aria-label="Add new task"><span aria-hidden="true">＋</span></button></div>';
}function studyPlanner(){const sessions=[...(data.studySessions||[])].sort((a,b)=>(a.date||'').localeCompare(b.date||''));return `${titleBlock('STUDY ROUTINE','Study planner','Plan study blocks by subject, date and duration.',btn('+ Add study session','new-study',true))}<div class="card"><div class="list">${sessions.length?sessions.map(x=>`<div class="list-item"><div class="list-icon">📚</div><div class="list-copy"><b>${esc(x.subject)}</b><small>${dateFmt(x.date)} · ${esc(x.duration||'')}${x.duration?' min':''} · ${esc(x.topic||'')}</small></div><button class="btn small danger" data-action="delete-study" data-id="${x.id}">Remove</button></div>`).join(''):empty('No study sessions planned yet.','📚')}</div></div>`}
function backupRestore(){return `${titleBlock('YOUR DATA','Backup & restore','Export a portable copy, or safely restore a verified Student Brain backup.') }<div class="grid two-col backup-grid"><div class="card backup-card"><h2>Backup</h2><p class="muted">Export notes, tasks, study sessions, memories, documents and workspace records. Keep a copy outside this browser.</p>${btn('Download backup','export-data',true)}</div><div class="card backup-card"><h2>Restore</h2><p class="muted">Choose a One JSON backup. We validate it and save a safety snapshot before replacing current data.</p><input id="restore-file" type="file" accept=".json,application/json" class="search"><div id="restore-preview" class="restore-preview muted" role="status" aria-live="polite">No backup selected. Current workspace data will remain unchanged until you confirm.</div><div style="margin-top:12px">${btn('Restore backup','restore-data')}</div></div><div class="card backup-safety" style="grid-column:1/-1"><h2>Local data safety</h2><p class="muted">One stores workspace data on this device in this browser. Offline changes stay here. Export backups regularly, especially before clearing browser data or changing devices.</p><span class="tag amber">Local-first · Offline supported</span></div></div>`}function jobApplicationCard(j){return '<article class="job-application-row"><div><b>'+esc(j.role)+'</b><small>'+esc(j.company)+' · '+dateFmt(j.appliedOn)+'</small>'+(j.url?'<a href="'+esc(j.url)+'" target="_blank" rel="noopener noreferrer">Open job listing ↗</a>':'')+'</div><span class="tag '+(j.status==='Offer'?'green':j.status==='Rejected'?'amber':'blue')+'">'+esc(j.status)+'</span><button class="btn small" data-action="edit-job-application" data-id="'+esc(j.id)+'">Edit</button><button class="btn small" data-action="delete-job-application" data-id="'+esc(j.id)+'">×</button></article>'}
function jobApplicationsPanel(){const jobs=Array.isArray(data.jobApplications)?data.jobApplications:[];return '<section class="card job-applications-panel"><div class="row"><div><div class="eyebrow">CAREER TRACKER</div><h2>Job applications</h2><p class="muted">'+jobs.length+' tracked · Keep every application and follow-up in one place.</p></div><button class="btn primary" data-action="new-job-application">+ Add application</button></div>'+(jobs.length?'<div class="job-application-list">'+[...jobs].sort((a,b)=>(b.updated||0)-(a.updated||0)).map(jobApplicationCard).join('')+'</div>':'<p class="muted">No applications yet. Add a role to track its progress.</p>')+'</section>'}
function freelanceInvoiceCard(x){const overdue=x.status!=='Paid'&&x.dueDate&&x.dueDate<today();return '<article class="freelance-invoice-row"><div class="freelance-invoice-main"><b>'+esc(x.client)+'</b><strong>'+esc(x.invoiceNo||'Invoice')+' · '+money(Number(x.amount)||0)+'</strong><small>'+esc(x.description||'Freelance work')+' · Due '+dateFmt(x.dueDate)+'</small></div><span class="tag '+(x.status==='Paid'?'green':overdue?'amber':'blue')+'">'+(overdue?'Overdue':esc(x.status))+'</span><button class="btn small" data-action="edit-freelance-invoice" data-id="'+esc(x.id)+'">Edit</button><button class="btn small" data-action="delete-freelance-invoice" data-id="'+esc(x.id)+'">×</button></article>'}
function freelanceInvoicesPanel(){const rows=Array.isArray(data.freelanceInvoices)?data.freelanceInvoices:[],outstanding=rows.filter(x=>x.status!=='Paid').reduce((n,x)=>n+(Number(x.amount)||0),0),received=rows.filter(x=>x.status==='Paid').reduce((n,x)=>n+(Number(x.amount)||0),0);return '<section class="card freelance-invoices-panel"><div class="row"><div><div class="eyebrow">FREELANCE WORK</div><h2>Clients & invoices</h2><p class="muted">Track client work, invoice due dates and payments.</p></div><button class="btn primary" data-action="new-freelance-invoice">+ Add invoice</button></div><div class="freelance-invoice-stats"><div><small>Outstanding</small><b>'+money(outstanding)+'</b></div><div><small>Received</small><b>'+money(received)+'</b></div><div><small>Invoices</small><b>'+rows.length+'</b></div></div>'+(rows.length?'<div class="freelance-invoice-list">'+[...rows].sort((a,b)=>(b.updated||0)-(a.updated||0)).map(freelanceInvoiceCard).join('')+'</div>':'<p class="muted">No invoices yet. Add your first client invoice to start tracking payments.</p>')+'</section>'}
function skillRoadmapCard(x){const steps=Array.isArray(x.steps)?x.steps:[],done=steps.filter(v=>v.done).length,pct=steps.length?Math.round(done/steps.length*100):0;return '<article class="skill-roadmap-row"><div><b>'+esc(x.name)+'</b><small>'+esc(x.goal||'Learning goal')+' · '+esc(x.level||'Self-paced')+'</small><div class="progress"><span style="width:'+pct+'%"></span></div><small>'+done+'/'+steps.length+' milestones · '+pct+'% complete'+(x.targetDate?' · Target '+dateFmt(x.targetDate):'')+'</small></div><span class="tag '+(pct===100?'green':'blue')+'">'+(pct===100?'Completed':esc(x.status||'In progress'))+'</span><button class="btn small" data-action="edit-skill-roadmap" data-id="'+esc(x.id)+'">Edit</button><button class="btn small" data-action="delete-skill-roadmap" data-id="'+esc(x.id)+'">×</button></article>'}
function skillRoadmapPanel(){const items=Array.isArray(data.skillRoadmaps)?data.skillRoadmaps:[];return '<section class="card skill-roadmap-panel"><div class="row"><div><div class="eyebrow">GROW YOUR SKILLS</div><h2>Skill-learning roadmap</h2><p class="muted">Turn a learning goal into milestones and track your progress.</p></div><button class="btn primary" data-action="new-skill-roadmap">+ Add skill</button></div>'+(items.length?'<div class="skill-roadmap-list">'+[...items].sort((a,b)=>(b.updated||0)-(a.updated||0)).map(skillRoadmapCard).join('')+'</div>':'<p class="muted">No skills added yet. Create a roadmap for a skill you want to learn.</p>')+'</section>'}
function projects(){const hasProjects=Array.isArray(data.projects)&&data.projects.length>0;return `${titleBlock('YOUR WORKSPACES','Projects','Organise personal goals, side projects and independent work — with tasks, milestones, files and budgets in one place.',btn('+ New project','new-project',true))}<section class="project-purpose-card"><div class="project-purpose-mark" aria-hidden="true">▣</div><div><b>Built for your personal projects</b><p>Use Projects to plan something you own or manage yourself. It is a personal workspace, not a team collaboration or shared project-management tool.</p></div></section>${hasProjects?'<div class="grid item-grid">'+[...data.projects].sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0)).map(projectCard).join('')+'</div>':'<section class="project-empty-start"><div class="project-empty-copy"><span class="eyebrow">A SIMPLE EXAMPLE</span><h2>Plan a website redesign</h2><p>Start with a clear outcome, break it into milestones, then connect tasks and reference files as you go.</p><ul><li>Define the pages and goals</li><li>Prepare the content and visuals</li><li>Build, review and launch</li></ul><button type="button" class="btn primary" data-action="new-project">Create your first project</button></div><div class="project-example-preview" aria-label="Example project preview"><div class="project-example-top"><span>EXAMPLE PROJECT</span><span class="tag blue">In progress</span></div><h3>Website redesign</h3><p>Refresh a personal website and publish the new version.</p><div class="project-example-progress"><span>Progress</span><b>1 of 3 milestones</b></div><div class="project-example-bar"><i></i></div><ol><li class="is-done">Define goals</li><li>Prepare content</li><li>Build and launch</li></ol><small>Illustration only · Nothing has been saved</small></div></section>'}`+jobApplicationsPanel()+freelanceInvoicesPanel()+skillRoadmapPanel();}
function expenseStat(label,num,note,icon,kind){return '<div class="card stat-card expense-quick-action"><span class="row"><span class="stat-label">'+label+'</span>'+(icon?'<span class="stat-icon">'+icon+'</span>':'')+'</span><span class="stat-number">'+num+'</span><span class="stat-note">'+note+'</span><button type="button" class="stat-open-hint" data-action="expense-quick-action" data-id="'+kind+'">'+(kind==='all'?'View all →':'Quick add +')+'</button></div>'}
function moneyTabs(active){const sections=[['spending','Spending','spending'],['income','Income','income'],['udhaar','Loans & Repayments','udhaar'],['split','Split bills','splitBills'],['budget','Budget & Savings','budget'],['reports','Reports','reports']];return '<nav class="money-tabs" aria-label="Money sections">'+sections.map(([id,label,target])=>'<a href="/'+(ONE_PAGE_PATHS[target]||target)+'/" class="money-tab '+(active===id?'active':'')+'" '+(active===id?'aria-current="page"':'')+' data-money-page="'+target+'">'+label+'</a>').join('')+'</nav>'}
function splitBillsPage(){
 if(!window.OneGroupTrips&&!window._oneGroupTripsLoading){
  window._oneGroupTripsLoading=new Promise(resolve=>{
   const script=document.createElement('script');
   script.src='group-trip.js?v=20270102-group-split7';
   script.onload=()=>{window._oneGroupTripsLoading=null;resolve();window.render?.()};
   script.onerror=()=>{window._oneGroupTripsLoading=null;resolve()};
   document.head.appendChild(script);
  });
 }
 const bills=[...(data.splitBills||[])].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim();
 const escapeName=name=>esc(name);
 const billCards=bills.length?bills.map(bill=>{
  const ledger=(data.expenses||[]).filter(e=>e.splitBillId===bill.id);
  const currentIsPayer=normalizeLoanPerson(bill.payer)===normalizeLoanPerson(userName)||normalizeLoanPerson(bill.payer)==='you';
  const rows=(bill.participants||[]).map(p=>{
   const targetPerson=currentIsPayer?p.name:bill.payer;
   const relevant=ledger.filter(e=>normalizeLoanPerson(e.person)===normalizeLoanPerson(targetPerson));
   const owed=relevant.filter(e=>e.kind==='lent').reduce((n,e)=>n+Number(e.amount||0),0)-relevant.filter(e=>e.kind==='lent_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
   const owe=relevant.filter(e=>e.kind==='borrowed').reduce((n,e)=>n+Number(e.amount||0),0)-relevant.filter(e=>e.kind==='borrowed_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
   const isCurrentPerson=normalizeLoanPerson(p.name)===normalizeLoanPerson(userName)||normalizeLoanPerson(p.name)==='you';
   const outstanding=currentIsPayer?(isCurrentPerson?0:Math.max(0,owed)):(isCurrentPerson?Math.max(0,owe):0);
   return {p,outstanding,currentIsPayer,targetPerson};
  }).filter(x=>x.outstanding>0.009);
  const settled=rows.length===0;
  const groupLabel=bill.group?'<span class="tag blue">'+escapeName(bill.group)+'</span>':'';
  return '<article class="card split-bill-card"><div class="split-bill-card-head"><div>'+groupLabel+'<span class="eyebrow">'+dateFmt(bill.date)+'</span><h3>'+escapeName(bill.title)+'</h3><small class="muted">Paid by '+escapeName(bill.payer)+' · '+(bill.participants||[]).length+' people · '+escapeName(bill.category||'Shared expense')+' · '+(bill.method==='custom'?'Custom split':bill.method==='percentage'?'Percentage split':'Equal split')+'</small></div><strong class="split-bill-total">'+money(bill.total)+'</strong></div><div class="split-bill-shares">'+(bill.participants||[]).map(p=>'<div class="split-bill-share"><span>'+escapeName(p.name)+(normalizeLoanPerson(bill.payer)===normalizeLoanPerson(p.name)?' · paid':'')+'</span><b>'+money(p.share)+'</b><small>'+(normalizeLoanPerson(bill.payer)===normalizeLoanPerson(p.name)?'Paid':(currentIsPayer?'Owes':(normalizeLoanPerson(p.name)===normalizeLoanPerson(userName)?'Your share':'Share')))+'</small></div>').join('')+'</div><div class="split-bill-footer"><span class="tag '+(settled?'green':'amber')+'">'+(settled?'Settled':'Pending · '+rows.length+' share(s)')+'</span><span class="muted">'+(settled?'All your tracked shares are settled':'Your tracked balance: '+money(rows.reduce((n,x)=>n+x.outstanding,0)))+'</span></div>'+(rows.length?'<div class="split-bill-debts">'+rows.map(x=>'<div class="split-bill-debt"><span>'+(x.currentIsPayer?escapeName(x.p.name)+' owes you':'You owe '+escapeName(bill.payer))+'</span><b>'+money(x.outstanding)+'</b><button type="button" class="btn small" data-action="split-settle" data-id="'+esc(bill.id)+'" data-person="'+esc(x.targetPerson)+'">Record payment</button><button type="button" class="btn small" data-action="split-copy-upi" data-id="'+esc(bill.id)+'" data-person="'+esc(x.targetPerson)+'" data-amount="'+x.outstanding+'">Copy UPI link</button></div>').join('')+'</div>':'')+'<div class="split-bill-actions"><button type="button" class="btn small" data-action="split-share-whatsapp" data-id="'+esc(bill.id)+'">Share bill on WhatsApp</button><button type="button" class="btn small danger" data-action="delete-split-bill" data-id="'+esc(bill.id)+'">Delete bill</button>'+(bill.upiId?'<small class="muted">UPI · '+escapeName(bill.upiId)+'</small>':'<small class="muted">Add UPI ID when copying a payment link</small>')+(bill.repeat==='monthly'?'<button type="button" class="btn small" data-action="split-repeat-next" data-id="'+esc(bill.id)+'">Create next month</button>':'')+'</div></article>';
 }).join(''):'<div class="card split-bill-empty"><div class="split-bill-empty-icon">↗</div><h3>No split bills yet</h3><p class="muted">Create your first group bill. One will calculate everyone’s share and add your personal balance to Loans & Repayments automatically.</p></div>';
 return moneyTabs('split')+titleBlock('GROUP EXPENSES','Split bills','Split a shared bill with One friends or anyone else. Your share automatically connects to Money & Loans.')+(window.OneGroupTrips?.render?.()||'')+'<section class="card split-bill-create split-receipt-card"><div class="split-bill-create-heading"><div><span class="eyebrow">QUICK ADD FROM RECEIPT</span><h2>Scan a receipt</h2><p class="muted">Take a photo or upload a receipt. One reads it on this device and fills the bill form for you. Review before saving.</p></div><span class="split-bill-create-mark">▧</span></div><label class="split-receipt-upload"> <span>Choose receipt photo</span><input id="split-receipt-upload" type="file" accept="image/*" capture="environment"></label><p id="split-receipt-status" class="muted" aria-live="polite">Your receipt image stays on this device; OCR text is not uploaded.</p></section><section class="card split-bill-create"><div class="split-bill-create-heading"><div><span class="eyebrow">NEW GROUP EXPENSE</span><h2>Create a split bill</h2><p class="muted">Add One users or people who do not use One. Names stay in your private workspace.</p></div><span class="split-bill-create-mark">÷</span></div><form id="split-bill-form" class="split-bill-form"><label>Bill title<input name="title" required maxlength="90" placeholder="e.g. Dinner at Cafe"></label><label>Group name (optional)<input name="group" maxlength="60" placeholder="e.g. Flatmates / Goa trip"></label><label>Expense type<select name="category"><option value="Shared expense">Shared expense</option><option value="Rent">Rent</option><option value="Electricity">Electricity</option><option value="Water">Water</option><option value="Wi-Fi">Wi-Fi</option><option value="Groceries">Groceries</option><option value="Maintenance">Maintenance</option><option value="Other bills">Other bills</option></select></label><div class="split-bill-form-grid"><label>Total bill ('+oneCurrencySymbol()+')<input name="total" type="number" required min="0.01" step="0.01" placeholder="2400"></label><label>Date<input name="date" type="date" required value="'+today()+'"></label></div><label>Who paid the bill?<input name="payer" required maxlength="80" value="'+esc(userName)+'" placeholder="Your name or friend’s name"><small>Use your own name if you paid. If someone else paid, enter their name.</small></label><label>Payee UPI ID (optional)<input name="upiId" maxlength="100" placeholder="name@upi"><small>Used to create a payment link only. One will never send money automatically.</small></label><label>Participants<input name="participants" list="split-contact-suggestions" required placeholder="You, Rahul, Aman, Priya"><datalist id="split-contact-suggestions">'+(data.people||[]).filter(p=>p.name).map(p=>'<option value="'+esc(p.name)+'"></option>').join('')+'</datalist><small>Choose a saved One contact suggestion or type anyone’s name. Separate multiple people with commas or new lines.</small></label><div class="split-bill-method"><span>Split method</span><label><input type="radio" name="method" value="equal" checked> Equal split</label><label><input type="radio" name="method" value="custom"> Custom amounts</label><label><input type="radio" name="method" value="percentage"> Percentage split (%)</label></div><label id="split-custom-wrap" hidden>Custom shares — one per line<input name="customShares" placeholder="You: 40&#10;Rahul: 30&#10;Aman: 30"><small data-split-custom-help>Enter each participant and their exact share. The total must match the bill.</small></label><label class="split-monthly-option"><input type="checkbox" name="monthlyRepeat" value="yes"> Repeat monthly <small>Save this as a monthly bill template. One will only create the next month when you choose to.</small></label><div class="split-bill-form-foot"><span class="muted">No one else needs a One account.</span><button type="submit" class="btn primary">Calculate & save bill</button></div></form></section><section class="split-bill-history"><div class="split-bill-history-head"><div><h2>Split history</h2><p class="muted">Track bills and pending shares.</p></div><span class="tag blue">'+bills.length+' bills</span></div><div class="split-bill-list">'+billCards+'</div></section>';
}
async function scanSplitReceipt(file){
 const status=document.querySelector('#split-receipt-status');
 const setStatus=value=>{if(status)status.textContent=value};
 if(!file||!String(file.type||'').startsWith('image/')){setStatus('Choose a receipt image (JPG, PNG or WebP).');return}
 if(file.size>12*1024*1024){setStatus('Receipt image must be under 12 MB.');return}
 try{
  setStatus('Loading on-device text recognition…');
  await ensureOneDocumentLibraries(false,true);
  if(!window.Tesseract)throw new Error('On-device OCR is unavailable in this browser. You can still enter the bill manually.');
  setStatus('Reading receipt locally…');
  const text=String(await runImageOCR(await documentFileForOcr(file))||'').trim();
  if(text.length<8)throw new Error('Could not read this receipt. Try a clearer, well-lit photo.');
  const lines=text.split(/\n+/).map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean);
  const totalLines=lines.filter(line=>/grand\s*total|total\s*amount|net\s*payable|amount\s*due|total\s*due|\btotal\b|कुल\s*राशि/i.test(line));
  const amountFrom=line=>{const matches=[...String(line).matchAll(/(?:₹|rs\.?\s*)?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi)].map(m=>Number(m[1].replace(/,/g,''))).filter(n=>Number.isFinite(n)&&n>0);return matches.length?matches[matches.length-1]:0};
  let amount=0;for(const line of totalLines){amount=amountFrom(line);if(amount)break}
  if(!amount){const values=lines.map(amountFrom).filter(n=>n>0);amount=values.length?Math.max(...values):0}
  const dateMatch=text.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/);
  let receiptDate=today();
  if(dateMatch){let day=Number(dateMatch[1]),month=Number(dateMatch[2]),year=Number(dateMatch[3]);if(year<100)year+=2000;const candidate=new Date(year,month-1,day);if(candidate.getFullYear()===year&&candidate.getMonth()===month-1&&candidate.getDate()===day)receiptDate=year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0')}
  const form=document.querySelector('#split-bill-form');
  if(!form)throw new Error('Bill form is not available. Reopen Split Bills and try again.');
  const merchant=lines.find(line=>/[A-Za-z\u0900-\u097f]{3}/.test(line)&&!/(tax|gst|invoice|receipt|cashier|phone|date|time|total|amount)/i.test(line))||'Receipt expense';
  form.elements.title.value=merchant.slice(0,90);
  if(amount)form.elements.total.value=amount.toFixed(2);
  form.elements.date.value=receiptDate;
  form.elements.category.value='Shared expense';
  setStatus('Receipt read on this device. '+(amount?'Detected total: '+money(Math.round(amount*100))+' · ':'Could not confidently detect the total · ')+'Check the fields, add participants, then save.');
  form.scrollIntoView({behavior:'smooth',block:'start'});
  if(!amount)form.elements.total.focus();
 }catch(error){setStatus(error.message||'Receipt scanning failed. Enter the bill manually.')}
}
async function scanExpenseReceipt(file){
 const status=document.querySelector('#expense-receipt-status'),setStatus=value=>{if(status)status.textContent=value};
 if(!file||!String(file.type||'').startsWith('image/')){setStatus('Choose a receipt image (JPG, PNG or WebP).');return}
 if(file.size>12*1024*1024){setStatus('Receipt image must be under 12 MB.');return}
 try{
  setStatus('Loading on-device text recognition…');await ensureOneDocumentLibraries(false,true);
  if(!window.Tesseract)throw new Error('On-device OCR is unavailable. Enter the expense manually.');
  setStatus('Reading receipt locally…');const raw=String(await runImageOCR(await documentFileForOcr(file))||'').trim();
  if(raw.length<8)throw new Error('Could not read this receipt. Try a clearer photo.');
  const lines=raw.split(/\\n+/).map(line=>line.replace(/\\s+/g,' ').trim()).filter(Boolean);
  const amountFrom=line=>{const matches=[...String(line).matchAll(/(?:₹|rs\\.?\\s*)?([0-9][0-9,]*(?:\\.[0-9]{1,2})?)/gi)].map(m=>Number(m[1].replace(/,/g,''))).filter(n=>Number.isFinite(n)&&n>0);return matches.length?matches[matches.length-1]:0};
  const totalLines=lines.filter(line=>/grand\\s*total|total\\s*amount|net\\s*payable|amount\\s*due|total\\s*due|\\btotal\\b|कुल\\s*राशि/i.test(line));let amount=0;for(const line of totalLines){amount=amountFrom(line);if(amount)break}if(!amount){const nums=lines.map(amountFrom).filter(n=>n>0);amount=nums.length?Math.max(...nums):0}
  const match=raw.match(/\\b(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{2,4})\\b/);let date=today();if(match){let d=+match[1],m=+match[2],y=+match[3];if(y<100)y+=2000;const parsed=new Date(y,m-1,d);if(parsed.getFullYear()===y&&parsed.getMonth()===m-1&&parsed.getDate()===d)date=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
  const form=document.querySelector('#edit-form');if(!form||form.elements.kind?.value!=='expense')throw new Error('Open Add expense and choose Expense / spending first.');
  const merchant=lines.find(line=>/[A-Za-z\\u0900-\\u097f]{3}/.test(line)&&!/(tax|gst|invoice|receipt|cashier|phone|date|time|total|amount)/i.test(line))||'Receipt expense';
  form.elements.description.value=merchant.slice(0,120);if(amount)form.elements.amount.value=amount.toFixed(2);form.elements.date.value=date;
  const lower=raw.toLowerCase(),category=form.elements.category; if(category){const choice=lower.match(/\\b(grocery|groceries|supermarket|vegetable|sabzi)\\b/)?'Shopping':lower.match(/\\b(restaurant|cafe|food|dining)\\b/)?'Food':lower.match(/\\b(fuel|petrol|diesel|taxi|uber|ola)\\b/)?'Travel':null;if(choice&&[...category.options].some(o=>o.value===choice))category.value=choice}
  setStatus('Receipt scanned on this device. '+(amount?'Detected total: '+money(amount)+' · ':'Total not confidently detected · ')+'Review description, amount, date and category, then save.');
  if(!amount)form.elements.amount?.focus();
 }catch(error){setStatus(error.message||'Receipt scanning failed. Enter details manually.')}
}
function createNextMonthlySplitBill(id){
 const source=(data.splitBills||[]).find(b=>b.id===id);
 if(!source||source.repeat!=='monthly'||!source.recurringId){toast('Monthly bill template not found');return}
 const series=(data.splitBills||[]).filter(b=>b.recurringId===source.recurringId).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const latest=series[0]||source,[year,month,day]=String(latest.date||today()).split('-').map(Number);
 const next=new Date(year,month,1);const lastDay=new Date(year,month+1,0).getDate();next.setDate(Math.min(day,lastDay));
 const date=next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0')+'-'+String(next.getDate()).padStart(2,'0');
 if(series.some(b=>String(b.date||'').slice(0,7)===date.slice(0,7))){toast('This month’s bill already exists');return}
 const billId=uid(),now=Date.now(),bill={...latest,id:billId,date,createdAt:now,updatedAt:now,title:latest.title.replace(/\s+\(\d{4}-\d{2}\)$/,'')};
 data.splitBills.unshift(bill);data.expenses=Array.isArray(data.expenses)?data.expenses:[];
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim();
 const payerIsUser=normalizeLoanPerson(bill.payer)===normalizeLoanPerson(userName)||normalizeLoanPerson(bill.payer)==='you';
 if(payerIsUser){bill.participants.filter(p=>normalizeLoanPerson(p.name)!==normalizeLoanPerson(userName)&&Number(p.share)>0).forEach(p=>data.expenses.push({id:uid(),description:'Split bill · '+bill.title,amount:p.share,category:'Loans & Repayments',date,kind:'lent',person:p.name,splitBillId:billId,source:'split-bill',updated:now,created:now}))}
 else{const own=bill.participants.find(p=>normalizeLoanPerson(p.name)===normalizeLoanPerson(userName)||normalizeLoanPerson(p.name)==='you');if(own?.share>0)data.expenses.push({id:uid(),description:'Split bill · '+bill.title,amount:own.share,category:'Loans & Repayments',date,kind:'borrowed',person:bill.payer,splitBillId:billId,source:'split-bill',updated:now,created:now})}
 persist();render();toast('Next month’s shared bill created and added to Money & Loans');
}
function saveSplitBill(form){
 const values=new FormData(form),title=String(values.get('title')||'').trim(),total=Number(values.get('total')),payer=String(values.get('payer')||'').trim(),date=String(values.get('date')||today()),method=String(values.get('method')||'equal'),group=String(values.get('group')||'').trim(),upiId=String(values.get('upiId')||'').trim(),category=String(values.get('category')||'Shared expense'),monthlyRepeat=values.get('monthlyRepeat')==='yes';
 if(!title||!payer||!Number.isFinite(total)||total<=0){toast('Enter a title, payer and valid total');return}
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim();
 const names=String(values.get('participants')||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean).map(n=>n.toLowerCase()==='you'?userName:n);
 if(!names.some(n=>n.toLowerCase()===userName.toLowerCase()||n.toLowerCase()==='you'))names.unshift(userName);
 if(!names.some(n=>n.toLowerCase()===payer.toLowerCase()))names.push(payer);
 const unique=[...new Map(names.map(n=>[n.toLowerCase(),n])).values()];
 if(unique.length<2){toast('Add at least two participants');return}
 let shares=[];
 if(method==='custom'||method==='percentage'){
  const parsed=String(values.get('customShares')||'').split(/\n/).map(line=>{const m=line.match(/^\s*(.+?)\s*[:=-]\s*₹?\s*([0-9]+(?:\.[0-9]{1,2})?)\s*$/);return m?{name:m[1].trim(),value:Number(m[2])}:null}).filter(Boolean);
  if(parsed.length!==unique.length||parsed.some(x=>!unique.some(n=>n.toLowerCase()===x.name.toLowerCase()))||new Set(parsed.map(x=>x.name.toLowerCase())).size!==unique.length){toast('Enter one valid '+(method==='percentage'?'percentage':'custom amount')+' for every participant');return}
  if(parsed.some(x=>!Number.isFinite(x.value)||x.value<0)){toast('Shares cannot be negative');return}
  const sum=parsed.reduce((n,x)=>n+x.value,0);
  if(method==='custom'&&Math.abs(sum-total)>0.01){toast('Custom shares must add up to '+money(total));return}
  if(method==='percentage'&&Math.abs(sum-100)>0.01){toast('Percentages must add up to 100%');return}
  if(method==='custom')shares=unique.map(name=>({name,share:parsed.find(x=>x.name.toLowerCase()===name.toLowerCase()).value}));
  else{
   const totalPaise=Math.round(total*100),raw=unique.map(name=>{const row=parsed.find(x=>x.name.toLowerCase()===name.toLowerCase());return {name,exact:totalPaise*row.value/100}}),floors=raw.map(x=>Math.floor(x.exact)),remaining=totalPaise-floors.reduce((n,x)=>n+x,0);
   const order=raw.map((x,i)=>({i,frac:x.exact-floors[i]})).sort((x,y)=>y.frac-x.frac);
   order.slice(0,remaining).forEach(x=>floors[x.i]++);
   shares=unique.map((name,i)=>({name,share:floors[i]/100}));
  }
 }else{
  const paise=Math.round(total*100),base=Math.floor(paise/unique.length),remainder=paise-base*unique.length;
  shares=unique.map((name,index)=>({name,share:(base+(index<remainder?1:0))/100}));
 }
 const billId=uid(),now=Date.now(),payerIsUser=payer.toLowerCase()===userName.toLowerCase()||payer.toLowerCase()==='you';
 const bill={id:billId,title,group,upiId,category,repeat:monthlyRepeat?'monthly':'none',recurringId:monthlyRepeat?uid():null,total:Math.round(total*100)/100,date,payer:payerIsUser?userName:payer,method,participants:shares,createdAt:now,updatedAt:now};
 data.splitBills=Array.isArray(data.splitBills)?data.splitBills:[];
 data.expenses=Array.isArray(data.expenses)?data.expenses:[];
 data.splitBills.unshift(bill);
 if(payerIsUser){
  shares.filter(p=>p.name.toLowerCase()!==userName.toLowerCase()&&p.name.toLowerCase()!=='you'&&p.share>0).forEach(p=>data.expenses.push({id:uid(),description:'Split bill · '+title,amount:p.share,category:'Loans & Repayments',date,kind:'lent',person:p.name,splitBillId:billId,source:'split-bill',updated:now,created:now}));
 }else{
  const ownShare=shares.find(p=>normalizeLoanPerson(p.name)===normalizeLoanPerson(userName)||p.name.toLowerCase()==='you');
  if(ownShare?.share>0)data.expenses.push({id:uid(),description:'Split bill · '+title,amount:ownShare.share,category:'Loans & Repayments',date,kind:'borrowed',person:payer,splitBillId:billId,source:'split-bill',updated:now,created:now});
 }
 persist();window.moneyTab='split';render();toast('Bill saved · shares added to Money & Loans');
}
function splitBillSummary(bill){
 const lines=['🧾 '+bill.title,bill.group?'Group: '+bill.group:'', 'Total: '+money(bill.total),'Paid by: '+bill.payer,'Date: '+dateFmt(bill.date),'','Shares:',...(bill.participants||[]).map(p=>'• '+p.name+': '+money(p.share))];
 const upiId=String(bill.upiId||'').trim();
 if(upiId){
  const upiLink='upi://pay?pa='+encodeURIComponent(upiId)+'&pn='+encodeURIComponent(bill.payer)+'&cu=INR&tn='+encodeURIComponent(('Split bill: '+bill.title).slice(0,80));
  lines.push('','Pay via UPI','UPI ID: '+upiId,'UPI payment link: '+upiLink);
 }else{
  lines.push('','UPI: Not added yet. Add a UPI ID to this bill before sharing to include payment details.');
 }
 lines.push('','Tracked in One · Money → Split bills');
 return lines.filter(Boolean).join('\n');
}
function shareSplitBillWhatsApp(id){
 const bill=(data.splitBills||[]).find(x=>x.id===id);if(!bill){toast('Bill not found');return}
 let upiId=String(bill.upiId||'').trim();
 if(!upiId){
  upiId=String(prompt('Add the payee UPI ID so it is included in the WhatsApp share (example: name@upi)')||'').trim();
  if(!upiId)return;
  if(!/^[\w.\-]{2,256}@[A-Za-z]{2,64}$/.test(upiId)){toast('Enter a valid UPI ID');return}
  bill.upiId=upiId;persist();
 }
 if(!/^[\\w.\\-]{2,256}@[A-Za-z]{2,64}$/.test(upiId)){toast('This bill has an invalid UPI ID. Edit it and try again.');return}
 const message=splitBillSummary(bill);
 window.open('https://wa.me/?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
}
async function copySplitBillUpi(id,personName,amount){
 const bill=(data.splitBills||[]).find(x=>x.id===id);if(!bill)return;
 let upiId=String(bill.upiId||'').trim();
 if(!upiId){upiId=String(prompt('Enter the payee UPI ID (example: name@upi)')||'').trim();if(!upiId)return;if(!/^[\w.\-]{2,256}@[A-Za-z]{2,64}$/.test(upiId)){toast('Enter a valid UPI ID');return}bill.upiId=upiId;persist()}
 if(!/^[\w.\-]{2,256}@[A-Za-z]{2,64}$/.test(upiId)){toast('This bill has an invalid UPI ID. Edit it and try again.');return}
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim();
 const payerIsUser=String(bill.payer||'').toLowerCase()===userName.toLowerCase();
 const payAmount=Number(amount)||((bill.participants||[]).find(p=>normalizeLoanPerson(p.name)===normalizeLoanPerson(userName))?.share||bill.total);
 const note=(bill.title+' · '+personName).slice(0,80);
 const link='upi://pay?pa='+encodeURIComponent(upiId)+'&pn='+encodeURIComponent(bill.payer)+'&am='+encodeURIComponent(payAmount.toFixed(2))+'&cu=INR&tn='+encodeURIComponent(note);
 try{await navigator.clipboard.writeText(link);toast('UPI payment link copied · open it in a UPI app')}catch(error){const input=document.createElement('textarea');input.value=link;input.style.position='fixed';input.style.opacity='0';document.body.appendChild(input);input.select();const ok=document.execCommand('copy');input.remove();toast(ok?'UPI payment link copied':'Could not copy payment link')}
}
function recordSplitPayment(billId,personName){
 const bill=(data.splitBills||[]).find(x=>x.id===billId);if(!bill)return;
 const userName=String(cloudUser?.user_metadata?.full_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'You').trim();
 const payerIsUser=normalizeLoanPerson(bill.payer)===normalizeLoanPerson(userName)||normalizeLoanPerson(bill.payer)==='you';
 const participant=(bill.participants||[]).find(item=>normalizeLoanPerson(item.name)===normalizeLoanPerson(personName));
 if(!participant){toast('Participant not found in this bill');return}
 const canonicalPerson=participant.name;
 const relevant=(data.expenses||[]).filter(e=>e.splitBillId===billId&&normalizeLoanPerson(e.person)===normalizeLoanPerson(canonicalPerson));
 const lent=relevant.filter(e=>e.kind==='lent').reduce((n,e)=>n+Number(e.amount||0),0)-relevant.filter(e=>e.kind==='lent_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
 const borrowed=relevant.filter(e=>e.kind==='borrowed').reduce((n,e)=>n+Number(e.amount||0),0)-relevant.filter(e=>e.kind==='borrowed_repayment').reduce((n,e)=>n+Number(e.amount||0),0);
 const outstanding=Math.max(0,payerIsUser?lent:borrowed);
 if(outstanding<=0.009){toast('This share is already settled');return}
 const raw=prompt('Payment received / paid for '+canonicalPerson+' (remaining '+money(outstanding)+')',outstanding.toFixed(2));
 if(raw===null)return;
 const amount=Number(raw);
 if(!Number.isFinite(amount)||amount<=0||amount-outstanding>0.009){toast('Enter an amount up to '+money(outstanding));return}
 data.expenses.push({id:uid(),description:'Split bill repayment · '+bill.title,amount:Math.round(amount*100)/100,category:'Repayment',date:today(),kind:payerIsUser?'lent_repayment':'borrowed_repayment',person:canonicalPerson,splitBillId:billId,source:'split-bill',updated:Date.now(),created:Date.now()});
 persist();render();toast('Split payment recorded in Loans & Repayments');
}
function moneyBarRows(rows,total){return rows.length?'<div class="list">'+rows.map(([name,value])=>'<div class="list-item"><div class="list-copy"><b>'+esc(name)+'</b><div style="height:7px;background:var(--line,#e5e7eb);border-radius:9px;overflow:hidden;margin-top:7px"><span style="display:block;height:100%;width:'+Math.max(2,Math.min(100,total?value/total*100:0))+'%;background:var(--accent,#64748b);border-radius:9px"></span></div></div><b>'+money(value)+'</b></div>').join('')+'</div>':empty('No data available yet.',oneCurrencySymbol())}
function moneyInsightsCharts(all,month){
 const expenseRows=all.filter(e=>(e.kind||'expense')==='expense'),category={};
 expenseRows.filter(e=>String(e.date||'').startsWith(month)).forEach(e=>{const k=e.category||'Other';category[k]=(category[k]||0)+Math.max(0,Number(e.amount)||0)});
 const categoryRows=Object.entries(category).sort((a,b)=>b[1]-a[1]),categoryTotal=categoryRows.reduce((n,x)=>n+x[1],0);
 const [year,mon]=month.split('-').map(Number),trend=[];
 for(let offset=5;offset>=0;offset--){const d=new Date(year,mon-1-offset,1),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const value=expenseRows.filter(e=>String(e.date||'').startsWith(key)).reduce((n,e)=>n+Math.max(0,Number(e.amount)||0),0);trend.push([d.toLocaleDateString(oneMoneyPreferences().locale||undefined,{month:'short',year:'2-digit'}),value])}
 const maxTrend=Math.max(1,...trend.map(x=>x[1]));
 const groupTotals=new Map();for(const bill of data.splitBills||[]){const label=String(bill.group||'Ungrouped').trim()||'Ungrouped',amount=Math.max(0,Number(bill.total)||0);if(amount>0)groupTotals.set(label,(groupTotals.get(label)||0)+amount)}const groupRows=[...groupTotals.entries()].sort((a,b)=>b[1]-a[1]);
 return '<div class="grid stats"><section class="card"><h2>Spending by category</h2>'+moneyBarRows(categoryRows,categoryTotal)+'</section><section class="card"><h2>Shared bill totals by group</h2>'+moneyBarRows(groupRows,groupRows.reduce((n,x)=>n+x[1],0))+'</section></div><section class="card"><h2>Last 6 months</h2><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:end;min-height:150px">'+trend.map(([label,value])=>'<div style="text-align:center;min-width:0"><div title="'+money(value)+'" style="height:100px;display:flex;align-items:end;justify-content:center"><span style="display:block;width:65%;height:'+Math.max(3,value/maxTrend*100)+'%;background:var(--accent,#64748b);border-radius:6px 6px 0 0"></span></div><b style="font-size:12px">'+money(value)+'</b><small class="muted" style="display:block">'+esc(label)+'</small></div>').join('')+'</div></section>';
}
function safeToSpendPanel(){
 data.moneySettings=data.moneySettings||{currentBalance:null};data.upcomingBills=Array.isArray(data.upcomingBills)?data.upcomingBills:[];
 const balance=Number(data.moneySettings.currentBalance),hasBalance=Number.isFinite(balance)&&data.moneySettings.currentBalance!==null&&data.moneySettings.currentBalance!=='';
 const bills=data.upcomingBills.filter(b=>!b.paid),due=bills.reduce((n,b)=>n+Math.max(0,Number(b.amount)||0),0),safe=hasBalance?balance-due:null;
 return '<section class="card"><div class="eyebrow">CASH FLOW CHECK</div><h2>Safe-to-spend balance</h2><p class="muted">Your manually entered available balance minus unpaid upcoming bills. This is not a live bank balance.</p><div class="money-budget-number">'+(safe===null?'Set your balance':money(safe))+'</div><div class="toolbar"><label for="money-current-balance">Available balance ('+oneCurrencySymbol()+')</label><input id="money-current-balance" type="number" min="0" step="0.01" class="search" value="'+(hasBalance?balance:'')+'" placeholder="Enter current balance"><button class="btn primary" data-action="save-money-balance">Save balance</button></div><h3>Upcoming bills</h3><div class="list">'+(data.upcomingBills.length?data.upcomingBills.slice().sort((a,b)=>String(a.dueDate||'').localeCompare(String(b.dueDate||''))).map(b=>'<div class="list-item"><div class="list-copy"><b>'+esc(b.name||'Bill')+'</b><small>'+esc(b.dueDate||'No due date')+(b.paid?' · Paid':' · Unpaid')+'</small></div><b>'+money(b.amount)+'</b><button class="btn small" data-action="toggle-upcoming-bill" data-id="'+esc(b.id)+'">'+(b.paid?'Mark unpaid':'Mark paid')+'</button><button class="btn small danger" data-action="delete-upcoming-bill" data-id="'+esc(b.id)+'">×</button></div>').join(''):empty('No upcoming bills added.',oneCurrencySymbol()))+'</div><div class="toolbar"><input id="upcoming-bill-name" class="search" placeholder="Bill name"><input id="upcoming-bill-amount" class="search" type="number" min="0.01" step="0.01" placeholder="Amount '+oneCurrencySymbol()+'"><input id="upcoming-bill-date" class="search" type="date"><button class="btn" data-action="add-upcoming-bill">Add bill</button></div><small class="muted">Unpaid bills total: '+money(due)+'</small></section>';
}
function expenses(){
 const tab=window.moneyTab||'spending',month=Object.prototype.hasOwnProperty.call(window,'expenseMonth')?window.expenseMonth:today().slice(0,7),all=[...(data.expenses||[])].sort((a,b)=>(b.date||'').localeCompare(a.date||'')),kind=e=>e.kind||'expense';
 if(tab==='udhaar')return moneyTabs(tab)+loanTracker();
 if(tab==='split')return splitBillsPage();
 const monthRecords=all.filter(e=>e.date?.startsWith(month)),sum=(records,k)=>records.filter(e=>kind(e)===k).reduce((n,e)=>n+Number(e.amount||0),0);
 const spent=sum(monthRecords,'expense'),income=sum(monthRecords,'income'),lent=sum(monthRecords,'lent')-sum(monthRecords,'lent_repayment'),borrowed=sum(monthRecords,'borrowed')-sum(monthRecords,'borrowed_repayment');
 if(tab==='budget'){
  data.moneyBudgets=Array.isArray(data.moneyBudgets)?data.moneyBudgets:[];
  const budget=data.moneyBudgets.find(x=>x.month===month),baseLimit=baseMonthlyBudgetForMonth(month,budget,data.moneySettings,today().slice(0,7)),adjustments=Array.isArray(budget?.adjustments)?budget.adjustments:[],extraLimit=adjustments.reduce((n,x)=>n+Math.max(0,Number(x.amount)||0),0),limit=baseLimit+extraLimit,remaining=limit-spent,pct=limit?Math.min(100,Math.round(spent/limit*100)):0;
  return moneyTabs(tab)+titleBlock('PLAN YOUR MONEY','Budget & Savings','Set a monthly spending limit and see how much you have left.','<div class="money-budget-month-filter"><label for="expense-month">Month</label><input id="expense-month" type="month" class="search" value="'+esc(month)+'"></div>')+safeToSpendPanel()+'<section class="card money-budget-card"><div class="eyebrow">MONTHLY SPENDING BUDGET</div><div class="money-budget-number">'+money(spent)+' <small>spent</small></div><div class="money-budget-track"><span style="width:'+pct+'%"></span></div><div class="row"><span>'+money(baseLimit)+' base + '+money(extraLimit)+' extra = '+money(limit)+' total</span><b class="'+(remaining<0?'is-over-budget':'')+'">'+(limit?money(remaining)+' left':'Set a budget')+'</b></div><div class="money-budget-form money-budget-base"><label for="money-budget-amount">Base monthly budget ('+oneCurrencySymbol()+')</label><input id="money-budget-amount" class="search" type="number" min="1" step="1" placeholder="e.g. 5000" value="'+(baseLimit||'')+'"><button class="btn primary" type="button" data-action="save-money-budget">Save base budget</button></div><div class="money-budget-form money-budget-extra"><label for="money-budget-extra-amount">Add extra money ('+oneCurrencySymbol()+')</label><input id="money-budget-extra-amount" class="search" type="number" min="1" step="1" placeholder="e.g. 2000"><label for="money-budget-extra-purpose">Purpose</label><input id="money-budget-extra-purpose" class="search" type="text" maxlength="80" placeholder="Personal, college, travel…"><button class="btn" type="button" data-action="add-money-budget-extra">Add extra money</button></div>'+(adjustments.length?'<div class="budget-extra-list"><strong>Extra money this month</strong>'+adjustments.map(x=>'<div class="row"><span>'+esc(x.purpose||'Extra money')+'</span><b>+'+money(x.amount)+'</b><button class="btn small danger" type="button" data-action="delete-money-budget-extra" data-id="'+esc(x.id||'')+'" aria-label="Remove '+esc(x.purpose||'extra money')+'">Remove</button></div>').join('')+'</div>':'')+'<p class="muted">Your base budget resets by month. Extra money is tracked only in the month you add it.</p></section><div class="grid stats"><div class="card"><span class="stat-label">Income this month</span><div class="stat-number">'+money(income)+'</div></div><div class="card"><span class="stat-label">Unspent budget</span><div class="stat-number">'+money(limit?Math.max(0,remaining):0)+'</div></div></div>';
 }
 if(tab==='reports'){
  const categories={};monthRecords.filter(e=>kind(e)==='expense').forEach(e=>categories[e.category||'Other']=(categories[e.category||'Other']||0)+Math.max(0,Number(e.amount)||0));
  const rows=Object.entries(categories).sort((a,b)=>b[1]-a[1]),top=rows[0]?.[0]||'—',count=monthRecords.length;
  return moneyTabs(tab)+titleBlock('MONEY INSIGHTS','Monthly reports','Category, month and group trends with a clear monthly cash-flow summary.')+'<div class="toolbar"><label for="expense-month">Month</label><input id="expense-month" type="month" class="search" value="'+esc(month)+'"></div><div class="grid stats"><div class="card"><span class="stat-label">Total spending</span><div class="stat-number">'+money(spent)+'</div></div><div class="card"><span class="stat-label">Income received</span><div class="stat-number">'+money(income)+'</div></div><div class="card"><span class="stat-label">Net cash flow</span><div class="stat-number">'+money(income-spent)+'</div></div><div class="card"><span class="stat-label">Transactions</span><div class="stat-number">'+count+'</div></div><div class="card"><span class="stat-label">Top category</span><div class="stat-number">'+esc(top)+'</div></div></div>'+moneyInsightsCharts(all,month);
 }
 const filterKind=tab==='income'?'income':'expense',records=monthRecords.filter(e=>kind(e)===filterKind);
 return moneyTabs(tab)+titleBlock('EVERYDAY MONEY','Spending Overview',tab==='income'?'Track salary, refunds and other money received.':'Track everyday expenses and spending in one place.','<div class="money-heading-actions"><button type="button" class="btn" data-money-tab="split">÷ Split a bill</button>'+btn('+ Add transaction','new-expense',true)+'</div>')+'<div class="toolbar"><input id="expense-month" type="month" class="search" style="max-width:210px" value="'+esc(month)+'">'+btn('Show all','all-expenses')+'</div><div class="grid stats money-summary-grid">'+expenseStat('Spending this month',money(spent),'Expenses recorded this month','','expense')+expenseStat('You are owed',money(lent),'Total lent minus repayments','↗','lent')+expenseStat('You owe others',money(borrowed),'Borrowed less repayments','↙','borrowed')+'<div class="card"><span class="stat-label">Income this month</span><div class="stat-number">'+money(income)+'</div><small class="stat-note">Money received this month</small></div></div>'+'<div class="card"><div class="list">'+(records.length?records.slice(0,collectionVisibleCount('money',records.length)).map(e=>'<div class="list-item money-transaction-row"><div class="list-icon">₹</div><div class="list-copy"><b>'+esc(e.description)+'</b><small>'+esc(kind(e)==='income'?'Income received':'Expense')+' · '+esc(e.category||'Other')+' · '+dateFmt(e.date)+'</small></div><b>'+money(e.amount)+'</b><button class="btn small" data-action="edit-expense" data-id="'+e.id+'">Edit</button><button class="btn small danger" data-action="delete-expense" data-id="'+e.id+'" aria-label="Delete transaction" title="Delete transaction">Delete</button></div>').join('')+collectionMoreButton('money',records.length,collectionVisibleCount('money',records.length)):empty('You have not tracked any '+(tab==='income'?'income':'expenses')+' this month. '+(tab==='income'?'Add an income record':'Log a purchase')+' to get started.','₹'))+'</div></div>';
}function ask(){const hasMessages=data.messages.length>0;return `<section class="chat-shell ${hasMessages?"has-messages":"is-empty"}" aria-label="Ask One chat"><header class="chat-intro"><button type="button" class="chat-back" data-page="overview" aria-label="Back to Today" title="Back to Today">←</button><div class="chat-brand-mark" aria-hidden="true">✦</div><div class="chat-intro-copy"><div class="eyebrow">YOUR PERSONAL ASSISTANT</div><h2>Ask One</h2><p>Ask about your saved notes, files, tasks, projects and money.</p></div><span class="chat-context-pill"><span aria-hidden="true">●</span> Saved context</span></header>${!hasMessages?`<div class="chat-welcome">
<div class="ask-welcome-heading"><p>What would you like to get done?</p><span>Ask in your own words. One can help plan, find and organize.</span></div>
<section class="ask-example-section" aria-label="Example questions and answers">
 <div class="ask-example-heading"><h3>See what you can ask</h3><span>Example conversations · Tap a question to try it</span></div>
 <div class="ask-example-grid">
  <button type="button" class="ask-example-card" data-question="What should I focus on today?">
   <span class="ask-example-label">EXAMPLE · PLANNING</span><b class="ask-example-question">“What should I focus on today?”</b>
   <span class="ask-example-answer"><strong>One can:</strong> Review your due and overdue tasks, then suggest a practical order for the day.</span>
   <span class="ask-example-try">Try this question ↗</span>
  </button>
  <button type="button" class="ask-example-card" data-question="Find my saved rent agreement PDF">
   <span class="ask-example-label">EXAMPLE · DOCUMENTS</span><b class="ask-example-question">“Find my saved rent agreement PDF.”</b>
   <span class="ask-example-answer"><strong>One can:</strong> Search your saved documents and show matching files and available source details.</span>
   <span class="ask-example-try">Try this question ↗</span>
  </button>
  <button type="button" class="ask-example-card" data-question="How much have I spent this month?">
   <span class="ask-example-label">EXAMPLE · MONEY</span><b class="ask-example-question">“How much have I spent this month?”</b>
   <span class="ask-example-answer"><strong>One can:</strong> Add up the expenses recorded for this month and summarize the main categories.</span>
   <span class="ask-example-try">Try this question ↗</span>
  </button>
 </div>
 <p class="ask-example-disclaimer">These are examples, not your account data. Answers depend on the information saved in your workspace.</p>
</section>
<section class="ask-prompt-group" aria-label="Create and organize"><h3>Take action</h3><div class="suggestions">
<button class="suggestion" data-question="Create a task to finish my assignment tomorrow">＋ Create a task</button>
<button class="suggestion" data-question="Remind me tomorrow at 9 AM to study">◷ Set a reminder</button>
<button class="suggestion" data-question="Log ₹240 metro expense today">₹ Log an expense</button>
</div></section>
<section class="ask-prompt-group" aria-label="Understand your workspace"><h3>Explore your workspace</h3><div class="suggestions">
<button class="suggestion" data-question="Give me a daily briefing with priorities and overdue tasks">✦ Daily briefing</button>
<button class="suggestion" data-question="Find my saved PDF documents">▤ Find my documents</button>
<button class="suggestion" data-question="Review my week: tasks completed, habits and spending">↗ Weekly review</button>
</div></section></div>`:``}<div class="chat-messages" id="chat-messages" role="log" aria-live="polite" aria-relevant="additions text">${(Array.isArray(data.messages)?data.messages:[]).map((m,i)=>`<article class="chat-message-row ${m.role==='user'?'from-user':'from-one'}"><div class="bubble ${m.role==='user'?'user':'assistant'}" style="${m.role==='user'?'background:#f5f5f5!important;color:#111!important;border:1px solid #d7d7d7!important;':'background:#191a1d!important;color:#f7f7f8!important;border:1px solid #45474d!important;'}"><div class="bubble-content" style="${m.role==='user'?'display:block!important;background:transparent!important;color:#111!important;-webkit-text-fill-color:#111!important;opacity:1!important;visibility:visible!important;font-size:15px!important;line-height:1.7!important;':'display:block!important;background:transparent!important;color:#f7f7f8!important;-webkit-text-fill-color:#f7f7f8!important;opacity:1!important;visibility:visible!important;font-size:15px!important;line-height:1.7!important;'}">${formatChatText(m.content)}</div>${m.fileResults?.length?`<div class="chat-file-results">${m.fileResults.map(file=>`<button class="vault-search-result" type="button" data-action="open-uploaded-file" data-id="${esc(file.id)}"><span><b>${esc(file.name)}</b><small>${esc(file.type.toUpperCase())} · ${esc(file.tags.join(', '))}</small></span><span>Open ↗</span></button>`).join('')}</div>`:''}${m.actionPreview?.rows?.length?'<section class="ask-action-preview" aria-label="Action preview"><b>'+esc(m.actionPreview.title)+'</b><dl>'+m.actionPreview.rows.map(row=>'<div><dt>'+esc(row.label)+'</dt><dd>'+esc(row.value)+'</dd></div>').join('')+'</dl>'+(m.pendingAction&&m.actionPreview.rows.length&&m.actionPreview.rows.some(row=>['Name','Due date','Time','Amount','Category','Target date','Person','Content preview'].includes(row.label))?'<div class="ask-preview-edit-fields">'+[['Name',pendingAction?.collection==='projects'?'name':pendingAction?.collection==='expenses'?'description':'title'],['Due date','due'],['Time','reminderTime'],['Amount','amount'],['Category','category'],['Target date','targetDate'],['Person','person'],['Content preview','content']].filter(pair=>m.actionPreview.rows.some(row=>row.label===pair[0])).map(pair=>{const rec=pendingAction?.type==='create-record'?pendingAction.record:null;const key=pair[1];return rec&&rec[key]!==undefined?'<label>'+pair[0]+'<input data-one-preview-field="'+key+'" value="'+esc(String(rec[key]))+'"></label>':''}).join('')+'<button type="button" class="btn small" data-action="apply-ask-preview-edits">Apply edits</button></div>':'')+'<small>Nothing changes until you confirm.</small></section>':''}${m.pendingAction?'<div class="chat-confirm-actions">'+(m.pendingDraft?'':'<button type="button" class="btn primary small" data-action="confirm-pending-action">Confirm</button>')+'<button type="button" class="btn small" data-action="cancel-pending-action">Cancel</button></div>':''}${m.sources?.length?`<span class="source">Sources: ${m.sources.map(esc).join(', ')}</span>`:``}</div></article>`).join('')}${chatBusy?'<div class="bubble assistant typing-indicator" role="status" aria-live="polite"><span>One is thinking</span><span class="typing-dots" aria-hidden="true"> ···</span></div>':''}<div class="one-command-picker" id="one-command-picker" aria-label="Ask One commands"><div class="one-command-picker-head"><span>Quick commands</span><small class="one-command-picker-hint">Tap to edit, then send</small></div><div class="one-command-picker-categories"><button type="button" class="one-command-category" data-one-command-text="Add task finish assignment tomorrow at 5 PM">＋ Task</button><button type="button" class="one-command-category" data-one-command-text="Remind me to pay rent tomorrow at 8 PM">◷ Reminder</button><button type="button" class="one-command-category" data-one-command-text="Spent 250 on lunch today">₹ Expense</button><button type="button" class="one-command-category" data-one-command-text="Save note meeting points">▤ Note</button><button type="button" class="one-command-category" data-one-command-text="Create project Hapn redesign">▱ Project</button><button type="button" class="one-command-category" data-one-command-text="Show my pending tasks">☷ Pending tasks</button><button type="button" class="one-command-category" data-one-command-text="Show my plan for today">◷ Today plan</button><button type="button" class="one-command-category" data-one-command-text="Help, what commands can you do?">⌘ Help</button></div><details class="one-command-more"><summary>Command shortcuts</summary><div class="one-command-picker-categories"><button type="button" class="one-command-category" data-one-command-prefix="/task">/task</button><button type="button" class="one-command-category" data-one-command-prefix="/expense">/expense</button><button type="button" class="one-command-category" data-one-command-prefix="/reminder">/reminder</button><button type="button" class="one-command-category" data-one-command-prefix="/note">/note</button><button type="button" class="one-command-category" data-one-command-prefix="/file">/file</button><button type="button" class="one-command-category" data-one-command-prefix="/money">/money</button><button type="button" class="one-command-category" data-one-command-prefix="/project">/project</button><button type="button" class="one-command-category" data-one-command-prefix="/memory">/memory</button></div></details></div><form class="chat-form" id="chat-form"><input id="chat-input" aria-label="Message One" placeholder="Message One…" autocomplete="off"><button class="btn primary chat-send" type="submit" ${chatBusy?'disabled':''}><span>${chatBusy?'Thinking…':'Send'}</span><span aria-hidden="true">↗</span></button></form>${window.OneCommands?.actionHistory?.().length?`<section class="ask-action-history" aria-label="Recent actions"><div class="ask-action-history-head"><b>Recent actions</b><button type="button" data-one-action-history-clear>Clear</button></div>${window.OneCommands.actionHistory().slice(0,5).map(item=>`<article class="ask-action-history-item ${item.undone?"is-undone":""}"><div><b>${esc(item.result)}</b><small>${esc(item.query)} · ${new Date(item.at).toLocaleString()}</small></div>${item.undoAvailable?`<button type="button" class="ask-undo-hint" data-one-action-undo="${esc(item.id)}">Undo</button>`:item.undone?`<span class="ask-undo-hint">Undone</span>`:""}</article>`).join("")}</section>`:""}${window.OneCommands?.history().length?`<div class="one-command-history" aria-label="Recent Ask One commands"><small>Recent</small>${window.OneCommands.history().map(q=>`<button type="button" data-one-command-replay="${esc(q)}" title="Run again">${esc(q)}</button>`).join('')}</div>`:''}<div class="chat-note">Chat history is kept for 48 hours; messages older than 48 hours are automatically deleted. Your message and relevant saved passages may be sent to Google Gemini to generate a reply. Google free-tier content may be used to improve Google products. Avoid sharing sensitive information and verify important answers with original sources.</div></section>`}
function personalMemory(){const memories=data.memories||[];return `${titleBlock('PERSONAL MEMORY','Personal memory','Save preferences and useful facts. Ask One can use them alongside your notes and saved documents.',btn('+ Add memory','new-memory',true))}<div class="card memory-explainer"><h2>Your personal memory, under your control</h2><p class="muted">Examples: preferred language, learning style, course goals, formatting preferences, or recurring context. Only add details you want saved in this browser.</p></div><div class="grid item-grid">${memories.length?memories.map(m=>`<article class="card memory-card"><div class="row"><span class="tag blue">${esc(m.category||'Preference')}</span><button class="btn small" data-action="edit-memory" data-id="${m.id}">Edit</button></div><h3>${esc(m.title)}</h3><p>${esc(m.content)}</p><div class="row"><small class="muted">Saved ${dateFmt(m.date||today())}</small><button class="btn small danger" data-action="delete-memory" data-id="${m.id}">Delete</button></div></article>`).join(''):`<div class="card" style="grid-column:1/-1">${empty('No personal memories yet. Add a preference or useful fact to help One tailor its answers.','✧')}</div>`}</div><p class="muted" style="font-size:11px;margin-top:15px">Memory is stored locally on this device and included in your workspace backup.</p>`}
function aiPrivacyControls(){const labels={notes:'Notes',tasks:'Tasks and reminders',projects:'Projects',documents:'Files and extracted text',money:'Money records',memories:'Saved memories',people:'People and follow-ups'};return '<section class="card"><h2>AI privacy</h2><p class="muted" style="font-size:12px;line-height:1.6">Choose what One can use to answer your AI questions. These choices apply to new questions. Money data is not shared by default.</p>'+Object.entries(labels).map(([key,label])=>'<label class="list-item ai-privacy-option" style="display:flex;align-items:center;justify-content:flex-start;gap:12px"><input type="checkbox" data-ai-share="'+key+'" '+((data.aiPrivacy||{})[key]!==false?'checked':'')+'><span>'+label+'</span></label>').join('')+'</section>'}
function zipCrc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return (crc^0xffffffff)>>>0;
}
function makeStoredZip(entries){
 const encoder=new TextEncoder(),local=[],central=[];let offset=0;
 const u16=(v)=>[v&255,(v>>>8)&255],u32=(v)=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
 const now=new Date(),dosTime=(now.getHours()<<11)|(now.getMinutes()<<5)|(Math.floor(now.getSeconds()/2)),dosDate=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 for(const entry of entries){
  const name=encoder.encode(entry.name),bytes=entry.bytes,crc=zipCrc32(bytes);
  const header=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(dosTime),...u16(dosDate),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0),...name]);
  local.push(header,bytes);
  const directory=new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(dosTime),...u16(dosDate),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...name]);
  central.push(directory);offset+=header.length+bytes.length;
 }
 const centralSize=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(entries.length),...u16(entries.length),...u32(centralSize),...u32(offset),...u16(0)]);
 return new Blob([...local,...central,end],{type:'application/zip'});
}
async function readOneOriginalZip(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const read16=o=>view.getUint16(o,true),read32=o=>view.getUint32(o,true);
 if(bytes.length<22||read32(0)!==0x04034b50)throw new Error('This is not a valid One original-files ZIP.');
 const entries=new Map();let offset=0,total=0;
 while(offset+4<=bytes.length&&read32(offset)===0x04034b50){
  if(offset+30>bytes.length)throw new Error('ZIP file is incomplete.');
  const flags=read16(offset+6),method=read16(offset+8),crc=read32(offset+14),size=read32(offset+18),compressed=read32(offset+22),nameLength=read16(offset+26),extraLength=read16(offset+28);
  if((flags&1)||(flags&8)||method!==0||size!==compressed)throw new Error('Only unencrypted One ZIP backups are supported.');
  const nameStart=offset+30,nameEnd=nameStart+nameLength,dataStart=nameEnd+extraLength,dataEnd=dataStart+size;
  if(dataEnd>bytes.length)throw new Error('ZIP entry is truncated.');
  const name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(nameStart,nameEnd));
  if(name.includes('..')||name.startsWith('/')||name.includes('\\'))throw new Error('Unsafe file path in ZIP.');
  if(name!=='manifest.json'&&!/^files\/[A-Za-z0-9_-]+-[^/]+$/.test(name))throw new Error('Unexpected file in ZIP backup.');
  if(entries.has(name))throw new Error('Duplicate ZIP entry.');
  const data=bytes.slice(dataStart,dataEnd);
  if(zipCrc32(data)!==crc)throw new Error('ZIP checksum failed for '+name+'.');
  entries.set(name,data);total+=size;offset=dataEnd;
  if(entries.size>101||total>100*1024*1024)throw new Error('ZIP backup exceeds the safe import limit.');
 }
 const manifestBytes=entries.get('manifest.json');if(!manifestBytes)throw new Error('One backup manifest is missing.');
 let manifest;try{manifest=JSON.parse(new TextDecoder().decode(manifestBytes))}catch(_){throw new Error('Backup manifest is unreadable.')}
 if(manifest?.format!=='One original-file export'||manifest.version!==1||!Array.isArray(manifest.files)||manifest.files.length>100)throw new Error('This ZIP is not a supported One original-files backup.');
 const files=[];
 for(const item of manifest.files){
  const id=String(item?.id||'').replace(/[^A-Za-z0-9_-]/g,'_'),name=String(item?.originalName||item?.name||'').trim();
  const entryName='files/'+id+'-'+name.replace(/[\\/:*?"<>|]+/g,'_').slice(0,140);
  const data=entries.get(entryName);if(!id||!name||!data)throw new Error('A file listed in the manifest is missing.');
  if(data.length>12*1024*1024)throw new Error(name+' exceeds the 12 MB per-file limit.');
  files.push({item,id,name,bytes:data});
 }
 if(files.length!==manifest.files.length||!files.length)throw new Error('No restorable files were found in this backup.');
 return {manifest,files,total};
}
async function previewOriginalZip(){
 const input=document.querySelector('#restore-original-files'),status=document.querySelector('#restore-original-preview');
 if(!input||!status)return;
 const file=input.files?.[0];if(!file){status.textContent='Choose a One original-files ZIP. Nothing will change until you confirm.';return}
 status.textContent='Checking backup…';
 try{const parsed=await readOneOriginalZip(file);status.textContent=parsed.files.length+' original file(s) · '+(parsed.total/1024/1024).toFixed(1)+' MB · verified. Existing files will not be overwritten.'}
 catch(error){status.textContent=String(error.message||'Could not read this backup.')}
}
async function importOriginalFiles(){
 const input=document.querySelector('#restore-original-files'),file=input?.files?.[0];
 if(!file){toast('Choose a One original-files ZIP first.');return}
 let parsed;try{parsed=await readOneOriginalZip(file)}catch(error){toast(String(error.message||'Invalid One backup.'));return}
 if(!confirm('Restore '+parsed.files.length+' original file(s) to this device? Existing files will not be overwritten. Cloud upload stays off.'))return;
 const added=[],records=[];
 try{
  for(const entry of parsed.files){
   const id=(data.documents||[]).some(doc=>doc.id===entry.id)?uid():entry.id;
   const mime=String(entry.item.mimeType||'').slice(0,120)||normalizedDocumentMime({name:entry.name,type:''});
   const restoredFile=new File([entry.bytes],entry.name,{type:mime,lastModified:Date.now()});
   await saveOriginalDocument(id,restoredFile);added.push(id);
   records.push({id,name:String(entry.item.name||entry.name).slice(0,255),originalName:entry.name,type:mime==='application/pdf'?'pdf':'image',mimeType:mime,size:entry.bytes.length,created:entry.item.created||Date.now(),createdAt:entry.item.created||Date.now(),updated:Date.now(),tags:Array.isArray(entry.item.tags)?entry.item.tags:[],note:String(entry.item.note||''),extractedText:'',extractedJson:{},chunks:[],ocrQuality:0,ocrEngine:'restore-pending',ocrStatus:'pending',jsonStatus:'pending',fileStored:true,cloudUploadStatus:'local_only',cloudUploadError:'Restored to this device only.'});
  }
  data.documents=data.documents||[];data.documents.push(...records);persist();render();
  toast('Restored '+records.length+' original file(s) to this device.');
 }catch(error){
  for(const id of added)await removeOriginalDocument(id);
  toast('Restore stopped safely. No document records were added. Check available device storage.');
 }
}
async function exportOriginalFiles(){
 const records=(data.documents||[]).filter(record=>record?.id);
 if(!records.length){toast('No saved original files to export.');return}
 const entries=[],manifest=[],missing=[];
 for(const record of records){
  try{
   const stored=await getOriginalDocument(record.id);
   if(!stored?.blob){missing.push(record.name||record.originalName||record.id);continue}
   const safeName=String(record.originalName||record.name||'document').replace(/[\\/:*?"<>|]+/g,'_').slice(0,140)||'document';
   entries.push({name:'files/'+String(record.id).replace(/[^a-zA-Z0-9_-]/g,'_')+'-'+safeName,bytes:new Uint8Array(await stored.blob.arrayBuffer())});
   manifest.push({id:record.id,name:record.name||'',originalName:record.originalName||record.name||'',mimeType:record.mimeType||stored.type||'',size:record.size||stored.size||0,created:record.created||null,tags:Array.isArray(record.tags)?record.tags:[],note:record.note||''});
  }catch(_){missing.push(record.name||record.originalName||record.id)}
 }
 if(!entries.length){toast('No readable original files found. Your saved records were not changed.');return}
 const readme={format:'One original-file export',version:1,exportedAt:new Date().toISOString(),files:manifest,missing};
 entries.push({name:'manifest.json',bytes:encoderBytes(JSON.stringify(readme,null,2))});
 const blob=makeStoredZip(entries),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='one-original-files-'+new Date().toISOString().slice(0,10)+'.zip';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 toast('Exported '+manifest.length+' original file(s)'+(missing.length?' · '+missing.length+' unavailable':'')+'. Keep this ZIP somewhere safe.');
}
function encoderBytes(value){return new TextEncoder().encode(value)}
async function refreshDeviceStorageStatus(){
 const status=document.querySelector('#one-device-storage-status');if(!status)return;
 status.textContent='Checking device storage…';
 try{
  const db=await openAIFileDB();let files=[];
  try{files=await new Promise((resolve,reject)=>{const tx=db.transaction('files','readonly'),req=tx.objectStore('files').getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error||new Error('Could not read local file list.'))})}finally{db.close()}
  const estimate=await navigator.storage?.estimate?.().catch(()=>null);
  const persisted=await navigator.storage?.persisted?.().catch(()=>false);
  const used=Number(estimate?.usage)||0,quota=Number(estimate?.quota)||0;
  const fileBytes=files.reduce((sum,file)=>sum+(Number(file.size)||0),0);
  const format=bytes=>bytes<1024*1024?(bytes/1024).toFixed(1)+' KB':(bytes/1024/1024).toFixed(2)+' MB';
  status.textContent=files.length+' original file(s) stored encrypted on this device · '+format(fileBytes)+(quota?' · Browser storage '+format(used)+' used of '+format(quota):'')+' · '+(persisted?'persistent storage granted':'browser may clear inactive site data');
 }catch(error){status.textContent='Could not read device storage status. Your saved files have not been changed.'}
}
async function requestPersistentDeviceStorage(){
 if(!navigator.storage?.persist){toast('Persistent storage is not supported by this browser. Export backups regularly.');return}
 try{const granted=await navigator.storage.persist();await refreshDeviceStorageStatus();toast(granted?'Device storage protection enabled':'Browser did not grant persistent storage. Export backups regularly.')}catch(_){toast('Could not request persistent device storage.')}
}
function settings(){const globalPrefs=oneMoneyPreferences();const globalCurrency=globalPrefs.currency||'INR';const uiLanguage=String(data.moneySettings?.uiLanguage||window.OneI18n?.language?.()||'en');const languageOptions=(window.OneI18n?.languages||[['en','English'],['hi','हिन्दी'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['ar','العربية'],['ja','日本語']]).map(([value,label])=>'<option value="'+value+'" '+(uiLanguage===value?'selected':'')+'>'+label+'</option>').join('');return `<section class="card"><h2>Regional preferences</h2><label class="list-item" for="one-ui-language"><span>Interface language</span><select id="one-ui-language">${languageOptions}</select></label><p class="muted" style="font-size:12px">Choose the language used across the OneBuddy interface.</p><p class="muted" style="font-size:13px;line-height:1.6">Choose how money values are displayed in One. This changes formatting only; it does not convert saved amounts or change transaction history.</p><label class="list-item" for="one-global-currency"><span>Display currency</span><select id="one-global-currency">${globalCurrencyOptionList(globalCurrency)}</select></label><label class="list-item" for="one-global-locale"><span>Date and number format</span><select id="one-global-locale"><option value="" ${!globalPrefs.locale?'selected':''}>Automatic · use this device</option>${[['en-US','English (United States)'],['en-GB','English (United Kingdom)'],['en-IN','English (India)'],['en-CA','English (Canada)'],['en-AU','English (Australia)'],['en-NZ','English (New Zealand)'],['en-IE','English (Ireland)'],['en-ZA','English (South Africa)'],['es-ES','Español (España)'],['es-MX','Español (México)'],['es-AR','Español (Argentina)'],['es-CO','Español (Colombia)'],['fr-FR','Français (France)'],['fr-CA','Français (Canada)'],['de-DE','Deutsch'],['de-AT','Deutsch (Österreich)'],['pt-BR','Português (Brasil)'],['pt-PT','Português (Portugal)'],['it-IT','Italiano'],['nl-NL','Nederlands'],['sv-SE','Svenska'],['da-DK','Dansk'],['nb-NO','Norsk Bokmål'],['fi-FI','Suomi'],['pl-PL','Polski'],['cs-CZ','Čeština'],['el-GR','Ελληνικά'],['uk-UA','Українська'],['ro-RO','Română'],['hu-HU','Magyar'],['hi-IN','हिन्दी'],['bn-BD','বাংলা'],['bn-IN','বাংলা (ভারত)'],['ur-PK','اردو'],['ar-SA','العربية'],['ar-AE','العربية (الإمارات)'],['he-IL','עברית'],['fa-IR','فارسی'],['ja-JP','日本語'],['ko-KR','한국어'],['zh-CN','简体中文'],['zh-TW','繁體中文'],['zh-HK','繁體中文 (香港)'],['th-TH','ไทย'],['vi-VN','Tiếng Việt'],['id-ID','Bahasa Indonesia'],['ms-MY','Bahasa Melayu'],['fil-PH','Filipino'],['tr-TR','Türkçe'],['ru-RU','Русский'],['sw-KE','Kiswahili'],['ta-IN','தமிழ்'],['te-IN','తెలుగు'],['mr-IN','मराठी'],['gu-IN','ગુજરાતી'],['pa-IN','ਪੰਜਾਬੀ']].map(([value,label])=>'<option value="'+value+'" '+(globalPrefs.locale===value?'selected':'')+'>'+label+'</option>').join('')}</select></label><small class="muted">${cloudReady&&cloudUser?'Currency preference is saved to your One account and syncs across signed-in devices.':'Currency preference is saved on this device; sign in to sync it across devices.'} Existing transaction amounts are not converted.</small></section><section class="card"><h2>Voice settings</h2><label class="list-item"><span>Language</span><select id="one-voice-language"><option value="en-US">English (United States)</option><option value="en-GB">English (United Kingdom)</option><option value="en-IN">English (India)</option><option value="es-ES">Español</option><option value="fr-FR">Français</option><option value="de-DE">Deutsch</option><option value="pt-BR">Português</option><option value="ar-SA">العربية</option><option value="ja-JP">日本語</option><option value="hi-IN">हिन्दी / Hinglish</option></select></label><label class="list-item"><span>Read replies aloud</span><input id="one-voice-speak" type="checkbox"></label></section>`+`${titleBlock('ACCOUNT & SETTINGS','Settings','Manage your account, apps and privacy.')}`+`<section class="card device-storage-card" style="padding:22px"><div class="row" style="align-items:flex-start;gap:14px"><div class="list-icon" style="font-size:24px">🔒</div><div class="list-copy"><h2 style="margin:0 0 4px">File storage</h2><small>Device-first · Private · Works offline</small></div><span class="tag green">Default</span></div><p class="muted" style="font-size:13px;line-height:1.7;margin:14px 0">PDFs and images stay encrypted in this device’s browser storage. One does not automatically upload original files to cloud storage. This also applies inside the One Android app.</p><div id="one-device-storage-status" class="muted" role="status" aria-live="polite" style="font-size:12px;padding:12px;border:1px solid var(--border-color,#ddd);border-radius:10px">Tap “Check storage” to view local file usage.</div><p id="restore-original-preview" class="muted" role="status" aria-live="polite" style="font-size:12px;margin:8px 0">Choose a One original-files ZIP. Nothing changes until you confirm.</p><div class="actions" style="margin-top:12px"><button class="btn" type="button" data-action="refresh-device-storage">Check storage</button><button class="btn" type="button" data-action="export-original-files">Export original files (.zip)</button><label class="btn" for="restore-original-files">Choose backup ZIP</label><input id="restore-original-files" type="file" accept=".zip,application/zip" hidden><button class="btn" type="button" data-action="import-original-files">Restore ZIP</button><button class="btn primary" type="button" data-action="protect-device-storage">Protect device storage</button></div><small class="muted" style="display:block;margin-top:10px">Browser storage protection is best-effort, not a backup. Clearing browser data or uninstalling the app may remove local files. Export a workspace backup before changing or resetting devices. Cloud backup will remain off unless you explicitly choose it in a future supported flow.</small></section><section class="card android-companion-card" style="padding:22px"><div class="row" style="align-items:flex-start;gap:14px"><div class="list-icon" style="font-size:24px">📱</div><div class="list-copy"><h2 style="margin:0 0 4px">One Companion for Android</h2><small>Quick notes, floating assistant bubble and optional UPI SMS sync.</small></div><span class="tag green">APK available</span></div><p class="muted" style="font-size:13px;line-height:1.7;margin:16px 0">Install on your Android phone and sign in with the same One account. Floating bubble and SMS capture are optional and require your permission.</p><div class="actions"><a class="btn primary" href="https://github.com/Arbaj-k/one/releases/download/one-sms-sync-v0.1.0/app-debug.apk" target="_blank" rel="noopener">Download Android APK ↓</a><a class="btn" href="https://github.com/Arbaj-k/one/releases/tag/one-sms-sync-v0.1.0" target="_blank" rel="noopener">Release notes ↗</a></div><small class="muted">Initial debug-signed build. Android may ask you to allow installation from this source. Only install if you trust this release.</small></section><section class="card reminder-connections-card" style="padding:22px"><div class="row" style="align-items:flex-start;gap:14px"><div class="list-copy"><h2 style="margin:0 0 4px">Reminders & notifications</h2><small>Choose how One keeps you informed about tasks and important updates.</small></div><span class="tag blue">Push service active</span></div><button class="notification-settings-preview" type="button" data-action="open-notifications" style="width:100%;display:flex;align-items:center;gap:12px;margin:18px 0;padding:14px;border:1px solid var(--border-color, #ddd);border-radius:12px;background:var(--k-panel,#fff);color:inherit;text-align:left;cursor:pointer"><span style="font-size:22px" aria-hidden="true">♧</span><span class="list-copy"><b>Notification centre</b><small class="muted" style="display:block">View unread alerts, past reminders and related tasks.</small></span><span aria-hidden="true" style="margin-left:auto;font-size:20px">›</span></button><div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div class="list-copy"><b>Device notifications</b><small>Allow this browser or installed PWA to show reminders and test the push connection.</small></div><span class="tag">Permission-based</span></div><div class="actions" style="margin-top:14px"><button class="btn primary" type="button" data-action="enable-reminders">Enable device notifications</button></div><div class="reminder-preferences" style="margin-top:14px;padding:14px;border:1px solid var(--border-color,#ddd);border-radius:12px"><h3 style="margin:0 0 10px">Reminder preferences</h3><label class="list-item"><span class="list-copy"><b>Task reminder alerts</b><small>Turn task notifications on or off for this workspace.</small></span><input id="one-reminders-enabled" type="checkbox"></label><label class="list-item"><span class="list-copy"><b>Quiet hours</b><small>Hold notifications during these hours; reminders resume afterwards.</small></span><input id="one-quiet-hours-enabled" type="checkbox"></label><div class="grid two-col"><label class="field"><span>Quiet hours start</span><input id="one-quiet-start" type="time" value="22:00"></label><label class="field"><span>Quiet hours end</span><input id="one-quiet-end" type="time" value="08:00"></label></div><label class="field"><span>Maximum task alerts per day</span><select id="one-max-task-alerts"><option value="3">3 alerts</option><option value="5">5 alerts</option><option value="10">10 alerts</option><option value="20">20 alerts</option><option value="50">No practical limit (50)</option></select></label><small class="muted" id="one-reminder-preferences-status" role="status" aria-live="polite">Preferences are saved in this workspace.</small></div><div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px"><div class="list-copy"><b>Background push delivery</b><small>Server dispatcher is configured and running every minute. Delivery requires this device to be subscribed and notifications allowed.</small></div><span class="tag green">Configured</span></div></section><div class="grid two-col"><div class="card"><h2>Workspace</h2><div class="list-item"><div class="list-icon">✦</div><div class="list-copy"><b>One workspace</b><small>Your personal workspace</small></div><span class="tag green">Ready</span></div><p class="muted" style="font-size:12px;line-height:1.7;margin-top:15px">Your data is saved in this browser. Export a backup regularly to keep a copy.</p></div><div class="card"><h2>Your data</h2><p class="muted" style="font-size:12px;line-height:1.7">Save a backup before deleting data from this device.</p><div class="actions">${btn('Export data ↓','export-data',true)}<button class="btn danger" type="button" data-action="clear-data" style="color:#DC2626;border:1px solid #DC2626;background:transparent">Delete local data</button></div></div></div><section class="card privacy-data-map"><h2>Privacy</h2><p class="muted" style="font-size:12px;line-height:1.65">Supabase manages your account and sign-in. Your workspace syncs to your private Supabase account. When you ask One a question, selected information may be sent to Google Gemini to create a reply.</p><div class="list-item"><div class="list-copy"><b>Saved on this device</b><small>A local copy of your workspace, uploaded files, pending changes and sign-in session.</small></div></div><div class="list-item"><div class="list-copy"><b>Shared with services</b><small>Supabase handles sign-in, sync and files. Gemini processes selected AI context. Google handles Google sign-in. Push services deliver reminders.</small></div></div><div class="list-item"><div class="list-copy"><b>Optional SMS sync</b><small>If you turn it on, One sends parsed transaction details to your account, not the full SMS message.</small></div></div><p class="muted" style="font-size:11px;line-height:1.6">Your browser keeps local data for offline use. Other scripts running on this website can access browser storage. Keep your device secure and avoid untrusted browser extensions.</p><a class="btn" href="docs/privacy-data-flow.md" target="_blank" rel="noopener">View how your data is used</a></section>${aiPrivacyControls()}`}function modal(title,body,saveLabel='Save'){const fab=document.querySelector('.floating-create-button');fab?.classList.add('is-hidden');const intro={task:'Add the details you need. You can change them anytime.',note:'Capture the important details and find them later.',expense:'Record the amount and what it was for.'}[formType]||'';document.querySelector('#modal-root').innerHTML=`<div class="modal-backdrop"><section class="modal create-form-screen form-${formType}" data-form-type="${formType}" role="dialog" aria-modal="true" aria-labelledby="edit-form-title"><div class="modal-head"><button type="button" class="modal-back-button" data-action="close-modal" aria-label="Back" title="Back"><span aria-hidden="true">${formType==='fileMeta'?'×':'←'}</span></button><div class="modal-title-copy"><h2 id="edit-form-title">${title}</h2>${intro?`<p class="form-intro">${intro}</p>`:''}</div></div><form id="edit-form" data-form-type="${formType}">${body}<div class="modal-actions"><button class="btn primary modal-save-button" type="submit">${saveLabel}</button></div></form></section></div>`}
function field(label,name,value='',type='text',opts={}){let val=esc(value??''),fieldId='one-field-'+String(name).replace(/[^a-z0-9_-]/gi,'-');const labelHtml='<label for="'+fieldId+'">'+label+'</label>';if(type==='textarea')return '<div class="field '+(opts.full?'full':'')+'">'+labelHtml+'<textarea id="'+fieldId+'" name="'+name+'" '+(opts.required?'required':'')+' placeholder="'+esc(opts.placeholder||'')+'">'+val+'</textarea></div>';if(type==='select')return '<div class="field '+(opts.full?'full':'')+'">'+labelHtml+'<select id="'+fieldId+'" name="'+name+'">'+opts.options.map(o=>{const parts=String(o).split('|'),v=parts.length>1?parts.shift():String(o),text=parts.length?parts.join('|'):String(o);return '<option value="'+esc(v)+'" '+(v===String(value??'')?'selected':'')+'>'+esc(text)+'</option>'}).join('')+'</select></div>';return '<div class="field '+(opts.full?'full':'')+'">'+labelHtml+'<input id="'+fieldId+'" name="'+name+'" type="'+type+'" value="'+val+'" '+(opts.required?'required':'')+' '+(opts.min!==undefined?'min="'+opts.min+'"':'')+' '+(opts.accept?'accept="'+esc(opts.accept)+'"':'')+' placeholder="'+esc(opts.placeholder||'')+'"></div>'}
function choiceField(label,name,value,options,segmented=false,optional=false){const choices=optional?['',...options]:options;return `<div class="field full choice-field ${segmented?'choice-segmented':''}"><label>${label}</label><input type="hidden" name="${name}" value="${esc(value??'')}"><div class="choice-options" role="group" aria-label="${label}">${choices.map(option=>{const v=String(option),caption=optional&&v===''?'None':v;return `<button type="button" class="choice-option ${String(value??'')===v?'is-selected':''}" data-choice-name="${name}" data-choice-value="${esc(v)}" aria-pressed="${String(value??'')===v?'true':'false'}">${esc(caption)}</button>`}).join('')}</div></div>`}
let editing=null,formType='';
function openKnowledgeEntry(){openForm('note');}
function openUploadForm(){
 const picker=document.createElement('input');
 picker.type='file';
 picker.accept='.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';
 picker.multiple=true;
 picker.setAttribute('aria-label','Choose PDF or image files');
 picker.style.cssText='position:fixed;width:1px;height:1px;opacity:0;left:-10000px;top:0';
 // Keep the picker attached to the document. Detached inputs can fail to open
 // the native file chooser in some mobile and desktop browsers.
 document.body.appendChild(picker);
 let handled=false;
 const cleanup=()=>{if(picker.isConnected)picker.remove()};
 picker.addEventListener('change',()=>{
  if(handled)return;
  handled=true;
  const files=Array.from(picker.files||[]);
  cleanup();
  if(!files.length)return;
  if(files.length===1)openFileMetadataDialog(files[0]);
  else processUploadedDocuments(files);
 },{once:true});
 picker.addEventListener('cancel',cleanup,{once:true});
 try{
  if(typeof picker.showPicker==='function')picker.showPicker();
  else picker.click();
 }catch(error){
  cleanup();
  toast('Could not open the file picker. Please use Uploaded Items to choose a file.');
  console.warn('File picker could not be opened:',error);
 }
}
function openMemoryForm(id){const item=id?(data.memories||[]).find(x=>x.id===id)||{}:{};editing=id||null;formType='memory';const body=field('Memory title','title',item.title,'text',{required:true,full:true,placeholder:'e.g. Preferred answer language'})+field('Type','category',item.category||'Preference','select',{options:['Preference','Personal context','Learning goal','Communication style','Other']})+field('Memory','content',item.content,'textarea',{required:true,full:true,placeholder:'e.g. Explain technical concepts in simple Hinglish with examples.'});modal(id?'Edit memory':'Add personal memory',body,id?'Save changes':'Save memory');}
function openForm(type,id){editing=id||null;formType=type;const collection=type==='note'?'notes':type==='task'?'tasks':type==='project'?'projects':type==='jobApplication'?'jobApplications':type==='freelanceInvoice'?'freelanceInvoices':type==='skillRoadmap'?'skillRoadmaps':'expenses';data[collection]=Array.isArray(data[collection])?data[collection]:[];let obj=id?data[collection].find(x=>x.id===id)||{}:{};let body='';
if(type==='task'&&!window.OneUpgrades){ensureOneUpgrades({root:document.querySelector('#page-content'),page,data,persist,render,toast,openForm,workspaceKey:workspaceStorageKey(),navigate:(p,tab)=>{page=p;if(tab)window.moneyTab=tab;render();},money,dateFmt,today,uid,esc}).then(loaded=>{if(loaded)openForm(type,id);else toast('Task upgrades could not load. Refresh and try again.')});return;}if(type==='note')body=field('Title (optional)','title',obj.title||'','text',{full:true,placeholder:'Give your note a title (optional)'})+field('Tags','tags',Array.isArray(obj.tags)?obj.tags.join(', '):(obj.tags||''),'text',{full:true,placeholder:'e.g. work, ideas, personal'})+'<div class="note-voice-tools"><button type="button" class="btn small" data-action="record-note-voice">🎙 Add by voice</button><small class="muted" id="note-voice-status" aria-live="polite">Dictation uses your browser speech recognition when supported.</small></div>'+field('Content','content',obj.content||'','textarea',{full:true,required:true,placeholder:'Write your note here…'});
if(type==='task')body=field('Reminder status','reminderStatus',obj.paused?'paused':'active','select',{options:['active|Active','paused|Paused']})+field('Task title','title',obj.title,'text',{required:true,full:true,placeholder:'e.g. Computer Networks assignment'})+choiceField('Category (optional)','category',obj.category||'Assignment',['Assignment','Exam','Project','Reading'],false,true)+field('Due date','due',obj.due,'date')+field('Reminder time','reminderTime',obj.reminderTime||'09:00','time')+field('Repeat','repeatRule',obj.repeatRule||'none','select',{options:['none|Does not repeat','daily|Daily','weekly|Weekly','monthly|Monthly']})+field('Notify before','notifyBeforeMinutes',String(obj.notifyBeforeMinutes??0),'select',{options:['0|At reminder time','10|10 minutes before','60|1 hour before','1440|1 day before']})+field('Related note (optional)','relatedNoteId',obj.relatedNoteId||'','select',{options:['|None',...(data.notes||[]).map(n=>n.id+'|'+(n.title||'Untitled note'))]})+field('Related document (optional)','relatedDocumentId',obj.relatedDocumentId||'','select',{options:['|None',...(data.documents||[]).map(d=>d.id+'|'+(d.name||'Untitled document'))]})+choiceField('Priority','priority',obj.priority||'Medium',['Low','Medium','High'],true,false)+field('Related project (optional)','projectId',obj.projectId||'','select',{options:['',...data.projects.map(p=>p.id+'|'+p.name)].map(x=>x.includes('|')?x:x),full:true})+(window.OneUpgrades?.subtaskFieldHtml?.(obj.subtasks)||'')+field('Notes (optional)','notes',obj.notes,'textarea',{full:true});
if(type==='study')body=field('Subject','subject','','text',{required:true,full:true})+field('Topic / chapter','topic','','text',{full:true})+field('Date','date',today(),'date',{required:true})+field('Duration (minutes)','duration','45','number',{required:true,min:1});
if(type==='skillRoadmap')body=field('Skill name','name',obj.name||'','text',{required:true,full:true,placeholder:'e.g. UI design / Python'})+field('Learning goal','goal',obj.goal||'','textarea',{full:true})+field('Current level','level',obj.level||'Beginner','select',{options:['Beginner','Intermediate','Advanced','Self-paced']})+field('Target date','targetDate',obj.targetDate||'','date')+field('Milestones (one per line)','stepsText',Array.isArray(obj.steps)?obj.steps.map(x=>(x.done?'[x] ':'')+x.title).join('\n'):'','textarea',{full:true,placeholder:'Learn the fundamentals\nBuild a practice project\nCreate a portfolio piece'});if(type==='freelanceInvoice')body=field('Client name','client',obj.client||'','text',{required:true,full:true})+field('Invoice number','invoiceNo',obj.invoiceNo||'','text',{full:true,placeholder:'e.g. INV-001'})+field('Work / service','description',obj.description||'','text',{required:true,full:true})+field(currencyFieldLabel('Amount'),'amount',obj.amount||'','number',{required:true,min:0.01})+field('Invoice date','invoiceDate',obj.invoiceDate||today(),'date',{required:true})+field('Due date','dueDate',obj.dueDate||'','date',{required:true})+field('Payment status','status',obj.status||'Sent','select',{options:['Draft','Sent','Partially paid','Paid','Overdue']})+field('Client email (optional)','clientEmail',obj.clientEmail||'','email')+field('Notes','notes',obj.notes||'','textarea',{full:true});if(type==='jobApplication')body=field('Company','company',obj.company||'','text',{required:true,full:true})+field('Role / position','role',obj.role||'','text',{required:true,full:true})+field('Application date','appliedOn',obj.appliedOn||today(),'date',{required:true})+field('Status','status',obj.status||'Applied','select',{options:['Applied','Interview','Assessment','Offer','Rejected','Withdrawn']})+field('Job link','url',obj.url||'','url',{full:true,placeholder:'https://…'})+field('Next follow-up','followUpOn',obj.followUpOn||'','date')+field('Notes','notes',obj.notes||'','textarea',{full:true});if(type==='project')body=field('Project name','name',obj.name,'text',{required:true,full:true})+field('Description','description',obj.description,'textarea',{full:true})+field(currencyFieldLabel('Project budget'),'budgetAmount',obj.budgetAmount??'','number',{min:0,full:true,placeholder:'Optional — set a spending limit'})+field('Status','status',obj.status||'In progress','select',{options:['In progress','On hold','Completed']})+field('Target date','targetDate',obj.targetDate,'date')+field('Deadline reminder','deadlineReminderDays',String(obj.deadlineReminderDays??7),'select',{options:['0|On due date','1|1 day before','3|3 days before','7|1 week before','14|2 weeks before','30|30 days before']});
if(type==='expense')body=field('Transaction type','kind',obj.kind||'expense','select',{options:['expense|Expense / spending','income|Income received','lent|I lent money','borrowed|I borrowed money','lent_repayment|Money returned to me','borrowed_repayment|I repaid money']})+'<section class="expense-receipt-inline"><b>Scan a receipt</b><label class="split-receipt-upload"><span>Take photo or choose receipt</span><input id="expense-receipt-upload" type="file" accept="image/*" capture="environment"></label><small id="expense-receipt-status" class="muted" aria-live="polite">Receipt is read on this device. Check the detected details before saving.</small></section>'+field('Description','description',obj.description,'text',{required:true,full:true,placeholder:'e.g. Lunch / Loan to Rahul'})+field('Person','person',obj.person||'','text',{full:true,placeholder:'Name of person (required for a loan)'}).replace('name="person"','name="person" list="loan-person-suggestions"')+'<datalist id="loan-person-suggestions">'+[...new Set((data.expenses||[]).filter(e=>['lent','borrowed','lent_repayment','borrowed_repayment'].includes(e.kind)).map(e=>String(e.person||'').trim()).filter(Boolean))].map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'+field('Amount ('+oneCurrencySymbol()+')','amount',obj.amount,'number',{required:true,min:0})+field('Category','category',obj.category||'Food','select',{options:['Food','Travel','Books & supplies','College fees','Entertainment','Shopping','Other','Loans & Repayments','Repayment']})+field('Date','date',obj.date||today(),'date',{required:true})+field('Loan due date','dueDate',obj.dueDate||'','date')+field('Related project (optional)','projectId',obj.projectId||'','select',{options:['',...data.projects.map(p=>p.id+'|'+p.name)] .map(x=>x.includes('|')?x:x),full:true});
const arr=data[collection];const old=obj.projectId||'';body=body.replaceAll('value="'+esc(old)+'"','value="'+esc(old)+'"');
modal((id?'Edit ':'')+({note:'Note',task:'task',study:'study session',project:'project',expense:'expense'}[type]),body,id?'Save changes':'Create');if(type==='task')window.OneUpgrades?.bindSubtaskForm?.();const firstField=document.querySelector('#edit-form input:not([type=file]),#edit-form textarea,#edit-form select');if(firstField){firstField.removeAttribute('readonly');firstField.removeAttribute('disabled');firstField.focus();}}
async function saveForm(e){e.preventDefault();if(formType==='fileMeta'){const fd=new FormData(e.target),metadata=Object.fromEntries(fd.entries()),file=window.pendingOneFile;if(!String(metadata.name||'').trim()){toast('Name is required');return}if(!file){toast('Choose a file again');return}const button=e.target.querySelector('.modal-save-button');if(button){button.disabled=true;button.textContent='Saving…'}saveFile(file,metadata).then(record=>{window.pendingOneFile=null;document.querySelector('#modal-root').innerHTML='';page='vault';window.vaultDocumentQuery='';render();toast('File saved to Uploaded Items');if(record.detectedActionItems?.length)reviewOneExtractedActions('document',record.id)}).catch(error=>{if(button){button.disabled=false;button.textContent='Save file'}if(e.target?.dataset)e.target.dataset.oneSubmitting='false';toast(error.message||'Could not save file')});return}if(formType==='fileRename'){const fd=new FormData(e.target),metadata=Object.fromEntries(fd.entries());if(!String(metadata.name||'').trim()){toast('Name is required');return}if(renameFile(editing,metadata)){document.querySelector('#modal-root').innerHTML='';render();toast('File details updated')}return}if(formType==='quickUpload'){const files=Array.from(e.target.querySelector('[name=uploads]')?.files||[]);if(!files.length){toast('Choose at least one PDF or image');return}const invalid=files.find(f=>f.size>12*1024*1024||!(f.type==='application/pdf'||f.type.startsWith('image/')));if(invalid){toast(invalid.size>12*1024*1024?'Each file must be 12 MB or smaller':'Choose only PDF or image files');return}document.querySelector('#modal-root').innerHTML='';processUploadedDocuments(files);return}const fd=new FormData(e.target),v=Object.fromEntries(fd.entries()),key=(formType==='note'||formType==='quickKnowledge')?'notes':formType==='task'?'tasks':formType==='project'?'projects':formType==='jobApplication'?'jobApplications':formType==='freelanceInvoice'?'freelanceInvoices':formType==='skillRoadmap'?'skillRoadmaps':'expenses';if(formType==='memory'){data.memories=data.memories||[];const record=editing?data.memories.find(x=>x.id===editing):null;if(record)Object.assign(record,v,{date:today(),updated:Date.now()});else data.memories.push({id:uid(),...v,date:today(),created:Date.now()});persist();if(window.OneAnalytics&&!editing)window.OneAnalytics.trackEvent('memory_created');document.querySelector('#modal-root').innerHTML='';page='memory';render();toast(editing?'Memory updated':'Memory saved');return}if(formType==='skillRoadmap'){const lines=String(v.stepsText||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,40);const existing=obj.steps||[];v.steps=lines.map((line,index)=>{const done=/^\[x\]\s*/i.test(line);const title=line.replace(/^\[x\]\s*/i,'').replace(/^\[\s*\]\s*/,'').trim();const old=existing.find(x=>x.title===title);return {id:old?.id||uid(),title,done:old?!!old.done:done}}).filter(x=>x.title);delete v.stepsText;v.status=v.steps.length&&v.steps.every(x=>x.done)?'Completed':'In progress';}if(formType==='quickKnowledge'){v.subject='Knowledge';v.tags='knowledge';if(!String(v.content||'').trim()){toast('Enter content');return}if(!String(v.title||'').trim())v.title='Knowledge Entry';}let noteFiles=[];if(formType==='note'){v.title=String(v.title||'').trim();v.content=String(v.content||'').trim();if(!v.content){toast('Enter note content');return}delete v.links;delete v.noteLinks;delete v.noteFiles;delete v.attachment;delete v.attachmentName;delete v.attachmentType;delete v.attachmentData;v.tags=Array.isArray(v.tags)?v.tags.map(x=>String(x).trim()).filter(Boolean).join(', '):String(v.tags||'').split(',').map(x=>x.trim()).filter(Boolean).join(', ');}if(['task','expense'].includes(formType)&&v.projectId?.includes('|'))v.projectId=v.projectId.split('|')[0];if(!v.projectId)delete v.projectId;if(formType==='study'){data.studySessions=data.studySessions||[];data.studySessions.push({id:uid(),...v,created:Date.now()});persist();document.querySelector('#modal-root').innerHTML='';render();toast('Study session planned');return}if(formType==='expense'&&(!Number.isFinite(Number(v.amount))||Number(v.amount)<=0)){toast('Enter a valid amount');return}if(formType==='expense'){v.kind=v.kind||'expense';if(v.kind!=='expense')v.repeatRule='none';else{const existingExpense=editing?data.expenses.find(item=>item.id===editing):null;v.repeatRule=['daily','weekly','monthly'].includes(v.repeatRule)?v.repeatRule:(existingExpense?.repeatRule||'none');if(v.repeatRule!=='none'&&!editing){v.recurringId=uid();v.nextOccurrenceDate=nextExpenseOccurrenceDate(v.date||today(),v.repeatRule)}else if(existingExpense?.recurringId){v.recurringId=existingExpense.recurringId;v.nextOccurrenceDate=existingExpense.nextOccurrenceDate||nextExpenseOccurrenceDate(existingExpense.date||today(),v.repeatRule)}}if(['lent','borrowed','lent_repayment','borrowed_repayment'].includes(v.kind)&&!String(v.person||'').trim()){toast('Enter the person name for lending or repayment');return}if(['lent','borrowed','lent_repayment','borrowed_repayment'].includes(v.kind)){const enteredPerson=String(v.person).trim().replace(/\s+/g,' '),existingPerson=(data.expenses||[]).find(e=>normalizeLoanPerson(e.person)===normalizeLoanPerson(enteredPerson))?.person;v.person=existingPerson||enteredPerson;v.description=String(v.description||'').trim()||(({lent:'Lent to ',borrowed:'Borrowed from ',lent_repayment:'Received from ',borrowed_repayment:'Repaid to '}[v.kind]||'Loans & Repayments with ')+v.person);v.category=v.kind.includes('repayment')?'Repayment':'Loans & Repayments'}else delete v.dueDate}if(formType==='task'){v.paused=v.reminderStatus==='paused';delete v.reminderStatus;if(v.subtasksJson){try{const parsed=JSON.parse(v.subtasksJson);if(Array.isArray(parsed))v.subtasks=parsed.filter(s=>s&&String(s.text||'').trim()).slice(0,30).map(s=>({id:String(s.id||uid()),text:String(s.text).trim().slice(0,180),done:!!s.done}));}catch(_){toast('Subtask list was invalid; please review it.');return}delete v.subtasksJson;}else v.subtasks=[];const candidate={...v,title:String(v.title||'').trim(),repeatRule:v.repeatRule||'none'};const duplicate=reminderDuplicate(candidate,editing);if(duplicate){toast('Same reminder already exists. Duplicate save nahi hua.');return}}let obj=editing?data[key].find(x=>x.id===editing):null;if(obj)Object.assign(obj,v,{updated:Date.now()});else data[key].push({id:uid(),...v,done:false,updated:Date.now(),created:Date.now()});persist();if(formType==='task'){try{const shown=JSON.parse(localStorage.getItem(taskReminderStorageKey())||'{}');const savedTask=editing?data.tasks.find(t=>t.id===editing):data.tasks[data.tasks.length-1];if(savedTask){delete savedTask.snoozedUntil;Object.keys(shown).filter(key=>key.startsWith('task-'+savedTask.id+'-')).forEach(key=>delete shown[key]);persist();}localStorage.setItem(taskReminderStorageKey(),JSON.stringify(shown));}catch{}setTimeout(checkTaskReminders,0)}if(window.OneAnalytics&&!editing){const eventName={note:'note_created',task:'task_created',project:'project_created',expense:'expense_created'}[formType];if(eventName)window.OneAnalytics.trackEvent(eventName)}document.querySelector('#modal-root').innerHTML='';render();toast(editing?'Changes saved':'Created successfully');}
const oneLegacyRecoveryInFlight=new Set();
async function recoverLegacyDocumentText(){
 if(!navigator.onLine)return;
 const docs=(data.documents||[]).filter(doc=>{
  const mime=String(doc?.mimeType||'').toLowerCase();
  const name=String(doc?.originalName||doc?.name||'').toLowerCase();
  const supported=doc?.type==='pdf'||doc?.type==='image'||mime==='application/pdf'||['image/jpeg','image/png','image/webp'].includes(mime)||name.endsWith('.pdf')||['.jpg','.jpeg','.png','.webp'].some(ext=>name.endsWith(ext));
  if(!doc?.id||!supported||doc.jsonStatus==='processing'||doc.ocrStatus==='processing')return false;
  const raw=String(doc.extractedText||doc.extractedJson?.extracted_text||doc.ocrText||'').trim();
  const missing=!raw||/^\[(?:No readable text|Text extraction|Text extraction could not|No selectable text)/i.test(raw)||raw.replace(/\[Page\s+\d+\]|\[OCR\]/gi,'').trim().length<24;
  const stale=doc.ocrStatus==='failed'||doc.jsonStatus==='error'||doc.ocrQuality===0||missing;
  const hasOriginal=!!doc.storagePath||!!doc.fileStored;
  const attempted=Number(doc.legacyRecoveryAttemptAt||0);
  return stale&&hasOriginal&&Date.now()-attempted>24*60*60*1000&&!oneLegacyRecoveryInFlight.has(doc.id);
 }).slice(0,10);
 for(const doc of docs){
  if(!cloudReady||!cloudUser||!navigator.onLine)break;
  oneLegacyRecoveryInFlight.add(doc.id);
  doc.legacyRecoveryAttemptAt=Date.now();doc.ocrStatus='processing';doc.jsonStatus='processing';doc.jsonError='';persist();render();
  try{
   await convertDocumentToJSON(doc.id);
   const refreshed=(data.documents||[]).find(item=>item.id===doc.id);
   const extracted=String(refreshed?.extractedJson?.extracted_text||refreshed?.extractedText||'').trim();
   const clean=extracted.replace(/\[Page\s+\d+\]|\[(?:No readable text[^\]]*|No selectable text[^\]]*)\]/gi,'').trim();
   if(clean.length>=12){
    refreshed.extractedText=extracted;refreshed.chunks=splitDocumentIntoChunks(extracted);
    refreshed.ocrQuality=Math.round(documentTextQuality(extracted)*100);
    refreshed.ocrEngine='browser-text-recovery';refreshed.ocrStatus='complete';
    refreshed.ocrCompletedAt=Date.now();refreshed.extractionCompletedAt=Date.now();refreshed.legacyRecoveryStatus='recovered';
    refreshed.jsonStatus=refreshed.extractedJson?'saved_to_knowledge':refreshed.jsonStatus;
    persist();await syncCloudDocumentMetadata(refreshed);await autoProcessDocumentInsights(refreshed.id);
   }else{
    refreshed.ocrStatus='failed';refreshed.legacyRecoveryStatus='no_readable_text';
    refreshed.legacyRecoveryError='The original file was processed, but no readable text could be recovered.';
    refreshed.extractionCompletedAt=Date.now();persist();await syncCloudDocumentMetadata(refreshed);
   }
  }catch(error){
   const refreshed=(data.documents||[]).find(item=>item.id===doc.id);
   if(refreshed){refreshed.ocrStatus='failed';refreshed.legacyRecoveryStatus='error';refreshed.legacyRecoveryError=String(error.message||'Automatic recovery failed').slice(0,240);refreshed.extractionCompletedAt=Date.now();persist();await syncCloudDocumentMetadata(refreshed);}
   console.warn('Legacy document recovery failed; details redacted.');
  }finally{oneLegacyRecoveryInFlight.delete(doc.id);render();}
 }
}
async function retryDocumentOCR(id){
 const doc=(data.documents||[]).find(d=>d.id===id);if(!doc)return;
 // Open the native picker synchronously inside the click gesture. Awaiting CDN
 // libraries first loses browser user activation, so picker.click() gets blocked.
 const picker=document.createElement('input');
 picker.type='file';
 picker.accept=doc.type==='pdf'?'.pdf,application/pdf':'image/*,.jpg,.jpeg,.png,.webp,.heic,.heif,image/heic,image/heif';
 picker.style.position='fixed';picker.style.left='-9999px';
 document.body.appendChild(picker);
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.remove();if(!file)return;
  if(file.size>12*1024*1024){toast('File is over 12 MB');return}
  try{
   const mimeType=normalizedDocumentMime(file),isPdf=mimeType==='application/pdf';
   await ensureOneDocumentLibraries(isPdf,!isPdf);
   let extracted='';
   if(isPdf){
    if(!window.pdfjsLib)throw new Error('PDF reader unavailable. Refresh and retry.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    for(let p=1;p<=pdf.numPages;p++){
     const pg=await pdf.getPage(p),ct=await pg.getTextContent();
     let pageText=ct.items.filter(x=>String(x.str||'').trim()).map(x=>x.str).join(' ');
     if(shouldRunDocumentOCR(pageText)){
      try{
       if(!window.Tesseract)await ensureOneDocumentLibraries(false,true);
       const base=pg.getViewport({scale:1}),viewport=pg.getViewport({scale:Math.min(2.5,2600/Math.max(base.width,base.height))});
       const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
       await pg.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
       const ocr=await runImageOCR(canvas);if(ocr.trim())pageText=mergeDocumentTextLayers(pageText,ocr);
      }catch(ocrError){console.warn('PDF page OCR fallback failed; continuing with selectable text.')}
     }
     extracted+='\\n[Page '+p+']\\n'+(pageText.trim()||'[No readable text found.]')+'\\n';
     pg.cleanup?.();
    }
   }else{
    extracted=await Promise.race([runImageOCR(file),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Image text scan timed out')),30000))]);
   }
   await saveOriginalDocument(id,file);
   const readable=extracted.trim();
   doc.extractedText=readable||'[No readable text detected. Original file is available for AI analysis.]';
   doc.chunks=splitDocumentIntoChunks(doc.extractedText);doc.name=file.name;doc.originalName=file.name;doc.mimeType=mimeType;doc.size=file.size;doc.fileStored=true;doc.created=Date.now();doc.ocrQuality=Math.round(documentTextQuality(readable)*100);doc.ocrEngine=isPdf?'pdf-text-layer+tesseract':'tesseract';doc.ocrCompletedAt=Date.now();doc.ocrStatus=readable?'complete':'failed';doc.extractedJson=documentTextToJSON(doc.name,doc.extractedText);
   persist();render();
   // Original files are browser-local only. Retry extraction from the local browser copy; never upload the original.
   await convertDocumentToJSON(id);
   const recovered=String(doc.extractedText||'').replace(/\[Page\s+\d+\]|\[No readable text[^\]]*\]|\[No selectable text[^\]]*\]/gi,'').trim();
   if(recovered.length>=12)await autoProcessDocumentInsights(id);
   else if(doc.jsonStatus!=='saved_to_knowledge')toast('Original file was sent for visual reading, but no reliable text was recovered. Try a sharper scan or clearer image.');
  }catch(err){console.warn('OCR retry failed:',err);toast(err.message||'OCR retry failed')}
 };
 picker.addEventListener('cancel',()=>picker.remove(),{once:true});
 // No await before this line: browsers require a live user gesture here.
 picker.click();
}
function documentTextQuality(value){
 const text=String(value||'').replace(/\[Page\s+\d+\]|\[OCR\]/gi,' ').trim();
 if(!text)return 0;
 const chars=[...text].filter(ch=>/[\p{L}\p{N}]/u.test(ch)).length;
 const visible=[...text].filter(ch=>!/\s/u.test(ch)).length||1;
 const words=text.split(/\s+/).filter(Boolean);
 const usefulWords=words.filter(word=>/[\p{L}\p{N}]{2,}/u.test(word)).length;
 const repeated=(text.match(/(.)\1{4,}/gu)||[]).join('').length;
 return Math.max(0,Math.min(1,(chars/visible)*.55+(usefulWords/Math.max(1,words.length))*.45-(repeated/visible)*.5));
}
function mergeDocumentTextLayers(nativeText,ocrText){
 const native=String(nativeText||'').trim(),ocr=String(ocrText||'').trim();
 if(!native)return ocr?'[OCR]\n'+ocr:'';
 if(!ocr)return native;
 const normalize=value=>value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
 const a=normalize(native),b=normalize(ocr);
 if(!b||a.includes(b)||b.includes(a))return native.length>=ocr.length?native:'[OCR]\n'+ocr;
 // Keep both layers: OCR often recovers scanned columns, handwriting and Hindi text
 // that the selectable PDF layer omits, while native text preserves exact characters.
 return native+'\n[OCR supplementary]\n'+ocr;
}
function shouldRunDocumentOCR(value){
 const text=String(value||'').replace(/\[Page\s+\d+\]|\[OCR\]|\[No selectable text detected[^\]]*\]/gi,' ').trim();
 return text.length<48||documentTextQuality(text)<.48;
}
const oneDocumentLibraries={pdf:null,ocr:null};
async function loadOneScript(src){
 return new Promise((resolve,reject)=>{
  const existing=[...document.scripts].find(script=>script.src===src);
  if(existing){if(existing.dataset.loaded==='true'){resolve();return}existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',()=>reject(new Error('Could not load document processing library.')),{once:true});return}
  const script=document.createElement('script');script.src=src;script.async=true;script.crossOrigin='anonymous';
  script.onload=()=>{script.dataset.loaded='true';resolve()};
  script.onerror=()=>{script.remove();reject(new Error('Could not load document processing library. Check your connection and retry.'))};
  document.head.appendChild(script);
 });
}
async function ensureOneDocumentLibraries(needsPdf,needsOcr){
 const jobs=[];
 if(needsPdf&&!window.pdfjsLib)jobs.push(oneDocumentLibraries.pdf||(oneDocumentLibraries.pdf=loadOneScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').catch(error=>{oneDocumentLibraries.pdf=null;throw error})));
 if(needsOcr&&!window.Tesseract)jobs.push(oneDocumentLibraries.ocr||(oneDocumentLibraries.ocr=loadOneScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js').catch(error=>{oneDocumentLibraries.ocr=null;throw error})));
 await Promise.all(jobs);
 if(needsPdf&&!window.pdfjsLib)throw new Error('PDF reader did not initialize. Retry the upload.');
 if(needsOcr&&!window.Tesseract)throw new Error('OCR engine did not initialize. Retry the upload.');
}
async function runImageOCR(file){
 if(!window.Tesseract?.recognize)throw new Error('OCR engine unavailable. Refresh the page and try again.');
 const cleanText=value=>String(value||'').replace(/[\t\f\v]+/g,' ').split(/\r?\n/).map(line=>line.replace(/\s+/g,' ').trim()).filter(line=>line&&!/^[|_~•·.\-]{2,}$/.test(line)&&!/^([A-Z])\1{3,}$/.test(line)).join('\n').trim();
 const quality=value=>documentTextQuality(value);
 const recognize=async source=>{
  const languages=['eng+hin','eng','hin'];let best={text:'',score:0,confidence:0,language:''};
  for(let index=0;index<languages.length;index++){
   try{
    const result=await window.Tesseract.recognize(source,languages[index]);
    const text=cleanText(result?.data?.text||''),confidence=Number(result?.data?.confidence||0);
    const score=quality(text)*.72+Math.min(100,Math.max(0,confidence))*.0028+Math.min(text.length,1800)/18000;
    if(score>best.score)best={text,score,confidence,language:languages[index]};
    if(index===0&&score>.78)break;
   }catch(error){if(index===languages.length-1&&!best.text)throw error}
  }
  return best;
 };
 let best=await recognize(file);
 if(best.text.length<40||quality(best.text)<.55){
  let bitmap;
  try{
   bitmap=await createImageBitmap(file);
   const scale=Math.min(3,2800/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   if(!ctx)throw new Error('Could not prepare image for OCR.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const gray=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=gray.data;
   for(let i=0;i<pixels.length;i+=4){const value=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];pixels[i]=pixels[i+1]=pixels[i+2]=value}
   ctx.putImageData(gray,0,0);
   const grayResult=await recognize(canvas);if(grayResult.score>best.score)best=grayResult;
   if(quality(best.text)<.62){
    const contrast=ctx.getImageData(0,0,canvas.width,canvas.height),data=contrast.data;
    for(let i=0;i<data.length;i+=4){const value=data[i]>168?255:0;data[i]=data[i+1]=data[i+2]=value}
    ctx.putImageData(contrast,0,0);
    const thresholdResult=await recognize(canvas);if(thresholdResult.score>best.score)best=thresholdResult;
   }
  }finally{bitmap?.close?.()}
 }
 return best.text;
}

let documentUploadInFlight=false;
async function processUploadedDocuments(files,sourceNoteId=null,existingRecordId=null){
 if(documentUploadInFlight){toast('An upload is already being processed. Please wait.');return false}
 documentUploadInFlight=true;
 try{return await processUploadedDocumentsOnce(files,sourceNoteId,existingRecordId)}
 finally{documentUploadInFlight=false}
}
let oneDocumentExtractorLoad=null;
function ensureOneDocumentExtractor(){
 if(window.StudentBrainDocumentExtractor)return Promise.resolve(true);
 if(!oneDocumentExtractorLoad)oneDocumentExtractorLoad=new Promise(resolve=>{
  const script=document.createElement('script');
  script.src='document-extractor.js?v=20270102-lazy-document-extractor1';
  script.onload=()=>resolve(!!window.StudentBrainDocumentExtractor);
  script.onerror=()=>{script.remove();oneDocumentExtractorLoad=null;resolve(false)};
  document.head.appendChild(script);
 });
 return oneDocumentExtractorLoad;
}
async function processUploadedDocumentsOnce(files,sourceNoteId=null,existingRecordId=null){
 await ensureOneDocumentExtractor();
 const list=Array.from(files||[]);if(!list.length)return;
 const valid=list.filter(file=>file&&file.size>0&&file.size<=12*1024*1024);
 const needsPdf=valid.some(file=>normalizedDocumentMime(file)==='application/pdf');
  const needsOcr=valid.some(file=>normalizedDocumentMime(file).startsWith('image/'));
 const status=document.querySelector('#quick-add-upload-status')||document.querySelector('#document-upload-status');
 try{if(status)status.textContent='Loading document tools…';await Promise.race([ensureOneDocumentLibraries(needsPdf,needsOcr),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Document tools timed out')),12000))])}
 catch(error){console.warn('Document processing tools unavailable; preserving the original upload.');if(status)status.textContent='Text extraction is temporarily unavailable. The original file will still be saved.';}
 const setStatus=message=>{const status=document.querySelector('#quick-add-upload-status')||document.querySelector('#document-upload-status');if(status)status.textContent=message;const live=document.querySelector('#ocr-live-status');if(live)live.textContent=message};
 const setProgress=(percent,label)=>setStatus(label+' · '+Math.max(0,Math.min(100,Math.round(percent)))+'%');
 for(const file of list){
  const uploadStartedAt=Date.now();
  if(!file||file.size===0){setStatus((file?.name||'Selected file')+' is empty.');toast('Empty file cannot be processed');continue}
  if(file.size>12*1024*1024){setStatus(file.name+' exceeds 12 MB.');toast('File is over 12 MB');continue}
  const mimeType=normalizedDocumentMime(file),isPdf=mimeType==='application/pdf';
  if(!isPdf&&!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(mimeType)){setStatus('Unsupported file type. Upload a PDF or image.');toast('Unsupported file type');continue}
  setProgress(0,'Starting '+file.name);
  try{
   let extracted='';
   if(isPdf){
    if(!window.pdfjsLib){setStatus('PDF reader unavailable; saving the original PDF for later analysis.')}else{
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
     const pageLimit=pdf.numPages;
     for(let p=1;p<=pageLimit;p++){
     setProgress((p-1)/pdf.numPages*85,'Reading page '+p+' of '+pdf.numPages+' · '+file.name);
     const pdfPage=await pdf.getPage(p),content=await pdfPage.getTextContent();
     let pageText=content.items.filter(i=>String(i.str||'').trim()).map(i=>({text:i.str,x:i.transform?.[4]||0,y:i.transform?.[5]||0})).sort((a,b)=>Math.abs(b.y-a.y)>3?b.y-a.y:a.x-b.x).reduce((rows,it)=>{let row=rows.find(r=>Math.abs(r.y-it.y)<=3);if(!row){row={y:it.y,items:[]};rows.push(row)}row.items.push(it);return rows},[]).sort((a,b)=>b.y-a.y).map(row=>row.items.sort((a,b)=>a.x-b.x).map(it=>it.text).join(' ').replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
     if(shouldRunDocumentOCR(pageText)){
      try{
       if(!window.Tesseract)await ensureOneDocumentLibraries(false,true);
       if(window.Tesseract){
       setProgress((p-1)/pdf.numPages*85,'OCR scanning page '+p+' of '+pdf.numPages+' · '+file.name);
       const base=pdfPage.getViewport({scale:1}),viewport=pdfPage.getViewport({scale:Math.min(2.5,2600/Math.max(base.width,base.height))});
       const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
       await pdfPage.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
       const ocr=await runImageOCR(canvas);if(ocr.trim())pageText=mergeDocumentTextLayers(pageText,ocr);
        }
      }catch(ocrError){console.warn("Operation failed; diagnostic details redacted.")}
     }
     extracted+='\n[Page '+p+']\n'+(pageText.trim()||'[No selectable text detected on this page.]')+'\n';pdfPage.cleanup?.();
    }
     
    }
   }else{
    setProgress(15,window.Tesseract?'Reading image text · '+file.name:'Saving original image for AI analysis · '+file.name);
    try{if(!window.Tesseract)await ensureOneDocumentLibraries(false,true);if(window.Tesseract){const ocrFile=await documentFileForOcr(file);extracted=await runImageOCR(ocrFile)}}catch(ocrError){console.warn('Image OCR unavailable; original upload will be retained.')}
   }
   setProgress(88,'Saving '+file.name);const id=existingRecordId||uid();let fileStored=!!existingRecordId;
   if(!existingRecordId){try{await saveOriginalDocument(id,file);fileStored=true}catch(storageError){console.warn("Operation failed; diagnostic details redacted.")}}
   const readableText=extracted.trim(),usableText=readableText.replace(/\[Page \d+\]|\[No selectable text detected on this page\.\]|\[OCR\]|\[Extraction limited[^\]]*\]/g,'').trim(),ocrFailed=usableText.replace(/\s/g,'').length<12;
   const extractedText=readableText||'[No readable text extracted. '+(fileStored?'Original file is available for AI analysis.':'Try another browser or a clearer file.')+']';
   data.documents=data.documents||[];
   const extractedJson=documentTextToJSON(file.name,extractedText);
   const existingRecord=(data.documents||[]).find(item=>item.id===id);const documentRecord={id,name:existingRecord?.name||file.name,originalName:file.name,type:isPdf?'pdf':'image',mimeType,size:file.size,pageCount:isPdf?(typeof pdf!=='undefined'?pdf.numPages:existingRecord?.pageCount||0):1,extractedText,extractedJson,chunks:splitDocumentIntoChunks(extractedText),ocrQuality:Math.round(documentTextQuality(usableText)*100),ocrEngine:window.Tesseract?'tesseract-eng+hin':'pdf-text-layer',ocrCompletedAt:Date.now(),created:existingRecord?.created||Date.now(),createdAt:existingRecord?.createdAt||Date.now(),updated:Date.now(),tags:existingRecord?.tags||[],note:existingRecord?.note||'',sourceNoteId:sourceNoteId||existingRecord?.sourceNoteId||null,sourceKind:sourceNoteId?'note-attachment':'uploaded-file',fileStored:fileStored||existingRecord?.fileStored||false,jsonStatus:'text_extracted',ocrStatus:ocrFailed?'failed':'complete',cloudUploadStatus:existingRecord?.cloudUploadStatus||'pending'};if(existingRecord)Object.assign(existingRecord,documentRecord);else data.documents.push(documentRecord);
   // A deliberate upload enables document context. The original bytes remain only in this browser.
   documentRecord.cloudUploadStatus='local_only';documentRecord.cloudUploadError='Original file stays in this browser only.';
   data.aiPrivacy=data.aiPrivacy||{};data.aiPrivacy.documents=true;
   persist();if(window.OneAnalytics)window.OneAnalytics.trackEvent('document_uploaded',page);render();setProgress(92,'Processing '+file.name);toast('File uploaded. Extracting readable text and document data…');try{if(fileStored){await convertDocumentToJSON(id);const refreshed=(data.documents||[]).find(item=>item.id===id);const hasRecoveredText=String(refreshed?.extractedText||'').replace(/\[Page\s+\d+\]|\[No readable text[^\]]*\]|\[No selectable text[^\]]*\]/gi,'').trim().length>=12;if(hasRecoveredText){refreshed.ocrStatus='complete';refreshed.ocrQuality=Math.max(Number(refreshed.ocrQuality)||0,Math.round(documentTextQuality(refreshed.extractedText)*100));refreshed.ocrEngine=(refreshed.ocrEngine||'browser-text')+'+structured-extraction';persist();await autoProcessDocumentInsights(id)}else if(refreshed?.jsonStatus==='saved_to_knowledge'){refreshed.ocrStatus='complete';refreshed.ocrEngine='browser-text+structured-extraction';persist();toast('Document visually processed. Text layer was unavailable; see structured data.')}else{toast('Original file saved. Automatic text reading was incomplete; use Retry OCR after checking the file quality.')}}else{toast('Original file was not saved locally, so visual reading could not start. Retry the upload.')}}catch(processError){console.warn('Document visual extraction did not complete; original file is retained.');}
  }catch(err){
   console.warn('Document extraction failed; attempting to preserve the original upload.');
   const alreadySaved=(data.documents||[]).some(item=>item.originalName===file.name&&Number(item.size)===Number(file.size)&&Number(item.created||0)>=uploadStartedAt-1000);
   if(!alreadySaved){
    const id=uid();let fileStored=false;try{await saveOriginalDocument(id,file);fileStored=true}catch(storageError){console.warn('Original file storage failed; metadata-only recovery will be attempted.');}
    const fallback={id,name:file.name,originalName:file.name,type:normalizedDocumentMime(file)==='application/pdf'?'pdf':'image',mimeType:normalizedDocumentMime(file),size:file.size,extractedText:'[Text extraction could not finish. Original file is saved for later retry.]',extractedJson:documentTextToJSON(file.name,''),chunks:[],ocrQuality:0,ocrEngine:'pending',created:Date.now(),createdAt:Date.now(),sourceNoteId:sourceNoteId||null,sourceKind:sourceNoteId?'note-attachment':'uploaded-file',fileStored,jsonStatus:'pending',ocrStatus:'failed',cloudUploadStatus:'pending',uploadError:String(err.message||'Document processing failed').slice(0,240)};
    data.documents=data.documents||[];data.documents.push(fallback);data.aiPrivacy=data.aiPrivacy||{};data.aiPrivacy.documents=true;persist();
    if(cloudReady&&cloudUser&&fileStored){try{await syncOriginalDocumentToCloud(fallback,file)}catch(cloudError){fallback.cloudUploadError=String(cloudError.message||'Cloud upload failed').slice(0,240);persist()}}
    render();setStatus(fileStored?'Original file saved. Text extraction can be retried later.':'Upload details saved, but browser storage could not keep the original file. Try a smaller file.');toast(fileStored?'File saved; text extraction can be retried.':'File could not be fully saved. Try a smaller file.');
   }else{const existing=(data.documents||[]).find(item=>item.id===existingRecordId)||(data.documents||[]).find(item=>item.originalName===file.name&&Number(item.size)===Number(file.size)&&Number(item.created||0)>=uploadStartedAt-1000);if(existing){existing.ocrStatus='failed';existing.jsonStatus=existing.jsonStatus||'pending';existing.cloudUploadStatus=existing.cloudUploadStatus||'pending';existing.uploadError=String(err.message||'Document processing did not finish').slice(0,240);persist()}setStatus('Original file is saved. Text extraction can be retried later.');toast('File saved; text extraction can be retried.')}
  }
 }
}


function askDocument(id){
 const doc=(data.documents||[]).find(d=>d.id===id);if(!doc)return;
 const q=prompt('Ask Brain anything about '+doc.name);
 if(!q||!q.trim())return;
 page='ask';render();sendChat(q.trim(),id);
}

async function convertDocumentToJSON(id){
 const doc=(data.documents||[]).find(item=>item.id===id);if(!doc)return;
  window.oneDocumentJSONInFlight=window.oneDocumentJSONInFlight||new Set();
 if(window.oneDocumentJSONInFlight.has(id))return;
 window.oneDocumentJSONInFlight.add(id);
 doc.jsonStatus='processing';doc.jsonError='';persist();render();
 try{
  const token=await getStudentBrainAIToken();
  // Privacy mode: original PDF/image bytes stay in IndexedDB and are never read into a cloud request.
  if(!String(doc.extractedText||'').trim())throw new Error('No locally extracted text is available. Retry local OCR or upload a clearer scan.');
  // Original files stay on-device by default. If the user explicitly enabled
  // Documents AI sharing, send a small image to Gemini Vision for non-text details.
  let originalFile;
  if(String(doc.mimeType||'').toLowerCase().startsWith('image/')&&data.aiPrivacy?.documents===true){
   const saved=await getOriginalDocument(id);
   if(saved?.blob&&saved.blob.size<=3*1024*1024){
    const bytes=new Uint8Array(await saved.blob.arrayBuffer());let binary='';
    for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,Math.min(offset+0x8000,bytes.length)));
    originalFile={mimeType:doc.mimeType,dataBase64:btoa(binary)};
   }
  }
  const response=await fetch(CLOUD_URL+'/functions/v1/document-json',{method:'POST',headers:{'Content-Type':'application/json','apikey':CLOUD_KEY,'Authorization':'Bearer '+token},body:JSON.stringify({name:doc.originalName||doc.name,mimeType:doc.mimeType||(doc.type==='pdf'?'application/pdf':/\.jpe?g$/i.test(doc.name)?'image/jpeg':'image/png'),extractedText:doc.extractedText,...(originalFile?{originalFile}:{})})});
  let payload={};try{payload=await response.json()}catch{}
  if(!response.ok)throw new Error(payload.error||'Document conversion failed.');
  if(!payload.json||typeof payload.json!=='object'||Array.isArray(payload.json)||!payload.json.structured_data||typeof payload.json.structured_data!=='object')throw new Error('Generated JSON did not pass validation.');
  const recoveredText=String(payload.json.extracted_text||'').trim().slice(0,180000);
  const structured=payload.json.structured_data||{};
  const structuredHasContent=Object.values(structured).some(value=>Array.isArray(value)?value.length>0:typeof value==='string'?value.trim().length>0:!!value&&typeof value==='object'?Object.keys(value).length>0:!!value);
  const usableText=recoveredText.replace(/\[Page\s+\d+\]|\[(?:No readable text[^\]]*|No selectable text[^\]]*)\]/gi,'').trim();
  if(usableText.length<12&&!structuredHasContent){
   doc.extractedJson={...payload.json,extraction_status:payload.json.extraction_status||'no_text',extracted_text:recoveredText,structured_data:structured};
   doc.jsonStatus='no_text';doc.jsonSavedToKnowledge=false;doc.jsonError='The original file was processed, but no readable text or structured information was recovered.';
   doc.ocrStatus='failed';doc.ocrQuality=0;doc.legacyRecoveryStatus='no_readable_text';doc.updated=Date.now();persist();if(doc.storagePath)syncCloudDocumentMetadata(doc);render();
   throw new Error('No readable text was recovered. The original file may be unavailable or unreadable. Re-upload the original file to run OCR again.');
  }
  doc.extractedJson=payload.json;
  if(recoveredText){doc.extractedText=recoveredText;doc.chunks=splitDocumentIntoChunks(recoveredText);doc.ocrQuality=Math.round(documentTextQuality(recoveredText)*100);doc.ocrEngine='browser-text+structured-extraction';doc.ocrStatus='complete';}
  doc.jsonStatus='saved_to_knowledge';doc.jsonSavedToKnowledge=true;doc.jsonConvertedAt=Date.now();doc.jsonSavedAt=Date.now();doc.updated=Date.now();doc.structuredSearchText=JSON.stringify(payload.json);window.StudentBrainDocumentExtractor?.saveImageKnowledgeNote(doc);persist();if(doc.storagePath)syncCloudDocumentMetadata(doc);render();toast('Structured JSON saved to My Knowledge');
 }catch(error){doc.jsonStatus='error';doc.jsonError=friendlyAIError(error);persist();render();console.warn("Document conversion failed; diagnostic details redacted.");toast(doc.jsonError);}
 finally{window.oneDocumentJSONInFlight.delete(id);}
}
function downloadDocumentJSON(id){
 const doc=(data.documents||[]).find(item=>item.id===id);if(!doc?.extractedJson){toast('Convert to JSON first');return}
 const blob=new Blob([JSON.stringify(doc.extractedJson,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=(doc.name||'document').replace(/\.[^.]+$/,'')+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function copyDocumentJSON(id){
 const doc=(data.documents||[]).find(item=>item.id===id);if(!doc?.extractedJson){toast('Convert to JSON first');return}
 try{await navigator.clipboard.writeText(JSON.stringify(doc.extractedJson,null,2));toast('JSON copied')}catch{downloadDocumentJSON(id)}
}

function documentTextToJSON(name,text){
 const extractor=window.StudentBrainDocumentExtractor;
 if(!extractor||typeof extractor.extract!=='function'){
  console.warn("Operation failed; diagnostic details redacted.");
  return {document_name:String(name||'Untitled document'),schema_version:3,extraction_status:'extractor_unavailable',pages:[],structured_data:{key_value:[],tables:[],timetable:[],line_records:[]},extraction_notes:['The JSON extractor module did not load. Original extracted text is retained separately.']};
 }
 return extractor.extract(name,text);
}

function splitDocumentIntoChunks(text){
 const pages=String(text||'').split(/(?=\[Page\s+\d+\])/i),chunks=[];
 pages.forEach(pageBlock=>{
  const match=pageBlock.match(/^\[Page\s+(\d+)\]/i),page=match?Number(match[1]):null;
  const lines=pageBlock.replace(/^\[Page\s+\d+\]\s*/i,'').split(/\n+/).map(value=>value.replace(/\s+/g,' ').trim()).filter(Boolean);
  let block=[],lastHeader='';
  const flush=()=>{if(block.length){chunks.push({text:block.join('\n'),page});block=[]}};
  lines.forEach((line,index)=>{
   // Treat a labelled field as a table header only when it actually has columns.
   // Plain lines such as "Date: 12 January" or "Subject: Mathematics" are evidence,
   // not headers to discard.
   const header=/(?:\||\t|\s{2,})/.test(line)&&/\b(?:subject|course|paper|date|day|time|start|end|room|venue|semester)\b/i.test(line);
   const row=/[|\t]/.test(line)&&(/\d|[A-Z]{2,}/i.test(line));
   if(header){flush();lastHeader=line;return}
   if(row){
    flush();
    block=lastHeader?[lastHeader,line]:[line];
    flush();
    lastHeader='';
    return;
   }
   if(block.length&&block.join('\n').length+line.length>700)flush();
   block.push(line);
   if(block.join('\n').length>=420)flush();
  });
  flush();
 });
 return chunks;
}
function extractStructuredTables(text){
 const tables=[];
 const pages=String(text||'').split(/(?=\[Page\s+\d+\])/i);
 for(const pageBlock of pages){
  const pageMatch=pageBlock.match(/^\[Page\s+(\d+)\]/i),page=pageMatch?Number(pageMatch[1]):null;
  const lines=pageBlock.replace(/^\[Page\s+\d+\]\s*/i,'').split(/\n+/).map(value=>value.trim()).filter(Boolean);
  // Keep interior empty cells: filtering them out silently shifts values into the wrong columns.
  const splitRow=line=>{
   let cells=line.includes('|')?line.split('|'):line.includes('\t')?line.split('\t'):line.split(/\s{2,}/);
   cells=cells.map(value=>value.trim());
   if(line.includes('|')){
    if(cells[0]==='')cells.shift();
    if(cells[cells.length-1]==='')cells.pop();
   }
   return cells;
  };
  const isSeparator=row=>row.length>0&&row.every(value=>/^:?-{3,}:?$/.test(value));
  for(let index=0;index<lines.length-1;index++){
   const header=splitRow(lines[index]);
   const likelyHeader=header.length>=3&&header.length<=8&&header.some(value=>/subject|course|paper|date|day|time|start|end|amount|total|room|venue|semester|exam/i.test(value));
   if(!likelyHeader||isSeparator(header))continue;
   const rows=[];
   for(let rowIndex=index+1;rowIndex<lines.length;rowIndex++){
    const row=splitRow(lines[rowIndex]);
    if(isSeparator(row))continue;
    if(row.length<2||row.length>header.length)break;
    rows.push(Array.from({length:header.length},(_,column)=>row[column]??''));
   }
   if(rows.length)tables.push({page,columns:header,rows});
   index+=rows.length;
  }
 }
 return tables.slice(0,30);
}
function extractTimetableData(text){
 const records=[];
 const lines=String(text||'').split(/\n+/).map(value=>value.trim()).filter(Boolean);
 const parseTime=value=>{const match=String(value||'').match(/(\d{1,2}:\d{2}\s*[AP]M)/i);return match?match[1].toUpperCase().replace(/\s+/g,' '):''};
 for(const line of lines){
  const match=line.match(/\b(All\s+)?(AEC|VAC|SEC|Open\s+Elective(?:\s+Courses)?)\s*[-:–—|]\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4})\s*(?:\(([^)]+)\))?\s*[-:–—|]\s*(\d{1,2}:\d{2}\s*[AP]M)\s*[-:–—|]\s*(\d{1,2}:\d{2}\s*[AP]M)/i);
  if(match)records.push({course:match[2].replace(/\s+/g,' ').trim().toUpperCase().replace('OPEN ELECTIVE COURSES','OPEN ELECTIVE'),date:match[3].replace(/[/-]/g,'.'),day:match[4]||'',start:parseTime(match[5]),end:parseTime(match[6]),raw:line});
 }
 return records;
}

function isTimetableQuestion(question){
 return /\b(?:time\s*table|timetable|class\s+(?:time\s*)?table|class\s+schedule|lecture\s+schedule|weekly\s+schedule|periods?|lectures?|class(?:es)?|which\s+subject|what\s+subject|my\s+classes|class\s+today|college\s+schedule|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|(?:समय\s*सारणी|टाइम\s*टेबल|कक्षा\s*का?\s*समय|क्लास\s*टाइम|आज\s*की\s*क्लास)/iu.test(String(question||''));
}
function savedTimetableJSON(doc,question=''){
 const root=doc?.extractedJson||{},structured=root.structured_data||{};
 const context=[question,doc?.name,doc?.originalName,root.document_type,root.title].join(' ').toLowerCase();
 const mealContext=/\b(?:mess|menu|meal|breakfast|lunch|dinner|snack|hostel|food|canteen)\b|(?:मेस|भोजन|नाश्ता|दोपहर का खाना|रात का खाना)/iu.test(context)||/hostel_menu|meal_menu|weekly_menu/i.test(String(root.document_type||''));
 const timetable=structured.timetable??structured.time_table??structured.class_timetable??structured.schedule??null;
 const directMenuKeys=Object.keys(structured).filter(key=>/(?:menu|meal|mess|breakfast|lunch|dinner|weekly|daily|day)/i.test(key));
 const tables=Array.isArray(structured.tables)?structured.tables:[];
 const scheduleTables=tables.filter(table=>{
  const headers=(table?.columns||table?.headers||[]).map(value=>typeof value==='string'?value:(value?.name||value?.label||'')).join(' ').toLowerCase();
  return /subject|course|class|day|time|period|lecture|room|faculty/.test(headers)||(mealContext&&/day|meal|menu|breakfast|lunch|dinner|snack|food|dish|item/.test(headers));
 });
 const structuredMenu=mealContext&&(directMenuKeys.length>0||/hostel_menu|meal_menu|weekly_menu/i.test(String(root.document_type||'')));
 const meaningful=Array.isArray(timetable)?timetable.length>0:!!timetable;
 if(!meaningful&&!scheduleTables.length&&!structuredMenu)return '';
 return JSON.stringify({document_type:root.document_type||root.documentType||'timetable_or_menu',title:root.title||doc?.name||'',timetable,menu_data:structuredMenu?structured:null,tables:scheduleTables,pages:root.source_pages||root.pages||[]});
}
const AI_STOP_WORDS=new Set(['what','when','where','which','does','this','that','from','with','tell','show','about','please','the','and','for','are','was','is','in','on','of','your','have','could','should','would','can','find','search','me','my','brain','ask','file','uploaded','document','exam','paper','test','hai','kya','bata','do','or','to','a','an','as','at','by','it','be','summarize','summary','explain','ka','ki','ke','ko','se','mein','mera','meri','mere','btao','batao','dikhao','konsa','kaunsa','kab','kahan','kitna','kitne','hoga','hogi','tha','thi','the','please']);
const AI_QUERY_SYNONYMS={
 timetable:['schedule','exam','date','time','paper'],
 time:['samay','timing','waqt','baje'],
 date:['din','tareekh'],
 subject:['course','paper','vishay'],
 exam:['paper','test','pariksha'],
 marks:['score','number'],
 summary:['short','brief','saar'],
 explain:['samjhao','samjha','meaning'],
 due:['deadline','lastdate'],
 task:['kaam','todo','assignment'],
 spend:['kharch','kharcha','expense'],
 borrowed:['udhaar','loan'],
 lent:['udhaar','diya']
};
function aiNormalizeQuery(value){
 return String(value||'').toLowerCase().normalize('NFKD')
  .replace(/[़ँं]/g,'')
  .replace(/[^a-z0-9\u0900-\u097f\s]/g,' ')
  .split(/\s+/).filter(Boolean);
}
function aiQueryTerms(question){
 const tokens=aiNormalizeQuery(question),expanded=[...tokens];
 for(const token of tokens)for(const synonym of (AI_QUERY_SYNONYMS[token]||[]))expanded.push(synonym);
 const joined=tokens.join(' ');
 if(/(kab hai|date kya|exam kab)/.test(joined))expanded.push('date','schedule','exam');
 if(/(kitne baje|time kya|timing kya)/.test(joined))expanded.push('time','start','end');
 if(/(samjha do|samjhao|matlab kya)/.test(joined))expanded.push('explain','meaning');
 return [...new Set(expanded.filter(token=>token.length>1&&!AI_STOP_WORDS.has(token)))].slice(0,36);
}
function aiTextScore(text,terms){
 if(!terms.length)return 0;
 const normalized=aiNormalizeQuery(text),words=new Set(normalized);let score=0;
 for(const term of terms){
  if(words.has(term))score+=2;
  else if(term.length>=4&&normalized.some(word=>word.includes(term)))score+=0.5;
 }
 return score/Math.sqrt(terms.length);
}
function aiQueryIntent(question){
 const raw=String(question||'').toLowerCase(),tokens=aiNormalizeQuery(raw);
 const intent={terms:aiQueryTerms(question),subject:[],
  date:/\b(date|when|kab|tareekh|din|schedule|timetable)\b/.test(raw),
  time:/\b(time|timing|start|end|baje|samay|waqt|kitne)\b/.test(raw),
  table:/\b(table|row|column|list|all|every|subjects|papers|courses|saare|sabhi)\b/.test(raw),
  page:false,question:String(question||'')};
 const aliases={aec:['aec','ability enhancement course'],vac:['vac','value added course'],sec:['sec','skill enhancement course'],'open elective':['open elective','open elective courses','oe']};
 for(const [subject,variants] of Object.entries(aliases))if(variants.some(alias=>raw.includes(alias)))intent.subject.push(subject);
 const requestedPage=raw.match(/\b(?:page|panna)\s*(\d+)/i);
 if(requestedPage){intent.page=true;intent.pageNumber=Number(requestedPage[1]);}
 intent.terms=[...new Set([...intent.terms,...tokens.filter(token=>/^\d{1,4}$/.test(token))])].slice(0,40);
 return intent;
}
function aiChunkIntentScore(chunk,intent){
 const text=String(chunk.text||''),lower=text.toLowerCase();
 let score=aiTextScore(text,intent.terms);
 if(intent.subject.length){
  for(const subject of intent.subject)if(lower.includes(subject))score+=8;
  if(intent.subject.some(subject=>lower.includes(subject))&&/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(text))score+=4;
 }
 if(intent.date&&/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/.test(text))score+=3;
 if(intent.time&&/\b\d{1,2}:\d{2}\s*(?:AM|PM)\b/i.test(text))score+=3;
 if(intent.table&&/(?:\||\t|\s{2,})/.test(text))score+=2;
 if(intent.page&&Number(chunk.page)===intent.pageNumber)score+=12;
 return score;
}
function aiRankDocumentChunks(chunks,question){
 const intent=aiQueryIntent(question);
 return (chunks||[]).map((chunk,index)=>({...chunk,index,score:aiChunkIntentScore(chunk,intent)}))
  .filter(chunk=>String(chunk.text||'').trim())
  .sort((a,b)=>b.score-a.score||a.index-b.index);
}
function aiDocumentExtractedText(doc){
 const candidates=[doc?.extractedJson?.extracted_text,doc?.extractedText,doc?.ocrText,doc?.summary]
  .map(value=>String(value||'').trim())
  .filter(value=>value&&!/^\[(?:text extraction is processing|no readable text|no selectable text|text extraction could not finish)/i.test(value));
 const substantive=candidates.filter(value=>value.replace(/\[Page \d+\]|\[(?:OCR|No selectable text detected on this page\.)\]/gi,'').replace(/\s/g,'').length>=12);
 if(substantive.length)return substantive.sort((a,b)=>b.length-a.length)[0];
 return candidates[0]||'';
}
function aiBuildDocumentEvidence(documents,question,targetDocId=null,limits={}){
 const intent=aiQueryIntent(question),maxDocs=limits.maxDocs??6,maxChunks=limits.maxChunks??24,maxChars=limits.maxChars??30000;
 const rawQuestion=String(question||'');
 const mealMenuQuestion=/\b(?:mess|menu|meal|breakfast|lunch|dinner|refreshment|snack|hostel|canteen|food)\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|(?:मेस|भोजन|नाश्ता|दोपहर का खाना|रात का खाना)/iu.test(rawQuestion);
 const documentQuestion=/\b(?:pdfs?|images?|photos?|pictures?|documents?|files?|scans?|receipts?|bills?|invoices?|screenshots?|saved info(?:rmation)?|my knowledge|uploaded|saved file|saved document|hackathons?|events?|fests?|conferences?|menu|mess|meal|breakfast|lunch|dinner|refreshment|hostel)\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|(?:इस|उस|इसमें|उसमें|दस्तावेज़|दस्तावेज|तस्वीर|फोटो|पीडीएफ|सेव|अपलोड|मेस|भोजन|नाश्ता)/iu.test(rawQuestion);
 const documentList=(documents||[]).filter(doc=>doc&&doc.id&&(!targetDocId||doc.id===targetDocId));
 const candidates=documentList.map(doc=>{
  const savedText=aiDocumentExtractedText(doc);
  const structuredFallback=doc.extractedJson?.structured_data&&typeof doc.extractedJson.structured_data==='object'?JSON.stringify(doc.extractedJson.structured_data):'';
  const searchableText=savedText||structuredFallback;
  const cachedChunks=Array.isArray(doc.chunks)?doc.chunks.filter(chunk=>String(chunk?.text||'').trim()&&!/^\[(?:no readable text|no selectable text|text extraction is processing|text extraction could not finish)/i.test(String(chunk.text).trim())):[];
  const cachedText=cachedChunks.map(chunk=>String(chunk.text||'')).join(' ');
  // Rebuild from canonical OCR text whenever cached chunks are absent, stale,
  // or materially shorter than the persisted extraction.
  const sourceChunks=savedText&&(cachedText.length<savedText.length*0.85)?splitDocumentIntoChunks(savedText):(cachedChunks.length?cachedChunks:splitDocumentIntoChunks(searchableText));
  const ranked=aiRankDocumentChunks(sourceChunks,question),matching=ranked.filter(chunk=>chunk.score>0);
  if(targetDocId||(documentQuestion&&documentList.length===1)||(mealMenuQuestion&&matching.length)){
   const complete=sourceChunks.map((item,index)=>({...item,index,score:Math.max(0.01,aiChunkIntentScore(item,intent))}))
    .filter(item=>String(item.text||'').trim()).slice(0,Math.min(maxChunks,32));
   if(complete.length)return {doc,matching:complete,docScore:targetDocId?100:10};
  }
  return {doc,matching,docScore:aiTextScore((doc.name||'')+' '+searchableText,intent.terms)};
 }).filter(item=>item.matching.length>0).sort((a,b)=>b.docScore-a.docScore||b.matching[0].score-a.matching[0].score);
 const picked=[],seen=new Set();
 for(const item of candidates.slice(0,maxDocs)){
  for(const hit of item.matching){
   if(picked.length>=maxChunks)break;
   const key=item.doc.id+':'+hit.index;if(seen.has(key))continue;
   picked.push({...hit,doc:item.doc});seen.add(key);
  }
 }
 const evidence=[];let total=0;
 for(const hit of picked){
  if(evidence.length>=maxChunks)break;
  const label='File: '+hit.doc.name+(hit.page?' · Page '+hit.page:''),block='['+label+']\\n'+hit.text;
  if(total+block.length>maxChars)continue;
  total+=block.length;evidence.push({...hit,label});
 }
 return {intent,evidence,documents:[...new Set(evidence.map(hit=>hit.doc.id))],chars:total};
}
function compactDocumentAIValue(value,depth=0){
 if(value==null||typeof value==='boolean'||typeof value==='number')return value;
 if(typeof value==='string')return value.slice(0,900);
 if(depth>=4)return Array.isArray(value)?'[array truncated]':'[object truncated]';
 if(Array.isArray(value))return value.slice(0,20).map(item=>compactDocumentAIValue(item,depth+1));
 if(typeof value==='object')return Object.fromEntries(Object.entries(value).slice(0,40).map(([key,item])=>[String(key).slice(0,100),compactDocumentAIValue(item,depth+1)]));
 return String(value).slice(0,300);
}

async function requestStudentBrainAI(question,targetDocId=null,mode=null){
 const context=await buildStudentBrainAIRequest(question,targetDocId);
 const privacy={notes:data.aiPrivacy?.notes===true,tasks:data.aiPrivacy?.tasks===true,projects:data.aiPrivacy?.projects===true,documents:data.aiPrivacy?.documents===true,money:data.aiPrivacy?.money===true,memories:data.aiPrivacy?.memories===true,people:data.aiPrivacy?.people===true};
 // The AI-sharing toggle is authoritative, including for direct file questions.
 // A question must never override a user's documents opt-out setting.
 const allowDocumentContext=privacy.documents;
 const selectedWorkspace={...context.workspace};
 if(!privacy.notes)selectedWorkspace.notes=[];
 if(!privacy.tasks)selectedWorkspace.tasks=[];
 if(!privacy.projects)selectedWorkspace.projects=[];
 if(!allowDocumentContext){selectedWorkspace.documents=[];selectedWorkspace.jsonDocuments=[];selectedWorkspace.structuredDocuments=[]}
 if(!allowDocumentContext)selectedWorkspace.notes=selectedWorkspace.notes.filter(note=>!note.sourceDocumentId);
 if(!privacy.money)selectedWorkspace.expenses=[];if(!privacy.money){selectedWorkspace.moneyBudgets=[];selectedWorkspace.moneySettings=undefined;}
 if(!privacy.memories)selectedWorkspace.memories=[];
 if(!privacy.people)selectedWorkspace.followUps=[];
 if(!privacy.tasks)selectedWorkspace.intelligence={...selectedWorkspace.intelligence,dailyPlan:undefined};
 if(!privacy.projects)selectedWorkspace.intelligence={...selectedWorkspace.intelligence,projectRisks:undefined};
 if(!privacy.money)selectedWorkspace.intelligence={...selectedWorkspace.intelligence,spendingInsights:undefined};
 const sourceAllowed=source=>(privacy.notes||!source.startsWith('Note: '))&&(privacy.tasks||!source.startsWith('Task: '))&&(privacy.projects||!source.startsWith('Project: '))&&(privacy.memories||!source.startsWith('Personal memory: '))&&(privacy.people||source!=='People & Follow-ups')&&(privacy.money||source!=='Money & Loans')&&(allowDocumentContext||!(/^(?:File: |Document JSON: )/.test(source)));
 // Supply a bounded recent chat window so follow-up document questions can resolve
 // references from the conversation without relying on model-side hidden history.
 const recentChatContext=(Array.isArray(data.messages)?data.messages:[])
  .slice(-12)
  .filter(message=>message&&['user','assistant'].includes(message.role)&&String(message.content||'').trim())
  .map(message=>({role:message.role,content:String(message.content).slice(0,1400),sources:Array.isArray(message.sources)?message.sources.filter(source=>typeof source==='string').slice(0,6):[]}));
 const body={message:question,mode:mode||undefined,workspace:{...selectedWorkspace,recentChatContext,today:today(),timezone:workspaceTimezone(),dateInterpretation:'Interpret aaj/today as workspace.today. Interpret kal/tomorrow as the next calendar day for future reminders; interpret kal/yesterday only when the user clearly describes a past event (e.g. diya tha, hua tha, yesterday). Never claim data is not uploaded when the user is asking to create a reminder or briefing; use the local workspace action flow.'},allowedSources:context.sources.filter(sourceAllowed),inlineFile:allowDocumentContext?context.inlineFile:undefined,fileRef:allowDocumentContext?context.fileRef:undefined};
 // Cache only read-only answers. Keep entries on this device, partitioned by the active
 // workspace key; never cache action plans or writes. Fingerprint privacy-filtered context
 // so edits, uploads, and consent changes naturally invalidate old answers.
 const cacheable=mode!=='action_plan'&&!body.inlineFile&&isAskOneReadOnlyQuestion(question);
 const cacheKey='one-ask-answer-cache-v1:'+activeWorkspaceKey;
 const hashText=value=>{let hash=2166136261;for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}return (hash>>>0).toString(36)};
 const cacheFingerprint=cacheable?hashText(JSON.stringify({question:String(question).trim().toLowerCase().replace(/\\s+/g,' '),targetDocId,mode,workspace:{...body.workspace,recentChatContext:[]},allowedSources:body.allowedSources})):null;
 const cacheNow=Date.now();
 let answerCache=[];
 if(cacheable){
  try{
   const parsed=JSON.parse(localStorage.getItem(cacheKey)||'[]');
   answerCache=Array.isArray(parsed)?parsed.filter(item=>item&&item.expiresAt>cacheNow&&typeof item.answer==='string').slice(-24):[];
   const hit=answerCache.find(item=>item.fingerprint===cacheFingerprint);
   if(hit)return {answer:hit.answer,sources:Array.isArray(hit.sources)?hit.sources:[],cached:true};
  }catch{answerCache=[]}
 }
 const token=await getStudentBrainAIToken();
 let response,networkError;
 const endpoint='https://one-api-edge.khanarbaz62167.workers.dev/v1/ai';
 // Bound every AI request so a stalled network cannot leave Ask One loading forever.
 for(let attempt=0;attempt<2;attempt++){
  const controller=new AbortController();
  const timeoutId=setTimeout(()=>controller.abort(),55000);
  try{
   response=await fetch(endpoint,{
    method:'POST',
    headers:{'Content-Type':'application/json','apikey':CLOUD_KEY,'Authorization':'Bearer '+token},
    body:JSON.stringify(body),
    signal:controller.signal
   });
   networkError=null;
  }catch(error){networkError=error;response=null}
  finally{clearTimeout(timeoutId)}
  // Do not retry an aborted request: the backend may still be finishing it.
  // Retry only a genuine network failure or a fast transient gateway response.
  if(!response){
   if(networkError?.name==='AbortError')break;
   if(attempt===0&&networkError instanceof TypeError){
    await new Promise(resolve=>setTimeout(resolve,700));
    continue;
   }
   break;
  }
  if(attempt===0&&[502,503].includes(response.status)){
   await new Promise(resolve=>setTimeout(resolve,700));
   continue;
  }
  break;
 }
 if(!response){
  const detail=String(networkError?.message||'').toLowerCase();
  if(networkError?.name==='AbortError')throw new Error('The AI request timed out. Check your connection and retry.');
  if(detail.includes('failed to fetch')||networkError instanceof TypeError){
   throw new Error('Could not reach the One API edge after a retry. Check your internet connection and confirm the Cloudflare Worker is available. Your saved data remains local.');
  }
  throw new Error('The AI connection could not be opened after a retry. Check your connection and try again.');
 }
 if([502,503,504].includes(response.status)){
  let detail='';
  try{const errorBody=await response.clone().json();detail=typeof errorBody?.error==='string'?errorBody.error:''}catch{}
  throw new Error((detail||'The AI service returned HTTP '+response.status+' after a retry.')+' Your saved data remains local; please try again shortly.');
 }
 let result={};
 try{result=await response.json()}catch{
  if(!response.ok)throw new Error('AI service returned HTTP '+response.status+' without a readable response. Verify the Cloudflare Worker and its upstream configuration.');
  throw new Error('AI service returned an unreadable response. Please retry.');
 }
 if(!response.ok){
  if(response.status===404)throw new Error('The One API edge route was not found. Verify the Cloudflare Worker deployment, then retry.');
  if(response.status===401||response.status===403)throw new Error(result.error||'AI session was rejected. Refresh the page and retry; check the function authentication settings if this continues.');
  throw new Error(result.error||('AI request failed (HTTP '+response.status+').'));
 }
 if(typeof result.answer!=='string'||!result.answer.trim())throw new Error('AI returned an empty answer. Please try again.');
 const normalizedResult={answer:result.answer.trim(),sources:Array.isArray(result.sources)?result.sources.filter(source=>typeof source==='string').slice(0,20):[]};
 if(cacheable){
  try{
   answerCache=answerCache.filter(item=>item.fingerprint!==cacheFingerprint).slice(-23);
   answerCache.push({fingerprint:cacheFingerprint,answer:normalizedResult.answer.slice(0,12000),sources:normalizedResult.sources,createdAt:Date.now(),expiresAt:Date.now()+7*24*60*60*1000});
   localStorage.setItem(cacheKey,JSON.stringify(answerCache));
  }catch(error){console.warn('Ask One local answer cache unavailable; normal reply is unaffected.')}
 }
 return normalizedResult;
}

function isAskOneReadOnlyQuestion(question){
 const q=String(question||'').trim();
 if(!q)return false;
 const explicitTaskCommand=/^\s*(?:please\s+)?(?:add|create|make)\s+(?:(?:a|an|new)\s+)?(?:task|todo)\b|(?:^|\s)(?:(?:please|kindly)\s+)?(?:can|could|would)\s+you\s+(?:please\s+)?(?:add|create|make)\s+(?:(?:a|an|new)\s+)?(?:task|todo)\b|^\s*(?:task|todo)\s+(?:add|bana|create|make)\s+(?:kar\s+do|karo|do)\b|^\s*(?:task bana do|task add kar do|todo bana do)\b/i.test(q);
 if(explicitTaskCommand)return false;
 const explicitWrite=/^\s*(?:(?:please|kindly)\s+)?(?:add|create|make|save|record|log|schedule|set|remind|delete|remove|complete|finish|mark|update|change|pause|resume|spent|earned|received|lent|borrowed|repaid)\b/i.test(q);
 if(!explicitWrite&&/\b(?:batao|dikhao|show|list|display|pending|completed|overdue|kitna|kitni|kitne|who owes|what do i owe|how much|kya hai|ky hai|kya set hai|mere saare|meri saari)\b/i.test(q))return true;
 return /[?？]\s*$/.test(q)||/^\s*(?:what|what's|whats|which|who|when|where|why|how|can|could|would|should|do|does|did|is|are|was|were|tell me|explain|describe|help me understand|i want to know|what should i|how do i|how can i|should i|can i|kya|kaise|kyun|kyu|kab|kahan|kitna|kitne|kitni|kaun|kis|क्या|कैसे|क्यों|कब|कहाँ|कितना|कितने|कितनी|कौन)\b/i.test(q);
}
async function requestAskOneActionPlan(question){
 const q=String(question||'').trim();
 // Conversational questions (including Hinglish "ky/kya ... hai") are read-only.
 // Never let the action planner turn a timetable/food question into a recurring task.
 if(/\b(?:ky|kya|kaisa|kaisi|kaise|kaunsa|kaunsi|kab|kahan|kitna|kitni|kitne|what|which|when|where|why|how)\b/i.test(q)&&/\b(?:hai|hain|hoga|hogi|honge|batao|dikhao|tell|show|what|which|when|where|how)\b/i.test(q))return {kind:'none',sources:[]};
 const asksAboutAttachedContent=/\b(?:this|that|these|those|attached|uploaded|file|pdf|image|document|screenshot|photo|iska|iske|iski|isme|isey|isse|yeh|ye|इसका|इसकी|इसके|इसमें|इसे|यह|ये)\b/i.test(q);
 if(isAskOneReadOnlyQuestion(q)||asksAboutAttachedContent)return {kind:'none',sources:[]};
 const result=await requestStudentBrainAI(question,null,'action_plan');
 const writeLike=/^\s*(?:(?:please|kindly)\s+)?(?:add|create|make|save|record|log|schedule|set|remind|delete|remove|complete|finish|mark|update|change|pause|resume|spent|earned|received|lent|borrowed|repaid|remember|yaad)\b/i.test(q);
 const clarifyUnsafeWrite=()=>({answer:"I couldn't safely identify the action. Please specify what to create, update, or delete and include the required details. No data was changed.",sources:['Ask One']});
 let plan;
 try{plan=JSON.parse(String(result.answer||'').replace(/^\s*```(?:json)?/i,'').replace(/```\s*$/,''))}
 catch{return writeLike?clarifyUnsafeWrite():null}
 if(!plan||!['action','clarify','none'].includes(plan.kind))return writeLike?clarifyUnsafeWrite():null;
 // A question is read-only unless the user clearly issues an imperative task command.
 if(isAskOneReadOnlyQuestion(question)&&plan.kind==='action'&&/^create_|^update_|^delete_/.test(String(plan.action||'')))return {kind:'none',sources:[]};
 if(plan.kind==='none')return {kind:'none',sources:[]};
 if(plan.kind==='clarify')return {answer:String(plan.clarifying_question||'Please clarify one detail so I can process this command.').slice(0,300),sources:['Ask One']};
 if(Number(plan.confidence)<0.75)return {answer:String(plan.clarifying_question||'Please provide a little more detail so I can understand this action.'),sources:['Ask One']};
 const clean=(v,max=180)=>typeof v==='string'?v.trim().slice(0,max):'';
 const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(clean(v,10))&&(()=>{const d=new Date(v+'T12:00:00');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v})();
 const now=Date.now(),source='Ask One';
 const makeConfirm=(collection,record,page,success,extra={})=>{
  pendingAction={type:'create-record',collection,record,source,page,successMessage:success,requestedAt:now,...extra};
  const label=record.isReminder===true||record.taskType==='reminder'||record.category==='Briefing'?'reminder':collection==='tasks'?'task':collection.slice(0,-1);
  return {answer:'Confirm '+label+': '+(record.title||record.name||record.description||record.content||'new record')+'. Reply YES to save or NO to cancel. Nothing has been saved yet.',sources:[source]};
 };
 if(Array.isArray(plan.actions)&&plan.actions.length>1){
  if(plan.actions.length>6)return {answer:'I can process up to 6 actions per request. Please split this into smaller requests.',sources:[source]};
  const records=[];
  for(const item of plan.actions){
   const type=clean(item?.action,40);
   if(type==='create_reminder'){
    const title=clean(item.title,180),due=validDate(item.due_date)?item.due_date:'',clock=clean(item.reminder_time,5),repeat=['daily','weekly','monthly','none'].includes(item.repeat_rule)?item.repeat_rule:'none';
    if(!title||!due||!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))return {answer:'A reminder needs a title, a valid date, and a time. No changes were made.',sources:[source]};
    if((data.tasks||[]).some(t=>!t.done&&t.category==='Briefing'&&String(t.title||'').toLowerCase()===title.toLowerCase()&&String(t.due||'')===due&&String(t.reminderTime||'09:00')===clock))return {answer:'This reminder is already saved. No changes were made.',sources:[source]};
    records.push({collection:'tasks',page:'planner',record:{id:uid(),title,category:'Briefing',taskType:'reminder',isReminder:true,due,reminderTime:clock,repeatRule:repeat,priority:'Medium',done:false,created:now,updated:now,notes:'Reminder created through Ask One.'},success:'Reminder: '+title+' · '+due+' at '+clock});
   }else if(type==='create_project'){
    const name=clean(item.name||item.title,180);if(!name)return {answer:'Project name is missing. No changes were made.',sources:[source]};
    records.push({collection:'projects',page:'projects',record:{id:uid(),name,description:clean(item.description,1000),status:'In progress',targetDate:validDate(item.due_date)?item.due_date:'',created:now,updated:now},success:'Project: '+name});
   }else if(type==='create_task'){
    const title=clean(item.title,180);if(!title)return {answer:'Task title is missing. Nothing was saved.',sources:[source]};
    records.push({collection:'tasks',page:'planner',record:{id:uid(),title,due:validDate(item.due_date)?item.due_date:'',category:'Personal',priority:['Low','Medium','High'].includes(item.priority)?item.priority:'Medium',done:false,created:now,updated:now},success:'Task: '+title});
   }else if(['add_expense','create_expense','add_income','create_income'].includes(type)){
    const amount=Number(item.amount),description=clean(item.description,180);if(!Number.isFinite(amount)||amount<=0||!description)return {answer:'Transaction amount or description is missing. Nothing was saved.',sources:[source]};
    const kind=/income/.test(type)?'income':'expense',date=validDate(item.date)?item.date:today();
    records.push({collection:'expenses',page:'expenses',record:{id:uid(),amount:String(amount),description,category:clean(item.category,60)||'Other',date,kind,created:now,updated:now},success:(kind==='income'?'Income':'Expense')+' '+money(amount)+' · '+description});
   }else if(type==='add_udhaar'){
    const amount=Number(item.amount),person=clean(item.person||item.target,100),kind=['lent','borrowed','lent_repayment','borrowed_repayment'].includes(item.udhaar_type)?item.udhaar_type:'lent';
    if(!Number.isFinite(amount)||amount<=0||!person)return {answer:"A loan record needs an amount and a person's name. Nothing was saved.",sources:[source]};
    records.push({collection:'expenses',page:'expenses',record:{id:uid(),amount:String(amount),person,kind,description:'Loans & Repayments · '+person,date:validDate(item.date)?item.date:today(),created:now,updated:now},success:'Loans & Repayments '+money(amount)+' · '+person});
   }else if(type==='create_note'){
    const content=clean(item.content,4000);if(!content)return {answer:'Note content is missing. Nothing was saved.',sources:[source]};
    records.push({collection:'notes',page:'notes',record:{id:uid(),title:clean(item.title,120)||'Quick note',content,subject:'Quick note',tags:'Ask One',created:now,updated:now},success:'Note saved'});
   }else return {answer:'AI ne unsupported multi-action ('+type+') diya. Koi change nahi kiya.',sources:[source]};
  }
  pendingAction={type:'create-batch',records,source,requestedAt:now};
  return {answer:'Confirm '+records.length+' actions:\n'+records.map((r,i)=>(i+1)+'. '+r.success).join('\n')+'\nAbhi kuch save nahi hua.',sources:[source]};
 }
 const action=clean(plan.action,40);
 if(action==='query_items')return {kind:'none',sources:[]};
 if(action==='create_reminder'){
  const title=clean(plan.title,180);
  const due=validDate(plan.due_date)?plan.due_date:'';
  const repeat=['daily','weekly','monthly','none'].includes(plan.repeat_rule)?plan.repeat_rule:'none';
  const clock=clean(plan.reminder_time,5);
  if(!title)return {answer:'What would you like to be reminded about?',sources:['Task Briefing']};
  if(!due)return {answer:'What date should the reminder use? Example: Remind me about the assignment tomorrow at 9 AM.',sources:['Task Briefing']};
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))return {answer:'What time should the reminder use? Example: 9:00 AM or 18:30.',sources:['Task Briefing']};
  const record={id:uid(),title,category:'Briefing',taskType:'reminder',isReminder:true,due,reminderTime:clock,repeatRule:repeat,priority:'Medium',done:false,created:now,updated:now,notes:'Reminder created through Ask One.'};
  const duplicate=(data.tasks||[]).some(t=>!t.done&&t.category==='Briefing'&&String(t.title||'').toLowerCase()===title.toLowerCase()&&String(t.due||'')===due&&String(t.reminderTime||'')===clock);
  if(duplicate)return {answer:'This reminder is already scheduled. No duplicate was created.',sources:['Task Briefing']};
  return makeConfirm('tasks',record,'overview',(repeat==='daily'?'Daily reminder set: ':'Reminder set: ')+title+' · '+due+' at '+clock+'. It will appear in Task Briefing. Turn on alerts in One to receive browser alerts.');
 }
 if(action==='create_task'){
  const title=clean(plan.title,180);if(!title)return {answer:'What is the task title?',sources:['Planner']};
  const due=validDate(plan.due_date)?plan.due_date:'';
  const priority=['Low','Medium','High'].includes(plan.priority)?plan.priority:'Medium';
  const record={id:uid(),title,category:clean(plan.category,40)||'Personal',due,reminderTime:'09:00',priority,done:false,created:now,updated:now};
  if((data.tasks||[]).some(t=>!t.done&&String(t.title||'').toLowerCase()===title.toLowerCase()&&String(t.due||'')===due))return {answer:'This task is already in Planner. No duplicate was created.',sources:['Planner']};
  return makeConfirm('tasks',record,'planner','Task saved in Planner: '+title+'.');
 }
 if(action==='create_note'){
  const content=clean(plan.content,4000);if(!content)return {answer:'What would you like to save in the note?',sources:['Notes & Memory']};
  const record={id:uid(),title:clean(plan.title,120)||'Quick note',content,subject:'Quick note',tags:'chat capture',created:now,updated:now};
  return makeConfirm('notes',record,'notes','Note saved in Notes & Memory.');
 }
 if(action==='create_project'){
  const name=clean(plan.name||plan.title,180);if(!name)return {answer:'What is the project name?',sources:['Projects']};
  const record={id:uid(),name,description:clean(plan.description,1000),status:'In progress',targetDate:validDate(plan.due_date)?plan.due_date:'',created:now,updated:now};
  return makeConfirm('projects',record,'projects','Project created: '+name+'.');
 }
 if(action==='create_expense'||action==='create_income'){
  const amount=Number(plan.amount),description=clean(plan.description,180);
  if(!Number.isFinite(amount)||amount<=0||!description)return {answer:'Please provide the amount and transaction description. Nothing was saved.',sources:['Money & Loans']};
  const date=validDate(plan.date)?plan.date:today(),kind=action==='create_income'?'income':'expense';
  const record={id:uid(),description,amount:String(amount),category:clean(plan.category,60)||'Other',date,kind,created:now,updated:now};
  return makeConfirm('expenses',record,'expenses',(kind==='income'?'Income received: ':'Expense saved: ')+fmtMoney(amount)+' for '+description+'.',{expenseMonth:date.slice(0,7)});
 }
 if(action==='add_udhaar'){
  const amount=Number(plan.amount),person=clean(plan.person||plan.target,100);
  const kind=['lent','borrowed','lent_repayment','borrowed_repayment'].includes(plan.udhaar_type)?plan.udhaar_type:'lent';
  if(!Number.isFinite(amount)||amount<=0||!person)return {answer:"Please provide the loan amount and person's name. Example: Lent ₹500 to Raj.",sources:['Money & Loans']};
  const date=validDate(plan.date)?plan.date:today();
  const record={id:uid(),amount:String(amount),person,kind,description:'Loans & Repayments · '+person,date,created:now,updated:now};
  return makeConfirm('expenses',record,'expenses','Loans & Repayments saved: '+fmtMoney(amount)+' · '+person+'.',{moneyTab:udhaarCommand?'udhaar':kind==='income'?'income':'spending',expenseMonth:date.slice(0,7)});
 }

 const findTask=target=>{
  const needle=clean(target,180).toLowerCase();if(!needle)return {error:'What is the saved task title?'};
  const matches=(data.tasks||[]).filter(t=>{const title=String(t.title||'').toLowerCase();return title===needle||title.includes(needle)||needle.includes(title)});
  if(matches.length!==1)return {error:matches.length?'Multiple tasks matched. Please provide the exact task title.':'No matching task was found.'};
  return {task:matches[0]};
 };
 if(['complete_task','delete_task','update_task'].includes(action)){
  const found=findTask(plan.target);if(found.error)return {answer:found.error+' Kuch change nahi kiya.',sources:['Planner']};
  const task=found.task;
  if(action==='delete_task'){
   pendingAction={type:'delete-task',id:task.id,title:task.title,requestedAt:now};
   return {answer:'Confirm delete: "'+task.title+'" task delete karna hai? Reply YES to delete or NO to cancel. Abhi delete nahi hua.',sources:['Planner']};
  }
  if(action==='complete_task'){
   if(task.done)return {answer:'Task "'+task.title+'" pehle se completed hai.',sources:['Planner']};
   pendingAction={type:'update-record',recordType:'task',id:task.id,title:task.title,patch:{done:true,completedAt:now},source:'Planner',requestedAt:now};
   return {answer:'Confirm: "'+task.title+'" ko completed mark kar doon? Reply YES or NO.',sources:['Planner']};
  }
  const patch={};
  if(validDate(plan.patch?.due_date))patch.due=plan.patch.due_date;
  if(['Low','Medium','High'].includes(plan.patch?.priority))patch.priority=plan.patch.priority;
  if(clean(plan.patch?.notes,1000))patch.notes=clean(plan.patch.notes,1000);
  if(clean(plan.patch?.title,180))patch.title=clean(plan.patch.title,180);
  if(!Object.keys(patch).length)return {answer:'What would you like to update: due date, priority, notes, or title?',sources:['Planner']};
  pendingAction={type:'update-record',recordType:'task',id:task.id,title:task.title,patch,source:'Planner',requestedAt:now};
  return {answer:'Confirm task update "'+task.title+'": '+Object.entries(patch).map(([k,v])=>k+' → '+v).join('; ')+'. Reply YES or NO.',sources:['Planner']};
 }
 return {answer:'This action is not supported yet. No changes were made.',sources:['Ask One']};
}

function isStructuredWorkspaceQuestion(question){
 return /\b(spend|spent|spending|spending pattern|spending insight|spending trend|category breakdown|compare.*(?:spend|expense)|budget insight|where.*money go|project risk|projects at risk|behind schedule|what should i do|plan my day|plan today|plan my day|daily plan|prioriti[sz]e my tasks|aaj kya karu|search|find|look for|where is|locate|workspace|memory|memories|expense|expenses|money|budget|limit|remaining|rupees?|rs\.?|kharch|kharcha|transaction|transactions|budget|udhaar|lent|lending|borrow|borrowed|loan|repay|repaid|repayment|outstanding|owe|owed|who owes|kitna|diye|diya|task|tasks|todo|to-do|pending|unfinished|incomplete|overdue|deadline|reminder|remind me|planner)\b/i.test(question);
}
function knowledgeAnswerCompleteness(answer,question){
 const q=String(question||'').toLowerCase(),a=String(answer||'').toLowerCase();
 const asksForTime=/\b(time|timing|start|end|when|samay|kab)\b/.test(q),asksDate=/\b(date|day|when|kab|tarikh)\b/.test(q);
 const missing=[];
 if(asksDate&&!/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(a))missing.push('date');
 if(asksForTime&&!/\b\d{1,2}:\d{2}\s*(?:am|pm)?\b/i.test(a))missing.push('time');
 return {complete:missing.length===0,missing};
}
function extractMoneyPerson(question){
 const raw=String(question||'');
 const patterns=[/\bto\s+([a-z][a-z'-]*)/i,/\bfrom\s+([a-z][a-z'-]*)/i,/\b(?:diye|diya|gave|lent|borrowed|paid|returned|udhaar)\s+(?:hai\s+)?([a-z][a-z'-]*)\b/i,/^\s*([a-z][a-z'-]*)\s+returned\b/i,/^\s*([a-z][a-z'-]*)\s+ko\b/i,/\b([a-z][a-z'-]*)\s+ko\s+(?:kitna|how much)\b/i];
 for(const pattern of patterns){const match=raw.match(pattern);if(match)return match[1]}
 return '';
}
function phase4SearchWorkspace(question){
 const raw=String(question||'').trim(),terms=aiQueryTerms(raw);
 const cleaned=raw.replace(/^\s*(?:please\s+)?(?:search(?:\s+for)?|find|look\s+for|where\s+is|show\s+me|locate)\s*/i,'').replace(/\b(?:in|across|inside)\s+(?:my\s+)?(?:workspace|one|everything|all records)\b/ig,'').trim();
 const queryTerms=aiQueryTerms(cleaned).length?aiQueryTerms(cleaned):terms;
 if(!queryTerms.length)return {answer:'Enter a name or keyword to search. Example: Search for the Hapn project.',sources:[]};
 const results=[];
 const add=(text,source,score,detail='')=>{if(score>0)results.push({text,source,score,detail})};
 (data.tasks||[]).forEach(item=>add(item.title||'Untitled task','Task · Planner',aiTextScore([item.title,item.category,item.notes,item.due,item.priority].join(' '),queryTerms),[item.done?'Completed':'Open',item.due?'Due '+dateFmt(item.due):'No due date',item.priority||'Medium'].join(' · ')));
 (data.notes||[]).forEach(item=>add(item.title||'Untitled note','Note · Notes',aiTextScore([item.title,item.subject,item.tags,item.content].join(' '),queryTerms),String(item.content||'').slice(0,220)));
 (data.memories||[]).forEach(item=>add(item.title||'Saved memory','Memory · Personal Memory',aiTextScore([item.title,item.category,item.content].join(' '),queryTerms),String(item.content||'').slice(0,220)));
 (data.projects||[]).forEach(item=>add(item.name||item.title||'Untitled project','Project · Projects',aiTextScore([item.name,item.title,item.description,item.status].join(' '),queryTerms),[item.status||'In progress',item.targetDate?'Target '+dateFmt(item.targetDate):'No target date'].join(' · ')));
 (data.documents||[]).forEach(item=>add(item.name||'Uploaded item','File · Uploaded Items',aiTextScore([item.name,item.extractedText,item.summary,JSON.stringify(item.extractedJson||{})].join(' '),queryTerms),String(item.summary||item.extractedText||'').slice(0,220)));
 (data.expenses||[]).forEach(item=>add(item.description||item.person||'Money record','Money · Money & Loans',aiTextScore([item.description,item.category,item.person,item.kind,item.amount,item.date,item.dueDate].join(' '),queryTerms),[item.kind||'expense',money(item.amount),item.person||'',item.date||''].filter(Boolean).join(' · ')));
 results.sort((a,b)=>b.score-a.score);
 const selected=results.slice(0,8);
 return selected.length?{answer:'I found these matching records in your One workspace:\n'+selected.map((item,i)=>(i+1)+'. '+item.text+'\n   '+item.detail+'\n   Source: '+item.source).join('\n\n'),sources:[...new Set(selected.map(item=>item.source))]}:{answer:'No matching saved records found for "'+cleaned+'". Try a shorter keyword or a different spelling.',sources:[]};
}
function phase4DailyPlan(){
 const open=(data.tasks||[]).filter(t=>!t.done);
 const ranked=open.map(task=>{
  const days=task.due?Math.ceil((new Date(task.due+'T00:00:00')-new Date(today()+'T00:00:00'))/86400000):null;
  const priority=String(task.priority||'Medium').toLowerCase();
  const score=(priority==='high'?5:priority==='medium'?2:0)+(days===null?0:days<0?10:days===0?8:days<=2?6:days<=7?3:0);
  return {task,days,score};
 }).sort((a,b)=>b.score-a.score||(a.days??999)-(b.days??999)).slice(0,7);
 const lines=ranked.map((item,i)=>{const t=item.task,when=item.days===null?'No due date':item.days<0?'Overdue by '+Math.abs(item.days)+' day(s)':item.days===0?'Due today': 'Due in '+item.days+' day(s)';return (i+1)+'. '+t.title+' — '+when+' · '+(t.priority||'Medium')});
 return {answer:ranked.length?'Suggested plan based on saved deadlines and priorities:\n'+lines.join('\n')+'\n\nThis is a suggested order, not an automatic change to your tasks.': 'No open tasks found. Your planner is clear.',sources:['Tasks & Planner']};
}
function answerSpendingAmount(question){
 const q=String(question||'').toLowerCase(),now=today();
 let start='',end=now,label='this month';
 if(/\b(today|aaj|आज)\b/.test(q)){start=now;label='today'}
 else if(/\b(yesterday|kal)\b/.test(q)){start=addDaysToDate(now,-1);end=start;label='yesterday'}
 else if(/\b(last month|previous month|pichhle mahine|pichle mahine)\b/.test(q)){start=addDaysToDate(now.slice(0,7)+'-01',-1);start=start.slice(0,7)+'-01';end=addDaysToDate(now.slice(0,7)+'-01',-1);label='last month'}
 else if(/\b(all time|overall|total ever|since beginning|ab tak|shuru se)\b/.test(q)){start='';label='all time'}
 else {start=now.slice(0,7)+'-01';label='this month'}
 const rows=(data.expenses||[]).filter(item=>(item.kind||'expense')==='expense'&&item.date&&(!start||item.date>=start)&&item.date<=end);
 const total=rows.reduce((sum,item)=>sum+Number(item.amount||0),0),breakdown=new Map();
 for(const item of rows){const category=String(item.category||'Uncategorized');breakdown.set(category,(breakdown.get(category)||0)+Number(item.amount||0))}
 const top=[...breakdown.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3);
 const dateLabel=start&&start===end?dateFmt(start):start?dateFmt(start)+' – '+dateFmt(end):'all recorded dates';
 return {answer:'Your '+label+' ka total spending '+money(total)+' is ('+rows.length+' expense records, '+dateLabel+').'+(top.length?'\nTop categories: '+top.map(([name,amount])=>name+' '+money(amount)).join(', '):'')+'\nIncome, loans, and repayments are not included in this total. It only includes expense records saved in One.',sources:['Money & Loans']};
}
function isSpendingAmountQuestion(question){
 const q=String(question||'').toLowerCase();
 // Imperative transaction commands must never be answered with a spending summary.
 if(/^\s*(?:please\s+)?(?:add|create|save|record|log|track|spend|spent|i\s+spent|maine\s+kharch)\b/i.test(q))return false;
 return /\b(spend|spent|spending|kharch|kharcha|kharchaa|खर्च|खर्चा)\b/.test(q)&&/\b(how much|kitna|kitne|kitni|total|amount|paisa|paise|rupees?|rs.?|₹|mera|meri|my|today|aaj|yesterday|kal|month|week|overall|all time|iss?\s+month|this\s+month)\b/.test(q);
}
function phase4SpendingInsights(){
 const now=today(),month=now.slice(0,7),previous=addDaysToDate(month+'-01',-1).slice(0,7);
 const expenses=(data.expenses||[]).filter(e=>(e.kind||'expense')==='expense');
 const dayOfMonth=Number(now.slice(8,10)),priorMonthEnd=addDaysToDate(addDaysToDate(previous+'-01',32).slice(0,7)+'-01',-1);
 const comparablePriorEnd=addDaysToDate(previous+'-01',Math.min(dayOfMonth,Number(priorMonthEnd.slice(8,10)))-1);
 const current=expenses.filter(e=>String(e.date||'').startsWith(month)&&String(e.date)<=now),prior=expenses.filter(e=>String(e.date||'').startsWith(previous)&&String(e.date)<=comparablePriorEnd);
 const total=rows=>rows.reduce((n,e)=>n+Number(e.amount||0),0),currentTotal=total(current),priorTotal=total(prior);
 const byCategory=rows=>{const map=new Map();for(const e of rows){const key=String(e.category||'Uncategorized');map.set(key,(map.get(key)||0)+Number(e.amount||0))}return [...map.entries()].sort((a,b)=>b[1]-a[1])};
 const cats=byCategory(current),priorCats=new Map(byCategory(prior));
 const lines=cats.slice(0,5).map(([name,amount])=>{const before=priorCats.get(name)||0,change=before?Math.round((amount-before)/before*100):null;return name+': '+money(amount)+(change===null?' · no previous-month baseline':' · '+(change>0?'+':'')+change+'% vs last month')});
 const delta=priorTotal?Math.round((currentTotal-priorTotal)/priorTotal*100):null;
 return {answer:'Spending insights for '+month+':\nThis month: '+money(currentTotal)+'\nPrevious month: '+money(priorTotal)+(delta===null?'\nNo previous-month baseline yet.':'\nChange: '+(delta>0?'+':'')+delta+'%')+'\n\nTop categories:\n'+(lines.length?lines.join('\n'):'No expense records for this month.')+'\n\nThese figures use only saved expense records; they are not bank transactions.',sources:['Money & Loans']};
}
function phase4ProjectRisks(){
 const todayDate=today(),projects=(data.projects||[]).filter(p=>String(p.status||'In progress').toLowerCase()!=='completed');
 const risks=projects.map(project=>{
  const tasks=(data.tasks||[]).filter(t=>t.projectId===project.id),open=tasks.filter(t=>!t.done),overdue=open.filter(t=>t.due&&t.due<todayDate),dueSoon=open.filter(t=>t.due&&t.due>=todayDate&&t.due<=addDaysToDate(todayDate,7));
  const targetDays=project.targetDate?Math.ceil((new Date(project.targetDate+'T00:00:00')-new Date(todayDate+'T00:00:00'))/86400000):null;
  const reasons=[];if(overdue.length)reasons.push(overdue.length+' overdue task(s)');if(targetDays!==null&&targetDays<0&&open.length)reasons.push('target date passed');else if(targetDays!==null&&targetDays<=7&&open.length)reasons.push('target date within '+targetDays+' day(s)');if(dueSoon.length)reasons.push(dueSoon.length+' task(s) due this week');
  return {project,open:open.length,total:tasks.length,done:tasks.length-open.length,reasons,level:overdue.length||targetDays<0?'High':reasons.length?'Watch':'On track'};
 }).filter(item=>item.reasons.length).sort((a,b)=>(a.level==='High'?-1:1)-(b.level==='High'?-1:1));
 return {answer:risks.length?'Project risk check:\n'+risks.slice(0,8).map((item,i)=>(i+1)+'. '+(item.project.name||'Untitled project')+' — '+item.level+'\n   '+item.reasons.join(', ')+' · '+item.done+'/'+item.total+' tasks completed').join('\n\n')+'\n\nProjects without linked tasks or target dates may have limited risk visibility.': 'No deadline risks detected in your active projects based on saved task due dates and project targets.',sources:['Projects','Tasks & Planner']};
}
const ASK_ONE_INTENT_MAP={
 tasks:['task','tasks','todo','to do','kaam','काम','pending','due','deadline','complete','completed','done','finish','remind','reminder','yaad dilao','yaad dilana','assignment'],
 notes:['note','notes','likha','likhi','likhe','yaad','memo','idea','save kiya','saved note','नोट','लिखा','विचार'],
 projects:['project','projects','milestone','progress','plan','planning','प्रोजेक्ट','परियोजना'],
 routines:['routine','routines','habit','habits','daily','roz','roj','subah','raat','streak','रोज','सुबह','रात','आदत'],
 money:['paisa','paise','kharcha','kharch','expense','expenses','income','budget','balance','spent','salary','udhaar','loan','rupees','rupee','money','payment','paisa','पैसा','पैसे','खर्चा','खर्च','आमदनी','उधार'],
 files:['file','files','pdf','image','photo','document','documents','upload','uploaded','bill','bills','dikhao','dikhado','kahan','where','picture','scan','receipt','फाइल','दस्तावेज']
};
function askOneNormalize(query){
 return String(query||'').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
}
function askOneDocumentKeywordMatch(question,searchable){
 const ignored=new Set(['the','and','for','from','with','what','whats','when','where','which','who','how','does','did','are','was','were','this','that','these','those','tell','show','give','please','about','document','documents','file','files','pdf','image','photo','uploaded','saved','hai','hain','kya','ka','ki','ke','ko','me','mai','mein','par','se','kaun','kab','kahan','kaise','batao','bata','mujhe','mera','meri','mere','iska','iske','iski','isme','issme','usme','usse','isse','yeh','ye','woh','vo','aur','date','time','event','details','detail','information','info','content','written','mentioned','according','inside','on','in','at','to','a','an','is','it']);
 const queryTokens=[...new Set(askOneNormalize(question).filter(token=>token.length>=3&&!ignored.has(token)))];
 const evidenceTokens=askOneNormalize(searchable),evidenceSet=new Set(evidenceTokens),evidenceText=' '+evidenceTokens.join(' ')+' ';
 if(!queryTokens.length)return {score:0,matched:[],coverage:0};
 const matched=[];let score=0;
 for(const token of queryTokens){
  if(evidenceSet.has(token)){matched.push(token);score+=5;continue}
  const fuzzy=evidenceTokens.some(candidate=>candidate.length>=5&&Math.abs(candidate.length-token.length)<=1&&askOneLevenshtein(candidate,token)===1);
  if(fuzzy){matched.push(token);score+=2;}
 }
 const phrase=askOneNormalize(question).filter(token=>!ignored.has(token)).join(' ');
 if(phrase.length>=7&&evidenceText.includes(' '+phrase+' '))score+=Math.min(8,phrase.length/3);
 const coverage=matched.length/queryTokens.length;
 if(coverage>=0.75)score+=4;else if(coverage>=0.5)score+=2;
 return {score,matched,coverage};
}
function askOneLevenshtein(a,b){
 if(Math.abs(a.length-b.length)>1)return 2;
 let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const current=[i];let rowMin=i;
  for(let j=1;j<=b.length;j++){const value=Math.min(current[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));current[j]=value;rowMin=Math.min(rowMin,value)}
  if(rowMin>1)return 2;previous=current;
 }
 return previous[b.length];
}
function isDocumentContentQuestion(question){
 const q=String(question||'').toLowerCase().normalize('NFKC');
 const mentionsFile=/\b(?:pdfs?|images?|photos?|pictures?|documents?|uploaded files?|files?|scans?|receipts?|bills?|invoices?|notices?|date sheets?|screenshots?)\b|\b(?:iss|is|yeh|ye|mera|meri|mere)\s+(?:pdf|image|photo|document|file)|\b(?:pdf|image|photo|document|file)\s+(?:se|mein|me|ka|ki|ke|ko|par|about|from)\b|(?:इस|उस|इसमें|उसमें|दस्तावेज़|दस्तावेज|तस्वीर|फोटो|पीडीएफ)/u.test(q);
 const asksContent=/\b(?:what|whats|what's|which|who|when|where|how|date|amount|total|exam|marks|subject|deadline|expiry|price|cost|phone|email|number|timetable|schedule|explain|summari[sz]e|describe|read|tell|show|find|extract|according|based|contains?|inside|says?|written|mentioned|answer|details|content|info(?:rmation)?|meaning|saved|save|knowledge|iska|iske|isme|issme|usme|usse|isse|batao|samjhao|likha|kya|padh|padho|bata|samjha|kaunsa|kitna|kitne|kitni|kab|kaise|kahan|nikalo|dikhao|samjha|btao|bta|hai|hain|jankari|jaankari|maloom|pata|poora|saara|saari)\b|(?:क्या|कौन|कब|कहाँ|कहां|कैसे|कितना|कितने|कितनी|बताओ|बताइए|समझाओ|पढ़ो|पढ़कर|लिखा|मिला|निकालो|दिखाओ|बताइये|जानकारी|सेव|सहेजा)/u.test(q);
 const isFileLookup=/^\s*(?:where is|find|search for|show me|list)\b/i.test(q)&&/\b(?:my )?(?:pdf|image|photo|document|file|files)\b/i.test(q);
 const asksTimetable=/\b(?:time ?table|timetable|class ?schedule|lecture ?schedule|periods?|lectures?|classes|which subject|what subject|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b|(?:समय सारणी|टाइम टेबल|कक्षा|क्लास|शुक्रवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शनिवार|रविवार)/iu.test(q);
 const asksExamDetails=/\b(?:mid ?term|midterm|semester|sem(?:ester)?|exam(?:ination)?s?|date ?sheet|exam schedule|admit card|course code|subject code|internal assessment)\b/i.test(q)
  && /\b(?:detail|details|date|dates|when|which|what|schedule|paper|subject|time|timing|saara|saari|saare|poora|pura|batao|bata|kab|kya|kaunsa|kaunse)\b/i.test(q);
 const hasUploadedDocuments=(data.documents||[]).some(doc=>doc&&doc.id);
 const refersToCurrentFile=/\b(?:this|that|it|these|those|iska|iske|iski|iss|isme|isey|isse|uska|uske|uski|usme|usse|yeh|ye|uploaded)\b|(?:इसका|इसकी|इसके|इसमें|इसे|उसका|उसकी|उसमें|उससे|ये|यह)/iu.test(q);
 const asksDocumentField=/\b(?:amount|total|price|cost|date|deadline|expiry|expires|validity|name|address|phone|email|number|subject|marks|grade|percentage|salary|invoice|bill|receipt|policy|certificate|details|summary|written|mentioned|content|meaning|explain|describe|read|extract|what|which|who|when|how|kitna|kitne|kitni|kab|kya|kaun|batao|samjhao)\b|(?:राशि|कुल|कीमत|तारीख|नाम|पता|नंबर|विषय|अंक|कितना|कितने|कितनी|क्या|कब|कौन|बताओ|समझाओ|जानकारी|विवरण|पूरा|सारा|सारी)/iu.test(q);
 const intentGuess=detectIntent(question);
 const strongWorkspaceIntent=intentGuess.intent&&['tasks','notes','projects','routines','money'].includes(intentGuess.intent)&&intentGuess.scores[intentGuess.intent]>=4;
 return (mentionsFile&&(asksContent||refersToCurrentFile)&&!isFileLookup)||(hasUploadedDocuments&&(asksTimetable||asksExamDetails||((refersToCurrentFile||asksDocumentField)&&asksContent&&!strongWorkspaceIntent)));
}
function resolveAskDocumentId(question,targetDocId){
 if(targetDocId)return targetDocId;
 const docs=(data.documents||[]).filter(doc=>doc&&doc.id);
 if(!docs.length||!isDocumentContentQuestion(question))return null;
 const raw=String(question||'').toLowerCase();
 const timetableQuestion=isTimetableQuestion(question);
 // Reuse the previous document only for genuine implicit follow-ups.
 // A new subject (e.g. "mid-term exam") must trigger a fresh search across all saved files.
 const asksSpecificDocumentTopic=/\b(?:mid[ -]?term|semester|exam(?:ination)?s?|date[ -]?sheet|admit[ -]?card|marks?|result|syllabus|course|subject|timetable|time[ -]?table|class[ -]?schedule|mess|menu|meal|hostel|receipt|invoice|bill|certificate|assignment|notice|deadline)\b/i.test(raw)||isTimetableQuestion(question);
 const refersBackToPreviousDocument=/\b(?:it|this|that|these|those|same|previous|above|usme|isme|iska|iske|iski|usse|isse|uska|uski|uske|yeh|ye|woh|vo|aur|also|what about)\b|(?:इसमें|उसमें|इसका|उसका|इसे|उसे|वही|उसकी|इसकी)/iu.test(raw);
 const implicitDocumentFollowUp=!asksSpecificDocumentTopic&&refersBackToPreviousDocument;
 const previousFileReply=implicitDocumentFollowUp?[...(data.messages||[])].reverse().find(message=>message?.role==='assistant'&&(message.documentId||Array.isArray(message.sources)&&message.sources.some(source=>/^(?:File: |Document JSON: )/i.test(String(source))))):null;
 if(previousFileReply){
  if(previousFileReply.documentId&&docs.some(doc=>doc.id===previousFileReply.documentId))return previousFileReply.documentId;
  for(const source of previousFileReply.sources||[]){
   const label=String(source||'').replace(/^(?:File: |Document JSON: )/i,'').replace(/\s+·\s+(?:Page\s+\d+|original file).*$/i,'').replace(/\s+[-–—]\s+original file.*$/i,'').trim();
   const matched=docs.find(doc=>[doc.name,doc.originalName].some(name=>String(name||'').trim()===label));
   if(matched)return matched.id;
  }
 }
 const day=(raw.match(/\b(friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b/i)||[])[1]?.toLowerCase()||'';
 const ranked=docs.map(doc=>{
  const name=askOneNormalize([doc.name,doc.originalName,doc.tags||'',doc.note||''].join(' '));
  const evidence=aiDocumentExtractedText(doc)+' '+JSON.stringify(doc.extractedJson||{});
  const normalizedEvidence=askOneNormalize(evidence);
  const nameMatch=askOneDocumentKeywordMatch(question,name.join(' '));
  const contentMatch=askOneDocumentKeywordMatch(question,evidence);
  let score=nameMatch.score*1.25+contentMatch.score;
  if(timetableQuestion){
   const timetableText=/time ?table|timetable|class schedule|lecture schedule|period|subject|day\s*[:|,-]|\b(mon|tue|wed|thu|fri|sat|sun)(?:day)?\b/i.test(evidence);
   if(timetableText)score+=8;
   if(day&&normalizedEvidence.includes(day))score+=12;
   const rows=typeof extractTimetableData==='function'?extractTimetableData(evidence):[];
   score+=Math.min(rows.length,12)*2;
   if(savedTimetableJSON(doc,question))score+=40;
   if(/timetable|time.?table|class.?schedule|lecture.?schedule/i.test([doc.name,doc.originalName,doc.tags,doc.note].join(' ')))score+=16;
  }
  return {doc,score,created:Number(doc.createdAt||doc.created||0)};
 }).sort((a,b)=>b.score-a.score||b.created-a.created);
 if(timetableQuestion&&ranked[0]?.score>0)return ranked[0].doc.id;
 const named=ranked.find(item=>item.score>0);
 return named?.doc?.id||(ranked.length===1?ranked[0].doc.id:null);
}
function detectIntent(query){
 const tokens=askOneNormalize(query),scores={};
 for(const [intent,keywords] of Object.entries(ASK_ONE_INTENT_MAP)){
  let score=0;
  for(const keyword of keywords){
   const variants=askOneNormalize(keyword);
   if(variants.length>1){if(String(query||'').toLowerCase().includes(keyword.toLowerCase()))score+=2;continue}
   const key=variants[0];if(!key)continue;
   if(tokens.some(token=>token===key))score+=2;
   else if(tokens.some(token=>token.length>=3&&key.length>=3&&(token.includes(key)||key.includes(token))))score+=1;
   else if(tokens.some(token=>token.length>=3&&key.length>=3&&askOneLevenshtein(token,key)<=1))score+=1;
  }
  scores[intent]=score;
 }
 const highest=Math.max(0,...Object.values(scores)),winners=Object.keys(scores).filter(key=>scores[key]===highest&&highest>0);
 return {intent:winners.length===1?winners[0]:null,scores,ambiguous:winners.length>1,matched:winners};
}
function askOneDateFromQuery(query){
 const q=String(query||'').toLowerCase(),base=new Date(today()+'T12:00:00');
 if(/\b(?:yesterday|kal\s+tha|beete\s+kal)\b/.test(q))base.setDate(base.getDate()-1);
 else if(/\b(?:tomorrow|kal|parso|parson)\b/.test(q))base.setDate(base.getDate()+( /\b(?:parso|parson)\b/.test(q)?2:1));
 else if(!/\b(?:today|aaj|आज)\b/.test(q))return '';
 return base.getFullYear()+'-'+String(base.getMonth()+1).padStart(2,'0')+'-'+String(base.getDate()).padStart(2,'0');
}
function askOneRecordText(item){
 return Object.entries(item||{}).filter(([,value])=>value!==null&&value!==undefined&&['string','number','boolean'].includes(typeof value)).map(([key,value])=>key+' '+value).join(' ').toLowerCase();
}
function askOneRelevant(records,query,ignoreWords=[]){
 const tokens=askOneNormalize(query),ignored=new Set([...ignoreWords,...['what','whats','show','me','list','all','the','my','is','are','was','were','for','of','in','on','at','to','a','an','and','or','please','kya','ka','ki','ke','hai','hain','tha','thi','the','batao','dikhao','kitna','kitne','kitni','wala','wali','wale','mera','meri','mere','today','tomorrow','yesterday','aaj','kal','parso','parson','this','that','how','much','much','total','pending','incomplete','open','completed','complete','done','task','tasks','todo','note','notes','project','projects','routine','routines','habit','habits','money','expense','expenses','spent','paisa','paise','kharcha','kharch','income','budget','balance','salary','udhaar','daily','roz','subah','raat']]);
 const terms=tokens.filter(token=>!ignored.has(token)&&token.length>1);
 if(!terms.length)return records.slice().sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0)).slice(0,8);
 return records.map(item=>{const words=askOneNormalize(askOneRecordText(item));let score=0;for(const term of terms){if(words.includes(term))score+=2;else if(words.some(word=>word.length>=3&&term.length>=3&&(word.includes(term)||term.includes(word))))score+=1;else if(words.some(word=>word.length>=3&&term.length>=3&&askOneLevenshtein(word,term)<=1))score+=1}return {item,score}}).filter(row=>row.score>0).sort((a,b)=>b.score-a.score).slice(0,8).map(row=>row.item);
}

function searchFiles(query){
 const tokens=askOneNormalize(query).filter(token=>!['file','files','pdf','image','photo','document','documents','upload','uploaded','show','me','dikhao','dikhado','kahan','where','is','my','the','please'].includes(token)&&token.length>1);
 return (data.documents||[]).map(file=>{
  const text=askOneNormalize([file.name,file.originalName,(file.tags||[]).join(' '),file.note].join(' '));
  let score=0;
  for(const token of tokens){if(text.includes(token))score+=2;else if(text.some(word=>word.length>=3&&token.length>=3&&(word.includes(token)||token.includes(word))))score+=1;else if(text.some(word=>word.length>=3&&token.length>=3&&askOneLevenshtein(word,token)<=1))score+=1}
  return {file,score};
 }).filter(row=>row.score>0).sort((a,b)=>b.score-a.score||Number(b.file.created||0)-Number(a.file.created||0)).slice(0,12).map(row=>row.file);
}
async function saveFile(file,metadata){
 if(!file||!metadata)throw new Error('Choose a file and enter its name.');
 if(file.size>12*1024*1024)throw new Error('File size limit is 12 MB. Choose a smaller file.');
 const mimeType=normalizedDocumentMime(file),isPdf=mimeType==='application/pdf';
 if(!isPdf&&!['image/jpeg','image/png','image/webp'].includes(mimeType))throw new Error('Only PDF, JPG, PNG, WEBP, HEIC and HEIF files are supported.');
 const name=String(metadata.name||'').trim();if(!name)throw new Error('Enter a file name.');
 const id=uid(),created=Date.now();
 await Promise.race([saveOriginalDocument(id,file),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Saving to this device timed out. Check available storage and try again.')),15000))]);
 data.documents=Array.isArray(data.documents)?data.documents:[];
 const record={id,name,originalName:file.name,type:isPdf?'pdf':'image',mimeType,size:file.size,extractedText:'[Text extraction is processing. The original file is saved.]',extractedJson:documentTextToJSON(file.name,''),chunks:[],ocrQuality:0,ocrEngine:'pending',created,createdAt:created,tags:String(metadata.tags||'').split(',').map(x=>x.trim()).filter(Boolean),note:String(metadata.note||'').trim(),fileStored:true,jsonStatus:'pending',ocrStatus:'pending',cloudUploadStatus:'pending',data:{storage:'indexeddb',key:id}};
 data.documents.push(record);persist();
 // The file is safe locally now. OCR and cloud sync run independently in the background.
 processUploadedDocuments([file],null,id).catch(error=>{record.ocrStatus='failed';record.uploadError=String(error.message||'Background processing failed').slice(0,240);persist()});
 return record;
}
function renameFile(id,metadata){
 const record=(data.documents||[]).find(item=>item.id===id);if(!record)return false;
 const name=String(metadata.name||'').trim();if(!name)return false;
 record.name=name;record.tags=String(metadata.tags||'').split(',').map(x=>x.trim()).filter(Boolean);record.note=String(metadata.note||'').trim();record.updated=Date.now();persist();return true;
}
async function deleteFile(id){
 const record=(data.documents||[]).find(item=>item.id===id);if(!record)return false;
 if(record.storagePath){
  data.deletedCloudDocuments=Array.isArray(data.deletedCloudDocuments)?data.deletedCloudDocuments:[];
  if(!data.deletedCloudDocuments.some(item=>item.storagePath===record.storagePath))data.deletedCloudDocuments.push({storagePath:record.storagePath,ownerId:String(record.storagePath).split('/')[0],documentId:id,deletedAt:Date.now()});
 }
 await removeOriginalDocument(id);data.documents=data.documents.filter(item=>item.id!==id);persist();
 if(cloudReady&&cloudUser?.id&&navigator.onLine)try{await syncPendingDocumentDeletes()}catch(error){toast('File removed here. Cloud deletion is queued until sync succeeds.')}
 return true;
}
async function openUploadedFile(id,download=false){
 const record=(data.documents||[]).find(item=>item.id===id);if(!record)return;
 const previewWindow=download?null:window.open('about:blank','_blank');
 let stored=await getOriginalDocument(id),blob=stored?.blob||null;
 if(!blob&&record.storagePath&&cloudReady&&cloudUser?.id&&cloudClient){
  try{const {data:cloudBlob,error}=await cloudClient.storage.from('one-user-documents').download(record.storagePath);if(error)throw error;blob=cloudBlob;if(blob)await saveOriginalDocument(id,blob)}
  catch(error){previewWindow?.close();toast(error.message||'Could not download this account cloud file.');return}
 }
 if(!blob){previewWindow?.close();toast('Original file is not available on this device or in this account cloud storage.');return}
 const url=URL.createObjectURL(blob);
 if(download){const link=document.createElement('a');link.href=url;link.download=record.originalName||record.name||'file';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return}
 if(previewWindow)previewWindow.location.href=url;else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click()}
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function openFileMetadataDialog(file){
 if(!file)return;
 if(file.size>12*1024*1024){toast('File size limit is 12 MB. Choose a smaller file.');return}if(!(['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(normalizedDocumentMime(file))||/\.(?:pdf|jpe?g|png|webp|heic|heif)$/i.test(file.name))){toast('Only PDF, JPG, PNG, WEBP, HEIC and HEIF files are supported.');return}
 const isPdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
 const preview=isPdf?'<div class="file-upload-preview"><span style="font-size:30px">📄</span><span>'+esc(file.name)+'</span></div>':'<div class="file-upload-preview"><img alt="Selected file preview" src="'+URL.createObjectURL(file)+'" style="max-width:100%;max-height:130px;object-fit:contain;border-radius:10px"><span>'+esc(file.name)+'</span></div>';
 window.pendingOneFile=file;formType='fileMeta';editing=null;
 modal('Save file',preview+field('Name','name',file.name,'text',{required:true,full:true})+field('Tags / Keywords','tags','','text',{full:true,placeholder:'bijli bill, 2025, ghar'})+field('Note','note','','textarea',{full:true,placeholder:'Add a short note (optional)'})+'<small class="muted">Maximum file size: 12 MB</small>','Save file');
 const input=document.querySelector('#edit-form [name=name]'),button=document.querySelector('#edit-form .modal-save-button');
 if(input&&button){const update=()=>button.disabled=!input.value.trim();input.addEventListener('input',update);update()}
}

function answerQuery(intent,query){
 const q=String(query||'').toLowerCase(),date=askOneDateFromQuery(query);
 const describe=(items,formatter)=>items.map((item,index)=>(index+1)+'. '+formatter(item)).join('\n');
 if(intent==='tasks'){
  let rows=(data.tasks||[]);
  if(/\b(?:pending|incomplete|unfinished|open|baaki|bacha|bachi)\b/.test(q))rows=rows.filter(item=>!item.done);
  else if(/\b(?:completed|complete|done|finished|ho gaya|kar diya)\b/.test(q))rows=rows.filter(item=>item.done);
  if(date)rows=rows.filter(item=>item.due===date);
  rows=askOneRelevant(rows,query,ASK_ONE_INTENT_MAP.tasks);
  return {answer:rows.length?'Tasks:\n'+describe(rows,item=>(item.title||'Untitled task')+' — '+(item.done?'Completed':'Pending')+' · '+(item.due?dateFmt(item.due):'No due date')):"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:['Tasks & Planner']};
 }
 if(intent==='notes'){
  const rows=askOneRelevant(data.notes||[],query,ASK_ONE_INTENT_MAP.notes);
  return {answer:rows.length?'Matching notes:\n'+describe(rows,item=>(item.title||'Untitled note')+(item.subject?' · '+item.subject:'')+' — '+String(item.content||'').slice(0,420)):"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:['Notes & Memory']};
 }
 if(intent==='projects'){
  const rows=askOneRelevant(data.projects||[],query,ASK_ONE_INTENT_MAP.projects);
  return {answer:rows.length?'Projects:\n'+describe(rows,item=>(item.name||item.title||'Untitled project')+(item.description?' — '+String(item.description).slice(0,300):'')+(item.status?' · '+item.status:'')):"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:['Projects']};
 }
 if(intent==='routines'){
  const rows=askOneRelevant(data.studySessions||[],query,ASK_ONE_INTENT_MAP.routines);
  return {answer:rows.length?'Routine / activity records:\n'+describe(rows,item=>(item.title||item.name||item.subject||'Activity')+(item.date?' · '+dateFmt(item.date):'')+(item.duration?' · '+item.duration+' min':'')):"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:['Routines & Activity']};
 }
 if(intent==='files'){
  const rows=searchFiles(query);
  return {answer:rows.length?'Matching files ('+rows.length+'):\n'+rows.map((file,index)=>(index+1)+'. '+file.name+' · '+(file.type||'file').toUpperCase()+' · '+(file.tags||[]).join(', ')).join('\n'):'No file was found with that name.',sources:['Uploaded Items'],fileResults:rows.map(file=>({id:file.id,name:file.name,type:file.type,tags:file.tags||[]}))};
 }
 if(intent==='money'){
  let rows=(data.expenses||[]);
  if(date)rows=rows.filter(item=>item.date===date||item.dueDate===date);
  const searchRows=askOneRelevant(rows,query,ASK_ONE_INTENT_MAP.money);
  if(date&&/\b(?:spent|spending|kharcha|kharch|expense|expenses|kitna|total)\b/.test(q)){
   const expenses=rows.filter(item=>(item.kind||'expense')==='expense').reduce((sum,item)=>sum+Number(item.amount||0),0);
   const income=rows.filter(item=>item.kind==='income').reduce((sum,item)=>sum+Number(item.amount||0),0);
   const details=searchRows.length?'\n\nRecords:\n'+describe(searchRows,item=>(item.description||item.category||item.kind||'Money record')+' — '+money(item.amount)):'';
   return {answer:dateFmt(date)+' money summary:\nExpenses: '+money(expenses)+'\nIncome: '+money(income)+details,sources:['Money & Loans']};
  }
  const list=searchRows.length?searchRows:rows.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,8);
  return {answer:list.length?'Money records:\n'+describe(list,item=>(item.description||item.category||item.kind||'Money record')+' — '+money(item.amount)+' · '+(item.date?dateFmt(item.date):'No date')+(item.person?' · '+item.person:'')):"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:['Money & Loans']};
 }
 return {answer:"I couldn't find a match. Try Tasks, Notes, Projects, Routines, or Money.",sources:[]};
}

function aiAnswer(question){
 const raw=String(question||''),terms=aiQueryTerms(raw);
 if(/^\s*(?:search|find|look for|locate)\b/i.test(raw)||(/\bwhere is\b/i.test(raw)&&/\b(?:my|workspace|one|task|note|memory|project|file|document|expense|record)\b/i.test(raw)))return phase4SearchWorkspace(raw);
 if(/\b(?:what should i do|plan my day|plan today|daily plan|prioriti[sz]e my tasks|suggest.*(?:priority|plan)|aaj kya karu)\b/i.test(raw))return phase4DailyPlan();
 // Deterministic monthly-budget answers use the same canonical values as Money > Budget.
 // Supports common Hinglish questions such as "iss month ka budget kitna hai".
 const asksMonthlyBudget=/\b(?:budget|monthly limit|spending limit|kitna.*(?:budget|limit)|(?:budget|limit).*kitna|base\s+budget|budget\s+amount)\b/i.test(raw)
  && /\b(?:month|monthly|mahina|mahine|iss|is|this|current|last|previous|pichle|pichhla|pichhli|base|overall|total)\b/i.test(raw);
 if(asksMonthlyBudget){
  const nowMonth=today().slice(0,7),previousMonth=(()=>{const [year,monthNumber]=nowMonth.split('-').map(Number);const date=new Date(year,monthNumber-2,1);return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')})();
  const month=/\b(?:last|previous|pichle|pichhla|pichhli)\b/i.test(raw)?previousMonth:nowMonth;
  const budget=(data.moneyBudgets||[]).find(item=>item.month===month);
  const base=baseMonthlyBudgetForMonth(month,budget,data.moneySettings,nowMonth);
  const extra=Array.isArray(budget?.adjustments)?budget.adjustments.reduce((sum,item)=>sum+Math.max(0,Number(item.amount)||0),0):0;
  const limit=base+extra;
  const records=(data.expenses||[]).filter(item=>String(item.date||'').startsWith(month));
  const spent=records.filter(item=>(item.kind||'expense')==='expense').reduce((sum,item)=>sum+Math.max(0,Number(item.amount)||0),0);
  const income=records.filter(item=>item.kind==='income').reduce((sum,item)=>sum+Math.max(0,Number(item.amount)||0),0);
  const fmt=n=>money(n);
  const monthLabel=new Date(month+'-01T12:00:00').toLocaleDateString(undefined,{month:'long',year:'numeric'});
  const budgetLine=limit?('Total budget: '+fmt(limit)+' (base '+fmt(base)+' + extra '+fmt(extra)+')\nSpent: '+fmt(spent)+'\nRemaining: '+fmt(limit-spent)+'\nUsed: '+Math.round(spent/limit*100)+'%'):'No monthly budget is set for '+monthLabel+'.';
  return {answer:monthLabel+' budget summary\n'+budgetLine+'\nIncome recorded: '+fmt(income)+'.',sources:['Money & Budget']};
 }
 if(/\b(?:spending pattern|spending insight|spending trend|category breakdown|compare.*(?:spend|expense)|budget insight|where.*money go|kharcha.*(?:compare|pattern))\b/i.test(raw))return phase4SpendingInsights();
 if(/\b(?:project risk|projects at risk|which project.*(?:risk|delay)|project.*behind|risk check)\b/i.test(raw))return phase4ProjectRisks();
 if(/\b(spend|spent|expense|expenses|money|rupees?|rs\.?|kharch|udhaar|lent|borrowed|owe|repaid|kitna|diye|diya)\b/i.test(raw)){
  const expenses=data.expenses||[],fmt=n=>money(n);
  const person=extractMoneyPerson(raw);
  if(person&&/\b(kitna|how much|rupees?|rs\.?|diye|diya|lent|gave|paid)\b/i.test(raw)){
   const matches=expenses.filter(e=>String(e.person||'').toLowerCase()===person.toLowerCase()&&['lent','lent_repayment'].includes(e.kind));
   const given=matches.filter(e=>e.kind==='lent').reduce((n,e)=>n+Number(e.amount||0),0),returned=matches.filter(e=>e.kind==='lent_repayment').reduce((n,e)=>n+Number(e.amount||0),0),balance=given-returned;
   const answer=matches.length?'You gave '+person+' '+fmt(given)+'.'+(returned?' They returned '+fmt(returned)+', so '+fmt(balance)+' is still due.':'')+' '+matches.filter(e=>e.kind==='lent').map(e=>'Record: '+fmt(e.amount)+' on '+dateFmt(e.date)+(e.dueDate?' · due '+dateFmt(e.dueDate):'')).join('; '):'I could not find a saved lending record for '+person+'. No matching money record exists in Money & Loans yet.';
   return {answer,sources:['Money & Loans']};
  }
  const total=expenses.filter(e=>(e.kind||'expense')==='expense').reduce((sum,e)=>sum+Number(e.amount||0),0);
  const lent=expenses.filter(e=>e.kind==='lent').reduce((sum,e)=>sum+Number(e.amount||0),0)-expenses.filter(e=>e.kind==='lent_repayment').reduce((sum,e)=>sum+Number(e.amount||0),0);
  const borrowed=expenses.filter(e=>e.kind==='borrowed').reduce((sum,e)=>sum+Number(e.amount||0),0)-expenses.filter(e=>e.kind==='borrowed_repayment').reduce((sum,e)=>sum+Number(e.amount||0),0);
  return {answer:'Saved records show expenses of '+fmt(total)+', people owe you '+fmt(lent)+', and you owe others '+fmt(borrowed)+'. These totals use your saved Money & Loans records.',sources:['Money & Loans']};
 }
 const asksTasks=/\b(task|tasks|todo|to-do|pending|overdue|deadline|planner)\b/i.test(raw),asksProjects=/\b(project|projects|milestone)\b/i.test(raw),asksRoutines=/\b(routine|routines|habit|habits)\b/i.test(raw),asksNotes=/\b(note|notes|memory|memories)\b/i.test(raw),asksFiles=/\b(file|files|document|documents|pdf|timetable|image|upload)\b/i.test(raw);
 if(asksTasks||asksProjects||asksRoutines||asksNotes||asksFiles){
  const parts=[];
  if(asksTasks){const rows=(data.tasks||[]).filter(t=>!t.done).slice(0,10);parts.push('TASKS\n'+(rows.length?rows.map((t,i)=>(i+1)+'. '+t.title+(t.due?' · '+dateFmt(t.due):'')).join('\n'):'No pending tasks.'))}
  if(asksProjects){const rows=data.projects||[];parts.push('PROJECTS\n'+(rows.length?rows.map(p=>p.name||p.title).join('\n'):'No saved projects.'))}
  if(asksRoutines){const rows=data.routines||[];parts.push('ROUTINES\n'+(rows.length?rows.map(p=>p.title).join('\n'):'No saved routines.'))}
  if(asksNotes){const rows=[...(data.notes||[]),...(data.memories||[])].slice(0,12);parts.push('NOTES & MEMORY\n'+(rows.length?rows.map(n=>(n.title||'Saved note')+': '+String(n.content||'').slice(0,500)).join('\n'):'No saved notes or memories.'))}
  if(asksFiles){const rows=data.documents||[];parts.push('DOCUMENTS\n'+(rows.length?rows.map(d=>(d.name||'Document')+': '+String(d.extractedText||'').slice(0,900)).join('\n'):'No saved documents.'))}
  return {answer:parts.join('\n\n'),sources:['Local workspace']};
 }
 if(/\b(task|tasks|todo|to-do|pending|overdue|deadline|planner)\b/i.test(raw)){
  const tasks=(data.tasks||[]).filter(t=>!t.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  return {answer:tasks.length?'Your pending tasks:\n'+tasks.slice(0,15).map((t,i)=>(i+1)+'. '+t.title+' — '+(t.due?(t.due<today()?'OVERDUE · ':'Due ')+dateFmt(t.due):'No due date')+' · '+(t.priority||'Medium')).join('\n'):'You have no pending tasks saved right now.',sources:['Tasks & Planner']};
 }
 const retrieval=aiBuildDocumentEvidence(data.documents||[],raw,null,{maxDocs:6,maxChunks:12,maxChars:18000});
 const hits=retrieval.evidence.map(hit=>({text:hit.text,score:hit.score,source:hit.label}));
 (data.notes||[]).forEach(note=>{const text=[note.title,note.subject,note.tags,note.content].filter(Boolean).join(' '),score=aiTextScore(text,terms);if(score>0)hits.push({text,score,source:'Note: '+(note.title||'Untitled note')})});
 (data.memories||[]).forEach(memory=>{const text=[memory.title,memory.category,memory.content].filter(Boolean).join(' '),score=aiTextScore(text,terms);if(score>0)hits.push({text,score,source:'Personal memory: '+(memory.title||'Memory')})});
 hits.sort((a,b)=>b.score-a.score);
 const selected=hits.slice(0,5);
 const answer=selected.map((hit,index)=>(index+1)+'. '+hit.text).join('\n\n');const completeness=knowledgeAnswerCompleteness(answer,raw);return selected.length?{answer:answer+(completeness.complete?'':'\n\nI could not verify the '+completeness.missing.join(' and ')+'. Open the source extract to check the original page.'),sources:[...new Set(selected.map(hit=>hit.source))]}:{answer:'I could not find matching saved content. Try mentioning a course name, keyword, or phrase from your file. When AI is connected, Brain can explain the relevant content in natural language.',sources:[]};
}
function fmtMoney(amount){return money(amount)}
async function chatActionIntent(question){
 const raw=String(question||'').trim(),lower=raw.toLowerCase();
 const syncResult=async()=>{if(!cloudReady||!cloudUser)return ' Saved on this device; sign in to sync across devices.';if(!navigator.onLine)return ' Saved locally; cloud sync is queued until the device is online.';await syncQueue;return cloudMode==='synced'?' Saved and synced to your account.':' Saved locally, but cloud sync is not confirmed yet. Check the cloud status before relying on another device.'};
 const verify=(key,record)=>{try{const disk=JSON.parse(localStorage.getItem(workspaceStorageKey())||'{}');return Array.isArray(disk[key])&&disk[key].some(x=>x.id===record.id)}catch{return false}};
 if(pendingAction){
  const pending=pendingAction;
  if(pending.requestedAt&&Date.now()-pending.requestedAt>2*60*1000){pendingAction=null;return {answer:'That confirmation expired after 5 minutes. No data was changed. Please send the request again.',sources:[pending.source||'Ask One']};}
  if(/^(?:yes|yes confirm|confirm|confirm delete|haan|ha|kar do|delete it|proceed)$/i.test(lower)){
   pendingAction=null;
   if(pending.type==='create-batch'){
    const allowed=new Set(['tasks','notes','expenses']),snapshots={};
    for(const key of allowed)snapshots[key]=Array.isArray(data[key])?data[key].slice():[];
    try{
     if(!Array.isArray(pending.records)||!pending.records.length||pending.records.some(x=>!allowed.has(x.collection)||!x.record?.id))throw new Error('Invalid action batch');
     for(const item of pending.records){
      const list=data[item.collection]=Array.isArray(data[item.collection])?data[item.collection]:[],r=item.record;
      const duplicate=list.some(x=>item.collection==='tasks'?String(x.title||'').toLowerCase()===String(r.title||'').toLowerCase()&&String(x.due||'')===String(r.due||''):item.collection==='notes'?String(x.content||'').trim().toLowerCase()===String(r.content||'').trim().toLowerCase():String(x.description||'').trim().toLowerCase()===String(r.description||'').trim().toLowerCase()&&Number(x.amount)===Number(r.amount)&&String(x.person||'').toLowerCase()===String(r.person||'').toLowerCase()&&String(x.date||'')===String(r.date||'')&&String(x.kind||'expense')===String(r.kind||'expense'));
      if(duplicate)throw new Error('Duplicate detected: '+(r.title||r.description||r.content||'record'));
      list.push(r);
     }
     persist();
     for(const item of pending.records)if(!verify(item.collection,item.record))throw new Error('Save verification failed');
    }catch(error){for(const key of allowed)data[key]=snapshots[key];persist();return {answer:(error.message||'Batch save failed')+'. Nothing was saved.',sources:[pending.source||'Ask One']};}
    page=pending.records.some(x=>x.page==='expenses')?'expenses':pending.records[0].page||page;
    const sync=await syncResult();render();
    return {answer:'All '+pending.records.length+' actions saved and verified.'+sync,sources:[pending.source||'Ask One']};
   }
   if(pending.type==='update-memory'){
    const memory=(data.memories||[]).find(item=>item.id===pending.id);
    if(!memory)return {answer:'Saved memory nahi mili. Koi change nahi kiya.',sources:['Personal Memory']};
    const previous=memory.content;memory.content=pending.content;memory.title=pending.content.split(/[.!?]/)[0].slice(0,72)||'Remembered detail';memory.updated=Date.now();persist();
    const verified=(()=>{try{return JSON.parse(localStorage.getItem(workspaceStorageKey())||'{}').memories?.some(item=>item.id===memory.id&&item.content===pending.content)}catch{return false}})();
    if(!verified){memory.content=previous;persist();return {answer:'Memory update verify nahi hua. Purani preference ko preserve kiya hai.',sources:['Personal Memory']};}
    const sync=await syncResult();page='memory';render();return {answer:'Personal Memory updated: '+memory.content+'.'+sync,sources:['Personal Memory']};
   }
   if(pending.type==='create-record'){
    const allowed={tasks:'Planner',notes:'Notes & Memory',projects:'Projects',expenses:'Money & Loans'};
    if(!allowed[pending.collection]||!pending.record)return {answer:'This action is no longer valid. No data was changed.',sources:[]};
    const list=data[pending.collection]=Array.isArray(data[pending.collection])?data[pending.collection]:[];
    const record=pending.record;
    const duplicate=list.find(item=>{
     if(pending.collection==='tasks')return !item.done&&!record.done&&String(item.title||'').trim().toLowerCase()===String(record.title||'').trim().toLowerCase()&&String(item.due||'')===String(record.due||'');
     if(pending.collection==='notes')return String(item.content||'').trim().toLowerCase()===String(record.content||'').trim().toLowerCase()&&Date.now()-Number(item.created||0)<24*60*60*1000;
     if(pending.collection==='projects')return String(item.name||item.title||'').trim().toLowerCase()===String(record.name||record.title||'').trim().toLowerCase();
     return (item.kind||'expense')===(record.kind||'expense')&&Number(item.amount)===Number(record.amount)&&String(item.description||'').trim().toLowerCase()===String(record.description||'').trim().toLowerCase()&&String(item.date||'')===String(record.date||'')&&String(item.person||'').trim().toLowerCase()===String(record.person||'').trim().toLowerCase();
    });
    if(duplicate)return {answer:'A matching record was added while this confirmation was waiting. I did not create another copy.',sources:[pending.source||allowed[pending.collection]]};
    list.push(record);persist();
    if(!verify(pending.collection,record)){data[pending.collection]=list.filter(item=>item.id!==record.id);persist();return {answer:'Save verification failed. I did not mark this action as successful; please check the relevant section.',sources:[]};}
    if(pending.page)page=pending.page;
    if(pending.moneyTab)window.moneyTab=pending.moneyTab;
    if(pending.expenseMonth)window.expenseMonth=pending.expenseMonth;
    const sync=await syncResult();render();
    return {answer:(pending.successMessage||'Record created and verified.')+sync,sources:[pending.source||allowed[pending.collection]]};
   }
   if(pending.type==='update-record'){
    const collection={task:'tasks',note:'notes',project:'projects'}[pending.recordType],record=(data[collection]||[]).find(item=>item.id===pending.id);
    if(!record)return {answer:'Record ab nahi mila. Kuch update nahi kiya.',sources:[pending.source]};
    if(pending.recordType==='task'&&pending.patch?.done===true)completeTaskRecord(record);else Object.assign(record,pending.patch,{updated:Date.now()});persist();
    const saved=verify(collection,record);
    if(!saved)return {answer:'Update verify nahi hua. Koi success confirmation nahi de raha; record manually check karo.',sources:[pending.source]};
    const sync=await syncResult();page=pending.recordType==='task'?'planner':pending.recordType==='note'?'notes':'projects';render();
    return {answer:pending.patch?.done===true?'Task "'+pending.title+'" marked completed and saved.'+sync:'Updated '+pending.recordType+': "'+pending.title+'". '+Object.keys(pending.patch).join(', ')+' changed.'+sync,sources:[pending.source]};
   }
   if(pending.type==='delete-task'){
    const target=(data.tasks||[]).find(task=>task.id===pending.id);
    if(!target)return {answer:'Task ab nahi mila. Kuch delete nahi kiya.',sources:['Planner']};
    data.tasks=data.tasks.filter(task=>task.id!==pending.id);persist();
    const verified=!(data.tasks||[]).some(task=>task.id===pending.id);
    if(!verified)return {answer:'Delete verify nahi hua. Planner mein record check karo.',sources:['Planner']};
    page='planner';const sync=await syncResult();render();
    return {answer:'Confirmed: task "'+pending.title+'" deleted from Planner.'+sync,sources:['Planner']};
   }
  }
  if(/^(?:no|no cancel|cancel|nahi|mat karo|stop)$/i.test(lower)){
   pendingAction=null;
   return {answer:'The action was cancelled. No data was changed.',sources:['Planner']};
  }
  pendingAction=null;
 }

 const rememberMatch=raw.match(/^\s*(?:please\s+)?(?:remember(?:\s+that|\s+this)?|save to memory|yaad rakhna|ise yaad rakhna)\s*[:,-]?\s*(.+)$/i);
 if(rememberMatch){
  const content=rememberMatch[1].trim();
  if(/\b(password|passcode|otp|one[- ]time password|api key|secret key|private key|upi pin|pin number|cvv|card number)\b/i.test(content))return {answer:'For your safety, One will not save passwords, OTPs, PINs, API keys or payment credentials in Personal Memory.',sources:['Personal Memory']};
  if(content.length<3)return {answer:'Kya yaad rakhna hai? Ek short fact ya preference likho.',sources:['Personal Memory']};
  data.memories=Array.isArray(data.memories)?data.memories:[];
  const duplicate=data.memories.find(m=>String(m.content||'').trim().toLowerCase()===content.toLowerCase());
  if(duplicate)return {answer:'Yeh baat pehle se Personal Memory mein saved hai: '+(duplicate.title||content)+'. Duplicate nahi banaya.',sources:['Personal Memory']};
  const title=content.split(/[.!?]/)[0].slice(0,72)||'Remembered detail';
  const memory={id:uid(),title,category:'Remembered',content,date:today(),created:Date.now(),updated:Date.now()};
  data.memories.push(memory);persist();
  const diskVerified=(()=>{try{return JSON.parse(localStorage.getItem(workspaceStorageKey())||'{}').memories?.some(m=>m.id===memory.id)}catch{return false}})();
  if(!diskVerified){data.memories=data.memories.filter(m=>m.id!==memory.id);return {answer:'Memory save verify nahi hua. Kuch saved claim nahi kar raha.',sources:[]}}
  const sync=await syncResult();page='memory';render();
  return {answer:'Saved to Personal Memory: '+content+'. You can review or delete it anytime in Personal Memory.'+sync,sources:['Personal Memory']};
 }
 const memoryListIntent=/\b(?:what do you remember about me|show all my memories|show my saved memories|list my memories|meri memory batao|mere baare mein kya yaad hai)\b/i.test(lower);
 if(memoryListIntent){
  const memories=Array.isArray(data.memories)?data.memories:[];
  return {answer:memories.length?'Personal Memory ('+memories.length+'):\n'+memories.map((item,index)=>(index+1)+'. '+(item.content||item.title||'Saved memory')).join('\n'):'Abhi Personal Memory mein kuch saved nahi hai. Example: Remember that I prefer short answers.','sources':['Personal Memory']};
 }
 const memoryUpdateIntent=/\b(?:update|change|edit)\b.*\b(?:saved preference|personal memory|memory)\b/i.test(lower);
 if(memoryUpdateIntent){
  const replacement=raw.match(/\b(?:to|as)\s+(.+)$/i);
  const memories=Array.isArray(data.memories)?data.memories:[];
  if(!replacement)return {answer:'Kaunsi saved preference update karni hai, aur nayi value kya honi chahiye? Example: Update my saved preference to detailed answers.','sources':['Personal Memory']};
  if(!memories.length)return {answer:'Abhi koi saved preference nahi hai. Pehle “Remember that …” se save karo.','sources':['Personal Memory']};
  const memory=memories.slice().sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0))[0],content=replacement[1].trim();
  if(content.length<3)return {answer:'Nayi preference thodi detail mein likho.','sources':['Personal Memory']};
  pendingAction={type:'update-memory',id:memory.id,content,source:'Personal Memory',requestedAt:Date.now()};
  return {answer:'Latest saved preference “'+(memory.content||memory.title)+'” ko “'+content+'” se replace kar doon? YES / NO.','sources':['Personal Memory']};
 }
 const parseDate=()=>{
  const addDays=n=>{const [y,m,d]=today().split('-').map(Number),date=new Date(y,m-1,d+n,12,0,0);return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')};
  if(/\b(?:tomorrow|kal|next day|कल)\b/i.test(lower))return addDays(1);
  if(/\b(?:today|aaj|abhi|आज)\b/i.test(lower))return today();
  const relative=lower.match(/\b(?:in|after)\s+(\d{1,2})\s+days?\b|\b(\d{1,2})\s+din\s+(?:baad|mein)\b/i);
  if(relative)return addDays(Number(relative[1]||relative[2]));
  if(/\bnext week\b|\bagle hafte\b/i.test(lower))return addDays(7);
  const numeric=raw.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
  if(numeric){const day=Number(numeric[1]),month=Number(numeric[2])-1,year=Number(numeric[3]?(numeric[3].length===2?'20'+numeric[3]:numeric[3]):new Date().getFullYear()),d=new Date(year,month,day);if(d.getFullYear()===year&&d.getMonth()===month&&d.getDate()===day)return year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0')}

  const m=raw.match(/\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+(\d{4}))?\b/i);
  if(!m)return '';
  const months={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11},month=months[m[2].slice(0,3).toLowerCase()],year=Number(m[3]||new Date().getFullYear()),day=Number(m[1]),d=new Date(year,month,day);
  return d.getFullYear()===year&&d.getMonth()===month&&d.getDate()===day?year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0'):'';
 };
 const fieldDateForMoney=()=>{if(/\b(?:yesterday|kal\s+tha|beete\s+kal)\b/i.test(lower)){const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}return parseDate()||today()};
 const dateKeyword=/\b(?:today|today'?s|this\s+day|current\s+day|aaj|aaj\s+ka|aaj\s+ki|aaj\s+ke|tomorrow|kal|kal\s+ka|kal\s+ki|kal\s+ke|yesterday|kal\s+tha|beete\s+kal|parso|parson|day\s+after\s+tomorrow|next\s+day|आज|आज\s+का|आज\s+की|आज\s+के|कल|कल\s+का|कल\s+की|कल\s+के|परसों)\b|\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b|\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i.test(lower);
 const dateQueryIntent=dateKeyword&&(/\b(?:task|tasks|todo|to-do|kaam|assignment|planner|money|expense|expenses|spending|kharcha|kharch|income|payment|udhaar|lent|borrowed|repayment|transaction|transactions|schedule|plan|kya|what|show|dikhao|batao|bata|hai|hain|list|details|activity|records?)\b/i.test(lower)||/^\s*(?:today|aaj|kal|tomorrow|yesterday|parso|parson|आज|कल|परसों)\s*[?.!]*$/i.test(lower));
 if(!pendingAction&&dateQueryIntent){
  let selectedDate=parseDate();
  // Explicit present-day wording always wins over ambiguous Hinglish 'kal' elsewhere in a sentence.
  if(/\b(?:today|today'?s|aaj|aaj\s+ka|aaj\s+ki|aaj\s+ke|आज|आज\s+का|आज\s+की|आज\s+के)\b/i.test(lower))selectedDate=today();
  else if(/\b(?:yesterday|kal\s+tha|beete\s+kal|day\s+before\s+yesterday)\b/i.test(lower)){const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()-(/\bday\s+before\s+yesterday\b/i.test(lower)?2:1));selectedDate=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  else if(/\b(?:parso|parson|day\s+after\s+tomorrow|परसों)\b/i.test(lower)){const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+2);selectedDate=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  selectedDate=selectedDate||today();
  const dayTasks=(data.tasks||[]).filter(t=>t.due===selectedDate);
  const dayMoney=(data.expenses||[]).filter(e=>e.date===selectedDate||e.dueDate===selectedDate);
  const dayLabel=dateFmt(selectedDate);
  const taskLines=dayTasks.length?dayTasks.map(t=>(t.done?'✓ ':'• ')+String(t.title||'Untitled task')+' — '+(t.done?'Completed':'Pending')+(t.category?' · '+t.category:'')).join('\n'):'No tasks scheduled.';
  const moneyLines=dayMoney.length?dayMoney.map(e=>{const kind=e.kind||'expense',label=({expense:'Expense',income:'Income',lent:'Money lent',borrowed:'Money borrowed',lent_repayment:'Repayment received',borrowed_repayment:'Repayment paid'})[kind]||'Money';return '• '+String(e.description||label)+' — '+fmtMoney(e.amount)+' · '+label+(e.dueDate===selectedDate&&e.date!==selectedDate?' · Due today':'')}).join('\n'):'No money activity.';
  const wantsTask=/\b(?:task|tasks|todo|to-do|kaam|assignment|planner)\b/i.test(lower),wantsMoney=/\b(?:money|expense|expenses|spending|kharcha|kharch|income|payment|udhaar|lent|borrowed|repayment|transaction|transactions)\b/i.test(lower);
  const parts=[];
  if(!wantsMoney||wantsTask)parts.push('TASKS ('+dayTasks.length+')\n'+taskLines);
  if(!wantsTask||wantsMoney)parts.push('MONEY ('+dayMoney.length+')\n'+moneyLines);
  return {answer:dayLabel+'\n\n'+parts.join('\n\n'),sources:['Daily Planner','Money & Loans']};
 }
 // Deterministic command routing: reminder/briefing requests must be handled
 // locally before document Q&A, while explicit "add task" remains a Planner task.
 const explicitTaskAddIntent=/^\s*(?:(?:please|kindly)\s+)?(?:add|create|make)\s+(?:(?:a|an|new)\s+)?(?:task|todo)\b|^\s*(?:(?:can|could|would)\s+you\s+)(?:please\s+)?(?:add|create|make)\s+(?:(?:a|an|new)\s+)?(?:task|todo)\b|^\s*(?:task|todo)\s+(?:add|bana|create|make)\s+(?:kar(?:o|na|\s+do)?|do)\b|^\s*(?:task bana do|task create karo|task add kar do|todo bana do)\b|^\s*(?:task|todo)\s+mein\s+add\s+kar(?:o|na|\s+do)?\b|^\s*(?:add|create|make)\s+(?:kar(?:o|na|\s+do)?|do)\s+(?:a\s+)?(?:task|todo)\s+(?:ki|ka|ke)\s+(?:assignment|homework|exam|project)\b/i.test(lower);
 const reminderCommandIntent=/\b(?:remind\s+me|reminder|yaad\s+(?:dila(?:na|\s+dena|\s+do)?|rakhna)|mat\s+bhoolna|don't\s+let\s+me\s+forget|briefing|brief\s+me|bata\s+dena|batana|yaad\s+karwana)\b/i.test(lower);
 if(!pendingAction&&explicitTaskAddIntent&&!reminderCommandIntent){
  const due=parseDate();
  const timeMatch=raw.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)\b/i),clockMatch=raw.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let reminderTime=/\b(?:shaam|sham|evening|raat|night)\b/i.test(lower)?'19:00':'09:00';
  if(clockMatch)reminderTime=String(Number(clockMatch[1])).padStart(2,'0')+':'+clockMatch[2];
  else if(timeMatch){let h=Number(timeMatch[1]),m=Number(timeMatch[2]||0),mer=timeMatch[3].toLowerCase();if(h<1||h>12||m>59)return {answer:'Time valid nahi hai. Example: 9 am ya 7:30 pm.',sources:['Planner']};if(mer==='pm'&&h<12)h+=12;if(mer==='am'&&h===12)h=0;reminderTime=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
  const taskTypeMatch=raw.match(/\b(assignment|homework|exam|project)\b/i);
  const taskType=taskTypeMatch?taskTypeMatch[1].toLowerCase().replace(/^./,c=>c.toUpperCase()):'';
  const cleanTitle=raw.replace(/^\s*(?:please\s+)?/i,'').replace(/\b(?:add|create|make|new|a|an|task|todo|mein|me|add|kar|karo|karna|do|hai|ka|ki|ke|assignment|homework|exam|project|due|on|by|today|tomorrow|kal|aaj|subah|morning|shaam|sham|evening|raat|night|at|baje|am|pm)\b/ig,' ').replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?\b/ig,' ').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  const title=[cleanTitle,taskType].filter(Boolean).join(' ');
  if(!title)return {answer:'What is the task title? Example: Add task assignment due tomorrow.',sources:['Planner']};
  const duplicate=(data.tasks||[]).find(x=>!x.done&&String(x.title||'').toLowerCase()===title.toLowerCase()&&String(x.due||'')===(due||''));
  if(duplicate)return {answer:'This task is already in Planner. No duplicate was created.',sources:['Planner']};
  const task={id:uid(),title,category:/assignment|homework/i.test(lower)?'Assignment':/exam/i.test(lower)?'Exam':/project/i.test(lower)?'Project':'Personal',due,reminderTime,priority:'Medium',done:false,created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Planner',page:'planner',successMessage:'Task saved in Planner: '+title+'.',requestedAt:Date.now()};
  return {answer:'Confirm Task Add: '+title+(due?' · '+dateFmt(due):'')+'. Reply YES to save or NO to cancel. Nothing has been saved yet.',sources:['Planner']};
 }
 if(!pendingAction&&reminderCommandIntent){
  const daily=/\b(?:daily|every\s+day|roz|har\s+roz|har\s+din)\b/i.test(lower);
  const weekly=/\b(?:weekly|every\s+week|every\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|har\s+hafte)\b/i.test(lower);
  const monthly=/\b(?:monthly|every\s+month|each\s+month|har\s+mahine)\b/i.test(lower);
  const repeatRule=daily?'daily':weekly?'weekly':monthly?'monthly':'none';
  const due=daily?today():parseDate();
  if(!due)return {answer:'Reminder/briefing ki date batao. Example: Kal subah assignment likhna yaad dilana, ya roz subah 9 baje project update batana.',sources:['Task Briefing','Planner']};
  const timeMatch=raw.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)\b/i),clockMatch=raw.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let reminderTime=/\b(?:shaam|sham|evening|raat|night)\b/i.test(lower)?'19:00':'09:00';
  if(clockMatch)reminderTime=String(Number(clockMatch[1])).padStart(2,'0')+':'+clockMatch[2];
  else if(timeMatch){let h=Number(timeMatch[1]),m=Number(timeMatch[2]||0),mer=timeMatch[3].toLowerCase();if(h<1||h>12||m>59)return {answer:'Time valid nahi hai. Example: 9 am ya 7:30 pm.',sources:['Task Briefing']};if(mer==='pm'&&h<12)h+=12;if(mer==='am'&&h===12)h=0;reminderTime=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
  const title=raw.replace(/^\s*(?:please\s+)?/i,'').replace(/\b(?:mujhe|mere|ko|roz|daily|every\s+day|har\s+roz|har\s+din|subah|morning|shaam|sham|evening|raat|night|briefing|brief\s+me|remind\s+me|reminder|yaad|dila(?:na|\s+dena|\s+do)?|bata\s+dena|batana|mat\s+bhoolna|don't\s+let\s+me\s+forget|please|to|on|at|by|around|baje|am|pm|today|tomorrow|kal|aaj|next\s+week|agle\s+hafte)\b/ig,' ').replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?\b/ig,' ').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  if(!title)return {answer:'Kis cheez ka reminder chahiye? Example: Kal subah assignment likhna yaad dilana.',sources:['Task Briefing']};
  const duplicate=reminderDuplicate({title,due,reminderTime,repeatRule,category:'Briefing'});
  if(duplicate)return {answer:'Ye briefing pehle se scheduled hai. Duplicate nahi banaya.',sources:['Task Briefing']};
  const task={id:uid(),title,category:'Briefing',taskType:'reminder',isReminder:true,due,reminderTime,repeatRule,priority:'Medium',done:false,created:Date.now(),updated:Date.now(),notes:'Created through Ask One reminder/briefing command.'};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Task Briefing',page:'overview',successMessage:(daily?'Daily briefing':'Reminder')+' saved: '+title+' · '+(daily?'every day':dateFmt(due))+' at '+reminderTime+'.',requestedAt:Date.now()};
  return {answer:'Confirm '+(daily?'daily briefing':'reminder')+': '+title+' · '+(daily?'Every day':dateFmt(due))+' at '+reminderTime+'. Reply YES to save or NO to cancel. Ye Home ke Task Briefing mein dikhega.',sources:['Task Briefing','Planner']};
 }

 const moneyAmountMatch=raw.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i);
 const explicitExpenseCommand=/\b(?:expense|expenses|spending|spend|spent|kharcha|kharch|khaye|khaya|ate|bought|purchase)\b/i.test(lower);
 const explicitIncomeCommand=/\b(?:income|salary|earned|earning|received|credited|kamai)\b/i.test(lower);
 const explicitLendingCommand=/\b(?:udhaar|lent|lend|gave|given|borrowed|borrow|repaid|repayment|settle|settled|paid back|returned|return|liya|liye|wapas)\b/i.test(lower);
 const udhaarCommand=explicitLendingCommand||(!explicitExpenseCommand&&/\b(?:diye|diya)\b/i.test(lower)&&/\b(?:ko|to)\s+[a-z][a-z'-]*\b/i.test(lower));
 const moneyAddIntent=!!moneyAmountMatch&&(/\b(?:add|save|record|note|write|likh|jod|karo|kar\s+do|diye|diya|gave|lend|lent|udhaar|borrowed|borrow|paid|returned|return|repaid|repayment|spend|spent|expense|income|earned|received|rupees?|rs\.?|ruppee|rupee)\b/i.test(lower)||explicitExpenseCommand||explicitIncomeCommand||udhaarCommand);
 if((explicitExpenseCommand||explicitIncomeCommand)&&!moneyAmountMatch&&!udhaarCommand&&/\b(?:khaye|khaya|ate|bought|spent|spending|expense|income|salary|earned|received)\b/i.test(lower))return {answer:'Money record banana hai. Amount kitna tha? Example: “₹50 biryani par spend ki”. Abhi kuch save nahi hua.',sources:['Money & Loans']};
 if(moneyAddIntent){
  const amount=Number(moneyAmountMatch[1].replace(/,/g,'')),person=extractMoneyPerson(raw);
  const dateMatches=[...raw.matchAll(/\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember))(?:\s+(\d{4}))?\b/ig)];
  const monthMap={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
  const parsedDate=m=>{if(!m)return '';const month=monthMap[m[2].slice(0,3).toLowerCase()],year=Number(m[3]||new Date().getFullYear()),day=Number(m[1]),d=new Date(year,month,day);return d.getFullYear()===year&&d.getMonth()===month&&d.getDate()===day?year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0'):''};
  const transactionDate=parsedDate(dateMatches[0])||today(),dueDate=parsedDate(dateMatches[1])||'',isLoan=udhaarCommand;
  const kind=isLoan?(/\b(?:borrowed|borrow|liya|liye)\b/i.test(lower)?'borrowed':/\b(?:returned|return|repaid|repayment|paid back|wapas)\b/i.test(lower)?'lent_repayment':/\bpaid\b/i.test(lower)?'borrowed_repayment':'lent'):explicitIncomeCommand?'income':'expense';
  if(isLoan&&!person)return {answer:'Please add the person name to this loan record. Example: “Raj ko ₹500 udhaar diye”. Koi record save nahi hua.',sources:['Money & Loans']};
  if(!Number.isFinite(amount)||amount<=0)return {answer:'Amount valid nahi hai. Example: expense add 50 rupee. Koi record save nahi hua.',sources:['Money & Loans']};
  let category=kind==='income'?'Income':'Other';
  if(kind==='expense'&&/food|biryani|lunch|dinner|breakfast|khana|khaye|khaya|ate|grocery|groceries/i.test(lower))category='Food';
  else if(kind==='expense'&&/travel|bus|cab|auto|taxi|uber|ola/i.test(lower))category='Travel';
  const description=isLoan?(kind==='borrowed'?'Borrowed from '+person:kind==='lent_repayment'?'Returned by '+person:kind==='borrowed_repayment'?'Repaid to '+person:'Lent to '+person)
   :raw.replace(/^\s*(?:\/expense\s+)?(?:please\s+)?(?:add|save|record|log|track)\s+/i,'').replace(/^\/expense\s*/i,'').replace(/\b(?:₹|rs\.?\s*)?\d[\d,]*(?:\.\d+)?\s*(?:rupees?|rs\.?|ruppees?|ruppee|rupee|रुपये|रुपए)?\b/ig,'').replace(/\b(?:in\s+)?expense\b/ig,'').replace(/\b(?:on|for|to|in|my|the|spending|spend|spent|expense|expenses|income|salary|earned|received|credited|rupees?|rs\.?|ruppees?|ruppee|rupee|add|save|record|log|track|today|aaj|tomorrow|kal)\b/ig,' ').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim()||(kind==='income'?'Income':category);
  const duplicate=(data.expenses||[]).find(e=>e.kind===kind&&Number(e.amount)===amount&&e.date===transactionDate&&String(e.person||'').toLowerCase()===String(person||'').toLowerCase()&&String(e.description||'').toLowerCase()===description.toLowerCase());
  if(duplicate)return {answer:'Yeh record pehle se saved hai: '+fmtMoney(amount)+' · '+description+'. Duplicate nahi banaya.',sources:['Money & Loans']};
  const record={id:uid(),description,person:person||'',amount:String(amount),category,date:transactionDate,dueDate,kind,updated:Date.now(),created:Date.now()};
  pendingAction={type:'create-record',collection:'expenses',record,source:'Money & Loans',page:'expenses',moneyTab:isLoan?'udhaar':'spending',expenseMonth:transactionDate.slice(0,7),successMessage:(isLoan?'Loan saved: ':'Expense saved: ')+fmtMoney(amount)+' · '+description+(dueDate?' · due '+dateFmt(dueDate):'')+'. Record verify kar liya hai.',requestedAt:Date.now()};
  return {answer:isLoan?'Please confirm this money record: '+fmtMoney(amount)+' · '+description+(dueDate?' · due '+dateFmt(dueDate):'')+'. Reply YES to save or NO to cancel. Abhi koi record add nahi hua.':'Please confirm expense/income: '+fmtMoney(amount)+' · '+description+'. Reply YES to save or NO to cancel. Abhi koi record add nahi hua.',sources:['Money & Loans']};
 }
 const noteReminderIntent=/\b(?:is|iss|us|uss|ye|this|that)\s+(?:note|notes)\s+(?:ka|ki|ke)?\s*(?:reminder|yaad)\b|\b(?:is|iss|us|uss|iska|uska|in notes? ka|note ka|note ki)\s+(?:reminder|yaad|laga do|set karo|set kar do)\b|\b(?:remind me|yaad dilana|yaad dila do)\s+(?:about|for|from)\s+(?:my\s+)?notes?\b/i.test(lower);
 if(noteReminderIntent){
  const notes=Array.isArray(data.notes)?data.notes:[];
  if(!notes.length)return {answer:'Notes mein abhi koi saved note nahi mila. Pehle note save karo, phir uska reminder set kar denge.',sources:['Notes & Memory']};
  const query=lower.replace(/\b(?:please|remind me|set (?:a )?reminder|reminder|yaad dilana|yaad dila do|is|iss|us|uss|ye|this|that|iska|uska|note|notes|ka|ki|ke|ko|for|about|from|my|kal|tomorrow|today|aaj|next week|agle hafte|shaam|sham|evening|raat|night|subah|morning|at|baje|\d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?)/gi,' ').replace(/\s+/g,' ').trim();
  const words=query.split(/[^a-z0-9]+/i).filter(w=>w.length>2);
  const ranked=notes.map(note=>{const hay=[note.title,note.subject,note.tags,note.content].join(' ').toLowerCase();return {note,score:words.reduce((n,w)=>n+(hay.includes(w)?1:0),0)}}).sort((a,b)=>b.score-a.score||Number(b.note.updated||b.note.created||0)-Number(a.note.updated||a.note.created||0));
  let selected=ranked[0];
  if(words.length&&selected.score===0)selected=null;
  if(!selected&&words.length)return {answer:'Kaunsa saved note? Note ka title ya 2–3 keywords bhejo, main usi ka reminder bana dunga.',sources:['Notes & Memory']};
  if(selected&&ranked.length>1&&selected.score===ranked[1].score&&selected.score>0)return {answer:'Mujhe ek se zyada matching notes mile. Exact note title bata do: '+ranked.filter(x=>x.score===selected.score).slice(0,4).map(x=>'“'+(x.note.title||'Untitled note')+'”').join(', ')+'.',sources:['Notes & Memory']};
  if(!selected)selected=notes.slice().sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0))[0];
  const due=parseDate();
  if(!due)return {answer:'Saved note “'+(selected.title||'Untitled note')+'” mil gaya. Kis date ko reminder chahiye? Example: Kal 7 baje.',sources:['Notes & Memory','Planner']};
  const timeMatch=raw.match(/\b(?:at\s+(\d{1,2})(?::(\d{2}))?(?:\s*(am|pm|baje))?|(?:(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)))\b/i);
  const clockMatch=raw.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let reminderTime='';
  if(clockMatch)reminderTime=String(Number(clockMatch[1])).padStart(2,'0')+':'+clockMatch[2];
  else if(timeMatch){let hour=Number(timeMatch[1]||timeMatch[4]),minute=Number(timeMatch[2]||timeMatch[5]||0),meridiem=(timeMatch[3]||timeMatch[6]||'').toLowerCase();if(hour>23||hour<1||minute>59||(meridiem&&hour>12))return {answer:'Reminder time valid nahi hai. Example: 7:30 pm ya 19:30.',sources:['Planner']};if(meridiem==='pm'&&hour<12)hour+=12;if(meridiem==='am'&&hour===12)hour=0;if(!meridiem&&/\b(?:shaam|sham|evening|raat|night)\b/i.test(lower)&&hour<12)hour+=12;reminderTime=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}
  if(!reminderTime)return {answer:'Saved note “'+(selected.title||'Untitled note')+'” ke liye time bhi batao. Example: Kal shaam 7 baje.',sources:['Notes & Memory','Planner']};
  const title='Review note: '+(selected.title||String(selected.content||'Saved note').slice(0,70));
  const duplicate=(data.tasks||[]).find(t=>!t.done&&String(t.title||'').toLowerCase()===title.toLowerCase()&&t.due===due&&t.reminderTime===reminderTime);
  if(duplicate)return {answer:'Is note ka reminder pehle se set hai: “'+(selected.title||'Untitled note')+'” · '+dateFmt(due)+' at '+reminderTime+'. Duplicate nahi banaya.',sources:['Planner','Notes & Memory']};
  const task={id:uid(),title,category:'Reminder',notes:'Related saved note ID: '+selected.id+'\\n'+String(selected.content||'').slice(0,1200),relatedNoteId:selected.id,due,reminderTime,priority:'Medium',done:false,created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Notes & Memory',page:'planner',successMessage:'Saved note “'+(selected.title||'Untitled note')+'” ka reminder set ho gaya: '+dateFmt(due)+' at '+reminderTime+'.',requestedAt:Date.now()};
  return {answer:'Confirm reminder for your existing note “'+(selected.title||'Untitled note')+'” · '+dateFmt(due)+' at '+reminderTime+'. Reply YES to save or NO to cancel. Main naya note nahi bana raha.',sources:['Notes & Memory','Planner']};
 }
 const briefingIntent=/\b(?:brief me|briefing|roz|daily|every day|har roz|har din|weekly|every week|har hafte|monthly|every month|har mahine|is date ko|iss date ko|us date ko|batana|bata dena)\b/i.test(lower)&&/\b(?:bata|batana|bata dena|remind|yaad|brief|briefing|update)\b/i.test(lower);
 if(briefingIntent){
  const daily=/\b(?:roz|daily|every day|har roz|har din|रोज़|रोज)\b/i.test(lower);
  const weekly=/\b(?:weekly|every week|har hafte|har somvar|har mangalvar|har budhvar|har guruwar|har shukravar|har shanivar|har ravivar|every monday|every tuesday|every wednesday|every thursday|every friday|every saturday|every sunday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruwar|shukravar|shanivar|ravivar)\b/i.test(lower);
  const monthly=/\b(?:monthly|every month|each month|har mahine|mahine me ek baar|mahine mein ek baar)\b/i.test(lower);
  const repeatRule=daily?'daily':weekly?'weekly':monthly?'monthly':'none';
  let due=repeatRule!=='none'?today():parseDate();
  const weekdayMap={sunday:0,ravivar:0,monday:1,somvar:1,tuesday:2,mangalvar:2,wednesday:3,budhvar:3,thursday:4,guruwar:4,friday:5,shukravar:5,saturday:6,shanivar:6};
  const requestedWeekday=Object.keys(weekdayMap).find(day=>new RegExp('\\b'+day+'\\b','i').test(lower));
  if(weekly&&requestedWeekday){const base=new Date(due+'T12:00:00Z');const offset=(weekdayMap[requestedWeekday]-base.getUTCDay()+7)%7;base.setUTCDate(base.getUTCDate()+offset);due=base.toISOString().slice(0,10);}
  if(!daily&&!due){const dayOnly=lower.match(/\b(\d{1,2})\s*(?:tarikh|tareekh|तारीख)\b/i);if(dayOnly){const n=Number(dayOnly[1]);if(n>=1&&n<=31){const [yy,mm]=today().split('-').map(Number);let d=new Date(yy,mm-1,n);if(d.getDate()===n&&d.toISOString().slice(0,10)<today())d=new Date(yy,mm,n);if(d.getDate()===n)due=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}}}
  if(!due)return {answer:'Kis date ko briefing chahiye? Example: 20 November ko mujhe project update batana, ya roz subah 9 baje batana.',sources:['Planner','Ask One']};
  const timeMatch=raw.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)\b/i),clockMatch=raw.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let reminderTime='09:00';
  if(clockMatch)reminderTime=String(Number(clockMatch[1])).padStart(2,'0')+':'+clockMatch[2];
  else if(timeMatch){let hour=Number(timeMatch[1]),minute=Number(timeMatch[2]||0),meridiem=(timeMatch[3]||'').toLowerCase();if(hour<1||hour>12||minute>59)return {answer:'Time valid nahi hai. Example: 9 am ya 7:30 pm.',sources:['Planner']};if(meridiem==='pm'&&hour<12)hour+=12;if(meridiem==='am'&&hour===12)hour=0;reminderTime=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}
  const title=raw.replace(/^\s*(?:please\s+)?/i,'').replace(/\b(?:mujhe|mere|ko|roz|daily|every day|har roz|har din|weekly|every week|har hafte|monthly|every month|each month|har mahine|mahine me ek baar|mahine mein ek baar|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruwar|shukravar|shanivar|ravivar|subah|morning|shaam|sham|evening|raat|night|is date ko|iss date ko|us date ko|date ko|on|at|bata dena|batana|batao|remind me|yaad dilana|yaad dila dena|brief me|briefing|brief|update|please|around|baje|am|pm)\b/ig,' ').replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?\b/ig,' ').replace(/\b(?:today|tomorrow|kal|aaj|next week|agle hafte|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\b/ig,' ').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  if(!title)return {answer:'Kis cheez ke baare mein batana hai? Example: Roz subah 9 baje project updates batana.',sources:['Ask One','Planner']};
  const duplicate=(data.tasks||[]).find(t=>!t.done&&t.category==='Briefing'&&String(t.title||'').toLowerCase()===title.toLowerCase()&&t.due===due&&(t.repeatRule||'none')===repeatRule);
  if(duplicate)return {answer:'Ye briefing pehle se scheduled hai: '+title+'. Duplicate nahi banaya.',sources:['Planner']};
  const task={id:uid(),title,category:'Briefing',due,reminderTime,repeatRule,priority:'Medium',done:false,notes:'Created through Ask One voice/text briefing instruction.',created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Task briefing',page:'overview',successMessage:(repeatRule!=='none'?(repeatRule[0].toUpperCase()+repeatRule.slice(1)+' briefing'):'Scheduled briefing')+' saved: '+title+' · '+(repeatRule!=='none'?'repeats '+repeatRule:dateFmt(due))+' at '+reminderTime+'. Turn on alerts for alerts.',requestedAt:Date.now()};
  return {answer:'Confirm '+(repeatRule!=='none'?repeatRule:'one-time')+' briefing: '+title+' · '+(repeatRule!=='none'?'Repeats '+repeatRule:dateFmt(due))+' at '+reminderTime+'. Reply YES to save or NO to cancel.',sources:['Reminders','Planner']};
 }
 const explicitTaskAdd=/\b(?:add|create|make)\s+(?:(?:a|an|new)\s+)?(?:task|todo)\b|\b(?:task|todo)\s+(?:add|bana|create|make)\b|\b(?:task|todo)\s+(?:mein|me)\s+(?:add|jod)\s+(?:kar|karo|kar do)\b|\b(?:add|create|make)\s+(?:kar|karo|kar\s+do)\s+(?:a\s+)?(?:task|todo)\b|\b(?:add|create|make)\s+(?:kar|karo|kar\s+do)\s+(?:task|todo)\s+(?:ki|ka|ke)\b|\b(?:task bana do|task create karo|task add kar do|todo bana do)\b|\b(?:assignment|homework|exam|project)\b.*\b(?:add kar do|bana do|create|add)\b/i.test(lower);
 const naturalReminder=/\b(?:yaad\s+(?:dila|dilana|dila dena|dila do|dila dijiyega|dilaa dena)|remind\s+me|reminder\s+(?:laga|set)|mat\s+bhoolna|bhoolna\s+mat|yaad\s+rakhna|remind\s+karna)\b/i.test(lower);
 const recurrenceReminder=/\b(?:daily|every day|roz|roj|har roz|har din|weekly|every week|har hafte|monthly|every month|each month|har mahine|mahine me ek baar|mahine mein ek baar)\b/i.test(lower)&&/\b(?:reminder|briefing)\b/i.test(lower);
 const reminderIntent=!explicitTaskAdd&&naturalReminder||recurrenceReminder||/\b(?:remind me(?: to| about)?|set (?:a )?reminder|reminder (?:for|laga do|set karo|set kar do)|reminder laga do)\b/i.test(lower);
 if(reminderIntent){
  const daily=/\b(?:daily|every day|roz|roj|har roz|har din)\b/i.test(lower);
  const weekly=/\b(?:weekly|every week|har hafte|every monday|every tuesday|every wednesday|every thursday|every friday|every saturday|every sunday|har somvar|har mangalvar|har budhvar|har guruwar|har shukravar|har shanivar|har ravivar|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruwar|shukravar|shanivar|ravivar)\b/i.test(lower);
  const monthly=/\b(?:monthly|every month|each month|har mahine|mahine me ek baar|mahine mein ek baar)\b/i.test(lower);
  const repeatRule=daily?'daily':weekly?'weekly':monthly?'monthly':'none';
  let due=repeatRule!=='none'?today():parseDate();
  const weekdayMap={sunday:0,ravivar:0,monday:1,somvar:1,tuesday:2,mangalvar:2,wednesday:3,budhvar:3,thursday:4,guruwar:4,friday:5,shukravar:5,saturday:6,shanivar:6};
  const requestedWeekday=Object.keys(weekdayMap).find(day=>new RegExp('\\b'+day+'\\b','i').test(lower));
  if(weekly&&requestedWeekday){const base=new Date(due+'T12:00:00Z');const offset=(weekdayMap[requestedWeekday]-base.getUTCDay()+7)%7;base.setUTCDate(base.getUTCDate()+offset);due=base.toISOString().slice(0,10);}
  if(!due)return {answer:'Reminder ki date batao. Example: Remind me to pay electricity bill tomorrow at 7 pm, ya daily/weekly/monthly at 9 am.',sources:['Planner']};
  const timeMatch=raw.match(/\b(?:at\s+(\d{1,2})(?::(\d{2}))?(?:\s*(am|pm|baje))?|(?:(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)))\b/i);
  const clockMatch=raw.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let reminderTime=/\b(?:shaam|sham|evening|raat|night)\b/i.test(lower)?'19:00':'09:00';
  if(clockMatch){reminderTime=String(Number(clockMatch[1])).padStart(2,'0')+':'+clockMatch[2]}
  else if(timeMatch){let hour=Number(timeMatch[1]||timeMatch[4]),minute=Number(timeMatch[2]||timeMatch[5]||0),meridiem=(timeMatch[3]||timeMatch[6]||'').toLowerCase();if(hour>23||hour<1||minute>59||(meridiem&&hour>12))return {answer:'Reminder time valid nahi hai. Example: 7:30 pm ya 19:30.',sources:['Planner']};if(meridiem==='pm'&&hour<12)hour+=12;if(meridiem==='am'&&hour===12)hour=0;if(!meridiem&&/\b(?:shaam|sham|evening|raat|night)\b/i.test(lower)&&hour<12)hour+=12;reminderTime=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}
  const title=raw.replace(/^\s*(?:please\s+)?(?:remind me(?: to| about)?|set (?:a )?reminder(?: for)?|reminder (?:for|laga do|set karo|set kar do)|yaad dilana|yaad dila dena|yaad dila do|mujhe yaad(?:\s+dilana|\s+dila dena|\s+dila do))\s*/i,'').replace(/\b(?:today|tomorrow|kal|aaj|next day|next week|agle hafte|in\s+\d+\s+days?|after\s+\d+\s+days?|\d+\s+din\s+(?:baad|mein)|daily|every day|roz|roj|har roz|har din|weekly|every week|har hafte|monthly|every month|each month|har mahine|mahine me ek baar|mahine mein ek baar|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruwar|shukravar|shanivar|ravivar|shaam|sham|evening|raat|night|subah|morning)\b/ig,'').replace(/\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/g,'').replace(/\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/ig,'').replace(/\b(?:at\s+)?(?:[01]?\d|2[0-3])(?::\d{2})?\s*(?:am|pm|baje)?\b/ig,'').replace(/\b(?:remind me|set a reminder|reminder|laga do|set karo|set kar do|yaad dilana|yaad dila dena|yaad dila do|mujhe|please|on|at|by)\b/ig,'').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  if(!title)return {answer:'Kis cheez ka reminder chahiye? Example: Remind me to call home tomorrow at 7 pm.',sources:['Planner']};
  const duplicate=(data.tasks||[]).find(t=>!t.done&&String(t.title||'').toLowerCase()===title.toLowerCase()&&t.due===due&&(t.repeatRule||'none')===repeatRule);
  if(duplicate)return {answer:'Reminder already exists for '+title+' on '+dateFmt(due)+'. Duplicate nahi banaya.',sources:['Planner']};
  const task={id:uid(),title,category:'Briefing',due,reminderTime,repeatRule,priority:'Medium',done:false,created:Date.now(),updated:Date.now(),notes:'Created from a natural-language Ask One reminder.'};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Task briefing',page:'overview',successMessage:'Reminder saved: '+title+' · '+(repeatRule!=='none'?'repeats '+repeatRule:dateFmt(due))+' at '+reminderTime+'. Turn on alerts in One to receive alerts.',requestedAt:Date.now()};
  return {answer:'Confirm '+(repeatRule!=='none'?repeatRule+' ':'')+'reminder: '+title+' · '+(repeatRule!=='none'?'repeats '+repeatRule:dateFmt(due))+' at '+reminderTime+'. Reply YES to save or NO to cancel. It will appear under Task Briefing on Home.',sources:['Task Briefing','Planner']};
 }
 const addTask=explicitTaskAdd&&!naturalReminder||!naturalReminder&&/\b(?:schedule|bana do|banao|add kar|jod do|likh lo)\b/i.test(lower)&&/\b(?:task|todo|assignment|deadline|homework|exam|submit|kaam)\b/i.test(lower);
 if(addTask){
  const noteMatch=raw.match(/\b(?:notes?|details?)\s*[:\-]\s*(.+)$/i),notes=noteMatch?noteMatch[1].trim():'';
  const taskType=/\bassignment\b/i.test(raw)?'Assignment':/\bhomework\b/i.test(raw)?'Homework':/\bexam\b/i.test(raw)?'Exam':/\bproject\b/i.test(raw)?'Project':'';
  let title=raw.replace(/\b(?:notes?|details?)\s*[:\-]\s*.+$/i,'')
   .replace(/^\s*(?:please\s+)?(?:add|create|make)\s+(?:kar\s+(?:do|de|dijiye)\s+)?(?:(?:a|an|new)\s+)?(?:task|todo)\b(?:\s+(?:ki|ka|ke))?/i,' ')
   .replace(/^\s*(?:please\s+)?(?:add|create|make)\s+(?:kar\s+(?:do|de|dijiye)\s+)?/i,' ')
   .replace(/^\s*(?:task|todo)\s+(?:add|bana|create|make)\s*(?:kar\s*(?:do|de|dijiye))?\s*(?:ki|ka|ke)?\s*/i,' ')
   .replace(/^\s*(?:task|todo)\s+(?:ki|ka|ke)\s*/i,' ')
   .replace(/\b(?:please|add|create|make|remind me to|remind me|schedule|bana do|banao|add kar do|add kar|jod do|likh lo|yaad dilana|task|todo|assignment|homework|exam|project|deadline|submit|kaam|due|today|tomorrow|kal|aaj|on|by|karna|karo|kar|hai|ka|ki|ke|a|an|the)\b/ig,' ')
   .replace(/\s+/g,' ').replace(/^[\s:,-]+|[\s:,-]+$/g,'').trim();
  if(taskType)title=title?title+' '+taskType:taskType;
  if(!title)return {answer:'What is the task title? Example: Add task DSA assignment due tomorrow. Notes: chapter 4 complete karna.',sources:['Planner']};
  const due=parseDate();
  const existing=(data.tasks||[]).find(item=>!item.done&&String(item.title||'').trim().toLowerCase()===title.toLowerCase()&&String(item.due||'')===due);
  if(existing)return {answer:'A matching open task already exists: "'+existing.title+'". I did not create a duplicate.',sources:['Planner']};
  const reminderTimeMatch=raw.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)\b/i);
  let reminderTime='09:00';
  if(reminderTimeMatch){let hour=Number(reminderTimeMatch[1]),minute=Number(reminderTimeMatch[2]||0),meridiem=(reminderTimeMatch[3]||'').toLowerCase();if(minute>59||hour>12||hour<0)return {answer:'Reminder time valid nahi hai. Example: 7:30 pm.',sources:['Planner']};if(meridiem==='pm'&&hour<12)hour+=12;if(meridiem==='am'&&hour===12)hour=0;if(meridiem==='baje'&&hour>23)return {answer:'Time 24-hour format mein do, jaise 19:00.',sources:['Planner']};reminderTime=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}
  const task={id:uid(),title,taskType:'task',isReminder:false,category:/assignment|submit/i.test(lower)?'Assignment':/exam/i.test(lower)?'Exam':/project/i.test(lower)?'Project':'Personal',due,reminderTime,notes,priority:/urgent|important|high priority/i.test(lower)?'High':'Medium',done:false,created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'tasks',record:task,source:'Planner',page:'planner',successMessage:'Task saved in Planner: '+title+(due?' · Due '+dateFmt(due):' · No due date')+(notes?' · Notes: '+notes:'')+'. Saved task verify kar liya.',requestedAt:Date.now()};
  return {answer:'Please confirm task: '+title+(due?' · Due '+dateFmt(due):' · No due date')+'. Reply YES to save or NO to cancel. Abhi task add nahi hua.',sources:['Planner']};
 }
 const addNote=/\b(?:add|save|create|write|likh|save kar)\b/i.test(lower)&&/\b(?:note|notes|notepad)\b/i.test(lower);
 if(addNote){
  const content=raw.replace(/^\s*(?:please\s+)?(?:add|save|create|write|likh(?:\s+do)?|save kar(?:\s+do)?)\s+(?:a\s+)?note\s*[:\-]?\s*/i,'').trim();
  if(!content)return {answer:'Note ka content bhi likho. Example: Save note: Kal project meeting hai.',sources:['Notes & Memory']};
  const duplicate=(data.notes||[]).find(item=>String(item.content||'').trim().toLowerCase()===content.toLowerCase()&&Date.now()-Number(item.created||0)<24*60*60*1000);
  if(duplicate)return {answer:'This exact note was already saved recently. I did not create a duplicate.',sources:['Notes & Memory']};
  const note={id:uid(),title:'Quick note',content,subject:'Quick note',tags:'chat capture',created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'notes',record:note,source:'Notes & Memory',page:'notes',successMessage:'Note Notes & Memory mein save ho gaya: '+content+'.',requestedAt:Date.now()};
  return {answer:'Please confirm note: '+content+'. Reply YES to save or NO to cancel. Abhi note add nahi hua.',sources:['Notes & Memory']};
 }
 const addProject=/\b(?:add|create|start|banao|bana do)\b/i.test(lower)&&/\bproject\b/i.test(lower);
 if(addProject){
  const name=raw.replace(/^\s*(?:please\s+)?(?:add|create|start|banao|bana do)\s+(?:a\s+)?project\s*/i,'').replace(/\s+/g,' ').trim();
  if(!name)return {answer:'What is the project name? Example: Create project Hapn redesign.',sources:['Projects']};
  const duplicate=(data.projects||[]).find(item=>String(item.name||item.title||'').trim().toLowerCase()===name.toLowerCase());
  if(duplicate)return {answer:'A project with this name already exists: "'+(duplicate.name||duplicate.title)+'". I did not create a duplicate.',sources:['Projects']};
  const project={id:uid(),name,description:'',status:'In progress',targetDate:'',created:Date.now(),updated:Date.now()};
  pendingAction={type:'create-record',collection:'projects',record:project,source:'Projects',page:'projects',successMessage:'Project created: '+name+'. Projects mein saved aur verified hai.',requestedAt:Date.now()};
  return {answer:'Please confirm project: '+name+'. Reply YES to create or NO to cancel. Abhi project add nahi hua.',sources:['Projects']};
 }

 const updateCue=/\b(?:update|edit|change|modify|rename|set|badal(?:o|na)?|change kar|update kar|theek kar)\b/i.test(lower);
 const entityMatch=lower.match(/\b(task|todo|note|project)\b/i);
 if(updateCue&&entityMatch){
  const type=entityMatch[1].toLowerCase()==='todo'?'task':entityMatch[1].toLowerCase(),collection={task:'tasks',note:'notes',project:'projects'}[type],source={task:'Planner',note:'Notes & Memory',project:'Projects'}[type];
  const records=data[collection]||[],after=raw.slice(entityMatch.index+entityMatch[0].length).trim();
  const toMatch=after.match(/\b(?:to|as|ko|mein|me)\s+(.+)$/i);
  const namePart=after.split(/\b(?:due|deadline|priority|status|description|title|name|notes?|target date|date)\b/i)[0].replace(/^[:\s-]+|[\s,]+$/g,'').replace(/\b(?:called|named)\b/i,'').trim();
  const candidateText=(namePart||after.replace(/^[:\s-]+/,'').trim()).replace(/\s+\b(?:to|as)\s+.+$/i,'').trim();
  const ranked=records.map(record=>{const label=type==='task'?record.title:type==='note'?(record.title||record.content):record.name||record.title;const a=String(label||'').toLowerCase(),b=candidateText.toLowerCase();return {record,label,score:a===b?100:a&&b&&(a.includes(b)||b.includes(a))?50:0}}).filter(x=>x.score).sort((a,b)=>b.score-a.score);
  if(!ranked.length)return {answer:'Matching '+type+' nahi mila. Existing exact title/name ke saath command do.',sources:[source]};
  if(ranked.length>1&&ranked[0].score===ranked[1].score)return {answer:'Multiple '+type+' records match ho rahe hain. Exact title/name batao.',sources:[source]};
  const target=ranked[0],patch={},fieldDate=parseDate();
  if(/\b(?:due|deadline|date)\b/i.test(lower)&&fieldDate){if(type==='task')patch.due=fieldDate;else if(type==='project')patch.targetDate=fieldDate;else return {answer:'Notes ke liye due date field available nahi hai.',sources:[source]}}
  const priority=lower.match(/\b(low|medium|high)\s+priority\b|\bpriority\s+(low|medium|high)\b/i);
  if(priority&&type==='task')patch.priority=(priority[1]||priority[2]).replace(/^./,x=>x.toUpperCase());
  const status=lower.match(/\bstatus\s+(in progress|on hold|completed|complete|done)\b/i);
  if(status&&type==='project')patch.status=/^(complete|done)$/i.test(status[1])?'Completed':status[1].replace(/^./,x=>x.toUpperCase());
  const description=raw.match(/\bdescription\s*[:=]\s*(.+)$/i);
  if(description&&type==='project')patch.description=description[1].trim();
  const notesField=raw.match(/\bnotes?\s*[:=]\s*(.+)$/i);
  if(notesField&&type==='task')patch.notes=notesField[1].trim();
  const rename=raw.match(/\b(?:rename|change|update)\s+(?:the\s+)?(?:title|name)\s+(?:to\s+)?(.+)$/i)||raw.match(/\b(?:to|as)\s+(.+)$/i);
  if(rename&&type==='task')patch.title=rename[1].trim();
  if(rename&&type==='note')patch.title=rename[1].trim();
  if(rename&&type==='project')patch.name=rename[1].trim();
  if(type==='note'&&/\bcontent\s*[:=]/i.test(raw)){patch.content=raw.match(/\bcontent\s*[:=]\s*([\s\S]+)$/i)[1].trim()}
  if(!Object.keys(patch).length)return {answer:'Kya change karna hai clear nahi hua. Example: Update task DSA due tomorrow, set priority high. Ya Rename project Hapn to Hapn v2.',sources:[source]};
  pendingAction={type:'update-record',recordType:type,id:target.record.id,title:String(target.label||''),patch,source,requestedAt:Date.now()};
  return {answer:'Please confirm update for '+type+' "'+String(target.label||'')+'": '+Object.entries(patch).map(([key,value])=>key+' → '+value).join('; ')+'. Reply YES to save or NO to cancel. Abhi koi change nahi hua.',sources:[source]};
 }
 const moneyCreateCue=/\b(?:add|save|record|log|track|spent|spend|expense|income|received|earned|kharch|kharcha|kharche|kamaya|mila|payment)\b/i.test(lower);
 const moneyAmount=raw.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i);
 if(moneyCreateCue&&moneyAmount&&!moneyAddIntent){
  const amount=Number(moneyAmount[1].replace(/,/g,'')),date=fieldDateForMoney();
  const kind=/\b(?:income|received|earned|salary|refund|kamaya|mila|aaye)\b/i.test(lower)?'income':'expense';
  let description=raw.replace(/(?:₹|rs\.?\s*)?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i,' ')
   .replace(/\b(?:please|add|save|record|log|track|an?\s+)?(?:an?\s+)?(?:expense|income|spending|spent|spend|received|earned|payment|kharch|kharcha|kharche|kamaya|mila|rupees?|rs\.?)\b/ig,' ')
   .replace(/\b(?:today|aaj|yesterday|kal|tomorrow|on|date|in|for)\b/ig,' ')
   .replace(/\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/g,' ')
   .replace(/\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/ig,' ')
   .replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  if(!Number.isFinite(amount)||amount<=0)return {answer:'Valid amount clear nahi hua. Example: Add expense ₹250 for lunch today.',sources:['Money & Loans']};
  if(!description&&/\b(?:spend|spent|spending|kharch|kharcha)\b/i.test(lower))description='General spending';
  if(!description)return {answer:'Expense kis cheez ka tha? Example: Add expense ₹250 for lunch today.',sources:['Money & Loans']};
  const category=/food|lunch|dinner|breakfast|chai|coffee|snack|khana/i.test(description)?'Food':/bus|auto|cab|metro|fuel|petrol|travel/i.test(description)?'Travel':/book|stationery|pen|notebook/i.test(description)?'Books & supplies':/fee|college/i.test(description)?'College fees':/movie|game|entertainment/i.test(description)?'Entertainment':/shopping|clothes/i.test(description)?'Shopping':'Other';
  const duplicate=(data.expenses||[]).find(e=>(e.kind||'expense')===kind&&Number(e.amount)===amount&&String(e.description||'').toLowerCase()===description.toLowerCase()&&String(e.date||'')===date);
  if(duplicate)return {answer:'Matching money record already exists: '+fmtMoney(amount)+' for '+description+'. Duplicate nahi banaya.',sources:['Money & Loans']};
  const record={id:uid(),description,amount:String(amount),category,date,kind,updated:Date.now(),created:Date.now()};
  pendingAction={type:'create-record',collection:'expenses',record,source:'Money & Loans',page:'expenses',expenseMonth:date.slice(0,7),successMessage:(kind==='income'?'Income received: ':'Expense saved: ')+fmtMoney(amount)+' for '+description+' on '+dateFmt(date)+'.',requestedAt:Date.now()};
  return {answer:'Please confirm money record: '+(kind==='income'?'income':'expense')+' of '+fmtMoney(amount)+' for '+description+' on '+dateFmt(date)+'. Reply YES to save or NO to cancel. Abhi money record add nahi hua.',sources:['Money & Loans']};
 }

 const completionCue=/\b(?:complete(?:d)?|finish(?:ed)?|done|mark(?:ed)?\s+(?:as\s+)?(?:complete(?:d)?|done)|finished)\b|\b(?:ho\s+gaya|ho\s+gya|ho\s+chuka|kar\s+liya|kar\s+diya|khatam|poora\s+ho\s+gaya)\b/i.test(lower);
 const taskCue=/\b(?:task|tasks|todo|to-do|assignment|kaam)\b/i.test(lower);
 const completionIntent=taskCue&&completionCue&&!/\b(?:show|list|what|which|kitne|kitna|batao|dikhao)\b/i.test(lower);
 if(completionIntent){
  const needle=raw.toLowerCase()
   .replace(/\b(?:please|i|have|has|been|the|my|this|that|it|is|ye|yeah|yeh|mera|meri|mere|woh|wo|task|tasks|todo|to-do|assignment|kaam|complete(?:d)?|finish(?:ed)?|done|mark(?:ed)?|as|ho|gaya|gya|chuka|kar|liya|diya|khatam|poora|hogaya|hogya|hochuka)\b/ig,' ')
   .replace(/[^\p{L}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim();
  const openTasks=(data.tasks||[]).filter(t=>!t.done);
  const found=needle?openTasks.filter(t=>{const title=String(t.title||'').toLowerCase();return title.includes(needle)||needle.includes(title)}):openTasks;
  if(found.length===1){
   const task=found[0];completeTaskRecord(task);persist();
   if(!verify('tasks',task)){task.done=false;delete task.completedAt;return {answer:'Task completion save verify nahi hua. Planner mein task abhi open hi rehna chahiye; dobara try karo.',sources:[]}}
   page='planner';const sync=await syncResult();render();
   return {answer:task.repeatRule&&task.repeatRule!=='none'?'Occurrence completed. Next reminder for "'+task.title+'" is scheduled on '+dateFmt(task.due)+' at '+(task.reminderTime||'09:00')+'.'+sync:'Task "'+task.title+'" completed and saved.'+sync,sources:['Planner']};
  }
  if(found.length>1)return {answer:'Ek se zyada open tasks match ho rahe hain. Exact task title likho, jaise: “DSA assignment completed”. Abhi koi task change nahi kiya.',sources:['Planner']};
  return {answer:needle?'Is naam ka koi open task nahi mila. Task ka saved title check karke dobara likho.':'Kaunsa task complete hua? Exact task title batao. Abhi koi task change nahi kiya.',sources:['Planner']};
 }
 const reopen=/\b(?:reopen|undo|uncomplete|mark.*(?:open|pending)|pending kar)\b/i.test(lower);
 if(reopen){
  const needle=raw.replace(/\b(?:please|reopen|undo|uncomplete|mark|as|open|pending|task|the|my)\b/ig,' ').trim().toLowerCase();
  const found=(data.tasks||[]).filter(t=>t.done&&needle&&String(t.title||'').toLowerCase().includes(needle));
  if(found.length===1){found[0].done=false;delete found[0].completedAt;found[0].updated=Date.now();persist();page='planner';render();return {answer:'Task "'+found[0].title+'" moved back to Open Tasks.',sources:['Planner']}}
  return {answer:found.length?'Multiple completed tasks mile. Exact title batao.':'Matching completed task nahi mila.',sources:['Planner']};
 }
 const deleteTask=/\b(?:delete|remove|hata do|delete kar)\b/i.test(lower)&&/\b(?:task|todo|assignment|kaam)\b/i.test(lower);
 if(deleteTask){
  const needle=raw.replace(/\b(?:please|delete|remove|hata do|delete kar|task|todo|assignment|the|my)\b/ig,' ').trim().toLowerCase();
  const found=(data.tasks||[]).filter(t=>needle&&String(t.title||'').toLowerCase().includes(needle));
  if(found.length===1){pendingAction={type:'delete-task',id:found[0].id,title:found[0].title,requestedAt:Date.now()};return {answer:'Please confirm: delete task "'+found[0].title+'"? Reply YES to delete or NO to cancel. Nothing has been deleted yet.',sources:['Planner']}}
  return {answer:found.length?'Multiple tasks match. Exact task title batao.':'Task nahi mila; kuch delete nahi kiya.',sources:['Planner']};
 }
 return null;
}
window.ensureOneCommandCenter=async function(){
 if(window.OneCommandCenter)return window.OneCommandCenter;
 // Voice can be tapped before the lazy command adapter has finished loading.
 const ready=await ensureOneCommandEngine();
 if(!ready||!window.OneCommands||typeof window.OneCommands.create!=='function')return null;
 if(window.OneCommandCenter)return window.OneCommandCenter;
 window.OneCommandCenter=window.OneCommands.create({
  lang:document.querySelector('#one-voice-language')?.value||navigator.language||'en-US',
  speak:false, // voice.js speaks rendered replies once, avoiding duplicate speech
  // Side-channel replies may be stale or duplicated. sendChat owns one reply per turn.
  onReply:()=>{},
  onHeard:(transcript)=>{const input=document.querySelector('#chat-input')||document.querySelector('#home-brain-query')||document.querySelector('#home-brain-search');if(input){input.value=transcript;input.dispatchEvent(new Event('input',{bubbles:true}));}window.OneVoice?.setTranscript?.(transcript);},
  onListening:(active)=>{const mic=document.querySelector('#one-voice-mic');mic?.classList.toggle('mic-on',active);const status=document.querySelector('#one-voice-status');if(status)status.textContent=active?'Listening…':'Processing voice command…';window.OneVoice?.setListening?.(active);},
  onVoiceError:(message)=>{const status=document.querySelector('#one-voice-status');if(status)status.textContent=message;window.OneVoice?.close?.();},
  onVoiceSubmit:(transcript)=>{const input=document.querySelector('#chat-input')||document.querySelector('#home-brain-query')||document.querySelector('#home-brain-search');if(input){input.value=transcript;input.dispatchEvent(new Event('input',{bubbles:true}));}sendChat(transcript);}
 });
 return window.OneCommandCenter;
};
async function sendChat(question,targetDocId=null){
 await ensureOneCommandEngine();
 const originalQuery=String(question||'').trim();
 let query=originalQuery;
 // Normalize slash commands into deterministic intents before routing. Keep the
 // original slash-prefixed text in the displayed conversation bubble.
const commandPrefix=query.match(/^\/(task|expense|income|udhaar|reminder|note|file|scan|routine|project|money|memory)\b\s*(.*)$/i);
 if(commandPrefix){
  const section=commandPrefix[1].toLowerCase(),body=(commandPrefix[2]||'').trim();
  if(section==='task')query=/^(?:add|create|make|task|todo)\b/i.test(body)?body:'add task '+body;
  else if(section==='expense')query=/^(?:show|list|search)\b/i.test(body)?body:/^(?:delete|remove|edit|update)\b/i.test(body)?body.replace(/^(delete|remove|edit|update)\b/i,'$1 expense'):/^(?:add|save|record|log|track|spent|spend)\b/i.test(body)?body:'add expense '+body;
  else if(section==='income')query=/^(?:show|list|search)\b/i.test(body)?body:/^(?:delete|remove|edit|update)\b/i.test(body)?body.replace(/^(delete|remove|edit|update)\b/i,'$1 income'):/^(?:add|save|record|log|track)\b/i.test(body)?body:'add income '+body;
  else if(section==='udhaar')query=/^(?:show|list|search)\b/i.test(body)?body:/^(?:delete|remove|edit|update)\b/i.test(body)?body.replace(/^(delete|remove|edit|update)\b/i,'$1 udhaar'):/^(?:add|save|record|log|lent|borrowed|repay)\b/i.test(body)?body:'add udhaar '+body;
  else if(section==='routine')query=/^(?:add|create|save|show|list|search|delete|remove|edit|update)\b/i.test(body)?body:'add routine '+body;
  else if(section==='scan')query='scan '+(body||'document');
  else if(section==='reminder')query=/^(?:remind|set|show|list|delete|remove|edit|update|pause|resume)\b/i.test(body)?body:'remind me '+body;
  else if(section==='note')query=/^(?:show|list|search|find)\b/i.test(body)?body:/^(?:rename|edit|update|change)\b/i.test(body)?body.replace(/^(rename|edit|update|change)\b/i,'$1 note'):/^(?:delete|remove)\b/i.test(body)?body.replace(/^(delete|remove)\b/i,'$1 note'):/^(?:add|save|create|write)\b/i.test(body)?body:'save note '+body;
  else if(section==='project')query=/^(?:add|create|start|show|list|search|edit|update|delete|remove)\b/i.test(body)?body:'create project '+body;
  else if(section==='money'||section==='memory'||section==='file')query=body;
 }
 if(!query||chatBusy)return;
 const deterministicReminderRequest=/^\s*(?:(?:please|kindly)\s+)?(?:remind\s+me\b|reminder\b|set\s+(?:a\s+)?reminder\b|yaad\s+(?:dila|dilana|dila do|dila dena|rakhna)\b|mat\s+bhoolna\b|bhoolna\s+mat\b)/i.test(query)||/\b(?:set|create|add|schedule)\s+(?:a\s+)?reminder\b/i.test(query)||/\breminder\s+(?:set|laga|lagao|laga do|set karo|set kar do)\b/i.test(query);
 const now=Date.now();
 if(lastAskSubmission.query===query&&now-lastAskSubmission.at<5000)return;
 lastAskSubmission={query,at:now};
 chatBusy=true;
 window.OneCommands?.remember(query);
 const chatInput=document.querySelector('#chat-input');
 if(chatInput&&chatInput.value.trim()===query)chatInput.value='';
 const userMessage={id:uid(),role:'user',content:originalQuery,createdAt:Date.now()};
 activeAskTurnId=userMessage.id;
 data.messages=Array.isArray(data.messages)?data.messages:[];
 data.messages.push(userMessage);
 if(window.OneAnalytics)window.OneAnalytics.trackEvent('ask_one_message',page);
 persist();
 const buildAskOneActionPreview=pending=>{
  if(!pending||typeof pending!=='object')return null;
  const rows=[];
  const add=(label,value)=>{if(value!==undefined&&value!==null&&String(value).trim()!=='')rows.push({label,value:String(value).slice(0,220)})};
  const recordPreview=(collection,record)=>{
   if(!record)return;
   const type=collection==='expenses'?(record.kind==='income'?'Income':'Expense'):collection==='tasks'?(record.isReminder?'Reminder':'Task'):collection==='projects'?'Project':collection==='notes'?'Note':collection;
   add('Action',type);
   add('Name',record.title||record.name||record.description||(record.content?'New note':''));
   if(collection==='tasks'){add('Due date',record.due);add('Time',record.reminderTime);add('Repeat',record.repeatRule&&record.repeatRule!=='none'?record.repeatRule:'')}
   if(collection==='projects'){add('Target date',record.targetDate);add('Status',record.status)}
   if(collection==='expenses'){add('Amount',money(record.amount));add('Date',record.date);add('Category',record.category);add('Person',record.person)}
   if(collection==='notes')add('Content preview',String(record.content||'').slice(0,180));
  };
  if(pending.type==='create-record')recordPreview(pending.collection,pending.record);
  else if(pending.type==='create-batch'){add('Action','Create '+(pending.records||[]).length+' records');(pending.records||[]).slice(0,6).forEach((item,index)=>{add('Item '+(index+1),item.success||item.record?.title||item.record?.description||item.record?.name||'New record')})}
  else if(pending.type==='update-record'){add('Action','Update '+pending.recordType);add('Record',pending.title);Object.entries(pending.patch||{}).forEach(([key,value])=>add(key.replace(/[A-Z]/g,x=>' '+x.toLowerCase()),typeof value==='boolean'?(value?'Yes':'No'):value))}
  else if(pending.type==='delete-task'){add('Action','Delete task');add('Task',pending.title)}
  else if(pending.type==='update-memory'){add('Action','Update personal memory');add('New content',pending.content)}
  if(!rows.length)return null;
  return {title:pending.type==='delete-task'?'Review deletion':'Review before saving',rows};
 };
 const reply=(result,extra={})=>{
  if(activeAskTurnId!==userMessage.id)return;
  if(data.messages.some(message=>message?.role==='assistant'&&message.replyTo===userMessage.id))return;
  data.messages.push({id:uid(),role:'assistant',content:String(result?.answer||'I could not prepare an answer for that question.'),sources:Array.isArray(result?.sources)?result.sources:[],actionPreview:extra.pendingAction?buildAskOneActionPreview(pendingAction):null,documentId:extra.documentId||targetDocId||null,replyTo:userMessage.id,createdAt:Date.now(),...extra});
  persist();
 };
 try{
  const navigationMatch=query.match(/^\s*(?:open|go to|navigate to|take me to|kholo|khul do)\s+(.+?)\s*$/i);
  const navigationName=String(navigationMatch?.[1]||'').toLowerCase().replace(/\s+/g,' ').trim();
  const navigationPages={
   'home':'overview','today':'overview','dashboard':'overview','overview':'overview',
   'tasks':'planner','task':'planner','planner':'planner','daily planner':'planner','to do':'planner',
   'notes':'notes','note':'notes','projects':'projects','project':'projects',
   'money':'expenses','expenses':'expenses','spending':'expenses','income':'expenses','udhaar':'loans','loans':'loans',
   'reminders':'planner','routines':'study','habits':'study','study planner':'study',
   'files':'vault','documents':'vault','vault':'vault',
   'memory':'memory','memories':'memory','knowledge':'knowledge',
   'analytics':'analytics','reports':'analytics','settings':'settings',
   'integrations':'integrations','connections':'integrations',
   'shared':'collaboration','collaboration':'collaboration','ask one':'ask','chat':'ask'
  };
  if(navigationMatch&&navigationPages[navigationName]){
   page=navigationPages[navigationName];
   reply({answer:'Opening '+({overview:'Today',planner:'Planner',expenses:'Money',vault:'Uploaded Items',study:'Routines',collaboration:'Shared'}[page]||page.charAt(0).toUpperCase()+page.slice(1))+'.',sources:['Ask One command']});
   render();if(page==='ask')scrollChatToBottom();return;
  }
  // Greetings are conversational and must not load the user's document/workspace context.
  // Keep this fast path ahead of retrieval and Gemini so a simple "hi" cannot hit payload limits.
  if(/^\s*(?:hi+|hii+|hello+|hey+|heyy+|hlo+|namaste|namaskar|good\s+(?:morning|afternoon|evening)|salaam|salam)\s*[!.?]*\s*$/i.test(query)){
   const hour=new Date().getHours();
   const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
   reply({answer:greeting+'! 👋 I’m One. How can I help you today?',sources:['Ask One']});
   return;
  }
  if(/^\s*(?:help|commands|what can you do|show commands|command help|madad|commands batao)\s*\??\s*$/i.test(query)){
   reply({answer:'I can work with your ONE workspace. Try these commands:\n\n• Add task: “Add task submit assignment tomorrow at 5 PM”\n• Reminder: “Remind me to pay rent tomorrow at 8 PM”\n• Expense: “Spent 250 on lunch today”\n• Note: “Save note meeting points”\n• Project: “Create project Hapn redesign”\n• Read data: “Show pending tasks” or “Show this week spending”\n• Manage: “Mark maths homework done” or “Delete task call Raj”\n• Navigate: “Open planner”, “Go to notes”, “Open money”\n\nFor changes or deletions, Ask One asks for confirmation where needed. You can type or use the microphone.',sources:['Ask One commands']});
   return;
  }
  if(page==='ask'){render();scrollChatToBottom()}else render();
  // Deterministic multi-turn reminder clarification. Keep the original title/date when
  // the user answers a time-only follow-up such as "8 am"; never send it to OCR/RAG.
  const parseReminderClock=value=>{
   const match=String(value||'').trim().match(/^(?:at\\s*)?(\d{1,2})(?::(\d{2}))?\\s*(am|pm|baje)?$/i);
   if(!match)return '';
   let hour=Number(match[1]),minute=Number(match[2]||0),period=String(match[3]||'').toLowerCase();
   if(minute>59||hour<0||hour>23)return '';
   if(period==='pm'&&hour<12)hour+=12;
   if(period==='am'&&hour===12)hour=0;
   if(!period&&hour>12&&!match[2])return '';
   return String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  };
  const makeReminderConfirmation=(draft,clock)=>{
   const record={id:uid(),title:draft.title,category:'Briefing',taskType:'reminder',isReminder:true,due:draft.due,reminderTime:clock,repeatRule:draft.repeatRule||'none',priority:'Medium',done:false,created:Date.now(),updated:Date.now(),notes:'Created through Ask One reminder command.'};
   pendingAction={type:'create-record',collection:'tasks',record,source:'Task Briefing',page:'overview',successMessage:'Reminder saved: '+record.title+' · '+dateFmt(record.due)+' at '+record.reminderTime+'.',requestedAt:Date.now()};
   pendingReminderClarification=null;
   return {answer:'Confirm reminder: '+record.title+' · '+dateFmt(record.due)+' at '+record.reminderTime+'. Reply YES to save or NO to cancel. Nothing has been saved yet.',sources:['Task Briefing','Planner']};
  };
  if(pendingReminderClarification){
   if(/^(?:cancel|no|nahi|rehne do|stop)$/i.test(query)){pendingReminderClarification=null;reply({answer:'Reminder cancelled. Koi reminder save nahi hua.',sources:['Task Briefing']});return}
   const clock=parseReminderClock(query);
   if(!clock){reply({answer:'Time samajh nahi aaya. Time sirf is format mein bhejo: 8 am, 1:30 pm ya 20:00.',sources:['Task Briefing']});return}
   reply(makeReminderConfirmation(pendingReminderClarification,clock),{pendingAction:true});return;
  }
  if(deterministicReminderRequest&&!pendingAction){
   const parsed=window.OneCommands?.parseCommand?.(query)||{};
   let title=query.replace(/^\s*(?:(?:please|kindly)\s+)?remind\s+me\s+(?:(?:to|for)\s+)?/i,'')
    .replace(/\b(?:today|tomorrow|kal|aaj|parso|parson|at|around|by|am|pm|baje|daily|every day|weekly|every week|monthly|every month|on|about|my)\b/ig,' ')
    .replace(/\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/ig,' ')
    .replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?\b/ig,' ')
    .replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
   const due=parsed.date||'';
   const recurrence=parsed.repeatRule||'none';
   if(title&&due){
    const draft={title,due,repeatRule:recurrence};
    const clock=parsed.time||parseReminderClock(query);
    if(clock){reply(makeReminderConfirmation(draft,clock),{pendingAction:true});return}
    pendingReminderClarification=draft;
    reply({answer:'“'+title+'” ka reminder '+dateFmt(due)+' ko set karna hai. Kis time par? Jaise 8 am ya 1:30 pm.',sources:['Task Briefing']},{pendingDraft:true});return;
   }
  }
    // Continue an in-progress multi-turn task/reminder draft before any AI, OCR or workspace lookup.
  // A reply such as "8 am" belongs to the reminder that just asked for a time.
  if(window.OneCommandCenter?.hasPendingDraft?.()){
    const continuation=await window.OneCommandCenter.continueDraft(query);
    if(continuation){reply({answer:String(continuation),sources:['Ask One']},{pendingAction:true,pendingDraft:true});return}
  }
    // Local command confirmations (bulk delete, deadline/project updates) must
  // receive YES/NO before the AI planner sees the reply.
  if(window.OneCommands?.hasPending?.()){
   const localConfirmation=window.OneCommands.executeCommand(query);
   if(localConfirmation?.answer){reply(localConfirmation,{pendingAction:!!window.OneCommands?.hasPending?.()});return}
  }
  // A pending confirmation owns the next reply. Never fall through to Gemini,
  // otherwise the confirmation result and an unrelated AI answer get appended together.
  if(pendingAction){
   const pendingResult=await chatActionIntent(query);
   if(pendingResult){reply(pendingResult,{pendingAction:!!pendingAction});return}
  }
  // A new, explicit document topic must search across the user's whole saved library,
  // not stay pinned to a previously selected/replied-to file (e.g. a mess menu).
  const asksNewDocumentTopic=/\b(?:mid[ -]?term|semester|exam(?:ination)?s?|date[ -]?sheet|admit[ -]?card|marks?|result|syllabus|course|subject|timetable|time[ -]?table|class[ -]?schedule|mess|menu|meal|hostel|receipt|invoice|bill|certificate|assignment|notice|deadline)\b/i.test(query);
  // Reminder commands are app actions, never document questions. Ignore any stale selected document.
  if(deterministicReminderRequest)targetDocId=null;
  else if(asksNewDocumentTopic)targetDocId=null;
  if(!deterministicReminderRequest&&!targetDocId)targetDocId=resolveAskDocumentId(query,null);
  const asksTimetableContext=/\b(?:time ?table|timetable|class ?schedule|lecture ?schedule|periods?|lectures?|classes|which subject|what subject|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b|(?:समय सारणी|टाइम टेबल|कक्षा|क्लास|शुक्रवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शनिवार|रविवार)/iu.test(query);
  if(!targetDocId&&asksTimetableContext&&/\b(?:time ?table|timetable|class ?schedule|lecture ?schedule|uploaded|pdf|document|file)\b/i.test(query)){
   const latestUploaded=(data.documents||[]).filter(doc=>doc&&doc.id&&/time.?table|timetable|schedule|class/i.test(String(doc.name||'')+' '+String(doc.tags||''))).sort((a,b)=>Number(b.createdAt||b.created||0)-Number(a.createdAt||a.created||0))[0];
   if(latestUploaded)targetDocId=latestUploaded.id;
  }
  // Explicit reminder-list questions are workspace queries, not document/OCR questions.
  // Route them to the local reminder store before the generic document classifier.
  const reminderListIntent=/\b(?:jo\s+jo|saare|saari|sabhi|all|my|mere|meri)\b.*\b(?:reminders?|briefings?)\b|\b(?:reminders?|briefings?)\b.*\b(?:list|show|batao|dikhao|set|saved|scheduled|hai|hain)\b/i.test(query)
    ||/\b(?:what|which)\s+(?:are\s+)?my\s+reminders?\b/i.test(query);
  // Bulk completed-task deletion is a workspace command, not a named open-task lookup.
  // Handle it before the generic planner/action matcher which otherwise searches for an open title.
  const bulkCompletedDeleteIntent=/\b(?:delete|remove|hatao|hata\s+do|mita\s+do|clear|saaf\s+(?:karo|kar\s+do))\b/i.test(query)
    &&/\b(?:completed|complete|done|finished|ho\s+gaye|ho\s+chuke)\b/i.test(query)
    &&/\b(?:tasks?|kaam)\b/i.test(query);
  if(bulkCompletedDeleteIntent){
   const result=window.OneCommands?.executeCommand?.(query);
   if(result?.answer){reply(result,{pendingAction:!!window.OneCommands?.hasPending?.()});return}
   reply({answer:'Completed tasks ka command process nahi ho paaya. Koi change nahi kiya.',sources:['Tasks']});return;
  }
  if(reminderListIntent){
   const listed=window.OneCommands?.executeCommand?.(query);
   if(listed?.answer){reply(listed);return}
   reply({answer:'Reminder list abhi load nahi ho paayi. Koi data change nahi kiya.',sources:['Reminders']});return;
  }

  if(/^\s*\/expense\b/i.test(originalQuery)){
    const expenseResult=await chatActionIntent(query);
    if(expenseResult){reply(expenseResult,{pendingAction:!!pendingAction});return}
  }
  const parsedLocal=window.OneCommands?.parseCommand?.(query);
  const localReadOrManage=(parsedLocal?.section&&(
    ['add','show','summary','delete','edit','complete','pause','resume'].includes(parsedLocal.action)
    || /\b(?:find|search|show|list|display|batao|dikhao|who owes|what do i owe|pending|completed|overdue|today|aaj|this month|november)\b/i.test(query)
  ))||(/\b(?:change|update|set|move)\b.*\b(?:deadline|due date)\b/i.test(query));
  // Document-content questions must reach the document RAG path. The generic
  // local "files" command only searches filenames/tags and used to intercept
  // questions about the contents of uploaded PDFs/images, returning a false "not found".
  const documentContentRequest=isDocumentContentQuestion(query)||/\b(?:uploaded|saved|attached)\s+(?:pdfs?|documents?|files?|images?)\b/i.test(query);
  const inventoryIntent=/\b(?:how many|count|list|show|name|names|which|all|total|kitne|kitni|ginti|naam|batao|dikhao|kaun|sabhi|saari|sare|sabke|kitna)\b/i.test(query);
  const fileNoun=/\b(?:files?|documents?|pdfs?|images?|uploads?|dastaavez|fileon|filen)\b/i.test(query);
  const inventoryContext=/\b(?:uploaded|saved|attached|my|workspace|mere|meri|mera|mere\s+workspace|upload|uploaded)\b/i.test(query);
  const documentInventoryRequest=inventoryIntent&&fileNoun&&inventoryContext;
  if(documentInventoryRequest){
    const docs=(Array.isArray(data.documents)?data.documents:[]).filter(doc=>doc&&doc.id);
    const names=docs.map((doc,index)=>(index+1)+'. '+(doc.name||doc.originalName||'Untitled file')+' · '+String(doc.type||'file').toUpperCase()+' · '+(doc.jsonStatus||doc.ocrStatus||'saved'));
    reply({answer:docs.length?'Active workspace mein '+docs.length+' uploaded file'+(docs.length===1?' hai':'s hain')+':\\n'+names.join('\\n'):'Is active account workspace mein abhi koi uploaded file record nahi mila.',sources:['Uploaded Items'],fileResults:docs.map(doc=>({id:doc.id,name:doc.name||doc.originalName,type:doc.type,tags:doc.tags||[]}))});
    return;
  }
  if(localReadOrManage&&!documentContentRequest){
   const localResult=window.OneCommands?.executeCommand?.(query);
   if(localResult?.answer){reply(localResult,{pendingAction:!!window.OneCommands?.hasPending?.()});return}
  }
  if(isDocumentContentQuestion(query)&&!(data.documents||[]).some(doc=>doc&&doc.id)){
   reply({answer:'Abhi is account ke workspace mein koi uploaded PDF/image record nahi mila. Agar file Uploaded Items mein dikh rahi hai, refresh ke baad sync status check karo; main bina file access ke uske baare mein guess nahi karunga.',sources:['Uploaded Items']});return;
  }
  // A null targetDocId means the question did not uniquely identify one file; it
  // does NOT mean there are no uploads. Let document retrieval search all saved files.
  const explicitMoneyWriteIntent=/\b(?:add|save|record|log|spent|spend|earned|received|salary|kharcha|kharch|khaye|khaya|bought)\b/i.test(query)&&/\b(?:spending|expense|expenses|income|salary|rupee|rupees|rs\.?|₹|kharcha|kharch|biryani|food)\b/i.test(query);
  if(isSpendingAmountQuestion(query)&&!targetDocId&&!explicitMoneyWriteIntent){
   reply(answerSpendingAmount(query));return;
  }
  // Deterministic creation intent must run before the AI planner.
  const reminderCreateIntent=/^\s*(?:(?:please|kindly)\s+)?(?:remind\s+me\b|reminder\b|set\s+(?:a\s+)?reminder\b|yaad\s+(?:dila|dilana|dila do|dila dena|rakhna)\b|mat\s+bhoolna\b|bhoolna\s+mat\b)/i.test(query)
     || /\b(?:set|create|add|schedule)\s+(?:a\s+)?reminder\b/i.test(query)
     || /\breminder\s+(?:set|laga|lagao|laga do|set karo|set kar do)\b/i.test(query);
   const taskCreateIntent=/^\s*(?:(?:please|kindly)\s+)?(?:add|create|make)\s+(?:(?:a|an|new|ek)\s+)?(?:task|todo|assignment|homework|exam)\b/i.test(query)
     || /^\s*(?:task|todo)\s+(?:add|bana|create|make)\b/i.test(query)
     || /^\s*(?:mujhe|mere liye)\s+(?:ek\s+)?(?:task|todo|assignment)\s+(?:add|bana)\b/i.test(query)
     || /\b(?:assignment|homework|exam)\b.*\b(?:reminder|yaad)\b.*\b(?:set|laga|kar do|bana)\b/i.test(query);
  if(reminderCreateIntent||taskCreateIntent){
    const explicitResult=await chatActionIntent(query);
    if(explicitResult){reply(explicitResult,{pendingAction:!!pendingAction});return}
  }
  const projectTaskCommand=/\badd\s+(?:a\s+)?task\s+to\s+.+?\s+project\s*[:,-]\s*.+/i.test(query);
  if(projectTaskCommand){
    const projectTaskResult=window.OneCommands?.executeCommand?.(query);
    if(projectTaskResult?.answer){reply(projectTaskResult,{pendingAction:!!window.OneCommands?.hasPending?.()});return}
  }
  const memoryReadIntent=/\b(?:what do you remember about me|show all my memories|show my saved memories|list my memories|meri memory batao|mere baare mein kya yaad hai)\b/i.test(query);
  const memoryUpdateIntent=/\b(?:update|change|edit)\b.*\b(?:saved preference|personal memory|memory)\b/i.test(query);
  if(memoryReadIntent||memoryUpdateIntent){
    const memoryResult=await chatActionIntent(query);
    if(memoryResult){reply(memoryResult,{pendingAction:!!pendingAction});return}
  }
  // Deterministic note, memory, project and Money writes must be handled locally
  // before the AI action planner can reinterpret or cross-route them.
  const workspaceCreateIntent=/^\s*\/expense\b/i.test(query)
    ||/^\s*(?:(?:please|kindly)\s+)?(?:save|add|create|remember|record|log)\b.*\b(?:note|memory|project|expense|income|money|task|todo|spend|spent|spending)\b/i.test(query)
    ||/^\s*(?:remember|yaad rakhna)\b/i.test(query)
    ||/^\s*(?:i\s+)?(?:spent|paid|received|earned|lent|borrowed|repaid)\b/i.test(query)
    ||/^\s*[a-z][a-z'-]*\s+returned\b/i.test(query)
    ||(parsedLocal?.action==='add'&&['notes','projects','money'].includes(parsedLocal.section));
  if(workspaceCreateIntent){
    const explicitResult=await chatActionIntent(query);
    if(explicitResult){reply(explicitResult,{pendingAction:!!pendingAction});return}
  }
  let semanticReadOnly=false;
  if(!targetDocId&&!isDocumentContentQuestion(query)){
   try{
    const planned=await requestAskOneActionPlan(query);
    if(planned?.kind==='none')semanticReadOnly=true;
    else if(planned){reply(planned);return}
   }catch(error){console.warn('Ask One action planning failed:',error)}
  }
  let actionResult=null;
  if(!semanticReadOnly&&!isDocumentContentQuestion(query))actionResult=await chatActionIntent(query);
  if(actionResult){reply(actionResult,{pendingAction:!!pendingAction});return}
  if(!targetDocId&&!isDocumentContentQuestion(query)){
   const detected=detectIntent(query);
   if(detected.intent){reply(answerQuery(detected.intent,query));return}
  }
  if(!targetDocId){
   const structuredRequest=/\b(extract|structure|structured|json|table|fields|data nikaal|data nikalo|details nikaal|extract data)\b/i.test(query);
   if(structuredRequest&&/\b(file|document|pdf|image|upload|bill|receipt|invoice|iska|is document|iss document)\b/i.test(query)){
    const candidates=phase5SearchResults(query).filter(item=>item.type==='Document');
    const doc=candidates.length?(data.documents||[]).find(item=>item.id===candidates[0].id):(data.documents||[]).slice().sort((a,b)=>(b.created||0)-(a.created||0))[0];
    if(doc){
     if(!doc.extractedJson?.structured_data)await convertDocumentToJSON(doc.id);
     const updated=(data.documents||[]).find(item=>item.id===doc.id);
     reply({answer:updated?.extractedJson?'Structured data extracted for '+doc.name+'. You can ask me about its fields, amounts, dates or tables.\n'+JSON.stringify(updated.extractedJson.structured_data||updated.extractedJson,null,2).slice(0,5000):'I could not extract structured data from '+doc.name+'. '+(updated?.jsonError||''),sources:['Uploaded Items']});
     return;
    }
   }
  }
  const result=await requestStudentBrainAI(query,targetDocId);
  reply(result);
 }catch(error){
  console.warn('Ask One reply failed:',error);
  const fallback=deterministicReminderRequest?{answer:'Reminder command process mein error aaya. Koi purana PDF/OCR result use nahi kiya gaya. Please retry karein.',sources:['Task Briefing']}:aiAnswer(query),hasFallback=Array.isArray(fallback.sources)&&fallback.sources.length>0;
  const signIn=!cloudUser?' Sign in for Gemini AI replies.':'';
  reply({answer:(hasFallback?fallback.answer+'\n\n':'')+friendlyAIError(error)+(hasFallback?'\nI have shown results from your saved workspace instead.':'')+signIn,sources:hasFallback?fallback.sources:[]});
 }finally{
  if(activeAskTurnId===userMessage.id)activeAskTurnId=null;
  chatBusy=false;
  persist();
  if(page==='ask'){render();scrollChatToBottom()}
 }
}
async function resolveAskPending(confirm){let result;if(window.OneCommands?.hasPending?.()||window.OneCommands?.hasPendingReminder?.()){result=window.OneCommands.executeCommand(confirm?'haan':'cancel');if(result?.then)result=await result}else result=await chatActionIntent(confirm?'haan':'cancel');if(result?.answer){const lastUser=[...(data.messages||[])].reverse().find(message=>message?.role==='user');data.messages.push({id:uid(),role:'assistant',content:result.answer,sources:result.sources||[],replyTo:lastUser?.id||null,createdAt:Date.now()})}persist();render();scrollChatToBottom()}
function applyAskOnePreviewEdits(button){
 const card=button?.closest('.bubble');if(!card||!pendingAction)return;
 const record=pendingAction.type==='create-record'?pendingAction.record:null;
 if(!record||!['tasks','projects','expenses','notes'].includes(pendingAction.collection)){toast('This preview cannot be edited inline yet.');return}
 const allowed=new Set(['title','name','due','reminderTime','amount','description','category','targetDate','content','person']);
 const fields=[...card.querySelectorAll('[data-one-preview-field]')];
 for(const input of fields){
  const key=input.dataset.onePreviewField;
  if(!allowed.has(key)||!(key in record))continue;
  const value=String(input.value||'').trim();
  if(!value){toast('Preview fields cannot be empty.');return}
  if(key==='amount'&&(!Number.isFinite(Number(value))||Number(value)<=0)){toast('Enter a valid amount.');return}
  if(key==='due'||key==='targetDate'){const d=new Date(value+'T12:00:00');if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value){toast('Enter a valid date (YYYY-MM-DD).');return}}
  if(key==='reminderTime'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)){toast('Enter time in 24-hour format (HH:MM).');return}
  record[key]=key==='amount'?String(Number(value)):value;
 }
 const last=[...(data.messages||[])].reverse().find(message=>message?.role==='assistant'&&message.pendingAction);
 if(last){
  const pairs=[['Action',pendingAction.collection==='expenses'?(record.kind==='income'?'Income':'Expense'):pendingAction.collection==='tasks'?(record.isReminder?'Reminder':'Task'):pendingAction.collection==='projects'?'Project':'Note'],['Name',record.title||record.name||record.description||'New record'],['Due date',record.due],['Time',record.reminderTime],['Amount',record.amount?'₹'+Number(record.amount).toLocaleString(oneMoneyPreferences().locale||undefined):'' ],['Date',record.date],['Category',record.category],['Target date',record.targetDate],['Person',record.person],['Content preview',record.content]];
  last.actionPreview={title:'Review updated preview',rows:pairs.filter(pair=>pair[1]).map(pair=>({label:pair[0],value:String(pair[1])}))};
 }
 persist();render();toast('Preview updated. Confirm only when it looks right.');
}
const oneActionLocks=new Map();
const oneMutationActions=new Set(['delete-split-bill','confirm-pending-action','delete-memory','delete-note','delete-document','delete-task','delete-project','mark-all-notifications-read','delete-notification','loan-repayment','split-settle','convert-document-json','retry-document-ocr','restore-backup','add-money-budget-extra']);
function action(name,id,extra){
 const lockKey=name+':'+String(id||'');
 if(oneMutationActions.has(name)){const until=oneActionLocks.get(lockKey)||0;if(until>Date.now())return;oneActionLocks.set(lockKey,Date.now()+900)}
 if(name!=='open-quick-add'&&name!=='quick-add-upload'&&name!=='close-quick-add')closeQuickAddMenu();const modalRoot=document.querySelector('#modal-root');if(name!=='open-quick-add'&&name!=='quick-add-upload'&&modalRoot?.querySelector('.quick-add-modal'))modalRoot.innerHTML='';const map={ 'confirm-pending-action':()=>resolveAskPending(true),'apply-ask-preview-edits':()=>applyAskOnePreviewEdits(document.activeElement?.closest?.('[data-action="apply-ask-preview-edits"]')||document.querySelector('[data-action="apply-ask-preview-edits"]')),'cancel-pending-action':()=>resolveAskPending(false),'open-quick-add':()=>openQuickAdd(),'extract-document-actions':()=>reviewOneExtractedActions('document',id),'extract-note-actions':()=>reviewOneExtractedActions('note',id),'new-knowledge-entry':()=>openForm('note'),'new-job-application':()=>openForm('jobApplication'),'new-freelance-invoice':()=>openForm('freelanceInvoice'),'new-skill-roadmap':()=>openForm('skillRoadmap'),'edit-skill-roadmap':()=>openForm('skillRoadmap',id),'delete-skill-roadmap':()=>{if(confirm('Delete this skill roadmap?')){data.skillRoadmaps=(data.skillRoadmaps||[]).filter(x=>x.id!==id);persist();render();toast('Skill roadmap deleted')}},'edit-freelance-invoice':()=>openForm('freelanceInvoice',id),'delete-freelance-invoice':()=>{if(confirm('Delete this invoice?')){data.freelanceInvoices=(data.freelanceInvoices||[]).filter(x=>x.id!==id);persist();render();toast('Invoice deleted')}},'edit-job-application':()=>openForm('jobApplication',id),'delete-job-application':()=>{if(confirm('Delete this job application?')){data.jobApplications=(data.jobApplications||[]).filter(x=>x.id!==id);persist();render();toast('Application deleted')}},'quick-add-upload':()=>openUploadForm(),'close-quick-add':()=>closeQuickAddMenu(),'new-note':()=>openForm('note'),'record-note-voice':()=>recordNoteVoice(),'new-memory':()=>openMemoryForm(),'edit-memory':()=>openMemoryForm(id),'delete-memory':()=>{if(confirm('Delete this saved memory?')){data.memories=(data.memories||[]).filter(m=>m.id!==id);persist();render();toast('Memory deleted')}},'go-memory':()=>{page='memory';render()},'voice-quick-command':()=>{if(window.startStudentBrainListening)window.startStudentBrainListening();else toast('Voice assistant is loading. Try again.');},'edit-note':()=>openForm('note',id),'delete-note':()=>confirmDelete('notes',id),'delete-document':()=>{if(confirm('Delete this document and its saved file?'))deleteFile(id).then(()=>{render();toast('Document deleted')})},'open-uploaded-file':()=>openUploadedFile(id,false),'download-uploaded-file':()=>openUploadedFile(id,true),'rename-uploaded-file':()=>{const file=(data.documents||[]).find(item=>item.id===id);if(!file)return;editing=id;formType='fileRename';modal('Rename file',field('Naam','name',file.name,'text',{required:true,full:true})+field('Tags / Keywords','tags',(file.tags||[]).join(', '),'text',{full:true})+field('Note','note',file.note||'','textarea',{full:true}),'Save changes')},'delete-uploaded-file':()=>{if(confirm('Delete this file?'))deleteFile(id).then(()=>{render();toast('File deleted')})},'toggle-document-pin':()=>{const doc=(data.documents||[]).find(d=>d.id===id);if(doc){doc.pinned=!doc.pinned;doc.pinnedAt=doc.pinned?Date.now():null;persist();render();toast(doc.pinned?'Document pinned':'Document unpinned')}},'confirm-expiry-candidate':()=>{const doc=(data.documents||[]).find(d=>d.id===id),candidate=doc?.expiryCandidates?.[Number(extra)];if(!doc||!candidate)return;if(!confirm('One found a possible expiry date: '+dateFmt(candidate.date)+(candidate.page?' on page '+candidate.page:'')+'.\n\nSource: '+candidate.line+'\n\nUse this date for reminders?'))return;doc.expiresOn=candidate.date;doc.expiryDateSource={line:candidate.line,page:candidate.page,confirmedAt:Date.now()};doc.expiryReminderDays=[30,7,1,0];persist();render();toast('Expiry date confirmed. Reminders enabled.')},'save-document-expiry':()=>{const doc=(data.documents||[]).find(d=>d.id===id),value=document.querySelector('#document-expiry-'+CSS.escape(id))?.value||'',lead=Number(document.querySelector('#document-expiry-reminder-'+CSS.escape(id))?.value??7);if(!doc)return;if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value)){toast('Choose a valid expiry date');return}doc.expiresOn=value||null;doc.expiryReminderDays=[Math.max(0,Math.min(365,lead))];persist();render();toast(value?'Document expiry and reminder saved':'Expiry date cleared')},'connect-document-note':()=>{const doc=(data.documents||[]).find(d=>d.id===id),noteId=document.querySelector('[data-document-note-select="'+CSS.escape(id)+'"]')?.value;if(!doc||!noteId){toast('Choose a note first');return}doc.relatedNoteIds=Array.isArray(doc.relatedNoteIds)?doc.relatedNoteIds:[];if(!doc.relatedNoteIds.includes(noteId))doc.relatedNoteIds.push(noteId);persist();render();toast('Related note connected')},'connect-document-project':()=>{const doc=(data.documents||[]).find(d=>d.id===id),projectId=document.querySelector('[data-document-project-select="'+CSS.escape(id)+'"]')?.value;if(!doc||!projectId){toast('Choose a project first');return}if(!(data.projects||[]).some(p=>p.id===projectId)){toast('Project not found');return}doc.projectId=projectId;doc.updated=Date.now();persist();render();toast('Document connected to project')},'open-vault-result':()=>openVaultResult(id),'open-universal-result':()=>openUniversalSearchResult(id),'refresh-document-summary':async()=>{const doc=(data.documents||[]).find(d=>d.id===id);if(!doc)return;if(!String(doc.extractedText||'').trim()){toast('No extracted text available. Retry OCR first.');return}await autoProcessDocumentInsights(id);doc.summaryRefreshedAt=Date.now();persist();render();toast('AI summary and detected insights refreshed')},'retry-document-ocr':()=>retryDocumentOCR(id),'convert-document-json':()=>convertDocumentToJSON(id),'copy-document-json':()=>copyDocumentJSON(id),'download-document-json':()=>downloadDocumentJSON(id),'save-document-json':()=>{const doc=(data.documents||[]).find(d=>d.id===id);if(doc?.extractedJson){doc.jsonSavedToKnowledge=true;doc.jsonSavedAt=Date.now();doc.jsonStatus='saved_to_knowledge';persist();render();toast('JSON saved to My Knowledge')}else toast('Convert to JSON first')},'ask-document':()=>askDocument(id),'new-task':()=>{openForm('task');if(window.plannerSelectedDate){const dueField=document.querySelector('#edit-form [name=due]');if(dueField)dueField.value=window.plannerSelectedDate}},'enable-reminders':()=>enableTaskReminders(),'show-daily-briefing':()=>{const panel=document.querySelector('#daily-briefing-panel');if(!panel)return;const open=panel.hidden;panel.hidden=!open;panel.style.display=open?'block':'none';const trigger=document.querySelector('[data-action="show-daily-briefing"]');trigger?.setAttribute('aria-expanded',open?'true':'false');if(open){panel.setAttribute('tabindex','-1');requestAnimationFrame(()=>{panel.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});panel.focus({preventScroll:true})})}},'open-notifications':()=>notificationCentre(),'snooze-task-10':()=>snoozeTaskReminder(id,10),'snooze-task-60':()=>snoozeTaskReminder(id,60),'snooze-task-1440':()=>snoozeTaskReminder(id,1440),'reschedule-notification-task':()=>openForm('task',id),'complete-notification-task':()=>{const task=(data.tasks||[]).find(t=>t.id===id);if(task&&!task.done){completeTaskRecord(task);(data.notifications||[]).filter(n=>n.taskId===id).forEach(n=>n.read=true);persist();notificationCentre();toast(task.repeatRule&&task.repeatRule!=='none'?'Occurrence complete · next reminder scheduled':'Reminder marked complete')}},'open-notification-note':()=>{const item=(data.notifications||[]).find(x=>x.id===id);if(item?.relatedId){const note=(data.notes||[]).find(n=>n.id===item.relatedId);if(note){document.querySelector('#modal-root').innerHTML='';page='notes';window.noteQuery=note.title||'';render();requestAnimationFrame(()=>document.querySelector('.note-card')?.scrollIntoView({behavior:'smooth',block:'center'}));}}},'open-notification-document':()=>{const item=(data.notifications||[]).find(x=>x.id===id);if(item?.relatedId){document.querySelector('#modal-root').innerHTML='';page='vault';render();requestAnimationFrame(()=>document.querySelector('#vault-document-'+CSS.escape(item.relatedId))?.scrollIntoView({behavior:'smooth',block:'center'}));}},'mark-notification-read':()=>{const item=(data.notifications||[]).find(x=>x.id===id);if(item){item.read=true;persist();notificationCentre();}},'delete-notification':()=>{const before=(data.notifications||[]).length;data.notifications=(data.notifications||[]).filter(x=>x.id!==id);if(data.notifications.length!==before){persist();updateNotificationBell();notificationCentre();toast('Notification deleted')}},'mark-all-notifications-read':()=>{(data.notifications||[]).forEach(item=>item.read=true);persist();notificationCentre();},'open-notification-task':()=>{const item=(data.notifications||[]).find(x=>x.id===id);if(item?.taskId){const task=data.tasks.find(t=>t.id===item.taskId);if(task){document.querySelector('#modal-root').innerHTML='';page='planner';window.plannerView='All';render();requestAnimationFrame(()=>document.querySelector('[data-action="edit-task"][data-id="'+CSS.escape(task.id)+'"]')?.scrollIntoView({behavior:'smooth',block:'center'}));}}},'share-task-whatsapp':()=>shareTaskReminder(id,'whatsapp'),'share-task-telegram':()=>shareTaskReminder(id,'telegram'),'share-task-copy':()=>shareTaskReminder(id,'copy'),'save-money-balance':()=>{const raw=document.querySelector('#money-current-balance')?.value;if(raw===''||raw===undefined||!Number.isFinite(Number(raw))||Number(raw)<0){toast('Enter a valid available balance');return}data.moneySettings=data.moneySettings||{};data.moneySettings.currentBalance=Number(raw);data.moneySettings.currentBalanceUpdatedAt=Date.now();data.moneySettings.updated=Date.now();persist();render();toast('Available balance saved')},'add-upcoming-bill':()=>{const name=String(document.querySelector('#upcoming-bill-name')?.value||'').trim(),amount=Number(document.querySelector('#upcoming-bill-amount')?.value),dueDate=document.querySelector('#upcoming-bill-date')?.value||'';if(!name||!Number.isFinite(amount)||amount<=0||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)){toast('Enter bill name, valid amount and due date');return}data.upcomingBills=Array.isArray(data.upcomingBills)?data.upcomingBills:[];data.upcomingBills.push({id:uid(),name,amount,dueDate,paid:false,created:Date.now()});persist();render();toast('Upcoming bill added')},'toggle-upcoming-bill':()=>{const bill=(data.upcomingBills||[]).find(b=>b.id===id);if(bill){bill.paid=!bill.paid;persist();render();toast(bill.paid?'Bill marked paid':'Bill marked unpaid')}},'delete-upcoming-bill':()=>{data.upcomingBills=(data.upcomingBills||[]).filter(b=>b.id!==id);persist();render();toast('Upcoming bill removed')},'save-money-budget':async()=>{const amount=Number(document.querySelector('#money-budget-amount')?.value||0),month=window.expenseMonth||today().slice(0,7);if(!Number.isFinite(amount)||amount<=0){toast('Enter a valid monthly budget');return}if(cloudReady&&cloudUser&&navigator.onLine){const ownerId=cloudUser.id;const {data:remoteRow,error:remoteError}=await cloudClient.from('user_workspaces').select('workspace_data').eq('user_id',ownerId).maybeSingle();if(remoteError){setCloudMode('error','Could not verify the latest cloud budget. Your change was not applied.');toast('Could not check the latest cloud budget. Please retry.');return}if(ownerId!==cloudUser?.id)return;if(remoteRow?.workspace_data)data=mergeWorkspaceSnapshots(data,remoteRow.workspace_data)}data.moneyBudgets=Array.isArray(data.moneyBudgets)?data.moneyBudgets:[];const existing=data.moneyBudgets.find(x=>x.month===month);data.moneySettings=data.moneySettings&&typeof data.moneySettings==='object'?data.moneySettings:{};const remoteStamp=workspaceTimestamp(data.moneySettings.baseMonthlyBudgetUpdatedAt),existingStamp=workspaceTimestamp(existing?.updated),savedAt=Math.max(Date.now(),remoteStamp+1,existingStamp+1);if(month===today().slice(0,7)){data.moneySettings.baseMonthlyBudget=amount;data.moneySettings.baseMonthlyBudgetUpdatedAt=savedAt}if(existing){existing.id=existing.id||'budget-'+month;existing.amount=amount;existing.updated=savedAt}else data.moneyBudgets.push({id:'budget-'+month,month,amount,adjustments:[],updated:savedAt});const localSave=await persist();if(cloudReady&&cloudUser)await queueCloudSave();render();if(cloudReady&&cloudUser&&cloudMode!=='synced')toast('Budget saved on this device; cloud sync is pending');else toast(localSave?.localSaved===false?'Budget could not be saved locally. Check browser storage.':'Base monthly budget saved')},'delete-money-budget-extra':()=>{const month=window.expenseMonth||today().slice(0,7),budget=(data.moneyBudgets||[]).find(x=>x.month===month),adjustments=Array.isArray(budget?.adjustments)?budget.adjustments:[],index=adjustments.findIndex(x=>x.id===id);if(!budget||index<0){toast('Extra budget entry not found');return}if(!confirm('Remove this extra budget amount?'))return;adjustments.splice(index,1);budget.updated=Date.now();persist();render();toast('Extra budget amount removed')},'add-money-budget-extra':async()=>{const amount=Number(document.querySelector('#money-budget-extra-amount')?.value||0),purpose=String(document.querySelector('#money-budget-extra-purpose')?.value||'').trim(),month=window.expenseMonth||today().slice(0,7);if(!Number.isFinite(amount)||amount<=0||!purpose){toast('Enter the extra amount and its purpose');return}data.moneyBudgets=Array.isArray(data.moneyBudgets)?data.moneyBudgets:[];let budget=data.moneyBudgets.find(x=>x.month===month);if(!budget){const inheritedBase=month===today().slice(0,7)?Math.max(0,Number(data.moneySettings?.baseMonthlyBudget)||0):0;budget={id:'budget-'+month,month,amount:inheritedBase,adjustments:[],updated:Date.now()};data.moneyBudgets.push(budget)}budget.adjustments=Array.isArray(budget.adjustments)?budget.adjustments:[];budget.adjustments.push({id:uid(),amount,purpose:purpose.slice(0,80),source:'manual',created:Date.now()});budget.updated=Date.now();const saved=await persist();render();if(saved?.localSaved===false)toast('Extra amount could not be saved locally. Check browser storage.');else toast('Extra money added to this month’s budget')},'new-study':()=>openForm('study'),'edit-task':()=>openForm('task',id),'delete-task':()=>confirmDelete('tasks',id),'new-project':()=>openForm('project'),'edit-project':()=>openForm('project',id),'add-project-milestone':()=>{const project=(data.projects||[]).find(item=>item.id===id),input=document.querySelector('#project-milestone-'+CSS.escape(id)),title=String(input?.value||'').trim();if(!project||!title){toast('Enter a milestone name');return}project.milestones=Array.isArray(project.milestones)?project.milestones:[];if(project.milestones.length>=30){toast('A project can have up to 30 milestones');return}if(project.milestones.some(item=>String(item.title||'').trim().toLowerCase()===title.toLowerCase())){toast('This milestone already exists');return}project.milestones.push({id:uid(),title:title.slice(0,120),done:false,created:Date.now()});project.updated=Date.now();persist();render();toast('Milestone added')},'toggle-project-milestone':()=>{const project=(data.projects||[]).find(item=>item.id===id),milestone=project?.milestones?.[Number(extra)];if(!milestone)return;milestone.done=!!document.querySelector('.project-milestone-row input[data-index="'+Number(extra)+'"]')?.checked;milestone.completedAt=milestone.done?Date.now():null;project.updated=Date.now();persist();render()},'delete-project-milestone':()=>{const project=(data.projects||[]).find(item=>item.id===id),index=Number(extra);if(!project||!Array.isArray(project.milestones)||!Number.isInteger(index)||index<0||index>=project.milestones.length)return;if(!confirm('Delete this milestone?'))return;project.milestones.splice(index,1);project.updated=Date.now();persist();render();toast('Milestone deleted')},'new-expense':()=>{openForm('expense');if(id&&['lent','borrowed'].includes(id)){const kindField=document.querySelector('#edit-form [name=kind]');if(kindField)kindField.value=id;const categoryField=document.querySelector('#edit-form [name=category]');if(categoryField)categoryField.value='Loans & Repayments'}},'loan-repayment':()=>{const person=id,hasLent=data.expenses.some(e=>normalizeLoanPerson(e.person)===normalizeLoanPerson(person)&&e.kind==='lent');openForm('expense');const kindField=document.querySelector('#edit-form [name=kind]');if(kindField)kindField.value=hasLent?'lent_repayment':'borrowed_repayment';const personField=document.querySelector('#edit-form [name=person]');if(personField)personField.value=person;const categoryField=document.querySelector('#edit-form [name=category]');if(categoryField)categoryField.value='Repayment';const descriptionField=document.querySelector('#edit-form [name=description]');if(descriptionField)descriptionField.value=(hasLent?'Received from ':'Repaid to ')+person},'loan-person-history':()=>{window.loanPersonFilter=id;page='loans';render();document.querySelector('.loan-history-title')?.scrollIntoView({behavior:'smooth'})},'loan-clear-filter':()=>{window.loanPersonFilter='';render()},'expense-quick-action':()=>{if(id==='all'){window.expenseMonth='';render();return}openForm('expense');const typeField=document.querySelector('#edit-form [name=kind]');if(typeField){typeField.value=id;typeField.dispatchEvent(new Event('change',{bubbles:true}))}const descriptionField=document.querySelector('#edit-form [name=description]');if(descriptionField){descriptionField.focus();descriptionField.setSelectionRange?.(0,descriptionField.value.length)}const categoryField=document.querySelector('#edit-form [name=category]');if(categoryField&&id.includes('repayment'))categoryField.value='Repayment';const personField=document.querySelector('#edit-form [name=person]');if(personField&&id!=='expense')personField.placeholder='Who was the money for/from?'},'edit-expense':()=>openForm('expense',id),'delete-expense':()=>confirmDelete('expenses',id),'delete-split-bill':()=>deleteSplitBill(id),'split-repeat-next':()=>createNextMonthlySplitBill(id),'delete-study':()=>{data.studySessions=(data.studySessions||[]).filter(x=>x.id!==id);persist();render();toast('Study session removed')},'planner-view':()=>{window.plannerView=id;render();requestAnimationFrame(()=>document.querySelector('.planner-view-heading')?.scrollIntoView({behavior:'smooth',block:'start'}))},'planner-category':()=>{window.plannerCategoryFilter=id;window.plannerView='All';render()},'planner-date':()=>{window.plannerSelectedDate=id;render();document.querySelector('.planner-selected-date')?.scrollIntoView({behavior:'smooth',block:'nearest'})},'planner-month':()=>{const base=window.plannerMonth||today().slice(0,7);if(id==='today')window.plannerMonth=today().slice(0,7);else{const [year,month]=base.split('-').map(Number),next=new Date(year,month-1+(id==='next'?1:-1),1);window.plannerMonth=next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0')}window.plannerSelectedDate=null;render()},'select-habit-calendar':()=>{window.habitCalendarHabitId=id;render()},'habit-calendar-month':()=>{const base=window.habitCalendarMonth||today().slice(0,7),[year,month]=base.split('-').map(Number),next=new Date(year,month-1+(id==='next'?1:-1),1);window.habitCalendarMonth=next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0');render()},'use-habit-freeze':()=>{const habit=(data.habits||[]).find(h=>h.id===id),date=String(extra||'');if(!habit||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>=today()||!habitScheduledOn(habit,date)||habitDateKeys(habit).includes(date)||habitIsFrozen(habit,date)){toast('This day is not eligible for a streak freeze');return}const month=date.slice(0,7);if(habitFreezeDates(habit).some(item=>(item.month||item.date.slice(0,7))===month)){toast('This habit already used its monthly freeze');return}if(!confirm('Use this month’s streak freeze for '+dateFmt(date)+'? This protects the streak but does not add a completed check-in.'))return;habit.streakFreezes=[...habitFreezeDates(habit),{date,month,createdAt:Date.now()}];habit.updatedAt=Date.now();persist();render();toast('Streak protected. Check-in history remains unchanged.')},'add-habit':()=>{const input=document.querySelector('#habit-new-title'),title=String(input?.value||'').trim();if(!title){toast('Enter a habit name');return}data.habits=Array.isArray(data.habits)?data.habits:[];if(data.habits.length>=50){toast('You can track up to 50 habits');return}if(data.habits.some(h=>String(h.title||h.name||'').trim().toLowerCase()===title.toLowerCase())){toast('This habit already exists');return}const form=document.querySelector('#habit-add-form'),schedule=form?.elements.schedule?.value||'daily',reminderTime=form?.elements.reminderTime?.value||'08:00',remindersEnabled=!!form?.elements.remindersEnabled?.checked;data.habits.push({id:uid(),title:title.slice(0,80),frequency:'daily',schedule,reminderTime,remindersEnabled,completedDates:[],createdAt:Date.now(),updatedAt:Date.now()});persist();render();toast('Habit added')},'toggle-habit-today':()=>{const habit=(data.habits||[]).find(h=>h.id===id);if(!habit)return;const dates=habitDateKeys(habit),key=today();habit.completedDates=dates.includes(key)?dates.filter(d=>d!==key):[...dates,key].sort();habit.updatedAt=Date.now();persist();render();toast(habit.completedDates.includes(key)?'Habit checked in':'Today check-in removed')},'delete-habit':()=>{const habit=(data.habits||[]).find(h=>h.id===id);if(!habit)return;if(!confirm('Delete this habit and its check-in history?'))return;data.habits=data.habits.filter(h=>h.id!==id);persist();render();toast('Habit deleted')},'go-habits':()=>{page='habits';render()},'go-ask':()=>{page='ask';render()},'toggle-task-section':()=>{window.taskSectionExpanded=(window.taskSectionExpanded||'open')===id?'':id;render();},'load-more-collection':()=>{window.oneCollectionLimits=window.oneCollectionLimits||{};window.oneCollectionLimits[id]=(Number(window.oneCollectionLimits[id])||ONE_COLLECTION_BATCH)+ONE_COLLECTION_BATCH;render();},'go-planner':()=>{page='planner';window.plannerView='All';render()},'go-udhaar':()=>{page='expenses';window.moneyTab='udhaar';render()},'go-split-bills':()=>{page='expenses';window.moneyTab='split';render()},'go-money-reports':()=>{page='expenses';window.moneyTab='reports';window.expenseMonth=today().slice(0,7);render()},'go-knowledge':()=>{page='knowledge';render()},'toggle-task':()=>{let t=data.tasks.find(x=>x.id===id);if(!t)return;if(t.done){t.done=false;delete t.completedAt;t.updated=Date.now()}else completeTaskRecord(t);persist();render();toast(t.done?'Task marked complete':(t.repeatRule&&t.repeatRule!=='none'?'Next occurrence scheduled':'Task moved back to open tasks'))},'all-expenses':()=>{window.expenseMonth='';render()},'export-data':()=>exportData(),'restore-data':()=>restoreData(),'clear-data':()=>clearData(),'close-modal':()=>{window.oneActionReview=null;document.querySelector('#modal-root').innerHTML='';closeQuickAddMenu();document.querySelector('.floating-create-button')?.classList.remove('is-hidden')}};const result=map[name]?.();
 if(oneMutationActions.has(name)&&result&&typeof result.then==='function')return result.finally(()=>oneActionLocks.delete(lockKey));
 if(oneMutationActions.has(name))setTimeout(()=>{if((oneActionLocks.get(lockKey)||0)<=Date.now())oneActionLocks.delete(lockKey)},950);
 return result}
function confirmDelete(key,id){const item=data[key].find(x=>x.id===id);if(!item)return;if(confirm(`Delete "${item.title||item.name||item.description}"? This cannot be undone.`)){data[key]=data[key].filter(x=>x.id!==id);persist();render();toast('Deleted')}}
function exportData(){try{const payload={app:'Student Brain',backupVersion:1,exportedAt:new Date().toISOString(),data:migrateData(data)},blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='student-brain-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup downloaded')}catch(err){console.warn("Operation failed; diagnostic details redacted.");toast('Could not create backup. Check browser storage and try again.')}}
function sanitizeBackupValue(value,depth=0){
 if(depth>24)throw Error('Backup nesting is too deep.');
 if(value===null||typeof value==='boolean'||typeof value==='number')return value;
 if(typeof value==='string'){if(value.length>2*1024*1024)throw Error('A backup field is too large.');return value}
 if(Array.isArray(value)){if(value.length>50000)throw Error('Backup contains too many records.');return value.map(item=>sanitizeBackupValue(item,depth+1))}
 if(typeof value==='object'){
  const out=Object.create(null);
  for(const [key,item] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))continue;if(key.length>160)continue;out[key]=sanitizeBackupValue(item,depth+1)}
  return out;
 }
 throw Error('Backup contains an unsupported data type.');
}
function parseBackupPayload(parsed){
 const clean=sanitizeBackupValue(parsed);
 const payload=clean?.app==='Student Brain'&&clean?.data?clean.data:clean;
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||!Array.isArray(payload.notes)||!Array.isArray(payload.tasks))throw Error('This file is not a valid One backup.');
 const collections=['notes','tasks','projects','routines','people','expenses','moneyBudgets','messages','studySessions','documents','memories','notifications','followUps','habits','focusSessions','categoryBudgets'];
 for(const key of collections){
  if(payload[key]!==undefined&&!Array.isArray(payload[key]))throw Error('Backup data looks damaged ('+key+'). No data was changed.');
  if(Array.isArray(payload[key])&&payload[key].some(record=>!record||typeof record!=='object'||Array.isArray(record)))throw Error('Backup contains an invalid '+key+' record.');
 }
 if(payload.aiPrivacy!==undefined&&(!payload.aiPrivacy||typeof payload.aiPrivacy!=='object'||Array.isArray(payload.aiPrivacy)||Object.values(payload.aiPrivacy).some(value=>typeof value!=='boolean')))throw Error('Backup AI privacy settings are invalid.');
 return migrateData(payload);
}
function updateRestorePreview(){
 const file=document.querySelector('#restore-file')?.files?.[0],preview=document.querySelector('#restore-preview');if(!preview)return;
 if(!file){preview.textContent='No backup selected. Current workspace data will remain unchanged until you confirm.';return}
 if(file.size>20*1024*1024){preview.textContent='File exceeds the 20 MB restore limit. No data has changed.';return}if(file.type&&file.type!=='application/json'&&!/\.json$/i.test(file.name)){preview.textContent='Choose a JSON backup file. No data has changed.';return}
 const reader=new FileReader();
 reader.onload=()=>{try{const parsed=JSON.parse(reader.result),payload=parseBackupPayload(parsed);preview.textContent='Valid backup · '+(parsed?.exportedAt?'Created '+new Date(parsed.exportedAt).toLocaleString():'No export date')+' · '+payload.notes.length+' notes · '+payload.tasks.length+' tasks · '+payload.expenses.length+' money records. Restore replaces current data after confirmation.'}catch(err){preview.textContent=(err.message||'Invalid backup')+' No data has changed.'}};
 reader.onerror=()=>{preview.textContent='Could not read this file. Select it again.'};reader.readAsText(file);
}
function restoreData(){
 const f=document.querySelector('#restore-file')?.files?.[0];if(!f){toast('Choose a JSON backup first');return}
 if(f.size>20*1024*1024){toast('Backup too large (20 MB maximum)');return}if(f.type&&f.type!=='application/json'&&!/\.json$/i.test(f.name)){toast('Choose a JSON backup file');return}
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const parsed=JSON.parse(reader.result),next=parseBackupPayload(parsed);
   const exportedAt=parsed?.exportedAt&&Number.isFinite(Date.parse(parsed.exportedAt))?new Date(parsed.exportedAt).toLocaleString():null;
   if(!confirm('Restore '+(exportedAt?'backup from '+exportedAt:'this backup')+' and replace current workspace data? A recovery snapshot of the current workspace will be saved first.'))return;
   const key=workspaceStorageKey(),snapshotKey=key+'-pre-restore',lastGoodKey=key+'-last-good';
   const previousRaw=localStorage.getItem(key),previousSnapshot=localStorage.getItem(snapshotKey),previousLastGood=localStorage.getItem(lastGoodKey);
   const recoveryRaw=JSON.stringify(migrateData(data)),nextRaw=JSON.stringify(next);
   try{
    // Persist recovery copy first. Do not swap the in-memory workspace until
    // both durable localStorage records have been written successfully.
    localStorage.setItem(snapshotKey,recoveryRaw);
    localStorage.setItem(key,nextRaw);
    localStorage.setItem(lastGoodKey,nextRaw);
   }catch(storageError){
    // Best-effort rollback in reverse order; remove the new snapshot first
    // so the previous workspace can be restored even near the quota limit.
    try{if(previousSnapshot===null)localStorage.removeItem(snapshotKey);else localStorage.setItem(snapshotKey,previousSnapshot)}catch(_){}
    try{if(previousRaw===null)localStorage.removeItem(key);else localStorage.setItem(key,previousRaw)}catch(_){}
    try{if(previousLastGood===null)localStorage.removeItem(lastGoodKey);else localStorage.setItem(lastGoodKey,previousLastGood)}catch(_){}
    throw Error('Restore could not be saved because browser storage is full or unavailable. Your current workspace was kept; free browser storage and try again.');
   }
   data=next;
   if(cloudReady&&cloudUser)setCloudMode(navigator.onLine?'syncing':'offline');
   else setCloudMode('offline','Guest data is saved on this device. Sign in to sync across devices.');
   saveWorkspaceSnapshot(data).catch(err=>{console.warn("Operation failed; diagnostic details redacted.");window.studentBrainStorageHealth={state:'warning',message:err.message||'IndexedDB copy failed'}});
   if(cloudReady&&cloudUser)queueCloudSave();
   page='overview';render();toast('Backup restored. Previous data is saved as a recovery snapshot.');
  }catch(err){console.warn("Operation failed; diagnostic details redacted.");toast(err.message||'Invalid backup file')}
 };
 reader.onerror=()=>toast('Could not read backup file. Try selecting it again.');reader.readAsText(f);
}
function clearData(){if(confirm('Delete all Student Brain data saved in this browser? Export first if you need a backup.')){data=starter();persist();render();toast('Local data cleared')}}
window.addEventListener('one:bank-import',event=>{const rows=Array.isArray(event.detail?.rows)?event.detail.rows:[];let added=0,skipped=0;const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');const existing=new Set((data.expenses||[]).map(x=>[String(x.date||''),norm(x.description),Number(x.amount||0).toFixed(2),x.kind||'expense'].join('|')));for(const row of rows){const description=String(row.description||'').trim(),date=String(row.date||''),amount=Number(row.amount);if(!description||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(amount)||amount<=0){skipped++;continue}const kind=row.kind==='income'?'income':'expense',fingerprint=[date,norm(description),amount.toFixed(2),kind].join('|');if(existing.has(fingerprint)){skipped++;continue}existing.add(fingerprint);data.expenses.push({id:uid(),description,amount:String(amount),kind,category:String(row.category||'Other'),date,source:'bank-csv',created:Date.now(),updated:Date.now()});added++;}if(added){persist();render()}toast(added+' transaction(s) imported'+(skipped?', '+skipped+' skipped (duplicates or invalid)':''));});
document.addEventListener('click',e=>{const searchFilter=e.target.closest('[data-action="filter-universal-search"]');if(searchFilter){window.oneUniversalSearchType=searchFilter.dataset.type||'All';const panel=document.querySelector('.universal-search-results-panel'),results=universalSearchResults(window.oneUniversalSearchQuery||'');if(panel)panel.innerHTML='<div class="universal-search-section-head"><div><span class="eyebrow">MATCHING ITEMS</span><h2>Search results</h2></div><span class="universal-search-total">'+results.totalMatches+' found</span></div>'+universalSearchResultMarkup(window.oneUniversalSearchQuery||'');return}if(e.target.closest('#quick-capture-voice')){quickCaptureVoice();return}const importOriginals=e.target.closest('[data-action="import-original-files"]');if(importOriginals){importOriginalFiles().catch(()=>toast('Could not restore this ZIP backup.'));return}const exportOriginals=e.target.closest('[data-action="export-original-files"]');if(exportOriginals){exportOriginalFiles().catch(()=>toast('Could not export original files. Check available device storage and try again.'));return}const storageRefresh=e.target.closest('[data-action="refresh-device-storage"]');if(storageRefresh){refreshDeviceStorageStatus();return}const storageProtect=e.target.closest('[data-action="protect-device-storage"]');if(storageProtect){requestPersistentDeviceStorage();return}const moreToggle=e.target.closest('[data-action="toggle-more-nav"]');if(moreToggle){const panel=document.querySelector('#one-more-nav');if(panel){panel.hidden=!panel.hidden;moreToggle.setAttribute('aria-expanded',String(!panel.hidden))}return}if(e.target.closest('#one-more-nav')||e.target.closest('.mobile-nav')){const panel=document.querySelector('#one-more-nav');if(panel)panel.hidden=true;document.querySelector('[data-action="toggle-more-nav"]')?.setAttribute('aria-expanded','false')}const replay=e.target.closest('[data-one-command-replay]');if(replay){const q=replay.dataset.oneCommandReplay||'';const input=document.querySelector('#chat-input');if(input)input.value=q;sendChat(q);return}const moneyPage=e.target.closest('[data-money-page]');if(moneyPage){e.preventDefault();page=moneyPage.dataset.moneyPage;history.pushState({sbPage:page},'',moneyPage.getAttribute('href'));render();return}const moneyTab=e.target.closest('[data-money-tab]');if(moneyTab){const target=moneyTab.dataset.moneyTab==='split'?'splitBills':moneyTab.dataset.moneyTab;page=target;history.pushState({sbPage:page},'','/'+(ONE_PAGE_PATHS[page]||page)+'/');render();return}const copyButton=e.target.closest('[data-copy-message]');if(copyButton){const index=Number(copyButton.dataset.copyMessage);const message=data.messages[index];if(message){const value=String(message.content||'');if(navigator.clipboard?.writeText){navigator.clipboard.writeText(value).then(()=>toast('Message copied')).catch(()=>toast('Could not copy message'));}else{const temp=document.createElement('textarea');temp.value=value;temp.style.position='fixed';temp.style.opacity='0';document.body.appendChild(temp);temp.select();try{document.execCommand('copy');toast('Message copied')}catch(_){toast('Could not copy message')}temp.remove();}}return}const choice=e.target.closest('[data-choice-name]');if(choice){const form=choice.closest('form');const input=form?.querySelector('[name="'+choice.dataset.choiceName+'"]');if(input){input.value=choice.dataset.choiceValue;choice.parentElement.querySelectorAll('[data-choice-name="'+choice.dataset.choiceName+'"]').forEach(option=>{const selected=option===choice;option.classList.toggle('is-selected',selected);option.setAttribute('aria-pressed',selected?'true':'false')})}return}if(e.target.closest('.create-radial-backdrop')){e.preventDefault();closeQuickAddMenu();return}const backdrop=e.target.closest('.modal-backdrop');if(backdrop&&e.target===backdrop){e.preventDefault();e.stopPropagation();action('close-modal');return}if(e.target.closest('.modal')){const modalAction=e.target.closest('[data-action]');if(modalAction){e.preventDefault();e.stopPropagation();action(modalAction.dataset.action,modalAction.dataset.id);return}return}const close=e.target.closest('[data-action="close-modal"]');if(close){e.preventDefault();e.stopPropagation();action('close-modal');return}if(e.target.closest('.modal'))return;const pg=e.target.closest('[data-page]');if(pg){document.querySelector('#modal-root').innerHTML='';page=pg.dataset.page;history.pushState({sbPage:page},'',location.href);render();return}const splitSettle=e.target.closest('[data-action="split-settle"]');if(splitSettle){recordSplitPayment(splitSettle.dataset.id,splitSettle.dataset.person||'');return}const splitShare=e.target.closest('[data-action="split-share-whatsapp"]');if(splitShare){shareSplitBillWhatsApp(splitShare.dataset.id);return}const splitUpi=e.target.closest('[data-action="split-copy-upi"]');if(splitUpi){copySplitBillUpi(splitUpi.dataset.id,splitUpi.dataset.person,Number(splitUpi.dataset.amount||0));return}const recapShare=e.target.closest('[data-action="share-monthly-recap"]');if(recapShare){const recap=recapShare.dataset.recap||'';if(navigator.share){navigator.share({title:'My OneBuddy monthly recap',text:recap}).catch(()=>{});}else if(navigator.clipboard?.writeText){navigator.clipboard.writeText(recap).then(()=>toast('Monthly recap copied')).catch(()=>toast('Could not copy recap'));}else{const field=document.createElement('textarea');field.value=recap;document.body.appendChild(field);field.select();try{document.execCommand('copy');toast('Monthly recap copied')}catch(_){toast('Could not copy recap')}field.remove()}return}const a=e.target.closest('[data-action]');if(a){action(a.dataset.action,a.dataset.id,a.dataset.minutes??a.dataset.index);return}const q=e.target.closest('[data-question]');if(q){sendChat(q.dataset.question);return}});

document.addEventListener('submit',e=>{if(e.target.id==='wellness-checkin-form'){e.preventDefault();saveWellnessCheckin(e.target);return}if(e.target.id==='habit-add-form'){e.preventDefault();action('add-habit');return}if(e.target.id==='split-bill-form'){e.preventDefault();saveSplitBill(e.target);return}if(e.target.id==='edit-form'){if(e.target.dataset.oneSubmitting==='true'){e.preventDefault();return}e.target.dataset.oneSubmitting='true';const submitButton=e.target.querySelector('.modal-save-button');if(submitButton){submitButton.disabled=true;submitButton.textContent='Saving…'}}if(e.target.id==='edit-form'&&window.oneActionReview&&e.target.querySelector('[name="oneActionPick"]')){e.preventDefault();saveOneExtractedActions(e.target);return}if(e.target.id==='home-quick-note-form'){e.preventDefault();const fd=new FormData(e.target),content=String(fd.get('content')||'').trim(),title=String(fd.get('title')||'').trim();if(!content){toast('Write something first');return}data.notes.push({id:uid(),title:title||'Quick note',content,subject:'Quick note',tags:'quick capture',created:Date.now(),updated:Date.now()});persist();e.target.reset();toast('Note saved to One');return}if(e.target.id==='edit-form'){try{saveForm(e)}catch(error){e.target.dataset.oneSubmitting='false';const button=e.target.querySelector('.modal-save-button');if(button){button.disabled=false;button.textContent='Save changes'}throw error}}if(e.target.id==='chat-form'){e.preventDefault();const i=document.querySelector('#chat-input');const message=i?.value||'';if(i)i.value='';sendChat(message);}if(e.target.id==='home-brain-search'){e.preventDefault();const q=document.querySelector('#home-brain-query')?.value.trim();page='ask';render();if(q)sendChat(q);else document.querySelector('#chat-input')?.focus()}});
const oneSearchDebounceTimers=new Map();
function scheduleOneSearchRender(key,callback,delay=180){
 const previous=oneSearchDebounceTimers.get(key);if(previous)clearTimeout(previous);
 const timer=setTimeout(()=>{oneSearchDebounceTimers.delete(key);callback()},delay);
 oneSearchDebounceTimers.set(key,timer);
}
document.addEventListener('input',e=>{
 const target=e.target,id=target.id,value=target.value;
 if(id==='one-universal-search'){
  window.oneUniversalSearchQuery=value;window.oneUniversalSearchType='All';
  scheduleOneSearchRender(id,()=>{
   if(!target.isConnected)return;
   const meta=document.querySelector('.universal-search-meta'),results=universalSearchResults(window.oneUniversalSearchQuery||''),panel=document.querySelector('.universal-search-results-panel');
   if(meta)meta.textContent=String(window.oneUniversalSearchQuery||'').trim()?(results.totalMatches>results.length?'Showing '+results.length+' of '+results.totalMatches+' relevant matches':results.totalMatches+' relevant matches'):'Search stays on this device';
   if(panel)panel.innerHTML='<div class="universal-search-section-head"><div><span class="eyebrow">MATCHING ITEMS</span><h2>Search results</h2></div><span class="universal-search-total">'+results.totalMatches+' found</span></div>'+universalSearchResultMarkup(window.oneUniversalSearchQuery||'');

  });return;
 }
 if(id==='vault-search'){
  window.vaultSearchQuery=value;
  scheduleOneSearchRender(id,()=>{
   if(!target.isConnected)return;
   const old=document.querySelector('.vault-search-results');if(old)old.remove();
   const box=document.querySelector('.vault-search-card'),q=String(window.vaultSearchQuery||'').trim(),results=q?phase5SearchResults(q):[];
   if(box&&q){const wrap=document.createElement('div');wrap.className='vault-search-results';wrap.innerHTML=results.length?results.map(x=>'<button class="vault-search-result" type="button" data-action="open-vault-result" data-id="'+esc(x.id)+'" data-type="'+esc(x.type)+'"><span><b>'+esc(x.title)+'</b><small>'+esc(x.type)+' · '+esc(x.detail)+'</small></span><span>Open ↗</span></button>').join(''):'<p class="muted">No matching records found.</p>';box.appendChild(wrap)}
  });return;
 }
 if(id==='vault-document-search'){
  window.vaultDocumentQuery=value;
  scheduleOneSearchRender(id,()=>{if(target.isConnected){const el=document.querySelector('#vault-documents');if(el)el.innerHTML=documentsCards()}});
  return;
 }
 if(id==='note-search'){
  window.noteQuery=value;
  if(window.oneCollectionLimits)delete window.oneCollectionLimits.notes;
  scheduleOneSearchRender(id,()=>{if(target.isConnected){const el=document.querySelector('#notes-list');if(el){el.innerHTML=notesCards();observeCollectionLoadMore(document.querySelector('#page-content'))}}});
 }
});
document.addEventListener('change',e=>{if(e.target.id==='split-receipt-upload'){const file=e.target.files?.[0];e.target.value='';if(file)scanSplitReceipt(file)}if(e.target.id==='expense-receipt-upload'){const file=e.target.files?.[0];e.target.value='';if(file)scanExpenseReceipt(file)}if(e.target.name==='method'&&e.target.closest('#split-bill-form')){const wrap=document.querySelector('#split-custom-wrap');if(wrap)wrap.hidden=e.target.value==='equal';const input=wrap?.querySelector('[name="customShares"]'),help=wrap?.querySelector('[data-split-custom-help]');if(input){input.placeholder=e.target.value==='percentage'?'You: 40&#10;Rahul: 30&#10;Aman: 30':'You: 600&#10;Rahul: 600&#10;Aman: 600'}if(help)help.textContent=e.target.value==='percentage'?'Enter a percentage for every participant. The total must equal 100%. One converts each percentage into rupees and handles paise rounding.':'Enter each participant and their exact share. The total must match the bill.'}if(e.target.matches('[data-ai-share]')){data.aiPrivacy=data.aiPrivacy||{};data.aiPrivacy[e.target.dataset.aiShare]=e.target.checked;persist();toast('AI data sharing preference saved')}if(e.target.id==='restore-file')updateRestorePreview();if(e.target.id==='restore-original-files')previewOriginalZip();if(e.target.id==='document-upload'||e.target.id==='quick-add-file-upload'){const selected=Array.from(e.target.files||[]);e.target.value='';if(selected.length===1)openFileMetadataDialog(selected[0]);else if(selected.length>1)processUploadedDocuments(selected)}if(e.target.id==='subject-filter'){window.subjectFilter=e.target.value;if(window.oneCollectionLimits)delete window.oneCollectionLimits.notes;const el=document.querySelector('#notes-list');if(el){el.innerHTML=notesCards();observeCollectionLoadMore(document.querySelector('#page-content'))}}if(e.target.id==='note-tag-filter'){window.noteTagFilter=e.target.value;if(window.oneCollectionLimits)delete window.oneCollectionLimits.notes;const el=document.querySelector('#notes-list');if(el){el.innerHTML=notesCards();observeCollectionLoadMore(document.querySelector('#page-content'))}}if(e.target.id==='task-filter'){window.taskFilter=e.target.value;render()}if(e.target.id==='expense-month'){window.expenseMonth=e.target.value;if(window.oneCollectionLimits)delete window.oneCollectionLimits.money;render()}});

function parseStructuredVoiceCapture(raw){
 const text=String(raw||'').trim(),lower=text.toLowerCase();
 const amountMatch=text.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i);
 const amount=amountMatch?Number(amountMatch[1].replace(/,/g,'')):0;
 if(!amount||!/\b(?:udhaar|lend|lent|gave|given|diya|diye|loan)\b/i.test(lower))return null;
 const personMatch=text.match(/\b([A-Z][a-z]{2,})\s+(?:ko|se)\b/);
 if(!personMatch)return null;
 const person=personMatch[1].trim().replace(/^./,c=>c.toUpperCase());
 const todayValue=today(),[year,month,day]=todayValue.split('-').map(Number);
 const dateString=(y,m,d)=>y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 let transactionDate=todayValue;
 if(/\bkal\b/i.test(lower)&&/\b(?:diya|diye|diye the|diya tha|gave|lent)\b/i.test(lower))transactionDate=dateString(...(()=>{const d=new Date(year,month-1,day-1);return [d.getFullYear(),d.getMonth()+1,d.getDate()]})());
 const dayMatch=lower.match(/\b(\d{1,2})\s*(?:tarikh| तारीख|th|date)\b/i);
 let dueDate='';
 if(dayMatch){
  let dueDay=Number(dayMatch[1]),dueMonth=month,dueYear=year;
  if(dueDay>=1&&dueDay<=31){
   let candidate=new Date(dueYear,dueMonth-1,dueDay);
   if(candidate.getDate()!==dueDay)return null;
   if(candidate.getTime()<new Date(year,month-1,day).getTime()){dueMonth++;if(dueMonth>12){dueMonth=1;dueYear++}}
   dueDate=dateString(dueYear,dueMonth,dueDay);
  }
 }
 const followupCue=/\b(?:baat karni|discuss|talk|follow.?up|milna|call karna)\b/i.test(lower);
 const projectCue=/\bproject\b/i.test(lower);
 const taskTitle=followupCue?(projectCue?'Follow up with '+person+' about the project':'Follow up with '+person):'Follow up with '+person;
 return {text,person,amount,transactionDate,dueDate,taskTitle,hasFollowup:followupCue};
}

window.handleStudentBrainVoiceCommand = function(raw) {
 const text=String(raw||'').trim(), lower=text.toLowerCase();
 if(!text)return false;
 const m=text.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i);
 const amount=m?Number(m[1].replace(/,/g,'')):null;
 const structuredCapture=parseStructuredVoiceCapture(text);
 if(structuredCapture){
  const existingPerson=(data.people||[]).find(p=>String(p.name||'').toLowerCase()===structuredCapture.person.toLowerCase());
  const personId=existingPerson?.id||uid(),now=Date.now();
  const expense={id:uid(),description:'Loans & Repayments to '+structuredCapture.person,amount:String(structuredCapture.amount),category:'Loans & Repayments',date:structuredCapture.transactionDate,dueDate:structuredCapture.dueDate,kind:'lent',person:structuredCapture.person,personId,updated:now,created:now,source:'voice-structured-capture'};
  const task=structuredCapture.hasFollowup?{id:uid(),title:structuredCapture.taskTitle,category:'Follow-up',priority:'Medium',due:'',done:false,person:structuredCapture.person,personId,notes:'Captured from voice: '+structuredCapture.text,updated:now,created:now,source:'voice-structured-capture'}:null;
  const note={id:uid(),title:'Voice capture · '+structuredCapture.person,content:structuredCapture.text,subject:'Conversation',tags:'voice,structured capture,people',personIds:[personId],created:now,updated:now,source:'voice-structured-capture'};
  const preview=['Save structured voice capture?','', 'Person: '+structuredCapture.person,'Loans & Repayments: '+money(structuredCapture.amount)+' · '+dateFmt(structuredCapture.transactionDate),'Return due: '+(structuredCapture.dueDate?dateFmt(structuredCapture.dueDate):'Not detected'),task?'Follow-up: '+task.title:'Follow-up: Not detected','Note: Save original conversation'].join('\\n');
  if(!confirm(preview)){toast('Capture cancelled. Nothing was saved.');const s=document.querySelector('#voice-status');if(s)s.textContent='Cancelled. No records were saved.';speakVoiceConfirmation('Cancelled. Nothing was saved.');return true}
  data.people=Array.isArray(data.people)?data.people:[];
  let person=existingPerson;
  if(!person){person={id:personId,name:structuredCapture.person,created:now,updated:now,interactions:[]};data.people.push(person)}
  person.updated=now;person.lastInteractionAt=now;person.interactions=Array.isArray(person.interactions)?person.interactions:[];
  person.interactions.push({id:uid(),date:structuredCapture.transactionDate,summary:structuredCapture.text,source:'voice'});
  data.expenses.push(expense);if(task)data.tasks.push(task);data.notes.push(note);
  persist();page='expenses';window.moneyTab='udhaar';render();
  const done='Saved structured capture: '+money(structuredCapture.amount)+' loan for '+structuredCapture.person+(structuredCapture.dueDate?', return due '+dateFmt(structuredCapture.dueDate):'')+(task?'; follow-up task and note saved.':'; note saved.');
  toast('Voice capture saved to One');const s=document.querySelector('#voice-status');if(s)s.textContent=done;speakVoiceConfirmation(done);return true;
 }
 const localDateString=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const months={january:0,jan:0,february:1,feb:1,march:2,mar:2,april:3,apr:3,may:4,june:5,jun:5,july:6,jul:6,august:7,aug:7,september:8,sep:8,sept:8,october:9,oct:9,november:10,nov:10,december:11,dec:11};
 let due='';
 const dm=lower.match(/\b(\d{1,2})\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)(?:\s+(\d{4}))?\b/i);
 if(dm){let y=dm[3]?+dm[3]:new Date().getFullYear(),mo=months[dm[2]];if(!dm[3]&&new Date(y,mo,+dm[1])<new Date(new Date().setHours(0,0,0,0)))y++;due=localDateString(new Date(y,mo,+dm[1]))}
 else if(/\btomorrow\b|\bkal\b/i.test(lower)){let d=new Date();d.setDate(d.getDate()+1);due=localDateString(d)}
 else if(/\btoday\b|\baaj\b/i.test(lower))due=today();
 else {const w=lower.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);if(w){const days={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};let d=new Date(),delta=(days[w[1]]-d.getDay()+7)%7||7;d.setDate(d.getDate()+delta);due=localDateString(d)}}
 const taskListIntent=/\b(?:what(?:'s| is)?\s+(?:my\s+)?(?:task|tasks|todo|to-do)|which\s+tasks?|show\s+(?:my\s+)?tasks?|list\s+(?:my\s+)?tasks?|(?:my|mere|meri|mera)\s+(?:pending\s+)?tasks?|pending\s+tasks?|maine\s+(?:kya|kaun\s+sa|kaunse)\s+(?:task|tasks)?\s*(?:save|saved|add|kiya|kiye|kiye\s+the)?|kya\s+(?:task|tasks)\s*(?:hai|hain|the|thi)?|(?:task|tasks)\s+(?:batao|batana|dikhao|sunao|padh(?:o)?|kya\s+hai)|(?:batao|dikhao|sunao)\s+(?:mere|meri|mera)?\s*(?:task|tasks)|read\s+(?:my\s+)?tasks?|tell\s+me\s+(?:my\s+)?tasks?|what\s+did\s+i\s+save)\b/i.test(lower);
 if(taskListIntent){
  const all=(data.tasks||[]);
  const includeDone=/completed|done|finished|complete|ho\s+gaye|kar\s+liye/i.test(lower);
  const tasks=all.filter(t=>includeDone||!t.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  const say=tasks.length?(includeDone?'Your saved tasks are: ':'Your pending tasks are: ')+tasks.slice(0,8).map((t,i)=>(i+1)+'. '+t.title+(t.due?', due '+dateFmt(t.due):'')+(t.done?', completed':'')).join('. ')+'. '+(tasks.length>8?'And '+(tasks.length-8)+' more. ':'')+'Total '+tasks.length+'.':'No matching tasks are saved.';
  toast(tasks.length?'Found '+tasks.length+' task(s).':'No matching tasks.');
  speakVoiceConfirmation(say);
  const voiceStatus=document.querySelector('#voice-status');if(voiceStatus)voiceStatus.textContent=say;
  alert(say);
  return true;
 }
 const moneyIntent=amount!==null&&/rupee|rs\.?|₹|udhaar|lend|lent|borrow|paid|spent|kharch|diye|diya|wapas|return|expense|lunch|food|रुपये|रुपए/i.test(lower);
 if(moneyIntent){
  let category='Other',kind='expense';
  if(/udhaar|lend|lent|diye|diya|gave/i.test(lower)){category='Lent / Loan';kind='lent'}
  else if(/wapas|return|repay|repaid/i.test(lower)){category='Loans & Repayments returned';kind='repayment'}
  else if(/food|lunch|dinner|breakfast|khana/i.test(lower))category='Food';
  else if(/travel|bus|cab|auto/i.test(lower))category='Travel';
  const desc=text.replace(/\b(i\s+)?(spent|paid|gave|lent|borrowed|returned|repaid|kharch(?:a)?|diya|diye|wapas)\b/ig,'').replace(/₹|rs\.?|rupees?|रुपये|रुपए/ig,'').replace(/[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/g,'').replace(/\b(today|aaj|tomorrow|kal)\b/ig,'').replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim()||category;
  const recordDate=due||today(),amountLabel=money(amount);
  const moneySummary='Save this money record?\\n\\nType: '+category+' ('+kind+')\\nAmount: '+amountLabel+'\\nFor / person: '+desc+'\\nDate: '+dateFmt(recordDate);
  if(!confirm(moneySummary)){toast('Money record not saved');const voiceStatus=document.querySelector('#voice-status');if(voiceStatus)voiceStatus.textContent='Cancelled. No money record was saved.';speakVoiceConfirmation('Cancelled. No money record was saved.');return true}
  data.expenses.push({id:uid(),description:desc,amount:String(amount),category,date:recordDate,kind,updated:Date.now(),created:Date.now()});
  persist();page='expenses';window.expenseMonth=recordDate.slice(0,7);render();toast('Money record saved: '+amountLabel);const moneyConfirmation='Saved '+category+' '+amountLabel+' on '+dateFmt(recordDate)+'.';const voiceStatus=document.querySelector('#voice-status');if(voiceStatus)voiceStatus.textContent=moneyConfirmation;speakVoiceConfirmation(moneyConfirmation);return true;
 }
 const taskCue=/\b(task|tasks|to[ -]?do|assignment|homework|deadline|last date|due date|due|submit|exam|remind(?:er)?|project|study|studying|revise|revision|prepare|preparation|read|reading|practice|practise|write|writing|call|buy|kaam|padhai|karna hai|yaad dilana)\b/i.test(lower);
 const taskQuestionIntent=taskCue&&/\b(what|which|show|list|tell me|how many|do i have|are there|kya|kaunse|kaunsa|batao|dikhao|mere tasks|meri tasks)\b/i.test(lower);
 const taskCreateIntent=/\b(add|create|make|save|remind me|schedule|set up|i need to|i have to|need to|have to|i will|will|must|should|finish|complete|submit|prepare|revise|study|read|practice|practise|write|call|buy|don't forget|do not forget|bana(?:o|na)|likh(?:o|na)|karna hai|yaad rakh(?:na|na hai)|mujhe)\b/i.test(lower);
 if(taskCue&&!taskQuestionIntent&&(taskCreateIntent||!!due)){
  let title=text
   .replace(/\b(?:please|i|need|have|to|must|should|don't|do|not|forget|me|mere liye|mere|mujhe|my|add|create|make|new|a|an|the|task|tasks|to[ -]?do|remind(?:er)?|yaad dilana|kar do|karna hai|bana do|banao|save|in planner|finish|complete|submit|prepare|revise|study)\b/ig,' ')
   .replace(/\b(?:kal|tomorrow|today|aaj|on|by|due|deadline|last date|next|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/ig,' ')
   .replace(/\b\d{1,2}\s+(?:january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)(?:\s+\d{4})?\b/ig,' ')
   .replace(/\s+/g,' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,'').trim();
  if(!title)title=text.trim();
  const task={id:uid(),title,category:/assignment|submit/i.test(lower)?'Assignment':/exam|paper/i.test(lower)?'Exam':/project/i.test(lower)?'Project':/study|revise|padhai/i.test(lower)?'Study':'Personal',due,priority:/urgent|important|high priority|jaldi/i.test(lower)?'High':'Medium',done:false,updated:Date.now(),created:Date.now()};
  const taskSummary='Save this task?\\n\\n'+task.title+'\\nCategory: '+task.category+'\\nPriority: '+task.priority+'\\nDue: '+(due?dateFmt(due):'No due date');
  if(!confirm(taskSummary)){toast('Task not saved');const voiceStatus=document.querySelector('#voice-status');if(voiceStatus)voiceStatus.textContent='Task cancelled. Nothing was saved.';speakVoiceConfirmation('Task cancelled. Nothing was saved.');return true}
  data.tasks.push(task);
  persist();
  page='planner';
  const taskToday=today();
  const nextDay=new Date(taskToday+'T12:00:00');
  nextDay.setDate(nextDay.getDate()+1);
  const tomorrowKey=nextDay.getFullYear()+'-'+String(nextDay.getMonth()+1).padStart(2,'0')+'-'+String(nextDay.getDate()).padStart(2,'0');
  window.plannerView=!due?'All':due<taskToday?'Overdue':due===taskToday?'Today':due===tomorrowKey?'Tomorrow':'Upcoming';
  render();
  toast('Task saved: '+title);
  const voiceStatus=document.querySelector('#voice-status');
  if(voiceStatus)voiceStatus.textContent='Saved to Planner: '+title+(due?' · '+dateFmt(due):'');
  speakVoiceConfirmation('Saved task: '+title+(due?' due '+dateFmt(due):'. No due date set.'));
  return true;
 }
 return false;
};

// Accept speech from the mobile Speak button on every page, not only Ask My Brain.
window.submitStudentBrainVoiceText = function(raw) {
 const phrase=String(raw||'').trim();
 if(!phrase)return false;
 try {
  // Money/udhaar commands are handled exclusively by the money-record flow.
  const hasAmount=/(?:₹|\brs\.?\s*)?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:rupees?|rs\.?|रुपये|रुपए))?/i.test(phrase);
  const isMoneyCommand=hasAmount&&/rupee|rs\.?|₹|udhaar|lend|lent|borrow|paid|spent|kharch|diye|diya|wapas|return|expense|lunch|food|रुपये|रुपए/i.test(phrase);
  if(isMoneyCommand&&typeof window.handleStudentBrainVoiceCommand==='function')return window.handleStudentBrainVoiceCommand(phrase);
  // Every other spoken command is saved verbatim as a Knowledge Entry.
  const now=Date.now();
  const title='Voice Entry · '+new Date(now).toLocaleString(oneMoneyPreferences().locale||undefined,{dateStyle:'medium',timeStyle:'short'});
  data.notes.push({id:uid(),title,subject:'Knowledge',content:phrase,tags:'knowledge,voice',created:now,updated:now});
  persist();
  page='knowledge';
  render();
  toast('Voice command saved to Knowledge');
  const voiceStatus=document.querySelector('#voice-status');
  if(voiceStatus)voiceStatus.textContent='Saved to Knowledge: '+phrase;
  speakVoiceConfirmation('Saved to Knowledge.');
  return true;
 } catch(err) {
  console.warn("Operation failed; diagnostic details redacted.");
  toast('Could not save that voice command. Please try again.');
  return false;
 }
};

function shareTaskReminder(id,channel){
 const task=(data.tasks||[]).find(t=>t.id===id);if(!task){toast('Task not found');return}
 const due=task.due?'Due: '+dateFmt(task.due)+' at '+(task.reminderTime||'09:00'):'No due date set';
 const message='Reminder from One: '+task.title+' · '+due+' · Priority: '+(task.priority||'Medium')+'\\n'+location.href;
 if(channel==='copy'){
  const fallback=()=>{const field=document.createElement('textarea');field.value=message;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();try{document.execCommand('copy');toast('Task reminder copied')}catch(error){toast('Could not copy reminder')}field.remove()};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(message).then(()=>toast('Task reminder copied')).catch(fallback);else fallback();
  return;
 }
 const url=channel==='whatsapp'?'https://wa.me/?text='+encodeURIComponent(message):'https://t.me/share/url?url='+encodeURIComponent(location.href)+'&text='+encodeURIComponent('Reminder from One: '+task.title+' · '+due+' · Priority: '+(task.priority||'Medium'));
 window.open(url,'_blank','noopener,noreferrer');
}
const TASK_REMINDER_KEY='student-brain-task-reminders-shown-v1';
function taskReminderStorageKey(){return TASK_REMINDER_KEY+'-'+(activeWorkspaceUserId||'guest');}
function taskReminderDayTime(task){if(!task.due)return null;const [y,m,d]=task.due.split('-').map(Number),[hh,mm]=String(task.reminderTime||'09:00').split(':').map(Number);const instant=new Date(y,m-1,d,hh||0,mm||0,0,0);return Number.isNaN(instant.getTime())?null:instant.getTime()}
async function enableTaskReminders(){
 if(!window.isSecureContext){toast('Notifications need a secure HTTPS connection.');return}
 if(!('Notification' in window)){toast('This browser does not support notifications');return}
 try{
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){toast('Notifications blocked. Allow them in browser site settings.');return}
  toast('In-app reminders enabled');
  await checkTaskReminders();
  if(cloudReady&&cloudUser?.id&&'PushManager' in window&&navigator.serviceWorker){
   try{await enableAndroidPush();toast('Device push notifications connected')}
   catch(error){console.warn("Operation failed; diagnostic details redacted.");toast(error.message||'In-app reminders enabled. Device push setup is not ready.')}
  }else toast('In-app reminders enabled. Sign in to connect device push.');
 }catch(err){toast('Could not enable notifications')}
}
function base64UrlToBytes(value){
 const padding='='.repeat((4-value.length%4)%4),base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/');
 return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
}
async function enableAndroidPush(){
 if(!cloudClient||!cloudUser?.id)throw new Error('Sign in to One first.');
 const registration=await navigator.serviceWorker.ready;
 if(!registration.pushManager)throw new Error('Push notifications are not supported by this browser.');
 const {data:sessionData,error:sessionError}=await cloudClient.auth.getSession();
 if(sessionError||!sessionData.session?.access_token)throw new Error('Your One session is not ready. Sign in again.');
 const {data:config,error:configError}=await cloudClient.functions.invoke('one-push',{body:{action:'config'}});
 if(configError)throw configError;
 if(!config?.publicKey||config.configured===false)throw new Error(config?.error||'Push server is not configured yet.');
 let subscription=await registration.pushManager.getSubscription();
 if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64UrlToBytes(config.publicKey)});
 const {data:subscribed,error:subscribeError}=await cloudClient.functions.invoke('one-push',{body:{action:'subscribe',subscription:subscription.toJSON()}});
 if(subscribeError)throw subscribeError;
 if(subscribed?.ok!==true)throw new Error(subscribed?.error||'Push subscription could not be saved.');
 const {data:test,error:testError}=await cloudClient.functions.invoke('one-push',{body:{action:'test'}});
 if(testError)throw testError;
 if(test?.ok!==true)throw new Error(test?.error||'Push test request failed.');
 if(Number(test.sent||0)<1)throw new Error('Push service accepted the test, but no active device subscription received it. Check VAPID configuration and browser support.');
 return subscription;
}
function reminderQuietHoursActive(prefs,now=new Date()){
 if(!prefs?.quietHoursEnabled)return false;
 const valid=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value||''));
 if(!valid(prefs.quietStart)||!valid(prefs.quietEnd)||prefs.quietStart===prefs.quietEnd)return false;
 const minutes=now.getHours()*60+now.getMinutes(),[sh,sm]=prefs.quietStart.split(':').map(Number),[eh,em]=prefs.quietEnd.split(':').map(Number),start=sh*60+sm,end=eh*60+em;
 return start<end?minutes>=start&&minutes<end:minutes>=start||minutes<end;
}
function nextExpenseOccurrenceDate(from,rule){const date=new Date(String(from||today())+'T12:00:00');if(!Number.isFinite(date.getTime()))return today();if(rule==='daily')date.setDate(date.getDate()+1);else if(rule==='weekly')date.setDate(date.getDate()+7);else if(rule==='monthly'){const day=date.getDate(),next=new Date(date.getFullYear(),date.getMonth()+1,1);next.setDate(Math.min(day,new Date(next.getFullYear(),next.getMonth()+1,0).getDate()));return next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0')+'-'+String(next.getDate()).padStart(2,'0')}return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
function processRecurringExpenses(){let changed=false;for(const source of (data.expenses||[]).filter(item=>item.kind==='expense'&&item.recurringId&&['daily','weekly','monthly'].includes(item.repeatRule)&&item.nextOccurrenceDate&&item.nextOccurrenceDate<=today())){const nextDate=source.nextOccurrenceDate,exists=data.expenses.some(item=>item.recurringId===source.recurringId&&item.date===nextDate&&item.id!==source.id);if(!exists){data.expenses.push({id:uid(),kind:'expense',description:source.description,amount:Number(source.amount)||0,category:source.category||'Other',date:nextDate,repeatRule:source.repeatRule,recurringId:source.recurringId,created:Date.now(),updated:Date.now(),autoGenerated:true});changed=true}source.nextOccurrenceDate=nextExpenseOccurrenceDate(nextDate,source.repeatRule);source.updated=Date.now();changed=true}if(changed)persist();return changed}
async function checkTaskReminders(){
 processRecurringExpenses();
 const prefs=data.reminderPrefs||{enabled:true,quietHoursEnabled:false,quietStart:'22:00',quietEnd:'08:00',maxTaskAlertsPerDay:10};
 if(prefs.enabled===false||reminderQuietHoursActive(prefs))return;
 let shown={};try{shown=JSON.parse(localStorage.getItem(taskReminderStorageKey())||'{}')}catch{}
 const now=Date.now(),notify=async(title,body,tag,taskId=null,type='reminder')=>{addAppNotification({title,body,tag,taskId,type});
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  const reg=await navigator.serviceWorker?.ready;
  const url=taskId?'./?open=task&id='+encodeURIComponent(taskId):'./?open=notifications';
  if(reg?.showNotification)await reg.showNotification(title,{body,icon:'./icons/student-brain.svg',tag,data:{url}});
  else new Notification(title,{body,tag});
 };
 const currentDate=today(),tomorrowDate=addDaysToDate(currentDate,1);
 const taskAlertCap=Math.max(1,Math.min(50,Number(prefs.maxTaskAlertsPerDay)||10));if(shown.__taskAlertDate!==currentDate){shown.__taskAlertDate=currentDate;shown.__taskAlertCount=0;}let taskAlertsSent=Math.max(0,Number(shown.__taskAlertCount)||0);
 for(const task of (data.tasks||[])){
  if(task.done||task.paused||!task.due)continue;
  const snoozed=task.snoozedUntil?Date.parse(task.snoozedUntil):NaN,lead=Math.max(0,Number(task.notifyBeforeMinutes)||0)*60000;
  let occurrence=null,when=null;
  if(Number.isFinite(snoozed)){
   if(new Intl.DateTimeFormat('en-CA',{timeZone:workspaceTimezone(),year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(snoozed))!==currentDate||snoozed>now)continue;
   occurrence=reminderOccurrenceOn(task,currentDate)?currentDate:(reminderOccurrenceOn(task,tomorrowDate)?tomorrowDate:currentDate);when=snoozed;
  }else{
   occurrence=[currentDate,tomorrowDate].find(day=>reminderOccurrenceOn(task,day))||null;
   if(!occurrence)continue;
   const base=taskReminderDayTime({...task,due:occurrence});when=base-lead;
   if(new Intl.DateTimeFormat('en-CA',{timeZone:workspaceTimezone(),year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(when))!==currentDate)continue;
  }
  const key='task-'+task.id+'-'+occurrence+'-'+String(task.reminderTime||'09:00')+'-'+lead+(Number.isFinite(snoozed)?'-snooze-'+snoozed:'');
  if(!shown[key]&&taskAlertsSent<taskAlertCap&&when!==null&&now>=when&&now<when+24*60*60*1000){
   const linkedNote=(data.notes||[]).find(n=>n.id===task.relatedNoteId),linkedDoc=(data.documents||[]).find(d=>d.id===task.relatedDocumentId);
   const linkText=linkedNote?' · Note: '+(linkedNote.title||'Saved note'):linkedDoc?' · Document: '+(linkedDoc.name||'Saved document'):'';
   try{addAppNotification({title:'One · Task reminder',body:task.title+' · Due '+dateFmt(occurrence)+' at '+(task.reminderTime||'09:00')+linkText,type:'task',taskId:task.id,tag:key,relatedType:linkedNote?'note':linkedDoc?'document':null,relatedId:linkedNote?.id||linkedDoc?.id||null});
    if('Notification' in window&&Notification.permission==='granted'){const reg=await navigator.serviceWorker?.ready,url='./?open=task&id='+encodeURIComponent(task.id);if(reg?.showNotification)await reg.showNotification('One · Task reminder',{body:task.title+' is due '+(lead?'soon':'today')+'.'+linkText,icon:'./icons/student-brain.svg',tag:key,data:{url}});else new Notification('One · Task reminder',{body:task.title+' is due today.'})}
    shown[key]=true;taskAlertsSent++;shown.__taskAlertCount=taskAlertsSent;
   }catch(err){console.warn("Operation failed; diagnostic details redacted.")}
  }
 }
 const habitDate=today(),habitWeekday=new Date(habitDate+'T12:00:00').getDay();
 for(const habit of (data.habits||[])){
  if(!habit.remindersEnabled||!habit.reminderTime||!/^([01]\d|2[0-3]):[0-5]\d$/.test(habit.reminderTime))continue;
  const schedule=habit.schedule||'daily',scheduled=schedule==='daily'||(schedule==='weekdays'&&habitWeekday>=1&&habitWeekday<=5)||(schedule==='weekends'&&(habitWeekday===0||habitWeekday===6));
  if(!scheduled||habitDateKeys(habit).includes(habitDate))continue;
  const when=taskReminderDayTime({due:habitDate,reminderTime:habit.reminderTime}),key='habit-'+habit.id+'-'+habitDate+'-'+habit.reminderTime;
  if(shown[key]||now<when||now>=when+24*60*60*1000)continue;
  try{await notify('One · Habit reminder',(habit.title||'Your habit')+' · Your '+schedule+' check-in is due.',key,null,'habit');shown[key]=true}catch(error){console.warn("Operation failed; diagnostic details redacted.")}
 }
 const routineDate=today(),weekdayShort=new Intl.DateTimeFormat('en-US',{timeZone:workspaceTimezone(),weekday:'short'}),weekdayIndex={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6},routineWeekday=weekdayIndex[weekdayShort.format(new Date(routineDate+'T12:00:00Z'))];
 for(const routine of (data.routines||[])){
  const rule=routine.repeatRule||routine.frequency||'none';
  const createdWeekday=weekdayIndex[weekdayShort.format(new Date(routine.created||Date.now()))],dueToday=rule==='daily'||(rule==='weekly'&&Number(routine.repeatDay??createdWeekday)===routineWeekday);
  if(!dueToday||!routine.time)continue;
  const [hour,minute]=String(routine.time).split(':').map(Number);
  if(!Number.isFinite(hour)||!Number.isFinite(minute))continue;
  const when=taskReminderDayTime({due:routineDate,reminderTime:String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')});
  const key='routine-'+routine.id+'-'+routineDate;
  if(shown[key]||now<when||now>=when+24*60*60*1000)continue;
  try{await notify('One · Routine reminder',(routine.title||'Your routine')+' · Scheduled for '+routine.time,key,null,'routine');shown[key]=true}
  catch(error){console.warn("Operation failed; diagnostic details redacted.")}
 }
 const todayDate=today();
 for(const doc of (data.documents||[])){
  if(!doc.expiresOn||!/^\d{4}-\d{2}-\d{2}$/.test(doc.expiresOn))continue;
  const expiryTime=new Date(doc.expiresOn+'T00:00:00').getTime(),days=Math.ceil((expiryTime-new Date(todayDate+'T00:00:00').getTime())/86400000);
  if(days<0)continue;
  const thresholds=Array.isArray(doc.expiryReminderDays)?doc.expiryReminderDays:[30,7,1,0];
  const threshold=thresholds.find(value=>days===Number(value));
  if(threshold===undefined)continue;
  const key='document-expiry-'+doc.id+'-'+doc.expiresOn+'-'+todayDate;
  if(shown[key])continue;
  try{await notify('One · Document expiry reminder',(doc.name||'A saved document')+(days===0?' expires today.':days===1?' expires tomorrow.':' expires in '+days+' days.')+' Review or renew it if needed.',key,null,'document');shown[key]=true}
  catch(error){console.warn("Operation failed; diagnostic details redacted.")}
 }
 const loanRows=(data.expenses||[]).filter(e=>['lent','borrowed'].includes(e.kind)&&e.dueDate&&e.dueDate<=today());
 for(const entry of loanRows){
  const group=(data.expenses||[]).filter(e=>e.person===entry.person&&((entry.kind==='lent'&&['lent','lent_repayment'].includes(e.kind))||(entry.kind==='borrowed'&&['borrowed','borrowed_repayment'].includes(e.kind))));
  const original=group.filter(e=>e.kind===entry.kind).reduce((n,e)=>n+Number(e.amount||0),0);
  const repaid=group.filter(e=>e.kind===(entry.kind==='lent'?'lent_repayment':'borrowed_repayment')).reduce((n,e)=>n+Number(e.amount||0),0);
  if(original-repaid<=0)continue;
  const key='loan-'+entry.id,last=Number(shown[key]||0),when=new Date(entry.dueDate+'T09:00:00').getTime();
  if(now<when||now-last<24*60*60*1000)continue;
  try{await notify('One · Loans & Repayments repayment reminder',(entry.kind==='lent'?'Expected repayment from ':'Repayment due to ')+(entry.person||'Unknown')+' · '+money(entry.amount)+' · '+(entry.dueDate<today()?'Overdue since ':'Due today: ')+dateFmt(entry.dueDate),key,null,'money');shown[key]=now}
  catch(err){console.warn("Operation failed; diagnostic details redacted.")}
 }
 try{localStorage.setItem(taskReminderStorageKey(),JSON.stringify(shown))}catch(err){console.warn("Operation failed; diagnostic details redacted.")}
}
function bindReminderPreferences(){
 const prefs=data.reminderPrefs||{};
 const values={'one-reminders-enabled':prefs.enabled!==false,'one-quiet-hours-enabled':!!prefs.quietHoursEnabled,'one-quiet-start':prefs.quietStart||'22:00','one-quiet-end':prefs.quietEnd||'08:00','one-max-task-alerts':String(prefs.maxTaskAlertsPerDay||10)};
 for(const [id,value] of Object.entries(values)){const el=document.getElementById(id);if(!el)continue;if(el.type==='checkbox')el.checked=value;else el.value=value;}
}
document.addEventListener('change',event=>{
 const el=event.target;if(!['one-reminders-enabled','one-quiet-hours-enabled','one-quiet-start','one-quiet-end','one-max-task-alerts'].includes(el?.id))return;
 data.reminderPrefs={enabled:document.getElementById('one-reminders-enabled')?.checked!==false,quietHoursEnabled:!!document.getElementById('one-quiet-hours-enabled')?.checked,quietStart:document.getElementById('one-quiet-start')?.value||'22:00',quietEnd:document.getElementById('one-quiet-end')?.value||'08:00',maxTaskAlertsPerDay:Number(document.getElementById('one-max-task-alerts')?.value)||10};
 persist();const status=document.getElementById('one-reminder-preferences-status');if(status)status.textContent='Preferences saved.';if(data.reminderPrefs.enabled)checkTaskReminders();
});
const reminderSettingsObserver=new MutationObserver(bindReminderPreferences);
if(document.documentElement)reminderSettingsObserver.observe(document.documentElement,{childList:true,subtree:true});
bindReminderPreferences();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>checkTaskReminders());
else checkTaskReminders();
setInterval(checkTaskReminders,60000);window.addEventListener('focus',checkTaskReminders);
window.addEventListener('online',()=>{if(cloudReady&&cloudUser){if(cloudRetryTimer)clearTimeout(cloudRetryTimer);cloudRetryDelay=1500;queueCloudSave().then(()=>refreshCloudWorkspace(cloudUser?.id)).catch(error=>console.warn("Operation failed; diagnostic details redacted."))}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine&&cloudReady&&cloudUser&&cloudMode!=='synced')queueCloudSave()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTaskReminders()});

function speakVoiceConfirmation(message){if(typeof window.isStudentBrainVoiceRepliesOn!=='function'||!window.isStudentBrainVoiceRepliesOn()||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang=document.querySelector('#one-voice-language')?.value||navigator.language||'en-US';window.speechSynthesis.speak(u)}


// Keep browser Back inside the app: return to the previous workspace page, not exit the app.
if(!history.state||!history.state.sbPage)history.replaceState({sbPage:page},'',location.href);
window.addEventListener('popstate',e=>{const route=new URLSearchParams(location.search).get('page')||ONE_PATH_PAGES[location.pathname.replace(/^\/+|\/+$/g,'').toLowerCase()];page=e.state?.sbPage||(ONE_VALID_PAGES.includes(route)?route:'overview');render();});
render();
(function handlePwaShortcut(){
 const params=new URLSearchParams(location.search);
 const requestedRoute=String(params.get('route')||'').split('/').filter(Boolean).join('/').toLowerCase();
 const pathRoute=location.pathname.toLowerCase().startsWith('/one/')?location.pathname.toLowerCase().slice(5).split('/').filter(Boolean).join('/'):'';
 if(['analysis','analytics'].includes(requestedRoute.split('/')[0])||['analysis','analytics'].includes(pathRoute.split('/')[0])){
  page='analytics';history.replaceState({sbPage:'analytics'},'','/one/analysis');render();window.OneAnalytics?.loadDashboard?.(30);return;
 }
 if(params.get('quick-note')==='1'){
  history.replaceState({sbPage:'overview'},'',location.pathname);
  page='overview';render();
  requestAnimationFrame(()=>document.querySelector('#home-quick-note-form [name=content]')?.focus());
 }
 const requestedPage=params.get('open');
 if(requestedPage==='project'||requestedPage==='document'){const recordId=params.get('id');history.replaceState({sbPage:requestedPage==='project'?'projects':'vault'},'',location.pathname);openVaultResult(recordId);return}
 if(requestedPage==='task'){const taskId=params.get('id');history.replaceState({sbPage:'planner'},'',location.pathname);page='planner';window.plannerView='All';render();requestAnimationFrame(()=>{const task=data.tasks.find(item=>item.id===taskId);if(task){const button=document.querySelector('[data-action="edit-task"][data-id="'+CSS.escape(taskId)+'"]');button?.scrollIntoView({behavior:'smooth',block:'center'});if(button)button.click();}});return}
 if(requestedPage==='notifications'){history.replaceState({sbPage:'overview'},'',location.pathname);page='overview';render();requestAnimationFrame(()=>action('open-notifications'));return}
 if(requestedPage==='loans'){
  history.replaceState({sbPage:'loans'},'',location.pathname);
  page='loans';render();
 }
})();
// Separate every signed-in account's workspace on this device. The old unscoped
// workspace is claimed once by the first account that signs in; later accounts
// start with their own empty workspace and never inherit another account's data.
let workspaceSwitchQueue=Promise.resolve();
function switchAccountWorkspace(user){
 const nextUserId=user?.id||null;
 workspaceSwitchQueue=workspaceSwitchQueue.catch(()=>{}).then(async()=>{
  // Auth events can arrive back-to-back (for example, rapid account switching).
  // Ignore stale queued events before touching either account's local workspace.
  const currentAuthUserId=window.OneAuth?.getUser?.()?.id||null;
  if(nextUserId!==currentAuthUserId)return;
  if(nextUserId===activeWorkspaceUserId&&(!nextUserId||cloudReady))return;
  // Stop incoming realtime updates first, then drain active-account sync reads/writes
  // before switching storage keys. Otherwise a late refresh can write Account A data
  // after Account B has become the active workspace.
  stopWorkspaceRealtime();
  try{
   await workspaceWriteQueue;
   await syncQueue;
   await Promise.allSettled([...cloudRefreshInFlight.values()]);
   await workspaceWriteQueue;
  }catch(_){}
  if(nextUserId!==(window.OneAuth?.getUser?.()?.id||null))return;
  cloudReady=false;cloudUser=null;
  if(cloudRetryTimer)clearTimeout(cloudRetryTimer);
  activeWorkspaceUserId=nextUserId;
  activeWorkspaceKey=nextUserId?KEY+'-user-'+nextUserId:KEY+'-guest';
  lastSyncedAt=null;restoreSyncMeta(nextUserId);
  let saved=localStorage.getItem(activeWorkspaceKey);
  let recoveredFromIndexedDB=null;
  if(saved){
   try{
    const indexedCopy=await readWorkspaceSnapshot();
    const localSavedAt=Number(localStorage.getItem(activeWorkspaceKey+'-local-saved-at')||0);
    if(indexedCopy?.data&&localSavedAt>0&&Number(indexedCopy.savedAt||0)>localSavedAt){
     recoveredFromIndexedDB=migrateData(indexedCopy.data);
     saved=null;
    }
   }catch(storageReadError){console.warn("Operation failed; diagnostic details redacted.");}
  }
  if(!saved&&!recoveredFromIndexedDB)recoveredFromIndexedDB=await restoreWorkspaceFromIndexedDB();
  if(nextUserId&&!saved&&!recoveredFromIndexedDB){
   let claimedBy=null;try{claimedBy=localStorage.getItem(LEGACY_OWNER_KEY)}catch(_){}
   const legacy=localStorage.getItem(KEY+'-guest')||localStorage.getItem(KEY);
   if(!claimedBy&&legacy&&confirm('This phone has older One data that was saved before account separation. Is this the account that originally owned that data? Choose OK to move a protected copy into this account, or Cancel if this is a different account.')){
    localStorage.setItem(KEY+'-legacy-recovery',legacy);
    localStorage.setItem(activeWorkspaceKey,legacy);
    localStorage.setItem(LEGACY_OWNER_KEY,nextUserId);
    saved=legacy;
   }
  }
  if(saved){
   try{data=migrateData(JSON.parse(saved))}catch(error){
    console.warn("Operation failed; diagnostic details redacted.");
    data=await restoreWorkspaceFromIndexedDB()||starter();
   }
  }else if(recoveredFromIndexedDB)data=recoveredFromIndexedDB;
  else{data=starter();localStorage.setItem(activeWorkspaceKey,JSON.stringify(data))}
  await migrateWorkspaceToIndexedDB();
  render();
  if(nextUserId){
   try{
    await activateCloudWorkspace(nextUserId);
    // Import the old browser-only preference only when this account has no
    // saved preference yet. A remote account preference always takes priority.
    if(!data.moneySettings?.displayCurrency){
     let legacy={};try{legacy=JSON.parse(localStorage.getItem('one-global-preferences')||'{}')}catch(_){}
     const legacyCurrency=String(legacy.currency||'').toUpperCase();
     if(/^[A-Z]{3}$/.test(legacyCurrency)){
      data.moneySettings={...(data.moneySettings||{}),displayCurrency:legacyCurrency,currencyPreferenceUpdatedAt:Date.now()};
      await persist();
     }
    }
   }
   catch(error){console.warn("Operation failed; diagnostic details redacted.");cloudReady=false;cloudUser=null;setCloudMode('error','Saved locally. Cloud sync could not start: '+(error.message||'Unknown error'))}
  }else setCloudMode('offline','Guest data is saved only on this device. Sign in to sync across devices.');
    render();
 });
 return workspaceSwitchQueue;
}
window.OneWorkspace={
 purgeUserLocalData,
 async flushCloudSync(){
  if(!cloudReady||!cloudUser||!cloudClient||!navigator.onLine)return false;
  await queueCloudSave();await syncQueue;
  return cloudMode==='synced';
 }
};
window.OneWorkspaceMetrics=()=>{
 const tasks=Array.isArray(data.tasks)?data.tasks:[],notes=Array.isArray(data.notes)?data.notes:[],docs=Array.isArray(data.documents)?data.documents:[],expenses=Array.isArray(data.expenses)?data.expenses:[];
 const todayKey=today();
 return {completed:tasks.filter(t=>t.done||t.completedAt).length,overdue:tasks.filter(t=>!t.done&&t.due&&t.due<todayKey).length,notes:notes.length,documents:docs.length,spending:expenses.filter(e=>(e.kind||'expense')==='expense').reduce((sum,e)=>sum+Math.max(0,Number(e.amount)||0),0)};
};
window.addEventListener('one:auth-changed',event=>{switchAccountWorkspace(event.detail?.user||null).then(()=>consumeOneShareInbox())});
if(pruneChatHistory())persist();
setInterval(()=>{if(pruneChatHistory())persist()},60*1000);
initCloud();
requestWorkspaceStoragePersistence();

document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();window.oneUniversalSearchQuery='';page='search';render();requestAnimationFrame(()=>document.querySelector('#one-universal-search')?.focus());return}if(e.key==='Escape'){if(page==='search'){page='overview';render()}else if(document.querySelector('.create-radial-menu'))closeQuickAddMenu();else if(document.querySelector('.modal-backdrop'))action('close-modal')}});
