(function(){
'use strict';
var C=null,bound=false,modalId='one-life-tools-modal';
var esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
var money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0);
var uid=()=> 'life-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
var day=()=>C&&C.today?C.today():new Date().toLocaleDateString('en-CA');
function getWorkspaceData(){return C&&typeof C.getData==='function'?C.getData():C.data}
function db(){var d=C.data.lifeTools;if(!d||typeof d!=='object')d=C.data.lifeTools={scratchpad:[],items:[],daily:{}};d.scratchpad=Array.isArray(d.scratchpad)?d.scratchpad:[];d.items=Array.isArray(d.items)?d.items:[];d.daily=d.daily&&typeof d.daily==='object'?d.daily:{};return d}
function captureStorageKey(id){return (C.workspaceKey||'student-brain-data-v1-guest')+':'+String(id||'')}
function openCaptureDatabase(){
 return new Promise(function(resolve,reject){
  if(!window.indexedDB){reject(new Error('This browser does not support device storage.'));return}
  var request=window.indexedDB.open('one-quick-capture-v1',1);
  request.onupgradeneeded=function(){var database=request.result;if(!database.objectStoreNames.contains('captures'))database.createObjectStore('captures',{keyPath:'key'})};
  request.onsuccess=function(){resolve(request.result)};
  request.onerror=function(){reject(request.error||new Error('Could not open Quick Capture storage.'))};
  request.onblocked=function(){reject(new Error('Quick Capture storage is busy in another tab. Close other One tabs and try again.'))};
 });
}
function readLegacyCaptures(){
 return new Promise(function(resolve){
  var request;try{request=window.indexedDB.open('student-brain-files-v1')}catch(_){resolve({captures:[],migrationComplete:false});return}
  request.onerror=function(){resolve({captures:[],migrationComplete:false})};
  request.onsuccess=function(){
   var database=request.result;
   if(!database.objectStoreNames.contains('workspace')){database.close();resolve({captures:[],migrationComplete:false});return}
   var tx;try{tx=database.transaction('workspace','readonly');var get=tx.objectStore('workspace').getAll();get.onsuccess=function(){
    var all=get.result||[],prefix='quick-capture:'+(C.workspaceKey||'student-brain-data-v1-guest')+':',marker='quick-capture-migrated:'+(C.workspaceKey||'student-brain-data-v1-guest');
    resolve({captures:all.filter(function(item){return item&&typeof item.key==='string'&&item.key.indexOf(prefix)===0&&item.data}).map(function(item){return item.data}),migrationComplete:all.some(function(item){return item&&item.key===marker})});
   };get.onerror=function(){resolve({captures:[],migrationComplete:false})};tx.oncomplete=function(){database.close()};tx.onerror=function(){database.close()};
   }catch(_){database.close();resolve({captures:[],migrationComplete:false})}
  };
 });
}
async function saveCaptureRecord(capture){
 if(!capture||!capture.id||!String(capture.content||'').trim())throw new Error('Add some text before saving.');
 var database=await openCaptureDatabase(),record={id:String(capture.id),content:String(capture.content).slice(0,2000),created:Number(capture.created)||Date.now()};
 return new Promise(function(resolve,reject){
  var tx;try{tx=database.transaction('captures','readwrite');tx.objectStore('captures').put({key:captureStorageKey(record.id),data:record,savedAt:Date.now()})}catch(error){database.close();reject(error);return}
  tx.oncomplete=function(){database.close();resolve(record)};
  tx.onerror=function(){var error=tx.error||new Error('Quick Capture could not be saved on this device.');database.close();reject(error)};
  tx.onabort=function(){var error=tx.error||new Error('Quick Capture save was cancelled.');database.close();reject(error)};
 });
}
async function loadCaptureRecords(){
 var database=await openCaptureDatabase(),workspace=C.workspaceKey||'student-brain-data-v1-guest',marker='quick-capture-migrated:'+workspace;
 return new Promise(function(resolve,reject){
  var tx;try{tx=database.transaction('captures','readonly');var request=tx.objectStore('captures').getAll();
   request.onsuccess=async function(){
    try{
     var all=request.result||[],hasMarker=all.some(function(item){return item&&item.key===marker});
     if(hasMarker){var saved=all.filter(function(item){return item&&typeof item.key==='string'&&item.key.indexOf(workspace+':')===0&&item.data}).map(function(item){return item.data}).sort(function(a,b){return Number(b.created||0)-Number(a.created||0)});saved.migrationComplete=true;resolve(saved);database.close();return}
     var legacy=await readLegacyCaptures(),legacyCaptures=legacy.captures||[];
     var captures=all.filter(function(item){return item&&typeof item.key==='string'&&item.key.indexOf(workspace+':')===0&&item.data}).map(function(item){return item.data});
     var seen=new Set(captures.map(function(item){return item.id}));legacyCaptures.forEach(function(item){if(item&&item.id&&!seen.has(item.id)){captures.push(item);seen.add(item.id)}});
     if(legacy.migrationComplete){
      var write=database.transaction('captures','readwrite'),store=write.objectStore('captures');
      legacyCaptures.forEach(function(item){if(item&&item.id)store.put({key:captureStorageKey(item.id),data:item,savedAt:Date.now()})});
      store.put({key:marker,data:true,savedAt:Date.now()});
      write.oncomplete=function(){database.close();captures.migrationComplete=true;resolve(captures.sort(function(a,b){return Number(b.created||0)-Number(a.created||0)}))};
      write.onerror=function(){database.close();reject(write.error||new Error('Quick Capture migration could not be completed.'))};
      write.onabort=function(){database.close();reject(write.error||new Error('Quick Capture migration was cancelled.'))};
     }else{database.close();captures.migrationComplete=false;resolve(captures.sort(function(a,b){return Number(b.created||0)-Number(a.created||0)}))}
    }catch(error){database.close();reject(error)}
   };
   request.onerror=function(){database.close();reject(request.error||new Error('Saved captures could not be loaded.'))};
  }catch(error){database.close();reject(error);return}
  tx.onerror=function(){database.close();reject(tx.error||new Error('Saved captures could not be loaded.'))};
 });
}
async function markCaptureMigrationComplete(){
 var database=await openCaptureDatabase(),key='quick-capture-migrated:'+(C.workspaceKey||'student-brain-data-v1-guest');
 return new Promise(function(resolve,reject){
  var tx;try{tx=database.transaction('captures','readwrite');tx.objectStore('captures').put({key,data:true,savedAt:Date.now()})}catch(error){database.close();reject(error);return}
  tx.oncomplete=function(){database.close();resolve(true)};
  tx.onerror=function(){var error=tx.error||new Error('Capture migration status could not be saved.');database.close();reject(error)};
  tx.onabort=function(){var error=tx.error||new Error('Capture migration was cancelled.');database.close();reject(error)};
 });
}
async function deleteCaptureRecord(id){
 var database=await openCaptureDatabase();
 return new Promise(function(resolve,reject){
  var tx;try{tx=database.transaction('captures','readwrite');tx.objectStore('captures').delete(captureStorageKey(id))}catch(error){database.close();reject(error);return}
  tx.oncomplete=function(){database.close();resolve(true)};
  tx.onerror=function(){var error=tx.error||new Error('Saved capture could not be deleted.');database.close();reject(error)};
  tx.onabort=function(){var error=tx.error||new Error('Capture deletion was cancelled.');database.close();reject(error)};
 });
}
async function readOneShareInbox(){
 return await new Promise((resolve,reject)=>{
  const request=indexedDB.open('one-share-inbox',1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('captures'))request.result.createObjectStore('captures',{keyPath:'id'})};
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{const db=request.result,tx=db.transaction('captures','readonly'),get=tx.objectStore('captures').getAll();get.onsuccess=()=>{resolve(get.result||[]);db.close()};get.onerror=()=>{reject(get.error);db.close()}};
 });
}
async function removeOneSharedCapture(id){
 return await new Promise(resolve=>{const request=indexedDB.open('one-share-inbox',1);request.onsuccess=()=>{const db=request.result,tx=db.transaction('captures','readwrite');tx.objectStore('captures').delete(id);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();resolve(false)}};request.onerror=()=>resolve(false)});
}
async function handleSharedCapture(capture){
 const text=String(capture.text||'').slice(0,12000).trim(),url=window.OneSafeUrl?.(capture.url)||'',title=String(capture.title||'').slice(0,300).trim(),files=Array.isArray(capture.files)?capture.files:[];
 if(files.length){
  for(const item of files){
   if(!item?.blob||item.size>12*1024*1024){C.toast('Shared file is empty or over 12 MB');continue}
   const file=new File([item.blob],item.name||'Shared file',{type:item.type||item.blob.type||'application/octet-stream'});
   const isImage=file.type.startsWith('image/')||/\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(file.name);
   let ocr='';
   if(isImage&&window.Tesseract){try{ocr=await C.runImageOCR(file)}catch(error){console.warn("Operation failed; diagnostic details redacted.")}}
   await C.processUploadedDocuments([file]);
   const savedDocument=[...(getWorkspaceData().documents||[])].reverse().find(doc=>doc.name===file.name);
   const receiptText=ocr||savedDocument?.extractedText||'';
   const receipt=/(tax invoice|invoice|receipt|total amount|grand total|amount paid|gstin|cashier|subtotal)/i.test(receiptText)&&/\b(?:total|amount|paid|rs\.?|inr|₹)\b/i.test(receiptText);
   if(receipt){
    const amounts=[...receiptText.matchAll(/(?:grand\s+total|total\s+amount|amount\s+paid|total|₹|rs\.?|inr)\s*[:\-]?\s*(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/gi)].map(x=>Number(x[1].replace(/,/g,''))).filter(x=>x>0&&x<10000000);
    const amount=amounts.length?amounts[amounts.length-1]:'';
    const vendor=receiptText.split(/\r?\n/).map(x=>x.trim()).find(x=>x.length>2&&x.length<65&&!/invoice|receipt|gstin|phone|date|total|cashier/i.test(x))||file.name.replace(/\.[^.]+$/,'');
    C.openForm('expense');const form=document.querySelector('#edit-form');
    if(form){form.elements.description.value=vendor;form.elements.amount.value=amount;form.elements.category.value='Other';}
    C.toast(amount?'Receipt saved to Document Vault. Check the expense details.':'Receipt saved to Document Vault. Enter its amount to finish.');
   }else C.toast(file.type==='application/pdf'?'PDF added to Document Vault':'Image added to Document Vault');
  }
 }
 if(text||url){
  const command=/\b(remind me|set (?:a )?reminder|reminder laga|yaad dila|add (?:a )?task|create (?:a )?task|task bana|task add)\b/i.test(text);
  if(command){C.navigate('ask');await C.sendChat(text);return}
  const content=[text,url?'Shared link: '+url:''].filter(Boolean).join('\n\n');
  var workspace=getWorkspaceData();workspace.notes.unshift({id:C.uid(),title:title||'Shared from another app',content,subject:'Quick capture',tags:'shared quick capture',created:Date.now(),updated:Date.now()});
  await C.persist();C.data=getWorkspaceData();C.toast('Shared text saved as a note');
 }
}
async function consumeShareInbox(){try{var captures=await readOneShareInbox();for(var capture of captures){await handleSharedCapture(capture);await removeOneSharedCapture(capture.id)}if(!captures.length&&C)C.toast('No shared item was found. Please share it again.')}catch(error){console.warn("Operation failed; diagnostic details redacted.");if(C)C.toast('Could not open the shared item. Try sharing again.')}}
var captureLoadPromise=null,captureLoadWorkspace='',captureLoadGeneration=0;
function invalidateCaptureLoad(){captureLoadGeneration++;captureLoadPromise=null;captureLoadWorkspace=''}
function loadCaptures(){
 if(!C)return Promise.resolve([]);
 var workspace=C.workspaceKey||'student-brain-data-v1-guest',generation=captureLoadGeneration;
 if(captureLoadPromise&&captureLoadWorkspace===workspace)return captureLoadPromise;
 captureLoadWorkspace=workspace;
 captureLoadPromise=Promise.resolve(window.OneLifeTools.loadCaptures()).then(function(saved){
  if(generation!==captureLoadGeneration)return loadCaptures();
  var current=db().scratchpad,stored=Array.isArray(saved)?saved:[],byId=new Map();
  stored.forEach(function(item){if(item&&item.id)byId.set(item.id,item)});
  // The workspace snapshot is a second durable source, not disposable migration data.
  // Never let an empty dedicated store plus an old migration marker erase workspace captures.
  current.forEach(function(item){if(item&&item.id&&!byId.has(item.id))byId.set(item.id,item)});
  var merged=Array.from(byId.values()).sort(function(a,b){return Number(b.created||0)-Number(a.created||0)});
  var oldIds=new Set(stored.map(function(item){return item&&item.id}));
  var migrations=merged.filter(function(item){return item&&item.id&&!oldIds.has(item.id)});
  db().scratchpad=merged;
  return Promise.all(migrations.map(function(item){return window.OneLifeTools.saveCapture(item).then(function(){return true}).catch(function(){return false})})).then(function(results){
   if(results.some(function(ok){return !ok})||saved.migrationComplete)return merged;
   return window.OneLifeTools.markCapturesMigrated().then(function(){return merged});
  });
 }).catch(function(error){
  // IndexedDB may be blocked or unavailable; keep the workspace snapshot readable.
  if(generation!==captureLoadGeneration)return loadCaptures();
  captureLoadPromise=null;
  var fallback=Array.isArray(db().scratchpad)?db().scratchpad:[];
  return fallback.slice().sort(function(a,b){return Number(b.created||0)-Number(a.created||0)});
 });
 return captureLoadPromise;
}
async function persistQuickCapture(capture){
 var previous=db().scratchpad.slice();
 db().scratchpad=[capture].concat(previous.filter(function(item){return item&&item.id!==capture.id}));
 var result;
 try{result=typeof C.persist==='function'?await C.persist():null}
 catch(error){db().scratchpad=previous;throw error}
 if(!result||(!result.localSaved&&!result.indexedDbSaved)){
  db().scratchpad=previous;
  throw new Error('Browser and device workspace storage are unavailable. Your note was not saved.');
 }
 try{await window.OneLifeTools.saveCapture(capture);return {workspaceSaved:true,deviceBackup:true}}
 catch(error){return {workspaceSaved:true,deviceBackup:false,error}}
}

function save(){C.persist();C.toast('Saved in your One workspace')}
function budgetSummary(p,expenses){var spent=(expenses||[]).filter(e=>e.projectId===p.id&&(e.kind||'expense')==='expense').reduce((n,e)=>n+Number(e.amount||0),0),budget=Math.max(0,Number(p.budgetAmount)||0);return {budget,spent,remaining:Math.max(0,budget-spent),over:Math.max(0,spent-budget),percent:budget?Math.min(100,Math.round(spent/budget*100)):0}}
function budgetPortfolio(projects,expenses){var rows=(projects||[]).map(p=>({id:p.id,name:p.name||'Project',...budgetSummary(p,expenses)})).filter(x=>x.budget>0);var budget=rows.reduce((n,x)=>n+x.budget,0),spent=rows.reduce((n,x)=>n+x.spent,0);return {projects:rows.length,budget,spent,remaining:Math.max(0,budget-spent),over:rows.reduce((n,x)=>n+x.over,0),overCount:rows.filter(x=>x.over>0).length,watchCount:rows.filter(x=>x.over===0&&x.percent>=80).length,percent:budget?Math.min(100,Math.round(spent/budget*100)):0}}
function portfolioMarkup(projects,expenses){var p=budgetPortfolio(projects,expenses);if(!p.projects)return '<section class="life-budget-overview"><div><b>Project budgets</b><small>Set a budget on any project to track spending here.</small></div></section>';return '<section class="life-budget-overview"><div class="life-budget-overview-head"><div><span class="life-eyebrow">BUDGET OVERVIEW</span><b>'+money(p.spent)+' <small>spent of '+money(p.budget)+'</small></b></div><span class="life-budget-status">'+p.percent+'% used</span></div><div class="life-track"><span style="width:'+p.percent+'%"></span></div><div class="life-budget-metrics"><span>'+money(p.remaining)+' remaining</span><span>'+p.projects+' budgets</span><span>'+p.overCount+' over budget</span><span>'+p.watchCount+' near limit</span></div></section>'}
function classifyCapture(text){var s=String(text||'').trim();return /https?:\/\/[^\s]+/i.test(s)?'bookmark':/\b(remind|todo|to-do|need to|must|assignment|submit|deadline|buy|call|pay)\b/i.test(s)?'task':'note'}
function projectMarkup(p){var b=budgetSummary(p,C.data.expenses);return '<section class="life-project-budget"><div class="life-row"><div><b>Project budget</b><small>'+money(b.spent)+' spent · '+(b.budget?money(b.remaining)+' left':'No budget set')+'</small></div><button class="btn small" data-life-action="budget" data-id="'+esc(p.id)+'">'+(b.budget?'Edit budget':'Set budget')+'</button></div>'+(b.budget?'<div class="life-track"><span style="width:'+b.percent+'%"></span></div><small class="life-muted">'+b.percent+'% of '+money(b.budget)+' used'+(b.over?' · Over by '+money(b.over):'')+'</small>':'')+'<button class="life-link" data-life-action="project-expense" data-id="'+esc(p.id)+'">＋ Add project expense</button></section>'}
function scratch(){var all=db().scratchpad,rows=all.slice(0,4);return '<section class="life-card life-scratch"><div class="life-card-head"><div><span class="life-eyebrow">QUICK CAPTURE</span><h2>Instant Scratchpad</h2><p>Catch a thought before it slips away. Save it here, then move it into the right place whenever you are ready.</p></div><span class="life-icon" aria-hidden="true">✎</span></div><form data-life-form="scratch"><label class="life-scratch-label" for="one-scratchpad-content">Your quick note</label><textarea id="one-scratchpad-content" name="content" rows="3" maxlength="2000" aria-label="Scratchpad note" placeholder="Write or paste a thought, link, reminder…" required></textarea><div class="life-form-foot"><small class="life-muted"><span class="life-save-dot"></span> Saved privately in this browser and your One workspace</small><button class="btn primary small" type="submit">Save note <span aria-hidden="true">→</span></button></div><p class="life-capture-status" role="status" aria-live="polite"></p></form><div class="life-capture-help"><b>What happens next?</b> Your note stays here until you move or delete it. Links go to Notes → Bookmarks, task-like notes go to Tasks, and other thoughts go to Notes.</div><div class="life-capture-heading"><b>Saved captures</b><span>'+all.length+'</span></div>'+(rows.length?'<div class="life-capture-list">'+rows.map(x=>'<article><span>'+esc(x.content.slice(0,100))+'</span><div><button data-life-action="sort" data-id="'+esc(x.id)+'">Move to destination</button><button data-life-action="delete-capture" data-id="'+esc(x.id)+'" aria-label="Delete saved capture">×</button></div></article>').join('')+'</div>': '<p class="life-muted life-capture-empty">No saved captures yet. After you save a note, you’ll find it here.</p>')+(all.length>4?'<small class="life-muted">Showing the 4 most recent captures.</small>':'')+'</section>'}
function stats(){var month=day().slice(0,7),done=(C.data.tasks||[]).filter(t=>t.done&&t.completedAt&&new Date(Number(t.completedAt)).toLocaleDateString('en-CA').slice(0,7)===month).length,ex=(C.data.expenses||[]).filter(e=>(e.kind||'expense')==='expense'&&String(e.date||'').slice(0,7)===month),spent=ex.reduce((n,e)=>n+Number(e.amount||0),0),cats={};ex.forEach(e=>{var k=e.category||'Other';cats[k]=(cats[k]||0)+Number(e.amount||0)});var top=Object.keys(cats).sort((a,b)=>cats[b]-cats[a])[0]||'No expenses',dates=[];(C.data.habits||[]).forEach(h=>{dates=dates.concat(Array.isArray(h.completedDates)?h.completedDates:[])});var seen={};dates.forEach(d=>seen[d]=1);var cur=new Date(day()+'T12:00:00'),streak=0;while(seen[cur.toLocaleDateString('en-CA')]){streak++;cur.setDate(cur.getDate()-1)}return {month,done,spent,top,streak}}
function upsertItem(items,values,id){items=Array.isArray(items)?items.slice():[];var old=items.find(x=>x.id===id),item={id:id||uid(),type:values.type||old&&old.type||'application',title:String(values.title||'').trim(),date:values.date||'',status:values.status||'Active',amount:Number(values.amount)||0,notes:String(values.notes||'').slice(0,500),created:old?old.created:Date.now(),updated:Date.now()};if(old)return items.map(x=>x.id===id?item:x);items.unshift(item);return items}
function itemRow(x){var labels={application:'Job application',client:'Client',invoice:'Invoice',skill:'Skill goal'},meta=x.date?new Date(x.date+'T12:00:00').toLocaleDateString('en-IN'):'No date';if(x.amount)meta+=' · '+money(x.amount);return '<article><div><b>'+esc(x.title)+'</b><small>'+(labels[x.type]||x.type)+' · '+esc(x.status||meta)+(x.status?' · '+esc(meta):'')+'</small></div><div><button data-life-action="edit-item" data-id="'+esc(x.id)+'">Edit</button> <button data-life-action="delete-item" data-id="'+esc(x.id)+'">×</button></div></article>'}
function hub(){var d=db(),s=stats(),career=d.items.filter(x=>x.type!=='exam');return '<div class="life-hub"><div class="life-hub-head"><div><span class="life-eyebrow">ONE WORKSPACE</span><h2>Life tools</h2><p>Career steps, daily capture and monthly progress.</p></div><button class="life-close" data-life-action="close">×</button></div><section class="life-card"><div class="life-card-head"><div><span class="life-eyebrow">CAREER WORKSPACE</span><h3>Career & freelance</h3><p>Applications, clients, invoices and skill goals.</p></div><span>↗</span></div><div class="life-type-actions"><button data-life-action="add-item" data-type="application">＋ Job application</button><button data-life-action="add-item" data-type="client">＋ Client</button><button data-life-action="add-item" data-type="invoice">＋ Invoice</button><button data-life-action="add-item" data-type="skill">＋ Skill goal</button></div>'+(career.length?'<div class="life-item-list">'+career.map(itemRow).join('')+'</div>':'<p class="life-muted">No career items yet.</p>')+'</section><section class="life-card"><span class="life-eyebrow">MONTHLY RECAP</span><h3>'+s.month+' at a glance</h3><p>'+s.done+' tasks completed · '+money(s.spent)+' spent · '+s.streak+' day current habit streak</p><button class="btn primary small" data-life-action="share">Create story card</button></section><section class="life-card"><span class="life-eyebrow">ROOMMATES & TRIPS</span><h3>Split shared expenses</h3><p>Reuse Money → Split bills for flatmates and Group Trip for shared travel. Existing settlements, WhatsApp sharing and UPI links remain in place.</p><button class="btn primary small" data-life-action="split">Open Split bills →</button></section></div>'}
function modal(){var el=document.getElementById(modalId);if(!el){el=document.createElement('div');el.id=modalId;el.className='life-modal-wrap';document.body.appendChild(el)}return el}
function openCapture(){function show(error){modal().innerHTML='<div class="life-modal-backdrop" data-life-action="close"></div><div class="life-modal-dialog" role="dialog" aria-modal="true" aria-label="Quick Capture"><div class="life-hub"><div class="life-hub-head"><div><span class="life-eyebrow">QUICK CAPTURE</span><h2>Instant Scratchpad</h2><p>Save a thought now. Move it into Tasks or Notes later.</p></div><button class="life-close" data-life-action="close" aria-label="Close">×</button></div>'+scratch()+'</div></div>';document.body.classList.add('life-modal-open');if(error){var status=modal().querySelector('.life-capture-status');if(status){status.textContent='Saved captures could not be loaded. You can still try saving a new note.';status.className='life-capture-status is-error'}}}loadCaptures().then(function(){show()}).catch(show)}function open(){modal().innerHTML='<div class="life-modal-backdrop" data-life-action="close"></div><div class="life-modal-dialog" role="dialog" aria-modal="true">'+hub()+'</div>';document.body.classList.add('life-modal-open')}
function close(){var el=document.getElementById(modalId);if(el)el.innerHTML='';document.body.classList.remove('life-modal-open')}
function statusOptions(type,current){var list=type==='application'?['Applied','Shortlisted','Interview','Offer','Rejected']:type==='invoice'?['Draft','Sent','Paid','Overdue']:type==='skill'?['Not started','In progress','Completed']:['Active','On hold','Completed'];if(current&&!list.includes(current))list.unshift(current);return list.map(x=>'<option'+(x===current?' selected':'')+'>'+esc(x)+'</option>').join('')}
function migrateLegacyExamsToTasks(){var d=db(),exams=d.items.filter(x=>x.type==='exam');if(!exams.length)return false;C.data.tasks=Array.isArray(C.data.tasks)?C.data.tasks:[];exams.forEach(exam=>{var task=C.data.tasks.find(t=>t.id===exam.taskId||t.legacyExamId===exam.id||t.studentWorkspaceItemId===exam.id);var values={title:'Exam: '+String(exam.title||'').trim(),category:'Exam',due:exam.date||'',reminderTime:'09:00',repeatRule:'none',notifyBeforeMinutes:1440,priority:'High',paused:false,done:false,notes:exam.notes||'',legacyExamId:exam.id,updated:Date.now()};if(task){Object.assign(task,values);delete task.studentWorkspaceItemId;}else C.data.tasks.push({id:uid(),...values,created:exam.created||Date.now()});});d.items=d.items.filter(x=>x.type!=='exam');C.persist();return true;}
function addItem(type,id){var existing=id?db().items.find(x=>x.id===id):null;type=existing?existing.type:type;var label={exam:'Exam',application:'Job application',client:'Freelance client',invoice:'Invoice',skill:'Skill goal'}[type]||'Item';modal().innerHTML='<div class="life-modal-backdrop" data-life-action="close"></div><div class="life-modal-dialog"><div class="life-hub-head"><h2>'+(existing?'Edit ':'Add ')+label+'</h2><button class="life-close" data-life-action="close">×</button></div><form data-life-form="item" data-id="'+esc(existing&&existing.id||'')+'"><input type="hidden" name="type" value="'+type+'"><label>Name<input name="title" required maxlength="120" value="'+esc(existing&&existing.title||'')+'"></label><label>Date / deadline<input name="date" type="date" value="'+esc(existing&&existing.date||'')+'"></label><label>Status<select name="status">'+statusOptions(type,existing&&existing.status||'')+'</select></label><label>Amount (₹, optional)<input name="amount" type="number" min="0" step=".01" value="'+(existing?Number(existing.amount)||'':'')+'"></label><label>Notes<textarea name="notes" rows="2" maxlength="500">'+esc(existing&&existing.notes||'')+'</textarea></label>'+'<button class="btn primary">'+(existing?'Save changes':'Save')+'</button></form></div>';document.body.classList.add('life-modal-open')}
function projectDialog(id,expense){var p=(C.data.projects||[]).find(x=>x.id===id);if(!p)return;var fields=expense?'<input type="hidden" name="mode" value="expense"><label>Description<input name="description" required maxlength="100"></label><label>Amount (₹)<input name="amount" type="number" min=".01" step=".01" required></label><label>Date<input name="date" type="date" value="'+day()+'" required></label>':'<input type="hidden" name="mode" value="budget"><label>Budget (₹)<input name="budget" type="number" min="0" step="1" value="'+(Number(p.budgetAmount)||'')+'" required></label>';modal().innerHTML='<div class="life-modal-backdrop" data-life-action="close"></div><div class="life-modal-dialog"><div class="life-hub-head"><h2>'+esc(p.name)+' · Project finances</h2><button class="life-close" data-life-action="close">×</button></div><form data-life-form="project" data-id="'+esc(id)+'">'+fields+'<button class="btn primary">'+(expense?'Add expense':'Save budget')+'</button></form></div>';document.body.classList.add('life-modal-open')}
function captureSort(item){var kind=classifyCapture(item.content),raw=String(item.content||'').trim(),destination='notes',message='Moved to Notes. Open Notes to find it.';if(kind==='bookmark'){C.data.notes.unshift({id:uid(),title:raw.slice(0,70),content:raw,subject:'Bookmark',tags:'bookmark quick-capture',created:Date.now(),updated:Date.now()});message='Moved to Notes → Bookmarks. Open Notes to find it.'}else if(kind==='task'){C.data.tasks.unshift({id:uid(),title:raw.slice(0,120),category:'Personal',priority:'Medium',repeatRule:'none',done:false,created:Date.now(),updated:Date.now()});destination='tasks';message='Moved to Tasks. Open Tasks to find it.'}else{C.data.notes.unshift({id:uid(),title:raw.slice(0,55)||'Quick note',content:raw,subject:'Quick capture',tags:'quick-capture',created:Date.now(),updated:Date.now()})}db().scratchpad=db().scratchpad.filter(x=>x.id!==item.id);C.persist();C.navigate(destination);C.toast(message)}
function story(){var s=stats(),cv=document.createElement('canvas');cv.width=1080;cv.height=1920;var x=cv.getContext('2d'),g=x.createLinearGradient(0,0,1080,1920);g.addColorStop(0,'#101c35');g.addColorStop(1,'#315c83');x.fillStyle=g;x.fillRect(0,0,1080,1920);x.fillStyle='#b9d8ff';x.font='bold 38px Arial';x.fillText('ONE  /  MONTHLY RECAP',90,150);x.fillStyle='#fff';x.font='bold 92px Arial';x.fillText(s.month,90,330);x.font='42px Arial';x.fillStyle='#d9e8fa';x.fillText('A month of small wins.',90,410);[['TASKS COMPLETED',String(s.done)],['TOTAL SPENDING',money(s.spent)],['TOP EXPENSE CATEGORY',s.top],['CURRENT HABIT STREAK',s.streak+' days']].forEach((c,i)=>{var y=540+i*270;x.fillStyle='rgba(255,255,255,.10)';x.beginPath();if(x.roundRect)x.roundRect(80,y,920,220,34);else x.rect(80,y,920,220);x.fill();x.fillStyle='#b9d8ff';x.font='bold 28px Arial';x.fillText(c[0],130,y+72);x.fillStyle='#fff';x.font=c[1].length>18?'bold 42px Arial':'bold 66px Arial';x.fillText(c[1],130,y+160)});x.fillStyle='#d9e8fa';x.font='30px Arial';x.fillText('Made with One',90,1780);cv.toBlob(async blob=>{if(!blob){C.toast('Could not create story card');return}var file=new File([blob],'one-recap-'+s.month+'.png',{type:'image/png'});try{if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'My One monthly recap'});else{var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);C.toast('Story card saved as PNG')}}catch(e){if(e.name!=='AbortError')C.toast('Could not share story card')}})}
function careerMarkup(){var markup=hub(),start=markup.indexOf('<section class="life-card"><div class="life-card-head"><div><span class="life-eyebrow">CAREER WORKSPACE');var end=markup.indexOf('<section class="life-card"><span class="life-eyebrow">MONTHLY RECAP',start);if(start<0||end<0)return '';return '<div class="life-career">'+markup.slice(start,end)+'</div>'}
function home(root){if(!root||root.querySelector('.life-home-tools'))return;var el=document.createElement('section');el.className='life-home-tools';el.innerHTML=scratch()+'<section class="life-card life-recap"><span class="life-eyebrow">MONTHLY RECAP</span><h3>Share your progress</h3><p>Make a story card from your tasks, spending and habit activity.</p><button class="btn small" data-life-action="share">Create story card</button></section>'+careerMarkup();root.append(el)}
function refreshHomeScratchpad(root){var tools=root&&root.querySelector('.life-home-tools'),current=tools&&tools.querySelector('.life-scratch');if(!current)return;var holder=document.createElement('div');holder.innerHTML=scratch();if(holder.firstElementChild)current.replaceWith(holder.firstElementChild)}
function enhance(ctx){if(!ctx||!ctx.root||!ctx.data)return;C=ctx;db();migrateLegacyExamsToTasks();var root=ctx.root;if(ctx.page==='overview'){home(root);var captureWorkspace=ctx.workspaceKey||'student-brain-data-v1-guest';loadCaptures().then(function(){if(!C||(C.workspaceKey||'student-brain-data-v1-guest')!==captureWorkspace)return;var activeRoot=typeof document.querySelector==='function'?document.querySelector('#page-content'):root;if(activeRoot)refreshHomeScratchpad(activeRoot)}).catch(function(){var tools=root.querySelector('.life-home-tools'),current=tools&&tools.querySelector('.life-scratch');if(current){var status=current.querySelector('.life-capture-status');if(status){status.textContent='Saved captures could not be refreshed. Your existing notes are still stored on this device.';status.className='life-capture-status is-error'}}})}if(ctx.page==='projects'){if(!root.querySelector('.life-budget-overview')){var first=root.querySelector('.project-card');(first||root.firstElementChild)?.before(document.createRange().createContextualFragment(portfolioMarkup(ctx.data.projects,ctx.data.expenses)))}root.querySelectorAll('.project-card').forEach(card=>{if(card.querySelector('.life-project-budget'))return;var id=card.querySelector('[data-action="edit-project"]')?.dataset.id,p=(ctx.data.projects||[]).find(x=>x.id===id);if(p)card.insertAdjacentHTML('beforeend',projectMarkup(p))})}if(ctx.page==='expenses'&&window.moneyTab==='split'&&!root.querySelector('.life-roommate-note')){var n=document.createElement('section');n.className='life-roommate-note';n.innerHTML='<b>Flatmates or weekend trip?</b><span>Use group names for rent, Wi-Fi, groceries and travel. Shared trip invites and UPI / WhatsApp settlement are already available below.</span>';root.querySelector('.split-bill-create')?.before(n)}}
function click(e){var b=e.target.closest('[data-life-action]');if(!b||!C)return;var a=b.dataset.lifeAction,id=b.dataset.id;if(a==='open-capture'){openCapture();return}if(a==='open'){open();return}if(a==='close'){close();return}if(a==='budget'||a==='project-expense'){projectDialog(id,a==='project-expense');return}if(a==='add-item'){addItem(b.dataset.type);return}if(a==='edit-item'){var item=db().items.find(x=>x.id===id);if(item)addItem(item.type,id);return}if(a==='split'){close();C.navigate('expenses','split');return}if(a==='share'){story();return}if(a==='delete-capture'){Promise.resolve(deleteCaptureRecord(id)).then(function(){invalidateCaptureLoad();db().scratchpad=db().scratchpad.filter(x=>x.id!==id);C.render();C.toast('Capture deleted.')}).catch(function(){C.toast('Could not delete this capture. Please try again.')});return}if(a==='sort'){var item=db().scratchpad.find(x=>x.id===id);if(item)captureSort(item);return}if(a==='delete-item'){db().items=db().items.filter(x=>x.id!==id);save();open()}}
function submit(e){var f=e.target;if(!C)return;if(f.matches('[data-life-form="scratch"]')){e.preventDefault();e.stopPropagation();var text=String(new FormData(f).get('content')||'').trim();if(!text)return;var button=f.querySelector('button[type="submit"]'),status=f.querySelector('.life-capture-status'),capture={id:uid(),content:text,created:Date.now()};if(button){button.disabled=true;button.textContent='Saving…'}if(status){status.textContent='Saving your note on this device…';status.className='life-capture-status is-saving'}invalidateCaptureLoad();persistQuickCapture(capture).then(function(result){if(status){status.textContent=result.deviceBackup?'Saved on this device and in your One workspace.':'Saved in your One workspace. Device backup unavailable: '+(result.error&&result.error.message?result.error.message:'storage error');status.className='life-capture-status is-saved'}if(typeof C.render==='function')C.render();C.toast(result.deviceBackup?'Note saved. You can find it under Saved captures.':'Note saved in your One workspace.');}).catch(function(error){if(button){button.disabled=false;button.textContent='Save note →'}if(status){status.textContent=error&&error.message?error.message:'Your note could not be saved. Please check storage and try again.';status.className='life-capture-status is-error'}C.toast('Note was not saved. Check device storage and try again.');});return}if(f.matches('[data-life-form="item"]')){e.preventDefault();var v=Object.fromEntries(new FormData(f).entries());if(!String(v.title||'').trim())return;db().items=upsertItem(db().items,v,f.dataset.id||'');save();open();return}if(f.matches('[data-life-form="project"]')){e.preventDefault();var p=(C.data.projects||[]).find(x=>x.id===f.dataset.id);if(!p)return;var v=Object.fromEntries(new FormData(f).entries());if(v.mode==='expense'){var amount=Number(v.amount);if(!Number.isFinite(amount)||amount<=0){C.toast('Enter a valid amount');return}C.data.expenses.unshift({id:uid(),kind:'expense',description:String(v.description).trim(),amount,category:'Project',date:v.date,projectId:p.id,created:Date.now(),updated:Date.now()})}else{var budget=Number(v.budget);if(!Number.isFinite(budget)||budget<0){C.toast('Enter a valid budget');return}p.budgetAmount=budget;p.updated=Date.now()}save();close();C.render()}}
function bind(){if(bound)return;bound=true;document.addEventListener('click',click);document.addEventListener('submit',submit)}
window.OneLifeTools={enhance,open,recap:stats,budgetSummary,budgetPortfolio,classifyCapture,sortCapture:captureSort,upsertItem,saveCapture:saveCaptureRecord,loadCaptures:loadCaptureRecords,markCapturesMigrated:markCaptureMigrationComplete,deleteCapture:deleteCaptureRecord,consumeShareInbox};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
if(window.render)window.render();
})();