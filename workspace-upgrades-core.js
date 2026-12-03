(function(){
'use strict';
var S=null,tickHandle=null,cmdItems=[],cmdIndex=0;
var TIMER_KEY='one-focus-timer-v1';
var CATS=['Food','Travel','Books & supplies','College fees','Entertainment','Shopping','Other'];
function q(root,sel){return root?root.querySelector(sel):null}
function qa(root,sel){return root?Array.prototype.slice.call(root.querySelectorAll(sel)):[]}
function el(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function today(){return S&&S.today?S.today():new Date().toLocaleDateString('en-CA')}
function uid(){return S&&S.uid?S.uid():('up-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7))}
function readTimer(){try{var t=JSON.parse(localStorage.getItem(TIMER_KEY)||'null');return t&&Number.isFinite(t.total)&&Number.isFinite(t.rem)?t:null}catch(_){return null}}
function writeTimer(t){try{if(t)localStorage.setItem(TIMER_KEY,JSON.stringify(t));else localStorage.removeItem(TIMER_KEY)}catch(_){if(S)S.toast('Timer storage is unavailable in this browser.')}}
function remaining(t){return Math.max(0,Math.ceil(t.running&&t.endAt?((t.endAt-Date.now())/1000):t.rem))}
function fmt(sec){var n=Math.max(0,sec|0);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function renderPill(){
 var t=readTimer(),pill=el('up-focus-pill');
 if(!t){if(pill)pill.remove();if(tickHandle){clearInterval(tickHandle);tickHandle=null}return}
 if(!pill){pill=document.createElement('div');pill.id='up-focus-pill';pill.className='up-focus-pill';document.body.appendChild(pill)}
 pill.innerHTML='<button type="button" class="up-focus-pill-open" data-upgrade="open-focus"><span class="up-dot '+(t.running?'is-live':'')+'"></span><b id="up-focus-pill-time">'+fmt(remaining(t))+'</b><span>'+esc(t.taskTitle||'Focus')+'</span></button><button type="button" class="up-focus-pill-btn" data-upgrade="toggle-focus" aria-label="'+(t.running?'Pause':'Resume')+'">'+(t.running?'Ⅱ':'▶')+'</button><button type="button" class="up-focus-pill-btn" data-upgrade="stop-focus" aria-label="Stop">×</button>';
 if(t.running&&!tickHandle)tickHandle=setInterval(tick,500);
 if(!t.running&&tickHandle){clearInterval(tickHandle);tickHandle=null}
}
function finishTimer(t,completed){
 if(tickHandle){clearInterval(tickHandle);tickHandle=null}
 if(completed&&S&&S.data){
  var mins=Math.max(1,Math.round((t.total||1500)/60));
  S.data.focusSessions=Array.isArray(S.data.focusSessions)?S.data.focusSessions:[];
  S.data.focusSessions.unshift({id:uid(),taskId:t.taskId||'',taskTitle:t.taskTitle||'',mode:t.mode||'focus',minutes:mins,date:today(),created:Date.now()});
  S.persist();S.toast('Focus session saved · '+mins+' min');
 }else if(S)S.toast('Focus timer reset');
 writeTimer(null);renderPill();
 if(el('one-focus-modal'))openFocus();
 if(S&&S.render)S.render();
}
function tick(){
 var t=readTimer();if(!t){renderPill();return}
 var rem=remaining(t);
 var a=el('up-focus-pill-time'),b=el('up-focus-modal-time');
 if(a)a.textContent=fmt(rem);if(b)b.textContent=fmt(rem);
 var ring=el('up-focus-ring-prog');
 if(ring)ring.setAttribute('stroke-dashoffset',String((2*Math.PI*54)*(1-rem/Math.max(1,t.total))));
 if(rem<=0){finishTimer(t,true);return}
}
function startTimer(mins,mode,taskId,taskTitle){
 var n=Math.max(1,Math.min(180,Number(mins)||25))*60;
 var t={total:n,rem:n,running:true,endAt:Date.now()+n*1000,mode:mode||'focus',taskId:taskId||'',taskTitle:taskTitle||''};
 writeTimer(t);renderPill();openFocus();
}
function openFocus(){
 var t=readTimer(),rem=t?remaining(t):1500,total=t?t.total:1500,wrap=el('one-focus-modal');
 if(!wrap){wrap=document.createElement('div');wrap.id='one-focus-modal';wrap.className='up-modal-wrap';document.body.appendChild(wrap)}
 var tasks=(S&&S.data&&S.data.tasks||[]).filter(function(x){return !x.done});
 var options='<option value="">No linked task</option>'+tasks.map(function(x){return '<option value="'+esc(x.id)+'" '+(t&&t.taskId===x.id?'selected':'')+'>'+esc(x.title||'Untitled')+'</option>'}).join('');
 var c=2*Math.PI*54,off=c*(1-rem/Math.max(1,total));
 wrap.innerHTML='<div class="up-modal" role="dialog" aria-modal="true" aria-label="Focus timer"><div class="up-modal-head"><div><div class="eyebrow">DEEP WORK</div><h2>Focus Timer</h2></div><button type="button" class="btn small" data-upgrade="close-modal">×</button></div><div class="up-focus-presets"><button class="btn small" data-upgrade="preset" data-mins="25" data-mode="focus">Focus 25m</button><button class="btn small" data-upgrade="preset" data-mins="50" data-mode="focus">Deep 50m</button><button class="btn small" data-upgrade="preset" data-mins="5" data-mode="break">Short 5m break</button><button class="btn small" data-upgrade="preset" data-mins="15" data-mode="break">Long 15m break</button></div><div class="up-focus-ring-wrap"><svg viewBox="0 0 128 128" width="140" height="140" aria-hidden="true"><circle cx="64" cy="64" r="54" class="up-ring-bg"/><circle id="up-focus-ring-prog" cx="64" cy="64" r="54" class="up-ring-fg" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 64 64)"/></svg><div class="up-focus-clock"><b id="up-focus-modal-time">'+fmt(rem)+'</b><small>'+(t&&t.mode==='break'?'Break time':'Stay focused')+'</small></div></div><div class="up-focus-fields"><label>Link task (optional)<select id="up-focus-task">'+options+'</select></label><label>Minutes<input id="up-focus-mins" type="number" min="1" max="180" value="'+Math.round(total/60)+'"></label></div><div class="up-focus-controls">'+(t?'<button class="btn primary" data-upgrade="toggle-focus">'+(t.running?'Pause':'Resume')+'</button><button class="btn" data-upgrade="finish-focus">Complete & log</button><button class="btn danger" data-upgrade="stop-focus">Reset</button>':'<button class="btn primary" data-upgrade="start-focus">Start timer</button>')+'</div><p class="up-focus-stats">Today: '+((S&&S.data&&S.data.focusSessions||[]).filter(function(x){return x.date===today()}).length)+' saved sessions</p></div>';
}
function subtaskFieldHtml(items){
 var a=Array.isArray(items)?items:[];
 return '<div class="up-subtask-field full"><div class="up-sub-head"><b>Subtasks / checklist</b><small id="up-sub-count">'+a.filter(function(x){return x.done}).length+'/'+a.length+'</small></div><input type="hidden" id="up-subtasks-json" name="subtasksJson" value="'+esc(JSON.stringify(a))+'"><div id="up-sub-list" class="up-sub-list"></div><div class="up-sub-add"><input id="up-sub-input" maxlength="180" type="text" placeholder="Add a step…"><button type="button" class="btn small" id="up-sub-add-btn">+ Add</button></div></div>';
}
function bindSubtaskForm(){
 var h=el('up-subtasks-json'),list=el('up-sub-list'),input=el('up-sub-input'),btn=el('up-sub-add-btn'),count=el('up-sub-count');
 if(!h||!list)return;
 var items=[];try{items=JSON.parse(h.value||'[]');if(!Array.isArray(items))items=[]}catch(_){items=[]}
 function sync(){h.value=JSON.stringify(items);if(count)count.textContent=items.filter(function(x){return x.done}).length+'/'+items.length;list.innerHTML=items.map(function(x,i){return '<div class="up-sub-edit-row"><input type="checkbox" data-sub-index="'+i+'" '+(x.done?'checked':'')+'><span class="'+(x.done?'is-done':'')+'">'+esc(x.text)+'</span><button type="button" class="btn small danger" data-sub-delete="'+i+'" aria-label="Remove subtask">×</button></div>'}).join('')}
 function add(){var v=(input&&input.value||'').trim();if(!v||items.length>=30)return;items.push({id:uid(),text:v.slice(0,180),done:false});input.value='';sync();input.focus()}
 if(btn)btn.addEventListener('click',add);
 if(input)input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();add()}});
 list.addEventListener('change',function(e){var i=e.target.dataset.subIndex;if(i!==undefined&&items[i]){items[i].done=!!e.target.checked;sync()}});
 list.addEventListener('click',function(e){var i=e.target.dataset.subDelete;if(i!==undefined){items.splice(Number(i),1);sync()}});
 sync();
}
function enhanceTasks(root){
 var tasks=new Map((S.data.tasks||[]).map(function(t){return [t.id,t]}));
 qa(root,'.planner-task').forEach(function(row){
  var open=q(row,'.planner-task-open[data-id]'),t=open&&tasks.get(open.dataset.id);if(!t)return;
  if(!t.done&&!q(row,'[data-upgrade="focus-task"]')){var b=document.createElement('button');b.type='button';b.className='btn small up-task-focus-btn';b.dataset.upgrade='focus-task';b.dataset.id=t.id;b.textContent='⏱';b.title='Start a 25-minute focus session';var target=q(row,'.task-complete-action');if(target)target.before(b)}
  var subs=Array.isArray(t.subtasks)?t.subtasks:[];if(!subs.length||q(row,'.up-task-subs'))return;
  var done=subs.filter(function(x){return x.done}).length,host=document.createElement('div');host.className='up-task-subs';
  host.innerHTML='<div class="up-sub-progress"><span>'+done+'/'+subs.length+' steps</span><div class="up-sub-bar"><i style="width:'+Math.round(done/subs.length*100)+'%"></i></div></div><div class="up-sub-checks">'+subs.map(function(x){return '<label class="up-sub-item"><input type="checkbox" data-upgrade="toggle-subtask" data-task-id="'+esc(t.id)+'" data-sub-id="'+esc(x.id)+'" '+(x.done?'checked':'')+'><span>'+esc(x.text)+'</span></label>'}).join('')+'</div>';
  row.insertAdjacentElement('afterend',host);
 });
}
function streak(h){
 var logs=new Set(Array.isArray(h.logs)?h.logs:[]),iso=today(),cur=0,d=logs.has(iso)?iso:new Date(Date.now()-86400000).toLocaleDateString('en-CA');
 for(var i=0;i<366;i++){var day=new Date(d+'T12:00:00').getDay(),required=h.freq!=='weekdays'||(day!==0&&day!==6);if(logs.has(d))cur++;else if(required)break;var dt=new Date(d+'T12:00:00');dt.setDate(dt.getDate()-1);d=dt.toLocaleDateString('en-CA')}
 return {current:cur,done:logs.has(iso)};
}
function renderHabits(root){
 if(q(root,'.up-habits-card')||!S.data)return;
 var habits=Array.isArray(S.data.habits)?S.data.habits:[],iso=today(),days=[];
 for(var i=6;i>=0;i--){var dt=new Date(iso+'T12:00:00');dt.setDate(dt.getDate()-i);days.push(dt.toLocaleDateString('en-CA'))}
 var card=document.createElement('section');card.className='card up-habits-card';
 card.innerHTML='<div class="up-habits-head"><div><div class="eyebrow">CONSISTENCY</div><h2>Daily Habits & Streaks</h2></div><span class="tag blue">'+habits.filter(function(h){return (h.logs||[]).indexOf(iso)>=0}).length+'/'+habits.length+' today</span></div><form class="up-habit-form" data-upgrade-form="add-habit"><input id="up-habit-name" class="search" maxlength="70" required placeholder="Add a daily habit (e.g. Reading, Workout)"><select id="up-habit-freq" class="search"><option value="daily">Daily</option><option value="weekdays">Weekdays</option></select><button class="btn primary" type="submit">+ Add</button></form>'+(habits.length?'<div class="up-habits-list">'+habits.map(function(h){var st=streak(h),logs=new Set(h.logs||[]);return '<div class="up-habit-row"><button type="button" class="up-habit-check '+(st.done?'checked':'')+'" data-upgrade="toggle-habit" data-id="'+esc(h.id)+'" data-date="'+iso+'" aria-label="Toggle '+esc(h.name)+' today">'+(st.done?'✓':'')+'</button><div class="up-habit-copy"><b>'+esc(h.name)+'</b><small>'+(h.freq==='weekdays'?'Weekdays':'Daily')+' · 🔥 '+st.current+' day streak</small></div><div class="up-habit-dots">'+days.map(function(d){return '<button type="button" class="up-dot-btn '+(logs.has(d)?'is-on':'')+'" data-upgrade="toggle-habit" data-id="'+esc(h.id)+'" data-date="'+d+'" aria-label="'+d+'">'+d.slice(8)+'</button>'}).join('')+'</div><button type="button" class="btn small danger" data-upgrade="delete-habit" data-id="'+esc(h.id)+'" aria-label="Delete habit">×</button></div>'}).join('')+'</div>':'<p class="muted">Track small daily habits and build streaks alongside your tasks.</p>');
 var anchor=q(root,'.planner-summary')||q(root,'.daily-planner-content')||q(root,'.card');if(anchor&&anchor.parentNode)anchor.insertAdjacentElement('afterend',card);else root.appendChild(card);
}
function currentMonth(){return (el('expense-month')&&el('expense-month').value)||today().slice(0,7)}
function enhanceBudget(root){
 var month=currentMonth(),all=S.data.expenses||[],expenses=all.filter(function(x){return (x.kind||'expense')==='expense'&&String(x.date||'').slice(0,7)===month}),budgets=S.data.categoryBudgets||[];
 if(q(root,'.up-cat-budgets'))return;
 var card=document.createElement('section');card.className='card up-cat-budgets';
 card.innerHTML='<div class="up-habits-head"><div><div class="eyebrow">CATEGORY LIMITS</div><h2>Category Budgets · '+esc(month)+'</h2></div><span class="tag blue">'+budgets.filter(function(x){return x.month===month}).length+' active</span></div><form class="up-cat-form" data-upgrade-form="save-category-budget" data-month="'+esc(month)+'"><select id="up-cat-name" class="search">'+CATS.map(function(c){return '<option>'+esc(c)+'</option>'}).join('')+'</select><input id="up-cat-amount" class="search" type="number" min="1" step="1" required placeholder="Monthly limit ₹"><button class="btn primary" type="submit">Set limit</button></form><div class="up-cat-list">'+budgets.filter(function(x){return x.month===month}).map(function(b){var used=expenses.filter(function(x){return (x.category||'Other')===b.category}).reduce(function(n,x){return n+Math.max(0,Number(x.amount)||0)},0),pct=b.amount?Math.round(used/b.amount*100):0;return '<div class="up-cat-row"><div class="row"><b>'+esc(b.category)+'</b><span>'+esc(S.money?S.money(used):used)+' / '+esc(S.money?S.money(b.amount):b.amount)+' ('+pct+'%)</span><button class="btn small danger" type="button" data-upgrade="delete-category-budget" data-id="'+esc(b.id)+'">×</button></div><div class="up-cat-track"><span class="'+(pct>=100?'is-danger':pct>=80?'is-warn':'')+'" style="width:'+Math.min(100,pct)+'%"></span></div>'+(pct>=80?'<small class="up-budget-alert">'+(pct>=100?'Budget exceeded':'80% budget used')+'</small>':'')+'</div>'}).join('')+'</div>';
 root.appendChild(card);
}
function receiptInfo(doc){
 var raw=String(doc.extractedText||doc.ocrText||doc.extractedJson&&doc.extractedJson.extracted_text||''),j=doc.extractedJson||{},amount=Number(j.total||j.amount||j.grand_total||0);
 if(!amount){var lines=raw.split(/\n/),cand=[];lines.forEach(function(line){var score=/(grand total|net amount|total payable|amount paid|total)/i.test(line)?3:0;var re=/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/ig,m;while((m=re.exec(line))){var n=Number(m[1].replace(/,/g,''));if(n>0&&n<10000000)cand.push({n:n,score:score})}});cand.sort(function(a,b){return b.score-a.score||b.n-a.n});amount=cand[0]?cand[0].n:0}
 if(!amount&&!/(receipt|invoice|bill|gst|total|paid|merchant|upi|order|₹|rs\.?|inr)/i.test(raw+' '+String(doc.name||'')))return null;
 var vendor=String(j.merchant||j.vendor||j.store||'').trim()||raw.split(/\n/).map(function(x){return x.trim()}).find(function(x){return x.length>2&&x.length<50&&/[a-z]/i.test(x)})||doc.name||'Receipt';
 var cat=/food|cafe|restaurant|swiggy|zomato|grocery/i.test(vendor+' '+raw)?'Food':/uber|ola|metro|fuel|petrol|train|bus/i.test(vendor+' '+raw)?'Travel':'Other';
 return {amount:amount,vendor:vendor.slice(0,60),category:cat,date:today()};
}
function openReceiptPicker(){
 var docs=(S.data.documents||[]).filter(function(d){return !!receiptInfo(d)}),wrap=el('one-receipt-modal');
 if(!wrap){wrap=document.createElement('div');wrap.id='one-receipt-modal';wrap.className='up-modal-wrap';document.body.appendChild(wrap)}
 wrap.innerHTML='<div class="up-modal" role="dialog" aria-modal="true" aria-label="Import receipt"><div class="up-modal-head"><h2>Fill expense from receipt</h2><button class="btn small" data-upgrade="close-modal">×</button></div>'+(docs.length?docs.map(function(d){var r=receiptInfo(d);return '<button class="up-receipt-pick" type="button" data-upgrade="pick-receipt" data-id="'+esc(d.id)+'"><span><b>'+esc(r.vendor)+'</b><small>'+esc(d.name||'Uploaded receipt')+'</small></span><strong>'+(r.amount?(S.money?S.money(r.amount):r.amount):'Review')+'</strong></button>'}).join(''):'<p class="muted">No readable receipts found in Vault.</p>')+'</div>';
}
function udhaarMessage(personName){
 var lent=0,received=0,borrowed=0,repaid=0,due='';
 (S.data.expenses||[]).filter(function(x){return String(x.person||'').trim()===personName}).forEach(function(x){
  var amount=Number(x.amount||0);
  if(x.kind==='lent')lent+=amount;else if(x.kind==='lent_repayment')received+=amount;
  else if(x.kind==='borrowed')borrowed+=amount;else if(x.kind==='borrowed_repayment')repaid+=amount;
  if(x.dueDate&&(!due||x.dueDate<due))due=x.dueDate;
 });
 var fmt=function(amount){return S.money?S.money(amount):String(amount)};
 if(lent-received>0)return 'Hi '+personName+', gentle reminder: '+fmt(lent-received)+' udhaar is pending'+(due?' (due '+(S.dateFmt?S.dateFmt(due):due)+')':'')+'. Please settle when convenient. Thanks!';
 if(borrowed-repaid>0)return 'Hi '+personName+', note from One: I owe you '+fmt(borrowed-repaid)+(due?' (due '+(S.dateFmt?S.dateFmt(due):due)+')':'')+'. Will settle soon!';
 return '';
}
function enhanceVaultReceipts(root){
 var docs=new Map((S.data.documents||[]).map(function(d){return [d.id,d]}));
 qa(root,'.document-card[id^="vault-document-"]').forEach(function(card){
  var doc=docs.get(card.id.replace('vault-document-','')),info=doc?receiptInfo(doc):null,actions=q(card,'.actions');
  if(!info||!actions||q(actions,'[data-upgrade="pick-receipt"]'))return;
  var button=document.createElement('button');button.type='button';button.className='btn small';button.dataset.upgrade='pick-receipt';button.dataset.id=doc.id;
  button.textContent='₹ Add to Money'+(info.amount?' ('+(S.money?S.money(info.amount):info.amount)+')':'');actions.insertBefore(button,actions.lastElementChild);
 });
}
function enhanceStudyFocus(root){
 if(q(root,'.up-study-focus'))return;
 var sessions=(S.data.focusSessions||[]).filter(function(x){return x.date===today()}),mins=sessions.reduce(function(n,x){return n+Number(x.minutes||0)},0);
 var card=document.createElement('section');card.className='card up-study-focus';
 card.innerHTML='<div class="row"><div><div class="eyebrow">POMODORO FOCUS</div><h2>Focus Timer · '+sessions.length+' sessions ('+mins+'m today)</h2></div><button type="button" class="btn primary" data-upgrade="open-focus">⏱ Start Focus</button></div>';
 var first=q(root,'.card');if(first)first.before(card);else root.appendChild(card);
}
function enhanceMoney(root){
 var tab=S.page==='loans'?'udhaar':(q(root,'.money-tab.active')&&q(root,'.money-tab.active').dataset.moneyTab)||window.moneyTab||'spending';
 if(tab==='budget'){
  enhanceBudget(root);
  var month=currentMonth(),spent=(S.data.expenses||[]).filter(function(x){return (x.kind||'expense')==='expense'&&String(x.date||'').slice(0,7)===month}).reduce(function(n,x){return n+Number(x.amount||0)},0),limit=Number((S.data.moneyBudgets||[]).find(function(x){return x.month===month})?.amount||0);
  if(limit>0&&spent/limit>=.8){var note=document.createElement('p');note.className='up-budget-alert';note.textContent=(spent>=limit?'Monthly budget exceeded. ':'80% of monthly budget used. ')+(S.money?S.money(spent):spent)+' / '+(S.money?S.money(limit):limit);var target=q(root,'.money-budget-card');if(target)target.before(note)}
 }else if(tab==='spending'){
  var actions=q(root,'.money-heading-actions');if(actions&&!q(actions,'[data-upgrade="open-receipts"]')){var b=document.createElement('button');b.className='btn';b.type='button';b.dataset.upgrade='open-receipts';b.textContent='📄 Receipt';actions.prepend(b)}
 }else if(tab==='udhaar'){
  qa(root,'.loan-person-card').forEach(function(card){var name=q(card,'.loan-person-name')?.textContent?.trim(),actions=q(card,'.loan-card-actions');if(!name||!actions||q(actions,'.up-wa-btn'))return;var msg=udhaarMessage(name);if(!msg)return;var wa=document.createElement('a');wa.className='btn small up-wa-btn';wa.href='https://wa.me/?text='+encodeURIComponent(msg);wa.target='_blank';wa.rel='noopener noreferrer';wa.textContent='WhatsApp';var cp=document.createElement('button');cp.type='button';cp.className='btn small';cp.dataset.upgrade='copy-udhaar';cp.dataset.person=name;cp.textContent='Copy reminder';actions.append(wa,cp)});
 }
}
function commandItems(query){
 var term=String(query||'').toLowerCase().trim(),out=[];
 function add(label,desc,run){if(!term||(label+' '+desc).toLowerCase().indexOf(term)>=0)out.push({label:label,desc:desc,run:run})}
 add('New task','Create a task',function(){S.openForm('task')});
 add('New note','Create a note',function(){S.openForm('note')});
 add('New expense','Record spending or income',function(){S.openForm('expense')});
 add('Focus timer','Start a Pomodoro session',openFocus);
 [['overview','Today'],['tasks','Tasks'],['planner','Daily Planner'],['study','Study & Focus'],['notes','Notes'],['vault','Document Vault'],['projects','Projects'],['expenses','Money'],['loans','Udhaar'],['ask','Ask One']].forEach(function(x){add(x[1],'Open '+x[1],function(){S.navigate(x[0])})});
 (S.data.tasks||[]).forEach(function(x){add(x.title||'Untitled task','Task',function(){S.openForm('task',x.id)})});
 (S.data.notes||[]).forEach(function(x){add(x.title||'Untitled note','Note',function(){S.openForm('note',x.id)})});
 (S.data.projects||[]).forEach(function(x){add(x.name||'Untitled project','Project',function(){S.openForm('project',x.id)})});
 (S.data.documents||[]).forEach(function(x){add(x.name||'Document','Vault document',function(){window.vaultDocumentQuery=x.name||'';S.navigate('vault')})});
 (S.data.expenses||[]).forEach(function(x){add((x.description||x.person||'Money record')+' · '+(S.money?S.money(x.amount):x.amount),'Money record',function(){S.openForm('expense',x.id)})});
 add('Budget & Savings','Open category and monthly budgets',function(){S.navigate('expenses','budget')});
 add('Money Reports','Open spending charts and reports',function(){S.navigate('expenses','reports')});
 return out.slice(0,20);
}
function renderCommandResults(input){
 cmdItems=commandItems(input);cmdIndex=0;var list=el('up-cmd-list');if(!list)return;
 list.innerHTML=cmdItems.length?cmdItems.map(function(x,i){return '<button class="up-cmd-item '+(i===0?'is-active':'')+'" type="button" data-upgrade="run-command" data-index="'+i+'"><span class="up-cmd-copy"><b>'+esc(x.label)+'</b><small>'+esc(x.desc)+'</small></span><span>↵</span></button>'}).join(''):'<p class="muted up-empty">No matching actions or records.</p>';
}
function openCommand(){
 if(el('one-cmd-palette')){el('one-cmd-palette').remove();return}
 var wrap=document.createElement('div');wrap.id='one-cmd-palette';wrap.className='up-modal-wrap';
 wrap.innerHTML='<div class="up-cmd-box" role="dialog" aria-modal="true" aria-label="Command palette"><div class="up-cmd-input-row"><span>Ctrl K</span><input id="up-cmd-input" type="search" placeholder="Search tasks, notes, pages or actions" autocomplete="off"><button class="btn small" type="button" data-upgrade="close-modal">Esc</button></div><div id="up-cmd-list" class="up-cmd-list"></div></div>';
 document.body.appendChild(wrap);renderCommandResults('');var input=el('up-cmd-input');if(input){input.focus();input.addEventListener('input',function(){renderCommandResults(input.value)})}
}
function enhance(ctx){
 S=ctx;if(!S||!S.root)return;TIMER_KEY='one-focus-timer-v1:'+String(ctx.workspaceKey||'guest');
 var top=q(document,'.topbar-right');
 if(top&&!el('up-cmd-btn')){var cb=document.createElement('button');cb.type='button';cb.id='up-cmd-btn';cb.className='up-top-btn';cb.dataset.upgrade='open-command';cb.textContent='⌘K';cb.title='Command palette (Ctrl+K)';top.prepend(cb)}
 if(top&&!el('up-focus-btn')){var fb=document.createElement('button');fb.type='button';fb.id='up-focus-btn';fb.className='up-top-btn';fb.dataset.upgrade='open-focus';fb.textContent='⏱ Focus';top.prepend(fb)}
 renderPill();
 if(S.page==='tasks'||S.page==='planner'){enhanceTasks(S.root);renderHabits(S.root)}
 else if(S.page==='study'){enhanceStudyFocus(S.root);renderHabits(S.root)}
 else if(S.page==='vault'||S.page==='uploads'||S.page==='knowledge')enhanceVaultReceipts(S.root);
 else if(S.page==='expenses'||S.page==='loans')enhanceMoney(S.root);
}
document.addEventListener('click',function(e){
 var target=e.target.closest&&e.target.closest('[data-upgrade]');if(!target)return;
 var act=target.dataset.upgrade;
 if(act==='open-command'){openCommand();return}
 if(act==='open-focus'){openFocus();return}
 if(act==='close-modal'){target.closest('.up-modal-wrap')?.remove();return}
 if(act==='start-focus'){var sel=el('up-focus-task'),task=sel&&sel.value?S.data.tasks.find(function(x){return x.id===sel.value}):null;startTimer(el('up-focus-mins')?.value||25,'focus',task&&task.id,task&&task.title);return}
 if(act==='preset'){var s=el('up-focus-task'),t=s&&s.value?S.data.tasks.find(function(x){return x.id===s.value}):null;startTimer(target.dataset.mins,target.dataset.mode,t&&t.id,t&&t.title);return}
 if(act==='toggle-focus'){var tmr=readTimer();if(!tmr)return;if(tmr.running){tmr.rem=remaining(tmr);tmr.running=false;delete tmr.endAt}else{tmr.running=true;tmr.endAt=Date.now()+(tmr.rem||0)*1000}writeTimer(tmr);renderPill();openFocus();return}
 if(act==='finish-focus'){var tmr=readTimer();if(tmr)finishTimer(tmr,true);return}
 if(act==='stop-focus'){finishTimer(readTimer()||{},false);return}
 if(act==='focus-task'){var task=S.data.tasks.find(function(x){return x.id===target.dataset.id});if(task)startTimer(25,'focus',task.id,task.title);return}
 if(act==='toggle-habit'){var habit=(S.data.habits||[]).find(function(x){return x.id===target.dataset.id});if(habit){habit.logs=Array.isArray(habit.logs)?habit.logs:[];var date=target.dataset.date||today(),i=habit.logs.indexOf(date);if(i>=0)habit.logs.splice(i,1);else habit.logs.push(date);S.persist();S.render()}return}
 if(act==='delete-habit'){S.data.habits=(S.data.habits||[]).filter(function(x){return x.id!==target.dataset.id});S.persist();S.render();return}
 if(act==='delete-category-budget'){S.data.categoryBudgets=(S.data.categoryBudgets||[]).filter(function(x){return x.id!==target.dataset.id});S.persist();S.render();return}
 if(act==='open-receipts'){openReceiptPicker();return}
 if(act==='pick-receipt'){var doc=(S.data.documents||[]).find(function(x){return x.id===target.dataset.id});if(doc){var r=receiptInfo(doc);el('one-receipt-modal')?.remove();S.openForm('expense');setTimeout(function(){var form=el('edit-form');if(!form)return;[['description',r.vendor],['amount',r.amount],['category',r.category],['date',r.date]].forEach(function(x){var field=form.querySelector('[name="'+x[0]+'"]');if(field&&x[1])field.value=String(x[1])})},30)}return}
 if(act==='copy-udhaar'){var text='Hi '+(target.dataset.person||'')+', just a friendly reminder about our pending settlement. Please let me know when convenient.';if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){S.toast('Reminder copied')}).catch(function(){S.toast('Could not copy reminder')});return}
 if(act==='run-command'){var item=cmdItems[Number(target.dataset.index)];el('one-cmd-palette')?.remove();if(item)item.run();return}
});
document.addEventListener('change',function(e){
 var target=e.target;if(target.dataset.upgrade!=='toggle-subtask')return;
 var task=(S&&S.data.tasks||[]).find(function(x){return x.id===target.dataset.taskId}),sub=task&&(task.subtasks||[]).find(function(x){return x.id===target.dataset.subId});
 if(sub){sub.done=!!target.checked;task.updated=Date.now();S.persist();S.render()}
});
document.addEventListener('submit',function(e){
 var act=e.target&&e.target.dataset.upgradeForm;if(!act)return;e.preventDefault();
 if(act==='add-habit'){var name=(el('up-habit-name')?.value||'').trim();if(!name)return;S.data.habits=Array.isArray(S.data.habits)?S.data.habits:[];if(S.data.habits.some(function(x){return x.name.toLowerCase()===name.toLowerCase()})){S.toast('Habit already exists');return}S.data.habits.push({id:uid(),name:name.slice(0,70),freq:el('up-habit-freq')?.value==='weekdays'?'weekdays':'daily',logs:[],created:Date.now()});S.persist();S.render();S.toast('Habit added')}
 if(act==='save-category-budget'){var cat=el('up-cat-name')?.value||'Other',amount=Number(el('up-cat-amount')?.value),month=e.target.dataset.month||today().slice(0,7);if(!Number.isFinite(amount)||amount<=0){S.toast('Enter a valid limit');return}S.data.categoryBudgets=Array.isArray(S.data.categoryBudgets)?S.data.categoryBudgets:[];var existing=S.data.categoryBudgets.find(function(x){return x.month===month&&x.category===cat});if(existing){existing.amount=amount;existing.updated=Date.now()}else S.data.categoryBudgets.push({id:uid(),month:month,category:cat,amount:amount,created:Date.now()});S.persist();S.render();S.toast('Category budget saved')}
});
document.addEventListener('keydown',function(e){
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommand();return}
 var palette=el('one-cmd-palette');if(palette){if(e.key==='Escape'){palette.remove();return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();cmdIndex=(cmdIndex+(e.key==='ArrowDown'?1:-1)+cmdItems.length)%Math.max(1,cmdItems.length);qa(palette,'.up-cmd-item').forEach(function(x,i){x.classList.toggle('is-active',i===cmdIndex)});return}if(e.key==='Enter'){var item=cmdItems[cmdIndex];palette.remove();if(item)item.run()}}
 if(e.key==='Escape')qa(document,'.up-modal-wrap').forEach(function(x){x.remove()});
});
window.OneUpgradesCore={enhance:enhance};
})();