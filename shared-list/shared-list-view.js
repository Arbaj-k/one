(() => {
 'use strict';
 const root=document.getElementById('shared-quick-list');
 const token=new URLSearchParams(location.search).get('token')||'';
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const client=window.getOneSupabaseClient?.();
 let user=null,listId=null,editor=false,channel=null,poll=null,refreshing=false,queued=false;
 const status=(message,error=false)=>{const el=root.querySelector('.quick-share-status');if(el){el.textContent=message;el.classList.toggle('error',error)}};
 async function load(){
  if(refreshing){queued=true;return} refreshing=true;
  try{
   const auth=await client.auth.getSession();if(auth.error)throw auth.error;user=auth.data?.session?.user||null;
   const result=await client.functions.invoke('shared-quick-list-view',{body:{token}});if(result.error)throw result.error;
   const payload=result.data?.data||null;
   if(!payload?.list){root.innerHTML='<div class="quick-share-empty"><h1>This link is unavailable</h1><p>It may have been revoked by its owner or copied incorrectly.</p><a href="/">Open One</a></div>';if(channel){await client.removeChannel(channel);channel=null}return}
   listId=payload.list.id;
   const member=user?await client.from('one_shared_quick_list_members').select('role').eq('list_id',listId).eq('user_id',user.id).maybeSingle():{data:null,error:null};
   if(member.error)throw member.error;
   editor=!!member.data;
   const items=payload.items||[];
   const grouped=new Map();items.forEach(item=>{const key=item.category||'General';if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(item)});
   const listMarkup=[...grouped.entries()].map(([group,rows])=>'<div class="quick-share-group">'+esc(group)+'</div><ul class="quick-share-list">'+rows.map(item=>'<li class="'+(item.is_done?'is-done':'')+'"><label>'+(editor?'<input type="checkbox" data-toggle="'+item.id+'" '+(item.is_done?'checked':'')+'>':'<input type="checkbox" disabled '+(item.is_done?'checked':'')+'>')+'<span>'+esc(item.title)+'</span></label></li>').join('')+'</ul>').join('');
   root.innerHTML='<header class="quick-share-head"><div><div class="quick-share-kicker">ONE · QUICK LIST</div><h1>'+esc(payload.list.title)+'</h1></div><div class="quick-share-count">'+items.filter(x=>x.is_done).length+' / '+items.length+' done</div></header><p class="quick-share-sub">'+(editor?'Shared list · Changes sync with everyone':'View-only link · Sign in to edit this list')+'</p>'+(listMarkup||'<div class="quick-share-empty">Nothing here yet. Add the first item after joining.</div>')+(editor?'<form class="quick-share-add" id="quick-share-add"><input name="title" maxlength="180" placeholder="Add an item…" required><input name="category" maxlength="40" placeholder="Group (optional)" aria-label="Item group"><button type="submit">Add</button></form>':'')+'<div class="quick-share-actions">'+(editor?'<button type="button" class="secondary" data-leave>View only</button>':'<button type="button" data-edit>'+(user?'Join to edit':'Sign in to edit')+'</button>')+'</div><p class="quick-share-status" role="status" aria-live="polite"></p>';
   if(editor&&!channel){
    channel=client.channel('public-quick-list-live-'+listId)
     .on('postgres_changes',{event:'*',schema:'public',table:'one_shared_quick_list_items',filter:'list_id=eq.'+listId},()=>load())
     .subscribe(s=>{if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')status('Reconnecting to live updates…',true)});
   }
  }catch(error){root.innerHTML='<div class="quick-share-empty"><h1>Could not open this list</h1><p>'+esc(error?.message||'Please try again.')+'</p></div>'}
  finally{refreshing=false;if(queued){queued=false;load()}}
 }
 root.addEventListener('click',async event=>{
  const edit=event.target.closest('[data-edit]');
  if(edit){
   edit.disabled=true;
   try{
    if(!user){
     const result=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.href}});
     if(result.error)throw result.error;
     return;
    }
    const joined=await client.rpc('one_join_shared_quick_list_by_token',{p_token:token});if(joined.error)throw joined.error;
    status('You can now edit this list.');await load();
   }catch(error){status(error?.message||'Could not join this list.',true);edit.disabled=false}
  }
  if(event.target.closest('[data-leave]')){if(channel){await client.removeChannel(channel);channel=null}editor=false;await load()}
 });
 root.addEventListener('change',async event=>{
  const input=event.target.closest('[data-toggle]');if(!input||!editor)return;
  input.disabled=true;
  try{const result=await client.from('one_shared_quick_list_items').update({is_done:input.checked,updated_by:user.id,updated_at:new Date().toISOString()}).eq('id',input.dataset.toggle);if(result.error)throw result.error;status('Updated — everyone can see it.')}
  catch(error){input.checked=!input.checked;status(error?.message||'Could not update item.',true)}
  finally{input.disabled=false}
 });
 root.addEventListener('submit',async event=>{
  if(event.target.id!=='quick-share-add')return;event.preventDefault();if(!editor||!user)return;
  const data=new FormData(event.target),title=String(data.get('title')||'').trim(),category=String(data.get('category')||'').trim();if(!title)return;
  const button=event.target.querySelector('button');button.disabled=true;
  try{const result=await client.from('one_shared_quick_list_items').insert({list_id:listId,title,category,created_by:user.id,updated_by:user.id});if(result.error)throw result.error;event.target.reset();status('Added to the shared list.');await load()}
  catch(error){status(error?.message||'Could not add item.',true)}
  finally{button.disabled=false}
 });
 if(!client||!token){root.innerHTML='<div class="quick-share-empty"><h1>Shared list link is missing</h1><p>Open the full link your friend sent you.</p></div>';return}
 load();
 poll=setInterval(()=>{if(!editor)load()},5000);
 client.auth.onAuthStateChange((event,session)=>{if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)){user=session?.user||null;queueMicrotask(()=>load())}});
 window.addEventListener('pagehide',()=>{clearInterval(poll);if(channel)client.removeChannel(channel)});
})();