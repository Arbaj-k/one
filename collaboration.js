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
    return '<section class="collaboration-page" id="one-shared-workspace">'+
      '<header class="collaboration-hero"><div><div class="eyebrow">WORK TOGETHER</div><h1>Shared workspace</h1><p>Bring flatmates, travel groups and project teams into one organised space.</p><div class="collab-feature-chips"><span>Team Tasks</span><span>Shared Files</span><span>Invite-only groups</span></div></div><span class="collab-pill">Private by default</span></header>'+
      '<section class="collab-start-grid"><form class="collab-start-card" id="collab-create-form"><div class="eyebrow">GET STARTED</div><h2>Create a workspace</h2><p>Start a private space for your flat, trip, event or project team. You’ll be the owner.</p><div class="collab-inline-form"><input name="space_name" maxlength="80" placeholder="e.g. Flat 402 or Goa trip" required><button class="btn primary" type="submit">Create space</button></div></form>'+
      '<form class="collab-start-card" id="collab-join-form"><div class="eyebrow">JOIN A WORKSPACE</div><h2>Join with invite code</h2><p>Paste the code shared by your group owner.</p><div class="collab-inline-form"><input name="invite_code" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="one-time-code" placeholder="Enter 4-digit code" aria-label="4-digit invite code" required><button class="btn" type="submit">Join space</button></div></form></section>'+
      '<div class="collab-feedback" id="collab-feedback" role="status" aria-live="polite"></div><section class="one-quick-lists" id="one-quick-lists"><header><div><div class="eyebrow">SHARED QUICK LISTS</div><h2>Quick Lists</h2><p>One simple list everyone can update. Share a private link to let anyone view; sign-in is required to edit.</p></div></header><form id="one-quick-list-create"><input name="title" maxlength="100" placeholder="e.g. Groceries, House supplies" aria-label="New shared list name" required><button class="btn primary" type="submit">Create list</button></form><div id="one-quick-list-feedback" role="status" aria-live="polite"></div><div id="one-quick-list-cards" aria-live="polite" aria-busy="true"><div class="quick-list-loading" role="status"><span class="quick-list-spinner" aria-hidden="true"></span><div><b>Getting your lists ready</b><p>Connecting to your One account…</p></div><div class="quick-list-skeleton" aria-hidden="true"><i></i><i></i><i></i></div></div></div></section><section class="collab-workspaces-area" aria-labelledby="collab-workspaces-title"><div class="collab-workspaces-heading"><div><div class="eyebrow">YOUR GROUPS</div><h2 id="collab-workspaces-title">Your workspaces</h2><p>Open a space to manage tasks, check-ins and shared files. Owners can permanently delete their space.</p></div><span class="collab-workspace-count" id="collab-workspace-count" aria-live="polite"></span></div><section class="collab-spaces" id="collab-spaces"><div class="collab-loading">Loading your workspaces…</div></section></section>'+
      '<section class="collab-notice"><b>Privacy first</b><div><strong>Your personal workspace stays private.</strong><p>Only people who join with your invite code can see this group’s tasks and files. Your personal notes, documents, expenses and reminders are never added to a shared space automatically.</p></div></section></section>';
  }
  async function mountWorkspace(){
    const root=document.getElementById('one-shared-workspace');
    if(!root||root.dataset.ready)return;
    root.dataset.ready='1';
    const client=window.getOneSupabaseClient?.();
    const list=root.querySelector('#collab-spaces');
    const feedback=root.querySelector('#collab-feedback');
    let invitePanel=root.querySelector('#collab-invite-result');
    if(!invitePanel){invitePanel=document.createElement('div');invitePanel.id='collab-invite-result';invitePanel.className='collab-invite-result';invitePanel.hidden=true;feedback.insertAdjacentElement('afterend',invitePanel);}
    const sharedInvite=new URLSearchParams(location.search).get('invite');if(sharedInvite&&/^\d{4}$/.test(sharedInvite)){const codeInput=root.querySelector('input[name="invite_code"]');if(codeInput)codeInput.value=sharedInvite;}
    if(!client){list.innerHTML='<p class="collab-error">Shared workspace could not connect. Please refresh and try again.</p>';return;}
    let currentUser=null,realtimeChannel=null,realtimeUserId=null,reloadTimer=null,realtimeSetup=Promise.resolve(),loadVersion=0;
    const say=(message,isError=false)=>{feedback.textContent=message;feedback.classList.toggle('is-error',isError);};
    const escHtml=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const dateLabel=value=>value?new Date(value+'T00:00:00').toLocaleDateString(): 'No due date';
    const requireAccount=()=>{if(currentUser)return true;say('Sign in with your One account before using Shared Workspace.',true);document.querySelector('#one-signin')?.click();return false;};
    function syncRealtime(){
      const userId=currentUser?.id||null;
      realtimeSetup=realtimeSetup.catch(()=>{}).then(async()=>{
        if(!userId){
          const previous=realtimeChannel;realtimeChannel=null;realtimeUserId=null;
          if(previous)await client.removeChannel(previous);
          return;
        }
        // A user can trigger load() more than once while auth and realtime settle.
        // Keep the existing channel instead of registering handlers after subscribe().
        if(realtimeChannel&&realtimeUserId===userId)return;
        const previous=realtimeChannel;realtimeChannel=null;realtimeUserId=null;
        if(previous)await client.removeChannel(previous);
        const channel=client.channel('one-shared-workspace-'+userId);
        for(const table of ['one_shared_spaces','one_shared_space_members','one_shared_tasks','one_shared_files','one_shared_daily_checkins']){
          channel.on('postgres_changes',{event:'*',schema:'public',table},()=>{
            clearTimeout(reloadTimer);reloadTimer=setTimeout(()=>{if(currentUser?.id===userId)load(currentUser);},180);
          });
        }
        realtimeChannel=channel;realtimeUserId=userId;
        channel.subscribe(status=>{
          if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
            say('Live updates are reconnecting. You can still use Try again to refresh.',true);
          }
        });
      });
      return realtimeSetup;
    }
    async function load(userOverride){
      const requestVersion=++loadVersion;
      list.innerHTML='<div class="collab-loading">Loading your shared spaces…</div>';
      try{
      if(userOverride===undefined){const auth=await client.auth.getSession();if(auth.error)throw auth.error;currentUser=auth.data?.session?.user||null;}else currentUser=userOverride;
      syncRealtime();
      if(!currentUser){list.innerHTML='<div class="collab-empty"><h2>Sign in to use Shared Workspace</h2><p>Create a group or join one after signing in with your One account.</p><button class="btn primary" type="button" data-collab-signin>Sign in</button></div>';return;}
      const {data:spaces,error}=await client.from('one_shared_spaces').select('*').order('created_at',{ascending:false});
      if(requestVersion!==loadVersion)return;
      if(error){list.innerHTML='<p class="collab-error">'+escHtml(error.message)+'</p>';return;}
      const count=root.querySelector('#collab-workspace-count');if(count)count.textContent=(spaces?.length||0)+' '+((spaces?.length||0)===1?'workspace':'workspaces');
      if(!spaces?.length){list.innerHTML='<div class="collab-empty"><h2>Your first workspace starts here</h2><p>Create a workspace above, or join a friend’s workspace with their invite code. Your personal One data stays private.</p></div>';return;}
      const cards=await Promise.all(spaces.map(async space=>{
        const todayKey=new Date().toISOString().slice(0,10);
        const [members,tasks,files,checkins]=await Promise.all([
          client.from('one_shared_space_members').select('user_id,role').eq('space_id',space.id),
          client.from('one_shared_tasks').select('*').eq('space_id',space.id).order('created_at',{ascending:false}),
          client.from('one_shared_files').select('*').eq('space_id',space.id).order('created_at',{ascending:false}),
          client.from('one_shared_daily_checkins').select('*').eq('space_id',space.id).eq('checkin_date',todayKey).order('created_at',{ascending:true})
        ]);
        if(members.error)throw members.error;if(tasks.error)throw tasks.error;if(files.error)throw files.error;if(checkins.error)throw checkins.error;
        const memberRows=members.data||[];const memberCount=memberRows.length;const memberLabel=id=>id===currentUser.id?'You':(memberRows.find(m=>m.user_id===id)?'Member '+id.slice(0,6):'Unknown member');const memberOptions=memberRows.map(m=>'<option value="'+m.user_id+'">'+(m.user_id===currentUser.id?'You':'Member '+m.user_id.slice(0,6))+'</option>').join('');
        const taskRows=(tasks.data||[]).map(task=>'<li class="collab-task '+(task.status==='done'?'is-done':'')+'"><div><b>'+escHtml(task.title)+'</b><small>'+escHtml(dateLabel(task.due_date))+' · '+escHtml(String(task.status||'todo').replace('_',' '))+(task.assigned_to?' · Assigned to '+escHtml(memberLabel(task.assigned_to)):' · Unassigned')+'</small></div><div class="collab-task-actions"><button type="button" class="btn small" data-task-status="'+task.id+'" data-space="'+space.id+'">'+(task.status==='done'?'Reopen':'Next status')+'</button>'+(task.created_by===currentUser.id||memberRows.some(m=>m.user_id===currentUser.id&&['owner','admin'].includes(m.role))?'<button type="button" class="collab-icon-btn" aria-label="Delete task" data-task-delete="'+task.id+'" data-space="'+space.id+'">×</button>':'')+'</div></li>').join('')||'<li class="collab-no-items">No tasks yet. Add the first one above.</li>';
        const checkinRows=(checkins.data||[]).map(item=>'<li class="collab-checkin"><div><b>'+escHtml(memberLabel(item.user_id))+'</b><span class="collab-checkin-status is-'+escHtml(item.status)+'">'+(item.status==='need_help'?'Needs help':item.status==='away'?'Away':'On track')+'</span>'+(item.note?'<small>'+escHtml(item.note)+'</small>':'')+'</div></li>').join('')||'<li class="collab-no-items">No check-ins yet today.</li>';
        const ownCheckin=(checkins.data||[]).find(item=>item.user_id===currentUser.id);
        const checkinSection='<section class="collab-space-section"><div class="collab-section-heading"><h3>Daily check-in</h3><span>'+((checkins.data||[]).length)+' / '+memberCount+' checked in today</span></div><form class="collab-checkin-form" data-checkin-form="'+space.id+'"><label>Status<select name="status"><option value="on_track" '+(ownCheckin?.status==='on_track'?'selected':'')+'>On track</option><option value="need_help" '+(ownCheckin?.status==='need_help'?'selected':'')+'>Need help</option><option value="away" '+(ownCheckin?.status==='away'?'selected':'')+'>Away today</option></select></label><label>Note (optional)<input name="note" maxlength="280" placeholder="Anything your group should know…" value="'+escHtml(ownCheckin?.note||'')+'"></label><button class="btn primary small" type="submit">'+(ownCheckin?'Update check-in':'Check in')+'</button></form><ul class="collab-checkin-list">'+checkinRows+'</ul></section>';
        const fileRows=(files.data||[]).map(file=>{const canDelete=file.uploaded_by===currentUser.id||memberRows.some(m=>m.user_id===currentUser.id&&(m.role==='owner'||m.role==='admin'));return '<li class="collab-file"><span>▤</span><div><b>'+escHtml(file.file_name)+'</b><small>'+Math.max(1,Math.round(file.byte_size/1024))+' KB</small></div><div class="collab-task-actions"><button type="button" class="btn small" data-file-open="'+file.id+'" data-space="'+space.id+'">Open</button>'+(canDelete?'<button type="button" class="collab-icon-btn" aria-label="Delete file" data-file-delete="'+file.id+'" data-space="'+space.id+'">×</button>':'')+'</div></li>';}).join('');
        const isOwner=space.created_by===currentUser.id;const currentMember=memberRows.find(m=>m.user_id===currentUser.id);const canInvite=isOwner||(currentMember?.role==='admin'&&space.allow_admin_invites!==false);
        const memberManagement=isOwner?'<section class="collab-space-section collab-owner-panel"><div class="collab-section-heading"><h3>Members & permissions</h3><span>Owner controls</span></div><ul class="collab-member-list">'+memberRows.map(member=>'<li class="collab-member-row"><div><b>'+(member.user_id===currentUser.id?'You · Owner':'Member '+member.user_id.slice(0,6))+'</b><small>'+escHtml(member.role)+'</small></div>'+(member.role==='owner'?'':'<div class="collab-member-actions"><select aria-label="Role for member '+member.user_id.slice(0,6)+'" data-member-role data-space="'+space.id+'" data-member="'+member.user_id+'" data-previous-role="'+escHtml(member.role)+'"><option value="member" '+(member.role==='member'?'selected':'')+'>Member</option><option value="admin" '+(member.role==='admin'?'selected':'')+'>Admin</option></select><button type="button" class="btn small collab-remove-member" data-member-remove data-space="'+space.id+'" data-member="'+member.user_id+'">Remove</button></div>')+'</li>').join('')+'</ul></section>':'';
        const ownerSettings=isOwner?'<details class="collab-space-section collab-owner-settings"><summary>Workspace settings</summary><form class="collab-settings-form" data-space-settings="'+space.id+'"><label>Workspace name<input name="name" maxlength="80" value="'+escHtml(space.name)+'" required></label><label>Description<input name="description" maxlength="240" value="'+escHtml(space.description||'')+'" placeholder="What is this workspace for?"></label><label class="collab-setting-toggle"><input type="checkbox" name="allow_admin_invites" '+(space.allow_admin_invites!==false?'checked':'')+'> Allow admins to invite new members</label><button class="btn primary small" type="submit">Save settings</button></form></details>':'';
        return '<article class="collab-space-card" data-space-card="'+space.id+'"><header><div><div class="eyebrow">SHARED WORKSPACE</div><h2>'+escHtml(space.name)+'</h2><p>'+memberCount+' '+(memberCount===1?'member':'members')+'</p>'+(space.description?'<p class="collab-space-description">'+escHtml(space.description)+'</p>':'')+'</div><div class="collab-space-actions">'+(canInvite?'<button type="button" class="btn small" data-invite="'+space.id+'">＋ Invite</button>':'')+(isOwner?'<button type="button" class="btn small collab-delete-space" data-space-delete="'+space.id+'" aria-label="Delete workspace '+escHtml(space.name)+'" title="Permanently delete this workspace">Delete workspace</button>':'')+'</div></header>'+
          '<section class="collab-space-section"><div class="collab-section-heading"><h3>Team tasks</h3><span>'+((tasks.data||[]).filter(t=>t.status==='done').length)+' / '+((tasks.data||[]).length)+' done</span></div><form class="collab-task-form" data-task-form="'+space.id+'"><input name="title" maxlength="160" placeholder="Add a task…" required><input name="due_date" type="date" aria-label="Due date"><select name="assigned_to" aria-label="Assign to"><option value="">Unassigned</option>'+memberOptions+'</select><button class="btn primary small" type="submit">Add</button></form><ul class="collab-task-list">'+(taskRows||'<li class="collab-no-items">No tasks yet. Add the first one above.</li>')+'</ul></section>'+
          memberManagement+ownerSettings+checkinSection+'<section class="collab-space-section"><div class="collab-section-heading"><h3>Shared files</h3><label class="btn small collab-upload-label">＋ Upload file<input type="file" data-file-upload="'+space.id+'" hidden></label></div><ul class="collab-file-list">'+(fileRows||'<li class="collab-no-items">No files uploaded yet.</li>')+'</ul><small class="collab-file-limit">Private group storage · 25 MB per file</small></section></article>';
      }));
      if(requestVersion!==loadVersion)return;
      list.innerHTML=cards.join('');
      }catch(error){if(requestVersion===loadVersion)list.innerHTML='<div class="collab-error"><b>Shared workspace could not load.</b><p>'+escHtml(error?.message||'Connection timed out. Please refresh and try again.')+'</p><button type="button" class="btn small" data-collab-retry>Try again</button></div>';}
    }
    root.addEventListener('click',async e=>{
      if(e.target.closest('[data-collab-retry]')){await load();return;}
      if(e.target.closest('[data-collab-signin]')){document.querySelector('#one-signin')?.click();return;}
      const copyInvite=e.target.closest('[data-copy-invite]');
      if(copyInvite){const value=invitePanel.dataset.link||invitePanel.querySelector('input')?.value||'';try{await navigator.clipboard.writeText(value);say('Invite link copied.');}catch{const field=invitePanel.querySelector('input');field?.focus();field?.select();say('Select the invite link and copy it.');}return;}const shareInvite=e.target.closest('[data-share-invite]');if(shareInvite){const code=invitePanel.dataset.code||'',link=invitePanel.dataset.link||location.href;const shareData={title:'Join my One Shared Workspace',text:'Join my One Shared Workspace with code '+code,url:link};try{if(navigator.share)await navigator.share(shareData);else{await navigator.clipboard.writeText(invitePanel.dataset.shareText||('Code: '+code+' Link: '+link));say('Invite details copied. Paste them into your chat.');}}catch(error){if(error?.name!=='AbortError')say('Could not open sharing. Copy the invite link instead.',true);}return;}
      const deleteSpace=e.target.closest('[data-space-delete]');
      if(deleteSpace){
        if(!requireAccount())return;
        if(deleteSpace.disabled)return;
        const card=deleteSpace.closest('[data-space-card]');
        const spaceName=card?.querySelector('header h2')?.textContent?.trim()||'this shared space';
        if(!confirm('Permanently delete "'+spaceName+'"? This removes the shared tasks, check-ins, files and member access for everyone. This cannot be undone.'))return;
        deleteSpace.disabled=true;const oldLabel=deleteSpace.textContent;deleteSpace.textContent='Deleting…';
        try{
          // Storage objects must be removed through the Storage API, never by
          // deleting directly from storage.objects in a database function.
          const storage=client.storage.from('one-shared-files');
          const paths=[];
          async function collectSpaceFiles(folder,depth=0){
            if(depth>8)throw new Error('Shared file folder nesting is too deep to delete safely.');
            let offset=0;
            while(true){
              const {data,error}=await storage.list(folder,{limit:100,offset});
              if(error)throw error;
              const entries=data||[];
              for(const entry of entries){
                const path=folder+'/'+entry.name;
                if(entry.id===null)await collectSpaceFiles(path,depth+1);
                else paths.push(path);
              }
              if(entries.length<100)break;
              offset+=entries.length;
            }
          }
          await collectSpaceFiles(deleteSpace.dataset.spaceDelete);
          for(let i=0;i<paths.length;i+=100){
            const {error}=await storage.remove(paths.slice(i,i+100));
            if(error)throw error;
          }
          const {error}=await client.rpc('one_delete_shared_space',{p_space_id:deleteSpace.dataset.spaceDelete});
          if(error)throw error;
          say('Shared space deleted.');
          await load();
        }catch(error){say(error?.message||'Could not delete this shared space. Only its creator can delete it.',true);}
        finally{deleteSpace.disabled=false;deleteSpace.textContent=oldLabel;}
        return;
      }
      const removeMember=e.target.closest('[data-member-remove]');
      if(removeMember){
        if(!requireAccount())return;
        const memberId=removeMember.dataset.member,spaceId=removeMember.dataset.space;
        if(!confirm('Remove this member from the workspace? They will lose access to its shared tasks and files.'))return;
        removeMember.disabled=true;
        try{const {error}=await client.rpc('one_remove_shared_space_member',{p_space_id:spaceId,p_member_id:memberId});if(error)throw error;say('Member removed from the workspace.');await load();}
        catch(error){say(error?.message||'Could not remove this member. Only the owner can manage members.',true);}
        finally{removeMember.disabled=false;}
        return;
      }
      const invite=e.target.closest('[data-invite]');
      if(invite){if(!requireAccount())return;const button=invite;button.disabled=true;const oldLabel=button.textContent;button.textContent='Creating…';try{const {data,error}=await client.rpc('one_create_shared_space_invite',{p_space_id:button.dataset.invite});if(error)throw error;const code=String(typeof data==='string'?data:(data?.one_create_shared_space_invite||data?.code||'')).trim();if(!/^\d{4}$/.test(code))throw new Error('A valid 4-digit invite code was not returned. Please try again.');const link=new URL('/collaboration/',location.origin);link.searchParams.set('invite',code);const shareText='Join my One Shared Workspace. Code: '+code+' · Link: '+link.href;invitePanel.innerHTML='<b>Invite ready · expires in 24 hours</b><p>Share this link or give your friend the 4-digit code.</p><div class="collab-invite-code">'+code.split('').map(d=>'<span>'+d+'</span>').join('')+'</div><div class="collab-invite-copy"><input readonly aria-label="Invite link" value="'+escHtml(link.href)+'"><button type="button" class="btn small" data-copy-invite>Copy link</button><button type="button" class="btn small" data-share-invite>Share</button></div><small>Each invite can be used once.</small>';invitePanel.dataset.code=code;invitePanel.dataset.link=link.href;invitePanel.dataset.shareText=shareText;invitePanel.hidden=false;let copied=false;try{await navigator.clipboard.writeText(link.href);copied=true;}catch{}say(copied?'Invite link copied. Share it with your group member.':'Invite created. Share the link or 4-digit code shown below.');}catch(error){say(error?.message||'Could not create invite. Check that you are a group owner/admin and try again.',true);}finally{button.disabled=false;button.textContent=oldLabel;}return;}
      const status=e.target.closest('[data-task-status]');
      if(status){
        if(!requireAccount())return;
        if(status.disabled)return;
        status.disabled=true;const oldLabel=status.textContent;status.textContent='Saving…';
        try{
          const {data,error}=await client.from('one_shared_tasks').select('status').eq('id',status.dataset.taskStatus).single();
          if(error)throw error;
          const next=data.status==='todo'?'in_progress':data.status==='in_progress'?'done':'todo';
          const result=await client.from('one_shared_tasks').update({status:next,updated_at:new Date().toISOString()}).eq('id',status.dataset.taskStatus);
          if(result.error)throw result.error;
          say('Task updated.');await load();
        }catch(error){say(error?.message||'Task could not be updated.',true);}
        finally{status.disabled=false;status.textContent=oldLabel;}
        return;
      }
      const del=e.target.closest('[data-task-delete]');
      if(del&&!requireAccount())return;
      if(del&&confirm('Delete this shared task?')){
        if(del.disabled)return;
        del.disabled=true;
        try{const {error}=await client.from('one_shared_tasks').delete().eq('id',del.dataset.taskDelete);if(error)throw error;say('Task deleted.');await load();}
        catch(error){say(error?.message||'Task could not be deleted. Please try again.',true);}
        finally{del.disabled=false;}
        return;
      }
      const fileDelete=e.target.closest('[data-file-delete]');
      if(fileDelete){if(!requireAccount())return;if(!confirm('Delete this shared file?'))return;const {data:file,error}=await client.from('one_shared_files').select('storage_path').eq('id',fileDelete.dataset.fileDelete).single();if(error){say(error.message,true);return;}const removed=await client.storage.from('one-shared-files').remove([file.storage_path]);if(removed.error){say(removed.error.message,true);return;}const result=await client.from('one_shared_files').delete().eq('id',fileDelete.dataset.fileDelete);if(result.error){say('File object removed, but its record could not be deleted: '+result.error.message,true);return;}say('Shared file deleted.');await load();return;}
      const open=e.target.closest('[data-file-open]');
      if(open){
        if(!requireAccount())return;
        if(open.disabled)return;
        const tab=window.open('about:blank','_blank');if(tab)tab.opener=null;
        open.disabled=true;const oldLabel=open.textContent;open.textContent='Opening…';
        try{
          const {data:file,error}=await client.from('one_shared_files').select('storage_path').eq('id',open.dataset.fileOpen).single();
          if(error)throw error;
          const signed=await client.storage.from('one-shared-files').createSignedUrl(file.storage_path,120);
          if(signed.error)throw signed.error;
          if(tab)tab.location.href=signed.data.signedUrl;
          else say('Your browser blocked the file window. Allow pop-ups for One and try again.',true);
        }catch(error){if(tab)tab.close();say(error?.message||'Could not open this shared file.',true);}
        finally{open.disabled=false;open.textContent=oldLabel;}
        return;
      }
    }, true);
    root.addEventListener('submit',async e=>{
      if(e.target.id==='collab-create-form'||e.target.id==='collab-join-form'){
        e.preventDefault();if(!requireAccount())return;
        const form=e.target,submit=form.querySelector('button[type="submit"]');
        if(submit?.disabled)return;
        const data=new FormData(form);
        const isCreate=form.id==='collab-create-form';
        let value=String(data.get(isCreate?'space_name':'invite_code')||'').trim();if(!isCreate){try{const parsed=new URL(value);value=parsed.searchParams.get('invite')||value;}catch{}value=value.replace(/\s+/g,'');}
        if(!value){say(isCreate?'Enter a name for your shared space.':'Enter the 4-digit invite code or paste the invite link.',true);return;}if(!isCreate&&!/^\d{4}$/.test(value)&&!/^[a-fA-F0-9]{32,128}$/.test(value)){say('Invite code must be exactly 4 digits.',true);return;}
        if(submit){submit.disabled=true;submit.textContent=isCreate?'Creating…':'Joining…';}
        try{
          const {error}=await client.rpc(isCreate?'one_create_shared_space':'one_join_shared_space',isCreate?{p_name:value}:{p_invite_code:value});
          if(error)throw error;
          form.reset();say(isCreate?'Shared space created. Invite your group to join.':'You joined the shared space.');
          await load();
        }catch(error){say(error?.message||(isCreate?'Could not create the shared space.':'Could not join this shared space.'),true);}
        finally{if(submit){submit.disabled=false;submit.textContent=isCreate?'Create space':'Join space';}}
      }
      const settingsForm=e.target.closest('[data-space-settings]');
      if(settingsForm){
        e.preventDefault();if(!requireAccount())return;
        const submit=settingsForm.querySelector('button[type="submit"]');if(submit?.disabled)return;
        const data=new FormData(settingsForm),name=String(data.get('name')||'').trim(),description=String(data.get('description')||'').trim();
        if(!name||name.length>80||description.length>240){say('Enter a workspace name (1–80 characters) and description up to 240 characters.',true);return;}
        submit.disabled=true;const oldLabel=submit.textContent;submit.textContent='Saving…';
        try{const {error}=await client.rpc('one_update_shared_space',{p_space_id:settingsForm.dataset.spaceSettings,p_name:name,p_description:description,p_allow_admin_invites:data.get('allow_admin_invites')==='on'});if(error)throw error;say('Workspace settings saved.');await load();}
        catch(error){say(error?.message||'Could not save workspace settings.',true);}
        finally{submit.disabled=false;submit.textContent=oldLabel;}
        return;
      }
      const checkinForm=e.target.closest('[data-checkin-form]');
      if(checkinForm){e.preventDefault();if(!requireAccount())return;const submit=checkinForm.querySelector('button[type="submit"]');if(submit?.disabled)return;const data=new FormData(checkinForm);const status=String(data.get('status')||'on_track');const note=String(data.get('note')||'').trim();if(!['on_track','need_help','away'].includes(status)||note.length>280){say('Choose a valid status and keep the note under 280 characters.',true);return;}if(submit){submit.disabled=true;submit.textContent='Saving…';}try{const {data:existing,error:lookupError}=await client.from('one_shared_daily_checkins').select('id').eq('space_id',checkinForm.dataset.checkinForm).eq('user_id',currentUser.id).eq('checkin_date',new Date().toISOString().slice(0,10)).maybeSingle();if(lookupError)throw lookupError;const payload={space_id:checkinForm.dataset.checkinForm,user_id:currentUser.id,checkin_date:new Date().toLocaleDateString('en-CA'),status,note};const result=existing?await client.from('one_shared_daily_checkins').update({status,note}).eq('id',existing.id):await client.from('one_shared_daily_checkins').insert(payload);if(result.error)throw result.error;say('Daily check-in saved.');await load();}catch(error){say(error?.message||'Could not save your daily check-in.',true);}finally{if(submit){submit.disabled=false;submit.textContent='Save check-in';}}}
      const taskForm=e.target.closest('[data-task-form]');
      if(taskForm){e.preventDefault();if(!requireAccount())return;const submit=taskForm.querySelector('button[type="submit"]');if(submit?.disabled)return;const data=new FormData(taskForm);const title=data.get('title')?.toString().trim();const due=data.get('due_date')||null;const assigned=data.get('assigned_to')||null;if(!title){say('Enter a task title first.',true);return;}if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)){say('Choose a valid due date.',true);return;}if(assigned&&!(taskForm.querySelector('select[name="assigned_to"] option[value="'+CSS.escape(assigned)+'"]'))){say('Choose a member of this shared space.',true);return;}if(submit){submit.disabled=true;submit.textContent='Adding…';}try{const {error}=await client.from('one_shared_tasks').insert({space_id:taskForm.dataset.taskForm,title,due_date:due||null,assigned_to:assigned||null,created_by:currentUser.id});if(error)throw error;taskForm.reset();say('Task added to the shared board.');await load();}catch(error){say(error?.message||'Task could not be added. Please try again.',true);}finally{if(submit){submit.disabled=false;submit.textContent='Add';}}}
    });
    root.addEventListener('change',async e=>{
      const roleSelect=e.target.closest('[data-member-role]');
      if(roleSelect){
        if(!requireAccount())return;
        const previous=roleSelect.dataset.previousRole||'member';
        roleSelect.disabled=true;
        try{const {error}=await client.rpc('one_update_shared_space_member_role',{p_space_id:roleSelect.dataset.space,p_member_id:roleSelect.dataset.member,p_role:roleSelect.value});if(error)throw error;say('Member role updated.');await load();}
        catch(error){roleSelect.value=previous;say(error?.message||'Could not update member role. Only the owner can manage roles.',true);}
        finally{roleSelect.disabled=false;}
        return;
      }
      const input=e.target.closest('[data-file-upload]');
      if(!input?.files?.[0])return;
      if(!requireAccount()){input.value='';return;}
      const file=input.files[0],spaceId=input.dataset.fileUpload;
      if(file.size>25*1024*1024){say('This file is over the 25 MB limit.',true);input.value='';return;}
      const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,150);
      const path=spaceId+'/'+crypto.randomUUID()+'-'+safeName;
      input.disabled=true;
      say('Uploading '+file.name+'…');
      let uploaded=false;
      try{
        const upload=await client.storage.from('one-shared-files').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
        if(upload.error)throw upload.error;
        uploaded=true;
        const saved=await client.from('one_shared_files').insert({space_id:spaceId,storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size,uploaded_by:currentUser.id});
        if(saved.error)throw saved.error;
        say('File uploaded to the shared space.');
        await load();
      }catch(error){
        if(uploaded){const cleanup=await client.storage.from('one-shared-files').remove([path]);if(cleanup.error)say('Upload record failed and automatic file cleanup failed: '+cleanup.error.message,true);else say(error.message||'Could not save file details. Uploaded file was cleaned up.',true);}
        else say(error.message||'File upload failed. Please try again.',true);
      }finally{input.disabled=false;input.value='';}
    });
    try{await load();}catch(error){list.innerHTML='<div class="collab-error">'+escHtml(error?.message||'Shared spaces could not load. Please refresh and try again.')+'</div>';}
    client.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED')queueMicrotask(()=>load(session?.user||null));
    });
  }
  window.OneCollabMount=mountWorkspace;
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-collab-expenses]')){window.moneyTab='split';document.querySelector('[data-page="expenses"]')?.click();}
  });
  window.OneCollab={page,enhanceDashboard};
  window.addEventListener('one:page-rendered',()=>mountWorkspace());
  if(document.readyState!=='loading')mountWorkspace();
  else document.addEventListener('DOMContentLoaded',mountWorkspace);
})();