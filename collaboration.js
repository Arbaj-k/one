(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const defaults = ['quick-task','due-items','money','notes'];
  const catalog = [
    {id:'quick-task',title:'Quick add task',icon:'＋',description:'Create a task without leaving Today.',action:'new-task',button:'Add task'},
    {id:'due-items',title:'Due items',icon:'◷',description:'Open your tasks and deadlines.',page:'planner',button:'View due items'},
    {id:'money',title:'Money overview',icon:'₹',description:'Jump to expenses, split bills and reports.',page:'expenses',button:'Open Money'},
    {id:'notes',title:'Notes',icon:'▤',description:'Open your saved notes.',page:'notes',button:'Open notes'}
  ];
  const key='one.dashboard.widgets.v1';
  function readLayout(){try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(saved)){const valid=saved.filter(id=>catalog.some(x=>x.id===id));return [...new Set(valid),...defaults.filter(id=>!valid.includes(id))];}}catch{}return [...defaults];}
  function writeLayout(ids){try{localStorage.setItem(key,JSON.stringify(ids));}catch{}}
  function enhanceDashboard(root){
    if(!root||root.querySelector('.one-widget-dashboard'))return;
    let ids=readLayout();
    const section=document.createElement('section');
    section.className='one-widget-dashboard card';
    section.innerHTML='<div class="one-widget-heading"><div><div class="eyebrow">YOUR DASHBOARD</div><h2>Custom widgets</h2><p class="muted">Drag to reorder, or use the arrow controls. Layout is saved on this device.</p></div><button type="button" class="btn small" data-widget-customize>Customize</button></div><div class="one-widget-grid" id="one-widget-grid"></div><div class="one-widget-settings" id="one-widget-settings" hidden></div>';
    const home=root.querySelector('.home-dashboard');
    (home||root).appendChild(section);
    const grid=section.querySelector('#one-widget-grid'),settings=section.querySelector('#one-widget-settings');
    let dragging=null;
    function draw(){
      grid.innerHTML=ids.map((id,index)=>{const item=catalog.find(x=>x.id===id);if(!item)return '';return '<article class="one-widget-card" draggable="true" data-widget-card="'+item.id+'"><div class="one-widget-card-head"><span class="one-widget-icon" aria-hidden="true">'+item.icon+'</span><span class="one-widget-grip" aria-hidden="true">⠿</span></div><h3>'+esc(item.title)+'</h3><p>'+esc(item.description)+'</p><div class="one-widget-actions">'+(item.action?'<button class="btn primary small" type="button" data-action="'+item.action+'">'+esc(item.button)+'</button>':'<button class="btn primary small" type="button" data-page="'+item.page+'">'+esc(item.button)+'</button>')+'<button class="one-widget-move" type="button" data-widget-move="'+index+'" data-direction="-1" aria-label="Move '+esc(item.title)+' up" '+(index===0?'disabled':'')+'>↑</button><button class="one-widget-move" type="button" data-widget-move="'+index+'" data-direction="1" aria-label="Move '+esc(item.title)+' down" '+(index===ids.length-1?'disabled':'')+'>↓</button></div></article>';}).join('');
    }
    function drawSettings(){settings.innerHTML='<b>Show widgets</b><div class="one-widget-options">'+catalog.map(item=>'<label><input type="checkbox" data-widget-toggle="'+item.id+'" '+(ids.includes(item.id)?'checked':'')+'> '+esc(item.title)+'</label>').join('')+'</div>';settings.hidden=!settings.hidden;}
    grid.addEventListener('dragstart',e=>{const card=e.target.closest('[data-widget-card]');if(!card)return;dragging=card.dataset.widgetCard;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragging);});
    grid.addEventListener('dragover',e=>{if(e.target.closest('[data-widget-card]'))e.preventDefault();});
    grid.addEventListener('drop',e=>{const target=e.target.closest('[data-widget-card]');if(!target||!dragging)return;e.preventDefault();const from=ids.indexOf(dragging),to=ids.indexOf(target.dataset.widgetCard);if(from<0||to<0||from===to)return;ids.splice(from,1);ids.splice(to,0,dragging);writeLayout(ids);draw();dragging=null;});
    grid.addEventListener('dragend',()=>{dragging=null;});
    section.addEventListener('click',e=>{
      if(e.target.closest('[data-widget-customize]')){drawSettings();return;}
      const move=e.target.closest('[data-widget-move]');if(move){const i=Number(move.dataset.widgetMove),j=i+Number(move.dataset.direction);if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];writeLayout(ids);draw();return;}
    });
    settings.addEventListener('change',e=>{const toggle=e.target.closest('[data-widget-toggle]');if(!toggle)return;const id=toggle.dataset.widgetToggle;if(toggle.checked&&!ids.includes(id))ids.push(id);if(!toggle.checked)ids=ids.filter(x=>x!==id);writeLayout(ids);draw();});
    draw();
  }
  function page(){
    return '<section class="collaboration-page"><header class="collaboration-hero"><div><div class="eyebrow">WORK TOGETHER</div><h1>Shared workspace</h1><p>Bring flatmates, travel groups and project teams into one organised space.</p></div><span class="collab-pill">Collaboration</span></header>'+
    '<section class="collab-grid">'+
    '<article class="collab-card"><span class="collab-icon">₹</span><div class="eyebrow">GROUP MONEY</div><h2>Shared expense groups</h2><p>Create a flatmate or travel group, record shared costs and track who owes whom.</p><button type="button" class="btn primary" data-collab-expenses>Open split expenses</button><small>Uses One’s existing Group Trip / Split Bills flow.</small></article>'+
    '<article class="collab-card collab-card-unavailable"><span class="collab-icon">☷</span><div class="eyebrow">TEAM TASKS</div><h2>Shared task boards</h2><p>Assign tasks to teammates, set due dates and track progress together.</p><div class="collab-status"><span class="collab-state">Setup required</span><small>Live membership, invitations and cross-account permissions need to be enabled before teams can share tasks securely.</small></div></article>'+
    '<article class="collab-card collab-card-unavailable"><span class="collab-icon">▤</span><div class="eyebrow">TEAM FILES</div><h2>Shared document folders</h2><p>Organise shared files by folder, control access and collaborate on documents.</p><div class="collab-status"><span class="collab-state">Setup required</span><small>Secure shared-folder access and collaborative editing need server-side permissions before files can be shared.</small></div></article>'+
    '</section><section class="collab-notice"><b>Privacy first</b><p>Shared spaces will be opt-in and invite-only. A person will only see a group’s tasks or files after joining it. Your private notes, documents and expenses remain private by default.</p></section></section>';
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-collab-expenses]')){window.moneyTab='split';document.querySelector('[data-page="expenses"]')?.click();}
  });
  window.OneCollab={page,enhanceDashboard};
})();