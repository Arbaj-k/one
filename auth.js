/* One authentication is optional; guest workspaces remain available locally. */
(() => {
  'use strict';
  const URL = 'https://tcthrfpkydcmenxwajfg.supabase.co';
  const KEY = 'sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT';
  const REDIRECT = location.origin + '/';
  let client = null, session = null;
  const $ = (s) => document.querySelector(s);
  const normalizeEmail = (value='') => String(value).trim().toLowerCase();
  const escapeHtml = (s='') => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function getClient() {
    if (client) return client;
    if (!window.supabase?.createClient) throw Error('Authentication service could not load. Please retry when you are online.');
    if (typeof window.getOneSupabaseClient !== 'function') throw Error('Shared Supabase client unavailable.');
    client = window.getOneSupabaseClient();
    return client;
  }
  function status(message, error=false) {
    const el=$('#one-auth-message'); if (!el) return;
    el.textContent=message||''; el.classList.toggle('error',!!error); el.hidden=!message;
  }
  function render() {
    const root=$('#one-auth-root'); if(!root)return;
    root.innerHTML = `<div class="one-auth-backdrop" role="dialog" aria-modal="true" aria-labelledby="one-auth-title">
      <section class="one-auth-card">
        <div class="one-auth-brand"><span class="one-auth-mark">✦</span><div><strong>One</strong><small>Your personal assistant</small></div></div>
        <div class="one-auth-kicker">YOUR SPACE, YOUR DATA</div>
        <h1 id="one-auth-title">Welcome to One</h1>
        <p class="one-auth-sub">Sign in securely with your Google account to access your personal workspace across devices.</p>
        <button id="one-google" class="one-auth-google" type="button"><span class="google-g">G</span> Continue with Google</button>
        <div id="one-auth-message" class="one-auth-message" role="status" aria-live="polite" hidden></div>
        <button type="button" id="one-continue-guest" class="one-auth-link">Continue without signing in</button>
        <p class="one-auth-legal">Use a local workspace without an account. Sign in with Google when you want account-based cloud sync. Read our <a href="./privacy.html">Privacy Policy</a> and <a href="./terms.html">Terms</a> before continuing.</p>
      </section></div>`;
    root.hidden=false;
    $('#one-google')?.addEventListener('click',google);
    $('#one-continue-guest')?.addEventListener('click',close);
  }
  function close(){const root=$('#one-auth-root');if(root)root.hidden=true;document.body.classList.remove('one-auth-open','one-auth-required')}
  function open(){render();document.body.classList.add('one-auth-open')}
  async function google(){
    const button=$('#one-google');
    try{
      if(button){button.disabled=true;button.textContent='Connecting to Google…'}
      status('Opening Google securely…');
      const {data,error}=await getClient().auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:REDIRECT,queryParams:{prompt:'select_account'}}
      });
      if(error)throw error;
      if(!data?.url)throw new Error('Google did not return a sign-in URL. Please try again.');
    }catch(err){
      status(err?.message||'Google sign-in could not start. Please try again.',true);
      if(button){button.disabled=false;button.innerHTML='<span class="google-g">G</span> Continue with Google'}
    }
  }
  async function upsertProfile(user,name=''){
    if(!user)return;
    const profile={id:user.id,display_name:name||user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'One user',updated_at:new Date().toISOString()};
    const {error}=await getClient().from('profiles').upsert(profile,{onConflict:'id'});if(error)console.warn("Operation failed; diagnostic details redacted.");
  }
  function paintUser(user){
    window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user}}));
    const signIn=$('#one-signin');if(signIn){signIn.hidden=true;signIn.setAttribute('hidden','');signIn.style.setProperty('display','none','important')}document.body.classList.add('one-is-authenticated');
    const top=$('.topbar-right');if(top){top.querySelectorAll('.avatar:not(.one-profile-avatar)').forEach(el=>el.remove());top.querySelectorAll('.demo-pill').forEach(el=>el.hidden=true)}
    if(top&&!$('#one-account-menu')){
      const menu=document.createElement('div');menu.id='one-account-menu';menu.className='one-account-menu';
      menu.innerHTML='<button type="button" id="one-account-trigger" class="one-profile-trigger" aria-label="Open profile menu" aria-haspopup="true" aria-expanded="false"><span class="one-profile-avatar one-profile-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/></svg></span></button><div id="one-account-pop" hidden><div class="one-profile-heading"><span class="one-profile-avatar">U</span><div><strong class="one-profile-name">Account</strong><small class="one-profile-email"></small></div></div><p id="one-update-message" class="one-update-message" hidden>A new version of One is available.</p><button id="one-update-now" type="button" hidden>Update Now</button><button id="one-profile-open" type="button" data-page="profile">My profile</button><button id="one-logout" type="button">Log out</button><button id="one-delete-account" type="button" class="danger">Delete account</button></div>';
      top.append(menu);
      $('#one-account-trigger').onclick=()=>{const pop=$('#one-account-pop'),trigger=$('#one-account-trigger');pop.hidden=!pop.hidden;trigger.setAttribute('aria-expanded',String(!pop.hidden));};
      $('#one-logout').onclick=logout;$('#one-delete-account').onclick=deleteAccount;
      const revealUpdate=()=>{const msg=$('#one-update-message'),btn=$('#one-update-now');if(msg)msg.hidden=false;if(btn)btn.hidden=false;};
      window.addEventListener('one:pwa-update-ready',revealUpdate);
      if(window.OnePWAUpdate?.available)revealUpdate();
      $('#one-update-now').onclick=()=>{const btn=$('#one-update-now');if(btn){btn.disabled=true;btn.textContent='Updating…'}window.OnePWAUpdate?.apply();};
      document.addEventListener('click',e=>{const root=$('#one-account-menu');if(root&&!root.contains(e.target)){const pop=$('#one-account-pop');if(pop)pop.hidden=true;$('#one-account-trigger')?.setAttribute('aria-expanded','false')}});
    }
    const name=user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'Account';
    const initial=name.trim().slice(0,1).toUpperCase()||'O';
    const menu=$('#one-account-menu');
    if(menu){const headingAvatar=menu.querySelector('.one-profile-heading .one-profile-avatar');if(headingAvatar)headingAvatar.textContent=initial;const trigger=$('#one-account-trigger');if(trigger)trigger.setAttribute('aria-label','Open account menu for '+name);menu.querySelector('.one-profile-name').textContent=name;menu.querySelector('.one-profile-email').textContent=user.email||'Signed in';}
    const statusEl=$('#cloud-status');if(statusEl)statusEl.textContent='Signed in';
  }
  async function logout(){
    try{
      const user=session?.user;
      const clearLocal=!!user&&confirm('Clear this account’s local One data from this device after confirming cloud sync? Choose Cancel to keep the local copy.');
      let purgeAfterLogout=false;
      if(clearLocal){
        const synced=await window.OneWorkspace?.flushCloudSync?.();
        if(!synced){status('Cloud sync is not confirmed. Local data was kept; connect to the internet and sync before clearing it.',true)}
        else purgeAfterLogout=true;
      }
      // Never erase the only local copy until Supabase confirms sign-out.
      const {error}=await getClient().auth.signOut();if(error)throw error;
      session=null;window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));
      $('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}close();
      let localCleared=false;
      if(purgeAfterLogout&&user){try{localCleared=await window.OneWorkspace?.purgeUserLocalData?.(user.id)===true}catch(_){alert('You are signed out, but One could not clear this device’s local cache. Your cloud account remains safe. You can retry clearing local data from this device.');}}
      const cloudStatus=$('#cloud-status');if(cloudStatus)cloudStatus.textContent=localCleared?'Local data cleared':'Saved on this device';
    }catch(err){console.warn("Operation failed; diagnostic details redacted.");status('Could not log out safely. Your local data was kept. Please try again.',true)}
  }
  async function deleteAccount(){
    const user=session?.user;if(!user)return;
    if(!confirm('Permanently delete your One account and all cloud data, uploaded files, notes, tasks, messages and linked records? This cannot be undone.'))return;
    if(prompt('Type DELETE to permanently remove this account:')!=='DELETE'){status('Account deletion cancelled.');return}
    const button=$('#one-delete-account');if(button){button.disabled=true;button.textContent='Deleting…'}
    try{
      const response=await fetch(URL+'/functions/v1/account-delete',{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({confirmation:'DELETE'})});
      if(!response.ok)throw new Error('Deletion request failed');
      await window.OneWorkspace?.purgeUserLocalData(user.id);
      await getClient().auth.signOut({scope:'local'});session=null;
      window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));$('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');
      const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}
      alert('Your One account and cloud data have been deleted.');
    }catch(error){console.warn("Operation failed; diagnostic details redacted.");status('Account deletion could not be completed. Please retry or contact support.',true);if(button){button.disabled=false;button.textContent='Delete account'}}
  }
  async function boot(){
    try{
      const params=new URLSearchParams(location.search);
      const hashParams=new URLSearchParams(location.hash.replace(/^#/,''));
      const callbackError=params.get('error_description')||params.get('error')||hashParams.get('error_description')||hashParams.get('error');
      const auth=getClient();
      const {data,error}=await auth.auth.getSession();
      if(error)throw error;
      session=data.session;
      auth.auth.onAuthStateChange((event,next)=>{session=next;if(next?.user){paintUser(next.user);document.body.classList.remove('one-auth-required');if(event==='SIGNED_IN')upsertProfile(next.user)}else if(event==='SIGNED_OUT'){close();window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));$('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}}});
      if(session?.user){paintUser(session.user);await upsertProfile(session.user);close()}else{$('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));close()}
      if(session?.user){
        // OAuth completed: remove transient callback parameters without changing the route.
        if(location.search||location.hash)history.replaceState({},document.title,location.pathname);
      }else if(callbackError){
        open();
        status(decodeURIComponent(callbackError.replace(/\\+/g,' ')),true);
      }else if(params.get('auth')==='login')open();
    }catch(err){
      console.warn('Authentication bootstrap failed:',err?.message||'unknown error');
      open();
      status(err?.message||'Could not finish sign-in. Please try again.',true);
    }
  }
  window.OneAuth={open,logout,getSession:()=>session,getUser:()=>session?.user||null};
  // Keep sign-in entry points responsive even if session bootstrap is delayed or fails.
  document.addEventListener('click',event=>{
    const trigger=event.target?.closest?.('#one-signin, #kuro-signin-proxy');
    if(!trigger)return;
    event.preventDefault();
    open();
    // Start Google OAuth from the original user click; do not require a second modal click.
    google();
  },true);
  document.addEventListener('DOMContentLoaded',boot);
})();