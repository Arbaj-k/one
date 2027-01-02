(function(){
'use strict';
window.buildStudentBrainAIRequest=async function(question,targetDocId=null){
 const terms=aiQueryTerms(question),allDocs=(data.documents||[]).filter(doc=>doc&&doc.id);
const docList=allDocs.filter(doc=>(!targetDocId||doc.id===targetDocId)&&(
  doc.extractedJson||String(doc.extractedText||doc.ocrText||'').trim()||
  (Array.isArray(doc.chunks)&&doc.chunks.some(chunk=>String(chunk?.text||'').trim()))
 ));
 const rankedJson=docList.map(doc=>{
  const searchable=[doc.name,doc.originalName,doc.extractedText,doc.ocrText,doc.summary,doc.extractedJson?.extracted_text,JSON.stringify(doc.extractedJson?.structured_data||doc.extractedJson||{}),...(Array.isArray(doc.chunks)?doc.chunks.map(chunk=>chunk?.text||''):[])].filter(Boolean).join(' ');
  const keywordMatch=askOneDocumentKeywordMatch(question,searchable);
  const contentQuality=aiDocumentExtractedText(doc).trim().length?0.25:0;
  return {doc,score:keywordMatch.score+contentQuality,keywordCoverage:keywordMatch.coverage};
 }).sort((a,b)=>b.score-a.score||Number(b.doc.createdAt||b.doc.created||b.doc.updated||0)-Number(a.doc.createdAt||a.doc.created||a.doc.updated||0)).slice(0,targetDocId?1:8);
 const jsonDocuments=rankedJson.map(({doc})=>({source:'Document JSON: '+doc.name,name:doc.name,document_type:doc.extractedJson?.document_type||'unclassified',extracted_text:aiDocumentExtractedText(doc).slice(0,12000),structured_data:compactDocumentAIValue(doc.extractedJson?.structured_data||{}),source_pages:compactDocumentAIValue(doc.extractedJson?.source_pages||doc.extractedJson?.pages||[]),warnings:compactDocumentAIValue(doc.extractedJson?.warnings||doc.extractedJson?.extraction_notes||[])}));

 const projectCandidates=(data.projects||[]).map(project=>({project,score:aiTextScore([project.name,project.description].join(' '),terms)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
 const contextProject=projectCandidates.length&&projectCandidates[0].score>=2?projectCandidates[0].project:null;
 const isProjectLinked=item=>!!contextProject&&(item.projectId===contextProject.id||item.relatedProjectId===contextProject.id||(Array.isArray(item.projectIds)&&item.projectIds.includes(contextProject.id)));
 const retrieval=aiBuildDocumentEvidence(allDocs,question,targetDocId,{maxDocs:targetDocId?1:8,maxChunks:targetDocId?32:32,maxChars:26000});
 // Structured timetable JSON is authoritative and must reach the model even when
 // OCR chunks contain no matching words or an older upload has sparse extracted text.
 if(isTimetableQuestion(question)){
  const timetableCandidates=(targetDocId?allDocs.filter(doc=>doc.id===targetDocId):allDocs)
   .map(doc=>({doc,json:savedTimetableJSON(doc,question),score:(savedTimetableJSON(doc,question)?100:0)+aiTextScore([doc.name,doc.originalName,doc.tags,doc.note,doc.extractedText].join(' '),terms)}))
   .filter(item=>item.json).sort((a,b)=>b.score-a.score||Number(b.doc.createdAt||b.doc.created||0)-Number(a.doc.createdAt||a.doc.created||0));
  const selected=timetableCandidates.slice(0,targetDocId?1:2);
  for(const item of selected){
   if(retrieval.evidence.some(hit=>hit.doc.id===item.doc.id&&/structured timetable/i.test(hit.text)))continue;
   retrieval.evidence.push({doc:item.doc,label:'Saved structured timetable: '+item.doc.name,text:'Saved structured timetable data (primary source):\\n'+item.json,page:null,score:100});
   if(!retrieval.documents.includes(item.doc.id))retrieval.documents.push(item.doc.id);
  }
 }
 if(!targetDocId&&contextProject){
  const linkedDocs=allDocs.filter(doc=>isProjectLinked(doc)&&!retrieval.evidence.some(hit=>hit.doc.id===doc.id)).slice(0,3);
  for(const doc of linkedDocs){
   const text=String(doc.extractedText||doc.extractedJson?.extracted_text||doc.summary||'').slice(0,6000);
   if(text)retrieval.evidence.push({doc,label:'File: '+doc.name+' · linked to project '+(contextProject.name||contextProject.title||''),text});
  }
 }
 const documents=[],sources=[];
 let totalChars=0,inlineFile,fileRef;
 for(const hit of retrieval.evidence){
  const doc=hit.doc,label=hit.label,block='['+label+']\\n'+hit.text;
  if(totalChars+block.length>39000)continue;
  let target=documents.find(entry=>entry.id===doc.id);
  if(!target){
   target={id:doc.id,name:doc.name,type:doc.type||'file',
    content:'',json:compactDocumentAIValue(doc.extractedJson||null),tables:extractStructuredTables(aiDocumentExtractedText(doc)).slice(0,20),
    timetable:extractTimetableData(aiDocumentExtractedText(doc)).slice(0,50)};
   documents.push(target);
  }
  target.content+=(target.content?'\\n\\n':'')+block;
  totalChars+=block.length;
  if(!sources.includes(label))sources.push(label);
 }
 // If a relevant uploaded image is matched, attach its locally saved original to Gemini.
 // OCR can miss menu labels, mixed Hindi/English text, and table/column relationships.
 // Only send the best-matching image, and only when it is already stored locally.
 const queryLooksLikeMealMenu=/\b(?:mess|menu|meal|dinner|lunch|breakfast|hostel|canteen|food)\b|thursday|thrusday|khana|raat ka|रात|खाना|मेस|भोजन|नाश्ता/iu.test(String(question||''));
 const mealDocumentCandidates=queryLooksLikeMealMenu?allDocs.filter(doc=>doc&&['image','pdf'].includes(doc.type)).map(doc=>({doc,score:aiTextScore([doc.name,doc.originalName,doc.tags,doc.note,doc.summary,doc.extractedText,doc.extractedJson?.document_type,doc.extractedJson?.title].join(' '),['mess','menu','meal','hostel','food','breakfast','lunch','dinner','weekly'])+(/mess|menu|meal|hostel|canteen|food|भोजन|मेस/i.test([doc.name,doc.originalName,doc.tags,doc.note,doc.extractedJson?.document_type,doc.extractedJson?.title].join(' '))?12:0)})).sort((a,b)=>b.score-a.score||Number(b.doc.created||b.doc.createdAt||0)-Number(a.doc.created||a.doc.createdAt||0)): [];
 const documentQuestion=isDocumentContentQuestion(question)||/\b(?:this|the|my|uploaded|attached)\s+(?:file|document|image|photo|pdf)\b|\b(?:read|inspect|analyse|analyze|summari[sz]e|extract|what(?:'s| is) in)\b.*\b(?:file|document|image|photo|pdf)\b/i.test(String(question||''));
 const latestDocument=documentQuestion?allDocs.filter(doc=>doc&&['image','pdf'].includes(doc.type)).sort((a,b)=>Number(b.created||b.createdAt||b.updated||0)-Number(a.created||a.createdAt||a.updated||0))[0]:null;
 // Never attach an arbitrary original image/PDF when several files are in scope:
 // the vision model can over-focus on that one file and ignore the other uploaded documents.
 // Original binary attachment is allowed only for an explicitly selected file, or when
 // retrieval has confidently narrowed the request to exactly one saved document.
 const singleRetrievedDocId=retrieval.documents.length===1?retrieval.documents[0]:null;
 const originalCandidate=(targetDocId?allDocs.find(doc=>doc.id===targetDocId):null)||
  (singleRetrievedDocId?allDocs.find(doc=>doc.id===singleRetrievedDocId):null)||
  (allDocs.length===1?allDocs[0]:null);
 if(originalCandidate){
  const matchedDoc=originalCandidate;
  if(matchedDoc&&['image','pdf'].includes(matchedDoc.type)){
   const label='File: '+matchedDoc.name+' · original file';
   const mimeType=normalizedDocumentMime({name:matchedDoc.originalName||matchedDoc.name,type:matchedDoc.mimeType||''});
   try{
    let original=await getOriginalDocument(matchedDoc.id);
    let blob=original?.blob||null;
    if(blob&&['application/pdf','image/jpeg','image/png','image/webp'].includes(mimeType)&&blob.size>0&&blob.size<=3*1024*1024){
     inlineFile={name:matchedDoc.originalName||matchedDoc.name,mimeType,dataBase64:await fileToBase64(blob)};
    }else if(matchedDoc.storagePath){
     fileRef={name:matchedDoc.originalName||matchedDoc.name,mimeType,storagePath:matchedDoc.storagePath};
    }else if(blob&&['application/pdf','image/jpeg','image/png','image/webp'].includes(mimeType)){
     // Larger local-only files still contribute their complete OCR text; do not silently claim the original is attached.
     if(blob.size>3*1024*1024)throw new Error('This file is larger than the 3 MB visual-analysis limit and has not finished cloud upload. Wait for cloud sync, then ask again.');
    }
    if((inlineFile||fileRef)&&!sources.includes(label))sources.push(label);
   }catch(fileError){console.warn('Original document could not be attached to Ask One; details redacted.');if(documentQuestion)throw fileError}
  }
 }
 const noteQuestionText=String(question||'');
 const asksNotes=/\b(?:note|notes|saved|save|likha|likhi|likhe|yaad|jankari|jaankari|what did i write|what have i saved|mere notes|meri notes|notes mein|notes me|notes mai|notes mae)\b|नोट|नोट्स|लिखा|सेव/iu.test(noteQuestionText);
 const asksAllNotes=/\b(?:all|every|saare|saari|sabhi|sab|jo\s+(?:bhi\s+)?saved|what(?:'s| is)\s+(?:saved|in)|kya\s+(?:kya\s+)?saved|mere\s+notes|meri\s+notes|notes\s+(?:mein|me|mai|mae)\s+(?:kya|jo)|notes\s+(?:batao|dikhao)|show\s+(?:all\s+)?(?:my\s+)?notes|list\s+(?:all\s+)?(?:my\s+)?notes)\b|सारे\s*नोट्स|सभी\s*नोट्स/iu.test(noteQuestionText);
 const rankedNotes=(data.notes||[]).filter(note=>!(note?.isPrivate===true||note?.private===true||note?.visibility==='private'||note?.aiShare===false)).map(note=>({note,score:aiTextScore([note.title,note.subject,note.tags,note.content].join(' '),terms)+(isProjectLinked(note)?100:0)})).sort((a,b)=>b.score-a.score||Number(b.note.updated||b.note.created||0)-Number(a.note.updated||a.note.created||0));
 // Inventory-style questions must return the user's saved notes, not only keyword matches.
 const noteMatches=rankedNotes.filter(item=>item.score>0);
 const selectedNotes=asksAllNotes?rankedNotes.slice(0,20):(noteMatches.length?noteMatches:(asksNotes?rankedNotes.slice(0,10):[]));
 // Keep the source allow-list in sync with every note sent to the model.
 const notes=selectedNotes
  .slice(0,20)
  .map(({note})=>{
   const source='Note: '+(note.title||'Untitled note');
   sources.push(source);
   return {
    source,
    title:String(note.title||''),
    subject:String(note.subject||''),
    tags:String(note.tags||''),
    content:String(note.content||'').slice(0,2400),sourceDocumentId:String(note.sourceDocumentId||'')
   };
  });
 const overviewIntent=/\b(?:summari[sz]e|daily briefing|my day|overview|what should i do|today'?s priorities|onebuddy|my workspace|workspace status|what(?:'s| is) happening|what(?:'s| is) going on)\b/i.test(question);
 const asksProjects=overviewIntent||/\b(?:project|projects|milestone|progress)\b/i.test(question);
 const asksTasks=overviewIntent||asksProjects||/\b(?:task|tasks|todo|to-do|deadline|due|planner|today|tomorrow|kal|aaj|priority|pending|overdue|schedule|assignment|homework|kaam|kam|karna|karne|baaki|bache|adhure|zimmedari|zimmedariyan)\b|काम|कार्य|बाकी|बचे|अधूरे|जिम्मेदारी/iu.test(question);
 const asksMoney=overviewIntent||/\b(?:money|expense|expenses|spend|spent|spending|iss?\s+month|this\s+month|last\s+month|monthly|udhaar|owe|lent|borrowed|budget|rupees?|rs\.?|₹|payment|paid|kharch|kharcha|kharche|kharchaa|paise|paisa|len.?den|income|kamaya|kamai|salary|hisab|hisaab|kitna laga|kitna kharch)\b|खर्च|खर्चा|पैसे|पैसा|उधार|कमाई|आमदनी|हिसाब/iu.test(question);
 const asksMemories=/\b(?:remember|memory|memories|preference|previously|before|last time|what did i tell)\b/i.test(question);
 const asksRoutines=overviewIntent||/\b(?:habit|habits|routine|routines|study session|focus session)\b/i.test(question);
 const taskPool=(data.tasks||[]);
 let selectedTasks=[];
 if(asksTasks){
  const ranked=taskPool.map(task=>({task,score:aiTextScore([task.title,task.category,task.notes,task.due].join(' '),terms)}));
  const matches=ranked.filter(item=>item.score>0).sort((a,b)=>b.score-a.score||String(a.task.due||'9999').localeCompare(String(b.task.due||'9999')));
  if(overviewIntent){
   const nextWeek=new Date(today()+'T00:00:00');nextWeek.setDate(nextWeek.getDate()+7);
   const weekKey=nextWeek.getFullYear()+'-'+String(nextWeek.getMonth()+1).padStart(2,'0')+'-'+String(nextWeek.getDate()).padStart(2,'0');
   selectedTasks=taskPool.filter(task=>!task.done&&(!task.due||task.due<=weekKey)).sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))).slice(0,25);
  }else if(matches.length)selectedTasks=matches.map(item=>item.task).slice(0,40);
  else if(/\b(?:my|mere|meri|saare|all|list|show|batao|dikhao|tasks?|todos?|pending|to.?do|kaam|kam|karna|karne|baaki|bache|adhure)\b|मेरे|मेरी|काम|कार्य|बाकी|बचे|टास्क/iu.test(String(question||''))){
   selectedTasks=taskPool.slice().sort((a,b)=>Number(b.updated||b.created||0)-Number(a.updated||a.created||0)).slice(0,40);
  }
 }
 const tasks=selectedTasks.map(task=>{const source='Task: '+String(task.title||'Untitled task');sources.push(source);return {source,title:task.title||'',category:task.category||'',due:task.due||null,priority:task.priority||'Medium',completed:!!task.done,notes:String(task.notes||'').slice(0,500)}});
 let selectedProjects=[];
 if(asksProjects){
  const ranked=(data.projects||[]).map(project=>({project,score:aiTextScore([project.name,project.title,project.description,project.status].join(' '),terms)}));
  const matches=ranked.filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
  selectedProjects=matches.map(item=>item.project).slice(0,15);
 }
 const projects=selectedProjects.map(project=>{const source='Project: '+String(project.name||project.title||'Untitled project');sources.push(source);return {source,name:project.name||project.title||'',description:String(project.description||'').slice(0,700),status:project.status||'In progress',targetDate:project.targetDate||null}});
 let selectedMemories=[];
 if(asksMemories){
  const ranked=(data.memories||[]).map(memory=>({memory,score:aiTextScore([memory.title,memory.category,memory.content].join(' '),terms)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
  selectedMemories=ranked.map(item=>item.memory).slice(0,15);
 }
 const memories=selectedMemories.map(memory=>{const source='Personal memory: '+String(memory.title||'Memory');sources.push(source);return {source,title:memory.title||'',category:memory.category||'',content:String(memory.content||'').slice(0,700)}});
 const studySessions=asksRoutines?(data.studySessions||[]).slice(-15).map(session=>Object.fromEntries(Object.entries(session||{}).filter(([key,value])=>!['id','created','updated'].includes(key)&&value!==null&&value!==undefined))):[];
 if(studySessions.length)sources.push('Study sessions');
 const routines=asksRoutines?(data.routines||[]).slice(-30).map(item=>({title:item.title||item.name||'',schedule:item.schedule||item.frequency||'',time:item.time||'',active:item.active!==false,notes:String(item.notes||'').slice(0,300)})):[];
 if(routines.length)sources.push('Routines');
 const habits=asksRoutines?(data.habits||[]).slice(-30).map(item=>({title:item.title||item.name||'',frequency:item.frequency||'',streak:item.streak||0,active:item.active!==false})):[];
 if(habits.length)sources.push('Habits');
 const focusSessions=asksRoutines?(data.focusSessions||[]).slice(-20).map(item=>({title:item.title||item.label||'Focus session',duration:item.duration||item.minutes||0,startedAt:item.startedAt||item.createdAt||item.created||null,completed:!!item.completed})):[];
 if(focusSessions.length)sources.push('Focus sessions');
 const expenses=asksMoney?(data.expenses||[]).slice(-100).map(expense=>({description:expense.description||'',category:expense.category||'',person:expense.person||'',kind:expense.kind||'expense',amount:expense.amount||0,date:expense.date||'',dueDate:expense.dueDate||''})):[];
 const moneyBudgets=asksMoney?(data.moneyBudgets||[]).slice(-12).map(item=>({month:item.month||'',amount:Number(item.amount)||0,adjustments:Array.isArray(item.adjustments)?item.adjustments.map(extra=>({label:extra.label||extra.name||'',amount:Number(extra.amount)||0})):[]})):[];
 const moneySettings=asksMoney?{baseMonthlyBudget:data.moneySettings?.baseMonthlyBudget??null,currentBalance:data.moneySettings?.currentBalance??null}:undefined;
 if(expenses.length||moneyBudgets.length||Number(moneySettings?.baseMonthlyBudget)>0)sources.push('Money & Budget');
 const intelligence={dailyPlan:overviewIntent?phase4DailyPlan().answer:undefined,projectRisks:asksProjects?phase4ProjectRisks().answer:undefined,spendingInsights:asksMoney?phase4SpendingInsights().answer:undefined};
 const structuredDocuments=rankedJson.map(({doc})=>({id:doc.id,name:doc.name,type:doc.type||'file',savedAt:doc.jsonSavedAt||doc.jsonConvertedAt||doc.ocrCompletedAt||null,documentType:doc.extractedJson?.document_type||'unknown',extractionStatus:doc.extractedJson?.extraction_status||doc.ocrStatus||'saved',extracted_text:aiDocumentExtractedText(doc).slice(0,10000),structured_data:compactDocumentAIValue(doc.extractedJson?.structured_data||{}),source_pages:compactDocumentAIValue(doc.extractedJson?.source_pages||doc.extractedJson?.pages||[]),warnings:compactDocumentAIValue(doc.extractedJson?.warnings||doc.extractedJson?.extraction_notes||[])}));
 for(const doc of structuredDocuments){const label='Document JSON: '+doc.name;if(!sources.includes(label))sources.push(label)}
 return {workspace:{today:today(),notes,tasks,projects,memories,expenses,moneyBudgets,moneySettings,routines,habits,focusSessions,studySessions,documents,jsonDocuments,structuredDocuments,intelligence},sources:[...new Set([...sources,...jsonDocuments.map(item=>item.source)])].slice(0,40),inlineFile,fileRef};
};

const ensureFollowUpsData=raw=>{const d=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};if(!Array.isArray(d.followUps))d.followUps=[];return d};
data=ensureFollowUpsData(data);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const followups=()=>data.followUps||[];
const peopleHTML=()=>{const items=followups().filter(x=>!x.done).sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))).slice(0,5);return '<section class="card one-intel"><div class="eyebrow">PEOPLE & FOLLOW-UPS</div><div class="row"><h2>Pending follow-ups</h2><span class="tag">'+items.length+' pending</span></div><details class="one-follow-details"><summary>＋ Add follow-up</summary><form class="one-follow-form"><input name="person" required placeholder="Person name"><input name="context" required placeholder="What do you need to discuss?"><div class="one-follow-row"><select name="kind"><option value="response">Reply / response</option><option value="payment">Payment</option><option value="meeting">Meeting</option><option value="other">Other</option></select><input name="due" type="date" value="'+today()+'"><button class="btn primary">Save</button></div></form></details><div class="list">'+(items.length?items.map(x=>'<div class="list-item"><div class="list-copy"><b>'+safe(x.person)+' · '+safe(x.context)+'</b><small>'+safe(x.kind)+' · '+(x.due||'No date')+'</small></div><button class="btn small" data-intel-done="'+safe(x.id)+'">Done</button></div>').join(''):'<div class="empty">No pending follow-ups.</div>')+'</div></section>'};
const knowledgeHTML=()=>{const privacy=data.aiPrivacy||{},rows=[...(privacy.projects===true?(data.projects||[]):[]).map(x=>({type:'Project',id:x.id,title:x.name||x.title||'Project',projectId:x.id,text:x.description||''})),...(privacy.notes===true?(data.notes||[]).filter(x=>!(x?.isPrivate===true||x?.private===true||x?.visibility==='private'||x?.aiShare===false)):[]).map(x=>({type:'Note',id:x.id,title:x.title||'Untitled note',projectId:x.projectId,text:x.content||''})),...(privacy.documents===true?(data.documents||[]):[]).map(x=>({type:'Document',id:x.id,title:x.name||'Document',projectId:x.projectId,text:x.summary||x.extractedText||''})),...(privacy.tasks===true?(data.tasks||[]):[]).map(x=>({type:'Task',id:x.id,title:x.title||'Task',projectId:x.projectId,text:x.notes||''}))],pairs=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j],same=a.projectId&&a.projectId===b.projectId,words=x=>new Set((x.title+' '+x.text).toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3)),shared=[...words(a)].filter(w=>words(b).has(w));if(same||shared.length>=2)pairs.push({a,b,same,shared})}return '<section class="card one-intel"><div class="eyebrow">CONNECTED PERSONAL KNOWLEDGE</div><h2>Related notes, files, projects & tasks</h2><p class="muted">Suggested links are based on shared project IDs and overlapping topics. Review before treating them as confirmed.</p><div class="list">'+(pairs.length?pairs.slice(0,6).map(p=>'<div class="list-item"><div class="list-copy"><b>'+safe(p.a.title)+' ↔ '+safe(p.b.title)+'</b><small>'+p.a.type+' + '+p.b.type+' · '+(p.same?'Same project':'Shared topics: '+p.shared.slice(0,4).join(', '))+'</small></div></div>').join(''):'<div class="empty">Add related project links or matching notes and files to discover connections.</div>')+'</div><small class="muted">Gap check: '+(data.projects||[]).filter(p=>!(data.tasks||[]).some(t=>t.projectId===p.id)).length+' project(s) currently have no linked tasks.</small></section>'};
const oldBuild=buildStudentBrainAIRequest;
buildStudentBrainAIRequest=async function(q,id){const r=await oldBuild(q,id),s=String(q||'').toLowerCase();r.workspace=r.workspace||{};if(data.aiPrivacy?.people===true&&/follow.?up|reply|response|kis se|kisko|person|payment pending|who.*owe/i.test(s)){r.workspace.followUps=followups().filter(x=>!x.done).map(({person,context,kind,due})=>({person,context,kind,due}));r.sources.push('People & Follow-ups')}if(/related|connect|connection|project history|missing information|how.*related/i.test(s)){r.workspace.connectedKnowledge=knowledgeHTML().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,3500);r.sources.push('Connected Personal Knowledge')}return r};
const oldRender=render;
render=function(){oldRender();const root=document.querySelector('#page-content');if(!root)return;if(page==='overview'){const anchor=root.querySelector('.home-coming-up')||root.querySelector('.today-quick-grid')||root.querySelector('.today-up-next');if(anchor)anchor.insertAdjacentHTML('afterend',peopleHTML())}else if(page==='vault'){const a=root.querySelector('.vault-timeline');if(a)a.insertAdjacentHTML('beforebegin',knowledgeHTML())}};
document.addEventListener('submit',e=>{if(!e.target.matches('.one-follow-form'))return;e.preventDefault();const v=Object.fromEntries(new FormData(e.target));data.followUps.push({id:uid(),person:v.person.trim(),context:v.context.trim(),kind:v.kind,due:v.due||null,done:false,created:Date.now(),updated:Date.now()});persist();render();toast('Follow-up saved')},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-intel-done]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const item=followups().find(x=>x.id===b.dataset.intelDone);if(item){item.done=true;item.updated=Date.now();persist();render();toast('Follow-up completed')}},true);
window.addEventListener('one:auth-changed',()=>{data=ensureFollowUpsData(data)});
data=ensureFollowUpsData(data);persist();render();
})();
