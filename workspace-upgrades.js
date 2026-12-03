(function(){
'use strict';
var core=null,loading=null,latestContext=null;
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ensureCore(){
 if(core)return Promise.resolve(core);
 if(loading)return loading;
 loading=new Promise(function(resolve){
  var script=document.createElement('script');
  script.src='workspace-upgrades-core.js?v=20261204-workspace1';
  script.onload=function(){loading=null;core=window.OneUpgradesCore||null;if(core&&latestContext)core.enhance(latestContext);resolve(core)};
  script.onerror=function(){loading=null;resolve(null)};
  document.head.appendChild(script);
 });
 return loading;
}
function subtaskFieldHtml(items){
 var a=Array.isArray(items)?items:[];
 return '<div class="up-subtask-field full"><div class="up-sub-head"><b>Subtasks / checklist</b><small id="up-sub-count">'+a.filter(function(x){return x.done}).length+'/'+a.length+'</small></div><input type="hidden" id="up-subtasks-json" name="subtasksJson" value="'+esc(JSON.stringify(a))+'"><div id="up-sub-list" class="up-sub-list"></div><div class="up-sub-add"><input id="up-sub-input" maxlength="180" type="text" placeholder="Add a step…"><button type="button" class="btn small" id="up-sub-add-btn">+ Add</button></div></div>';
}
function bindSubtaskForm(){
 var hidden=document.getElementById('up-subtasks-json'),list=document.getElementById('up-sub-list'),input=document.getElementById('up-sub-input'),button=document.getElementById('up-sub-add-btn'),count=document.getElementById('up-sub-count');
 if(!hidden||!list)return;
 var items=[];try{items=JSON.parse(hidden.value||'[]');if(!Array.isArray(items))items=[]}catch(_){items=[]}
 function sync(){hidden.value=JSON.stringify(items);if(count)count.textContent=items.filter(function(x){return x.done}).length+'/'+items.length;list.innerHTML=items.map(function(x,i){return '<div class="up-sub-edit-row"><input type="checkbox" data-sub-index="'+i+'" '+(x.done?'checked':'')+'><span class="'+(x.done?'is-done':'')+'">'+esc(x.text)+'</span><button type="button" class="btn small danger" data-sub-delete="'+i+'" aria-label="Remove subtask">×</button></div>'}).join('')}
 function add(){var value=(input&&input.value||'').trim();if(!value||items.length>=30)return;items.push({id:'sub-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),text:value.slice(0,180),done:false});input.value='';sync();input.focus()}
 if(button)button.addEventListener('click',add);
 if(input)input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();add()}});
 list.addEventListener('change',function(e){var i=e.target.dataset.subIndex;if(i!==undefined&&items[i]){items[i].done=!!e.target.checked;sync()}});
 list.addEventListener('click',function(e){var i=e.target.dataset.subDelete;if(i!==undefined){items.splice(Number(i),1);sync()}});
 sync();
}
function enhance(context){latestContext=context;if(core)core.enhance(context);else ensureCore()}
window.OneUpgrades={enhance:enhance,subtaskFieldHtml:subtaskFieldHtml,bindSubtaskForm:bindSubtaskForm};
})();