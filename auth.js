/* One authentication is optional; guest workspaces remain available locally. */
(() => {
  'use strict';
  const URL = 'https://tcthrfpkydcmenxwajfg.supabase.co';
  const KEY = 'sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT';
  const REDIRECT = location.origin + location.pathname;
  // Guest mode is the default. Authentication is only an opt-in cloud-sync upgrade.
  let client = null, session = null, view = 'login';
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
        
        <div class="one-auth-kicker">LOCAL-FIRST · YOUR SPACE, YOUR DATA</div>
        <h1 id="one-auth-title">${view==='signup'?'Create your account':view==='reset'?'Reset your password':view==='update'?'Choose a new password':view==='sent'?'Check your inbox':'Welcome back'}</h1>
        <p class="one-auth-sub">${view==='signup'?'Create an account only if you want secure cloud sync across devices.':view==='reset'?'We’ll email you a secure password reset link.':view==='update'?'Choose a new password for your account.':view==='sent'?'Follow the link in your email to continue.':'Your workspace works without an account. Sign in only to enable cloud sync across devices.'}</p>
        ${view==='sent'?'<p class="one-auth-note">If the email does not arrive, check spam or request another link.</p>':`
        <button type="button" id="one-continue-guest" class="one-auth-guest"><span>Continue with local workspace</span><small>No account · Saved on this device</small></button>
        <div class="one-auth-divider"><span>OPTIONAL CLOUD SYNC</span></div>
        ${view!=='reset'?'<button id="one-google" class="one-auth-google" type="button"><span class="google-g">G</span> Continue with Google</button><div class="one-auth-divider"><span>or use email</span></div>':''}
        <form id="one-auth-form" novalidate>
          ${view==='signup'?'<label>Full name<input name="name" autocomplete="name" maxlength="80" placeholder="Your name" required></label>':''}
          ${view==='update'?'':'<label>Email address<input name="email" type="email" autocomplete="email" placeholder="you@example.com" required></label>'}
          ${view==='reset'?'':view==='update'?'<label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters" required></label>':'<label>Password<div class="one-auth-password"><input name="password" type="password" autocomplete="'+(view==='signup'?'new-password':'current-password')+'" minlength="8" placeholder="At least 8 characters" required><button type="button" class="one-show-password" aria-label="Show password">Show</button></div></label>'}
          ${view==='login'?'<button type="button" id="one-forgot" class="one-auth-link">Forgot password?</button>':''}
          <button class="one-auth-submit" type="submit">${view==='signup'?'Create account':view==='reset'?'Send reset link':view==='update'?'Update password':'Log in'} <span>→</span></button>
        </form>`}
        <div id="one-auth-message" class="one-auth-message" role="status" aria-live="polite" hidden></div>
        <div class="one-auth-switch">${view==='login'?'New to One? <button id="one-switch" type="button">Create account</button>':view==='signup'?'Already have an account? <button id="one-switch" type="button">Log in</button>':view==='reset'?'<button id="one-switch" type="button">Back to log in</button>':'<button id="one-switch" type="button">Back to log in</button>'}</div>
        
        <p class="one-auth-legal">Your local workspace stays on this browser. Cloud sync is optional.</p>
      </section></div>`;
    $('#one-auth-root').hidden=false;


    $('#one-switch')?.addEventListener('click',()=>{view=view==='login'?'signup':'login';render()});
    $('#one-forgot')?.addEventListener('click',()=>{view='reset';render()});
    $('.one-show-password')?.addEventListener('click',e=>{const input=$('[name=password]');input.type=input.type==='password'?'text':'password';e.currentTarget.textContent=input.type==='password'?'Show':'Hide'});
    $('#one-google')?.addEventListener('click',google);
    $('#one-auth-form')?.addEventListener('submit',submit);
    $('#one-continue-guest')?.addEventListener('click',close);
  }
  function close(){const root=$('#one-auth-root');if(root)root.hidden=true;document.body.classList.remove('one-auth-open','one-auth-required')}
  function open(next='login'){view=next;render();document.body.classList.add('one-auth-open')}
  async function submit(e){
    e.preventDefault();const form=new FormData(e.currentTarget),email=normalizeEmail(form.get('email')||''),password=String(form.get('password')||''),name=String(form.get('name')||'').trim();
    const submitButton=$('.one-auth-submit');if(submitButton)submitButton.disabled=true;status('Please wait…');
    try{
      const auth=getClient();
      if(view==='signup'){
        const {data,error}=await auth.auth.signUp({email,password,options:{emailRedirectTo:REDIRECT,data:{full_name:name}}});if(error)throw error;
        if(data.session){await upsertProfile(data.user,name);session=data.session;close();paintUser(data.user)}
        else{view='sent';render();status('Verification email sent. Verify your email before logging in.')}
      }else if(view==='login'){
        const {data,error}=await auth.auth.signInWithPassword({email,password});if(error)throw error;
        if(!data.user?.email_confirmed_at){await auth.auth.signOut();throw Error('Please verify your email using the link we sent you.')}
        session=data.session;await upsertProfile(data.user);close();paintUser(data.user);
      }else if(view==='update'&&location.hash.includes('type=recovery')){
        const {error}=await auth.auth.updateUser({password});if(error)throw error;
        history.replaceState(null,'',location.pathname+location.search);view='login';render();status('Password updated. You can now log in.');
      }else if(view==='reset'){
        const {error}=await auth.auth.resetPasswordForEmail(email,{redirectTo:REDIRECT});if(error)throw error;
        view='sent';render();status('Password reset email sent. Open the link to set a new password.');
      }
    }catch(err){status(err.message||'Authentication failed. Please try again.',true)}
    finally{if($('.one-auth-submit'))$('.one-auth-submit').disabled=false}
  }
  async function google(){try{status('Opening Google…');const {error}=await getClient().auth.signInWithOAuth({provider:'google',options:{redirectTo:REDIRECT}});if(error)throw error}catch(err){status(err.message||'Google sign-in failed.',true)}}
  async function upsertProfile(user,name=''){
    if(!user)return;
    const profile={id:user.id,display_name:name||user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'One user',updated_at:new Date().toISOString()};
    const {error}=await getClient().from('user_profiles').upsert(profile,{onConflict:'id'});if(error)console.warn("Operation failed; diagnostic details redacted.");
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
    
    try{const auth=getClient();const {data,error}=await auth.auth.getSession();if(error)throw error;session=data.session;
      auth.auth.onAuthStateChange((event,next)=>{session=next;if(next?.user){paintUser(next.user);document.body.classList.remove('one-auth-required');if(event==='SIGNED_IN')upsertProfile(next.user)}else if(event==='SIGNED_OUT'){close();window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));$('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}}});
      if(session?.user){paintUser(session.user);await upsertProfile(session.user);close()}else{$('#one-account-menu')?.remove();document.body.classList.remove('one-is-authenticated');const signIn=$('#one-signin');if(signIn){signIn.hidden=false;signIn.removeAttribute('hidden');signIn.style.removeProperty('display')}window.dispatchEvent(new CustomEvent('one:auth-changed',{detail:{user:null}}));close()}
      const signInButton=$('#one-signin');if(signInButton){signInButton.textContent='Enable cloud sync';signInButton.setAttribute('aria-label','Enable optional cloud sync with an account');signInButton.title='Optional: sign in to sync across devices'}signInButton?.addEventListener('click',()=>open('login'));const params=new URLSearchParams(location.search);if(params.get('auth')==='login')open('login');
      if(location.hash.includes('type=recovery')){open('update');status('Choose a new password.');}
    }catch(err){console.warn("Operation failed; diagnostic details redacted.");close();}
  }
  window.OneAuth={open,logout,getSession:()=>session,getUser:()=>session?.user||null};
  document.addEventListener('DOMContentLoaded',boot);
})();