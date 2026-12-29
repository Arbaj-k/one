/* OneBuddy engagement layer: useful, user-chosen routines without manipulative loops. */
(function(){
 'use strict';
 let context=null;
 const goals={
  plan:{label:'Plan my day',detail:'Choose one important task and make a clear start.',page:'tasks'},
  study:{label:'Study consistently',detail:'Bring the next assignment or exam task into focus.',page:'study'},
  money:{label:'Stay on top of money',detail:'Review spending, budgets and upcoming repayments.',page:'expenses'},
  habits:{label:'Build healthy habits',detail:'Make a small routine easier to repeat and recover.',page:'habits'},
  projects:{label:'Move a project forward',detail:'Pick the next concrete step in a project.',page:'projects'}
 };
 const esc=value=>context?.esc?context.esc(value):String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 function localDate(value){const d=new Date(Number(value));return Number.isFinite(d.getTime())?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):''}
 function taskFor(goal,data){
  const tasks=(data.tasks||[]).filter(t=>!t.done&&!t.paused);
  const relevant=goal==='study'?tasks.filter(t=>/assignment|exam|study/i.test(String(t.category||'')+' '+String(t.title||''))):goal==='projects'?tasks.filter(t=>t.projectId):tasks;
  const list=relevant.length?relevant:tasks;
  return list.sort((a,b)=>Number(b.priority==='high'||b.priority==='urgent')-Number(a.priority==='high'||a.priority==='urgent')||String(a.due||'9999-12-31').localeCompare(String(b.due||'9999-12-31')))[0]||null;
 }
 function weeklyCompleted(data,today){
  const start=new Date(today+'T12:00:00');start.setDate(start.getDate()-6);
  const startKey=start.getFullYear()+'-'+String(start.getMonth()+1).padStart(2,'0')+'-'+String(start.getDate()).padStart(2,'0');
  return (data.tasks||[]).filter(t=>{const date=localDate(t.completedAt||t.lastCompletedAt);return t.done&&date>=startKey&&date<=today}).length;
 }
 function mount(ctx){
  if(!ctx?.root||ctx.page!=='overview')return;
  context=ctx;
  ctx.root.querySelector('.one-momentum-card')?.remove();
  const prefs=ctx.data.engagementPrefs&&typeof ctx.data.engagementPrefs==='object'?ctx.data.engagementPrefs:{};
  const selected=goals[prefs.goal]?prefs.goal:'';
  const tasks=(ctx.data.tasks||[]).filter(t=>!t.done&&!t.paused);
  const pendingToday=tasks.filter(t=>t.due&&t.due<=ctx.today());
  const completedToday=(ctx.data.tasks||[]).filter(t=>localDate(t.completedAt||t.lastCompletedAt)===ctx.today()).length;
  const weekCount=weeklyCompleted(ctx.data,ctx.today());
  const habits=(ctx.data.habits||[]).length;
  const weekStart=new Date(ctx.today()+'T12:00:00');weekStart.setDate(weekStart.getDate()-6);
  const weekStartKey=weekStart.getFullYear()+'-'+String(weekStart.getMonth()+1).padStart(2,'0')+'-'+String(weekStart.getDate()).padStart(2,'0');
  const weekDays=Array.from({length:7},(_,index)=>{const date=new Date(weekStart);date.setDate(date.getDate()+index);const key=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');const count=(ctx.data.tasks||[]).filter(t=>t.done&&localDate(t.completedAt||t.lastCompletedAt)===key).length;return {key,count,label:['M','T','W','T','F','S','S'][(date.getDay()+6)%7],today:key===ctx.today()}});
  const activeDays=weekDays.filter(day=>day.count>0).length;
  const weeklyGoal=Math.max(1,Math.min(7,Number(prefs.weeklyGoal)||5));
  const weeklyProgress=Math.min(100,Math.round(activeDays/weeklyGoal*100));
  const panel=document.createElement('section');
  panel.className='today-card one-momentum-card';
  panel.setAttribute('aria-labelledby','one-momentum-title');
  if(!selected&&!prefs.skipped){
   panel.innerHTML='<div class="eyebrow">A QUICK START · OPTIONAL</div><h2 id="one-momentum-title">What would you like One to help with first?</h2><p>Choose one goal. We’ll bring a relevant next step forward. You can change this any time.</p><div class="one-momentum-goals">'+Object.entries(goals).map(([key,item])=>'<button type="button" class="one-momentum-goal" data-goal="'+key+'">'+esc(item.label)+'</button>').join('')+'</div><button type="button" class="one-momentum-skip" data-skip>Skip for now</button>';
  }else{
   const goal=selected||'plan',meta=goals[goal],next=taskFor(goal,ctx.data),finished=pendingToday.length===0&&completedToday>0;
   const habit=(ctx.data.habits||[])[0],project=(ctx.data.projects||[]).find(item=>(item.status||'In progress')!=='Completed');
   const nextMarkup=finished?'<div class="one-momentum-next"><b>Your planned work is complete for today.</b><span>You’re clear for now. Come back when you need your next step.</span></div>':goal==='money'?'<div class="one-momentum-next"><b>Review your money snapshot.</b><span>Check this month’s spending, budget and upcoming repayments.</span><button type="button" class="one-momentum-primary" data-go="expenses">Open Money →</button></div>':goal==='habits'?'<div class="one-momentum-next"><b>'+(habit?'Continue '+esc(habit.title||habit.name||'your first habit'):'Start with one small habit')+'</b><span>Keep the routine manageable, and use a recovery day when life gets busy.</span><button type="button" class="one-momentum-primary" data-go="habits">Open Habits →</button></div>':goal==='projects'?'<div class="one-momentum-next"><b>'+(project?esc(project.name||'Your active project'):'Choose a project to move forward')+'</b><span>Pick one concrete next step and keep the progress visible.</span><button type="button" class="one-momentum-primary" data-go="projects">Open Projects →</button></div>':next?'<div class="one-momentum-next"><b>'+esc(next.title)+'</b><span class="'+(next.due&&next.due<ctx.today()?'one-momentum-due is-overdue':'one-momentum-due')+'">'+(next.due?(next.due<ctx.today()?'Overdue · Due ':'Due ')+esc(next.due):'No due date')+' · One useful next step</span><button type="button" class="one-momentum-primary" data-go="tasks">Open my next task →</button></div>':'<div class="one-momentum-next"><b>'+(goal==='study'?'No study task is waiting right now.':'No task is waiting right now.')+'</b><span>Add one small action when you’re ready.</span><button type="button" class="one-momentum-primary" data-add-task>Add a task →</button></div>';
   panel.innerHTML='<div class="one-momentum-head"><div><div class="eyebrow">YOUR FOCUS</div><h2 id="one-momentum-title">'+esc(meta.label)+'</h2><p>'+esc(meta.detail)+'</p></div><button type="button" class="one-momentum-change" data-change>Change</button></div>'+nextMarkup+'<div class="one-momentum-week" aria-label="Weekly activity"><div class="one-momentum-week-head"><b>This week</b><label>Weekly target <select class="one-momentum-week-target" aria-label="Weekly active day target"><option value="3" '+(weeklyGoal===3?'selected':'')+'>3 days</option><option value="5" '+(weeklyGoal===5?'selected':'')+'>5 days</option><option value="7" '+(weeklyGoal===7?'selected':'')+'>7 days</option></select></label></div><span class="one-momentum-week-count">'+activeDays+' of '+weeklyGoal+' active days</span><div class="one-momentum-week-track" role="progressbar" aria-label="Weekly active days progress" aria-valuemin="0" aria-valuemax="'+weeklyGoal+'" aria-valuenow="'+Math.min(activeDays,weeklyGoal)+'"><span style="width:'+weeklyProgress+'%"></span></div><div class="one-momentum-week-days">'+weekDays.map(day=>'<span class="'+(day.count?'is-active ':'')+(day.today?'is-today':'')+'" title="'+day.key+': '+day.count+' completed" aria-label="'+day.key+': '+day.count+' tasks completed'+(day.today?', today':'')+(day.count?', active':', no completed tasks')+'">'+day.label+'</span>').join('')+'</div><small>'+weekCount+' tasks completed · '+habits+' saved habit'+(habits===1?'':'s')+'. A missed day does not erase earlier progress.</small></div><div class="one-momentum-foot"><span>'+completedToday+' completed today</span><span>'+(finished?'You can finish for today.':'One useful next step at a time.')+'</span></div><div class="one-momentum-feedback"><span>Is this focus useful?</span><button type="button" data-feedback="yes">Yes</button><button type="button" data-feedback="change">Not now</button></div>';
  }
  const anchor=ctx.root.querySelector('.today-progress-card')||ctx.root.querySelector('.today-greeting');
  if(anchor)anchor.insertAdjacentElement('afterend',panel);else ctx.root.prepend(panel);
  panel.addEventListener('change',event=>{if(event.target.matches('.one-momentum-week-target')){const target=Math.max(3,Math.min(7,Number(event.target.value)||5));ctx.data.engagementPrefs={...(ctx.data.engagementPrefs||{}),weeklyGoal:target,updatedAt:Date.now()};ctx.persist();const count=panel.querySelector('.one-momentum-week-count');if(count)count.textContent=activeDays+' of '+target+' active days';const bar=panel.querySelector('.one-momentum-week-track');if(bar){bar.setAttribute('aria-valuemax',String(target));bar.setAttribute('aria-valuenow',String(Math.min(activeDays,target)));const fill=bar.querySelector('span');if(fill)fill.style.width=Math.min(100,Math.round(activeDays/target*100))+'%';}}});
  panel.addEventListener('click',event=>{
   const button=event.target.closest('button');if(!button)return;
   if(button.dataset.goal){event.preventDefault();event.stopPropagation();ctx.data.engagementPrefs={...(ctx.data.engagementPrefs||{}),goal:button.dataset.goal,skipped:false,updatedAt:Date.now()};ctx.persist();ctx.render();return}
   if(button.hasAttribute('data-skip')){event.preventDefault();event.stopPropagation();ctx.data.engagementPrefs={...(ctx.data.engagementPrefs||{}),skipped:true,updatedAt:Date.now()};ctx.persist();ctx.render();return}
   if(button.hasAttribute('data-change')||button.dataset.feedback==='change'){event.preventDefault();event.stopPropagation();ctx.data.engagementPrefs={...(ctx.data.engagementPrefs||{}),goal:'',skipped:false,updatedAt:Date.now()};ctx.persist();ctx.render();return}
   if(button.dataset.feedback==='yes'){event.preventDefault();event.stopPropagation();ctx.data.engagementPrefs={...(ctx.data.engagementPrefs||{}),feedback:'useful',feedbackAt:Date.now()};ctx.persist();button.closest('.one-momentum-feedback')?.replaceChildren(Object.assign(document.createElement('span'),{textContent:'Thanks — we’ll keep this focus in view.'}));return}
   if(button.dataset.addTask){event.preventDefault();event.stopPropagation();ctx.openForm('task');return}
   if(button.dataset.go){event.preventDefault();event.stopPropagation();ctx.navigate(goals[ctx.data.engagementPrefs?.goal]?.page||button.dataset.go);return}
  });
 }
 window.OneEngagement={mount};
})();
