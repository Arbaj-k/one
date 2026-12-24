/* Ask One command picker: insert safe, editable examples into the chat input. */
(() => {
  const commands=['/task','/expense','/reminder','/note','/file','/money','/project','/memory'];
  const quickCommands=[
    ['＋ Task','Add task finish assignment tomorrow at 5 PM'],
    ['◷ Reminder','Remind me to pay rent tomorrow at 8 PM'],
    ['₹ Expense','Spent 250 on lunch today'],
    ['▤ Note','Save note meeting points'],
    ['▱ Project','Create project Hapn redesign'],
    ['☷ Pending tasks','Show my pending tasks'],
    ['◷ Today plan','Show my plan for today'],
    ['⌘ Help','Help, what commands can you do?']
  ];
  let host=null;
  const panel='<div class="one-command-picker" id="one-command-picker" aria-label="Ask One commands"><div class="one-command-picker-head"><span>Quick commands</span><span>Tap to edit, then send</span></div><div class="one-command-picker-categories">'+quickCommands.map(([label,value])=>'<button type="button" class="one-command-category" data-one-command-text="'+value.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+label+'</button>').join('')+'</div><details class="one-command-more"><summary>Command shortcuts</summary><div class="one-command-picker-categories">'+commands.map(c=>'<button type="button" class="one-command-category" data-one-command-prefix="'+c+'">'+c+'</button>').join('')+'</div></details></div>';
  function install(){
    const shell=document.querySelector('.chat-shell');if(!shell){host=null;return;}
    const form=shell.querySelector('#chat-form');if(!form)return;
    if(shell===host&&shell.querySelector('#one-command-picker'))return;
    host=shell;shell.querySelector('.one-command-history')?.remove();shell.querySelector('.chat-welcome .suggestions')?.remove();shell.querySelector('#one-command-picker')?.remove();
    form.insertAdjacentHTML('beforebegin',panel);
  }
  const observer=new MutationObserver(install);observer.observe(document.getElementById('page-content')||document.body,{childList:true,subtree:true});
  document.addEventListener('click',e=>{
    const sample=e.target.closest('[data-one-command-text]');
    const chip=e.target.closest('[data-one-command-prefix]');
    if(!sample&&!chip)return;
    const input=document.querySelector('#chat-input');if(!input)return;
    input.value=sample?sample.dataset.oneCommandText:(input.value.trim()?input.value.trimEnd()+' '+chip.dataset.oneCommandPrefix+' ':chip.dataset.oneCommandPrefix+' ');
    input.focus();try{input.setSelectionRange(input.value.length,input.value.length)}catch(_){}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='chat-form')return;
    const input=document.querySelector('#chat-input');
    if(input&&/^\/(task|expense|reminder|note|file|money|project|memory)$/i.test(input.value.trim()))e.preventDefault();
  });
  install();
})();