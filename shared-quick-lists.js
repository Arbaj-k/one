(() => {
  'use strict';
  function mount() {
  const root = document.getElementById('one-quick-lists');
  if (!root || root.dataset.ready === '1') return;
  const client = window.getOneSupabaseClient?.();
  const cards = root.querySelector('#one-quick-list-cards');
  const feedback = root.querySelector('#one-quick-list-feedback');
  const createForm = root.querySelector('#one-quick-list-create');
  // The route can render before the shared Supabase client has finished booting.
  // Do not mark the module mounted until a usable client exists; a later render
  // or explicit retry must be able to initialise it.
  if (!client || !cards || !createForm) {
    if (cards) cards.innerHTML = '<div class="quick-list-empty"><p>Connecting to your One account…</p><button type="button" class="btn small" data-quick-init-retry>Try again</button></div>';
    if (root && root.dataset.initRetryBound !== '1') {
      root.dataset.initRetryBound = '1';
      root.addEventListener('click', event => {
        if (!event.target.closest('[data-quick-init-retry]')) return;
        event.target.closest('[data-quick-init-retry]').disabled = true;
        mount();
      });
    }
    return;
  }
  root.dataset.ready = '1';
  let user = null, channels = [], timer = null, loading = false, rerun = false, channelSequence = 0;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const say = (message, error = false) => { feedback.textContent = message; feedback.classList.toggle('is-error', error); };
  const requireUser = () => { if (user) return true; say('Sign in with your One account to create or edit Quick Lists.', true); document.querySelector('#one-signin')?.click(); return false; };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(() => load(), 220); };
  async function resetChannels() {
    const old = channels; channels = [];
    await Promise.all(old.map(channel => client.removeChannel(channel).catch(() => {})));
  }
  async function load() {
    if (loading) { rerun = true; return; }
    loading = true;
    cards.setAttribute('aria-busy', 'true');
    if (!cards.querySelector('.quick-list-card')) {
      cards.innerHTML = '<div class="quick-list-loading" role="status" aria-live="polite"><span class="quick-list-spinner" aria-hidden="true"></span><div><b>Getting your lists ready</b><p>Checking your account and shared items…</p></div><div class="quick-list-skeleton"><i></i><i></i><i></i></div></div>';
    }
    try {
      const auth = await client.auth.getSession();
      if (auth.error) throw auth.error;
      user = auth.data?.session?.user || null;
      await resetChannels();
      if (!user) {
        cards.removeAttribute('aria-busy');
        cards.innerHTML = '<div class="quick-list-empty"><h3>Your shared lists live here</h3><p>Sign in to create a list or join one from a shared link.</p><button class="btn primary" type="button" data-quick-signin>Sign in</button></div>';
        return;
      }
      const result = await client.from('one_shared_quick_lists').select('id,title,created_by,updated_at,reset_frequency,reset_next_at').order('updated_at', { ascending: false });
      if (result.error) throw result.error;
      const lists = result.data || [];
      if (!lists.length) {
        cards.removeAttribute('aria-busy');
        cards.innerHTML = '<div class="quick-list-empty"><h3>Start with one simple list</h3><p>Create a grocery, home or trip list, then share its link with your people.</p></div>';
        return;
      }
      const rendered = await Promise.all(lists.map(async list => {
        const isOwner = list.created_by === user.id;
        if (isOwner && list.reset_frequency && list.reset_frequency !== 'never' && list.reset_next_at && new Date(list.reset_next_at).getTime() <= Date.now()) {
          const now = new Date();
          const next = new Date(now);
          if (list.reset_frequency === 'daily') next.setUTCDate(next.getUTCDate() + 1);
          else if (list.reset_frequency === 'weekly') next.setUTCDate(next.getUTCDate() + 7);
          else if (list.reset_frequency === 'monthly') {
            const day = next.getUTCDate();
            next.setUTCDate(1); next.setUTCMonth(next.getUTCMonth() + 1);
            const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
            next.setUTCDate(Math.min(day, lastDay));
          }
          const claimed = await client.from('one_shared_quick_lists').update({ reset_next_at: next.toISOString() }).eq('id', list.id).eq('reset_next_at', list.reset_next_at).select('id').maybeSingle();
          if (claimed.error) throw claimed.error;
          if (claimed.data) {
            const reset = await client.from('one_shared_quick_list_items').update({ is_done: false, updated_by: user.id, updated_at: now.toISOString() }).eq('list_id', list.id).eq('is_done', true);
            if (reset.error) {
              await client.from('one_shared_quick_lists').update({ reset_next_at: list.reset_next_at }).eq('id', list.id).eq('reset_next_at', next.toISOString());
              throw reset.error;
            }
            say('Your ' + list.reset_frequency + ' list has been reset.');
            list.reset_next_at = next.toISOString();
          }
        }
        const itemsResult = await client.from('one_shared_quick_list_items').select('id,title,category,is_done,sort_order,created_at,remind_at,remind_repeat').eq('list_id', list.id).order('sort_order').order('created_at');
        if (itemsResult.error) throw itemsResult.error;
        const items = itemsResult.data || [];
        // Activity history is secondary: a history-policy/table issue must not
        // hide otherwise readable lists and items after refresh.
        const activityResult = await client.from('one_shared_quick_list_activity').select('id,actor_id,action,item_title,created_at').eq('list_id', list.id).order('created_at', { ascending: false }).limit(12);
        const activity = activityResult.error ? [] : (activityResult.data || []);
        const activityLabel = entry => ({ item_added: 'added', item_checked: 'ticked', item_unchecked: 'unticked', item_removed: 'removed', item_edited: 'edited' }[entry.action] || 'updated');
        const activityHtml = activity.length ? activity.map(entry => '<li><span><b>' + (entry.actor_id === user.id ? 'You' : 'A member') + '</b> ' + activityLabel(entry) + ' “' + esc(entry.item_title) + '”</span><time datetime="' + esc(entry.created_at) + '">' + esc(new Date(entry.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })) + '</time></li>').join('') : '<li class="quick-list-history-empty">No activity yet.</li>';
        const groups = items.length ? '<ul class="quick-list-flat-items">' + items.map(item => '<li class="' + (item.is_done ? 'is-done' : '') + '"><label><input type="checkbox" data-quick-toggle="' + item.id + '" data-list="' + list.id + '" ' + (item.is_done ? 'checked' : '') + '><span>' + esc(item.title) + '</span></label><span class="quick-list-category-tag">' + esc(item.category || 'General') + '</span>' + (item.remind_at && !item.is_done ? '<span class="quick-list-reminder-tag" title="Reminder">🔔 ' + esc(new Date(item.remind_at).toLocaleString([], {dateStyle:"medium",timeStyle:"short"})) + (item.remind_repeat && item.remind_repeat !== 'never' ? ' · ' + esc(item.remind_repeat) : '') + '</span>' : '') + (item.is_done ? '<button type="button" class="quick-list-expense" data-quick-expense="' + item.id + '" data-quick-expense-title="' + esc(item.title) + '">Add to Money</button>' : '') + '<button type="button" class="quick-list-remove" data-quick-delete="' + item.id + '" aria-label="Delete ' + esc(item.title) + '">×</button></li>').join('') + '</ul>' : '';
        // Supabase reuses channels by topic. A reload can race channel removal and
        // return an already-subscribed channel; adding postgres_changes handlers
        // to that channel throws. Give each subscription a fresh topic instead.
        try {
          const channel = client.channel('one-quick-list-' + list.id + '-' + user.id + '-' + (++channelSequence))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'one_shared_quick_list_items', filter: 'list_id=eq.' + list.id }, schedule)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'one_shared_quick_lists', filter: 'id=eq.' + list.id }, schedule);
          channel.subscribe(status => { if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') say('Live sync is reconnecting. Your changes are still saved.', true); });
          channels.push(channel);
        } catch (subscriptionError) {
          console.warn('Quick Lists live sync unavailable; manual refresh remains available.', subscriptionError?.message);
        }
        return '<article class="quick-list-card" data-quick-card="' + list.id + '"><header><div><span class="eyebrow">QUICK LIST</span><h3>' + esc(list.title) + '</h3><small>' + items.filter(x => x.is_done).length + ' of ' + items.length + ' done</small></div>' + (isOwner ? '<div class="quick-list-owner-actions"><button type="button" class="btn small" data-quick-share="' + list.id + '">Share link</button><button type="button" class="btn small" data-quick-revoke="' + list.id + '">Revoke link</button><button type="button" class="btn small quick-list-delete-list" data-quick-delete-list="' + list.id + '">Delete list</button></div>' : '<span class="quick-list-member-label">Shared with you</span>') + '</header>' + (isOwner ? '<label class="quick-list-reset">Auto-reset <select data-quick-reset="' + list.id + '" aria-label="Automatic reset schedule"><option value="never"' + ((list.reset_frequency || 'never') === 'never' ? ' selected' : '') + '>Off</option><option value="daily"' + (list.reset_frequency === 'daily' ? ' selected' : '') + '>Daily</option><option value="weekly"' + (list.reset_frequency === 'weekly' ? ' selected' : '') + '>Weekly</option><option value="monthly"' + (list.reset_frequency === 'monthly' ? ' selected' : '') + '>Monthly</option></select></label>' : '') + '<form class="quick-list-add" data-quick-add="' + list.id + '"><input name="title" maxlength="180" placeholder="Add an item…" aria-label="Add item to ' + esc(list.title) + '" required><input name="category" maxlength="40" placeholder="Group (optional)" aria-label="Item group"><input name="remind_at" type="datetime-local" aria-label="Reminder date and time" title="Optional reminder"><select name="remind_repeat" aria-label="Repeat reminder"><option value="never">No repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><button type="submit" aria-label="Add item">＋</button></form><div class="quick-list-items">' + (groups || '<p class="quick-list-empty-line">Your list is empty. Add the first item above.</p>') + '</div><details class="quick-list-history"><summary>Activity history</summary><ul>' + activityHtml + '</ul></details><div class="quick-list-share-result" data-quick-share-result="' + list.id + '" hidden></div></article>';
      }));
      cards.innerHTML = rendered.join('');
      cards.removeAttribute('aria-busy');
    } catch (error) {
      // Keep the last successful list visible during transient refresh failures.
      cards.removeAttribute('aria-busy');
      const message = error?.message || 'Please try again.';
      if (!cards.querySelector('.quick-list-card')) {
        cards.innerHTML = '<div class="collab-error"><b>Quick Lists could not load.</b><p>' + esc(message) + '</p><button type="button" class="btn small" data-quick-retry>Try again</button></div>';
      }
      say('Could not refresh Quick Lists: ' + message, true);
    } finally {
      loading = false;
      if (rerun) { rerun = false; schedule(); }
    }
  }
  createForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const input = createForm.querySelector('input[name="title"]');
    const button = createForm.querySelector('button[type="submit"]');
    const title = String(input?.value || '').trim();
    if (!title) { input?.focus(); return; }
    if (title.length > 100) { say('List name must be 100 characters or fewer.', true); return; }
    button.disabled = true;
    const originalLabel = button.textContent;
    button.textContent = 'Creating…';
    try {
      // Re-read the session at submit time. The initial page load can still be
      // resolving auth when a user submits the form.
      const auth = await client.auth.getSession();
      if (auth.error) throw auth.error;
      user = auth.data?.session?.user || null;
      if (!user) {
        say('Sign in with your One account to create a Quick List.', true);
        document.querySelector('#one-signin')?.click();
        return;
      }
      const created = await client.from('one_shared_quick_lists')
        .insert({ title, created_by: user.id }).select('id').single();
      if (created.error) throw created.error;
      const membership = await client.from('one_shared_quick_list_members')
        .insert({ list_id: created.data.id, user_id: user.id, role: 'owner' });
      if (membership.error) {
        const cleanup = await client.from('one_shared_quick_lists').delete().eq('id', created.data.id);
        if (cleanup.error) console.warn('Quick List bootstrap cleanup failed:', cleanup.error.message);
        throw membership.error;
      }
      createForm.reset();
      say('Quick List created. Add items and share its link.');
      await load();
    } catch (error) {
      const message = error?.message || error?.details || 'Could not create this list. Please try again.';
      say(message, true);
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  });
  root.addEventListener('click', async event => {
    if (event.target.closest('[data-quick-signin]')) { document.querySelector('#one-signin')?.click(); return; }
    if (event.target.closest('[data-quick-retry]')) { await load(); return; }
    const expenseButton = event.target.closest('[data-quick-expense]');
    if (expenseButton) {
      if (!requireUser()) return;
      if (typeof window.OneAddExpenseFromSharedList !== 'function') { say('Money integration is not ready. Refresh One and try again.', true); return; }
      const amountText = prompt('How much did you spend on "' + expenseButton.dataset.quickExpenseTitle + '"?');
      if (amountText === null) return;
      const amount = Number(String(amountText).replace(/[,₹\\s]/g, ''));
      if (!Number.isFinite(amount) || amount <= 0) { say('Enter a valid amount greater than zero.', true); return; }
      expenseButton.disabled = true;
      try { await window.OneAddExpenseFromSharedList({ itemId: expenseButton.dataset.quickExpense, title: expenseButton.dataset.quickExpenseTitle, amount, category: 'Groceries' }); expenseButton.textContent = 'Added to Money'; expenseButton.disabled = true; }
      catch (error) { say(error?.message || 'Could not add this expense.', true); expenseButton.disabled = false; }
      return;
    }
    const remove = event.target.closest('[data-quick-delete]');
    if (remove) {
      if (!requireUser() || !confirm('Remove this item from the shared list?')) return;
      remove.disabled = true;
      try { const result = await client.from('one_shared_quick_list_items').delete().eq('id', remove.dataset.quickDelete); if (result.error) throw result.error; say('Item removed.'); await load(); }
      catch (error) { say(error?.message || 'Could not remove this item.', true); }
      finally { remove.disabled = false; }
      return;
    }
    const deleteList = event.target.closest('[data-quick-delete-list]');
    if (deleteList) {
      if (!requireUser()) return;
      if (!confirm('Permanently delete this Quick List? All items, activity history, members and share links will also be deleted. This cannot be undone.')) return;
      deleteList.disabled = true;
      const originalText = deleteList.textContent;
      deleteList.textContent = 'Deleting…';
      try {
        const deleted = await client.from('one_shared_quick_lists')
          .delete()
          .eq('id', deleteList.dataset.quickDeleteList)
          .eq('created_by', user.id)
          .select('id')
          .maybeSingle();
        if (deleted.error) throw deleted.error;
        if (!deleted.data) throw new Error('Only the list owner can delete this list, or it may already be deleted.');
        say('Quick List deleted.');
        await load();
      } catch (error) {
        say(error?.message || 'Could not delete this Quick List.', true);
        deleteList.disabled = false;
        deleteList.textContent = originalText;
      }
      return;
    }
    const share = event.target.closest('[data-quick-share]');
    if (share) {
      if (!requireUser()) return;
      share.disabled = true;
      try {
        const links = window.OneShareLinks;
        if (!links) throw new Error('Secure share links are not ready. Refresh and try again.');
        const token = links.randomHex(48);
        const tokenHash = await links.sha256Hex(token);
        const saved = await client.from('one_shared_quick_list_links').insert({ list_id: share.dataset.quickShare, token_hash: tokenHash, created_by: user.id });
        if (saved.error) throw saved.error;
        const url = links.buildUrl('/shared-list/', 'token', token);
        const target = root.querySelector('[data-quick-share-result="' + CSS.escape(share.dataset.quickShare) + '"]');
        target.innerHTML = '<p>Anyone with this link can view. Sign-in is required to edit.</p><div><input readonly value="' + esc(url) + '" aria-label="Quick List share link"><button type="button" class="btn small" data-quick-copy>Copy</button><button type="button" class="btn small" data-quick-native-share>Share</button></div>';
        target.dataset.url = url; target.hidden = false;
        try { await navigator.clipboard.writeText(url); say('Secure share link copied.'); } catch { say('Share link created. Copy it from the box below.'); }
      } catch (error) { say(error?.message || 'Could not create a share link.', true); }
      finally { share.disabled = false; }
      return;
    }
    const revoke = event.target.closest('[data-quick-revoke]');
    if (revoke) {
      if (!requireUser() || !confirm('Revoke every active share link for this list? Existing links will stop opening.')) return;
      revoke.disabled = true;
      try { const result = await client.from('one_shared_quick_list_links').update({ revoked_at: new Date().toISOString() }).eq('list_id', revoke.dataset.quickRevoke).is('revoked_at', null); if (result.error) throw result.error; const target = root.querySelector('[data-quick-share-result="' + CSS.escape(revoke.dataset.quickRevoke) + '"]'); if (target) { target.hidden = true; target.textContent = ''; } say('All share links for this list have been revoked.'); }
      catch (error) { say(error?.message || 'Could not revoke the share link.', true); }
      finally { revoke.disabled = false; }
      return;
    }
    if (event.target.closest('[data-quick-copy]')) {
      const target = event.target.closest('.quick-list-share-result');
      try { await navigator.clipboard.writeText(target.dataset.url); say('Link copied.'); } catch { say('Select the link and copy it.'); }
      return;
    }
    if (event.target.closest('[data-quick-native-share]')) {
      const target = event.target.closest('.quick-list-share-result');
      try { if (navigator.share) await navigator.share({ title: 'One Quick List', text: 'Open our shared list. Sign in to edit.', url: target.dataset.url }); else { await navigator.clipboard.writeText(target.dataset.url); say('Link copied. Paste it into WhatsApp or another chat.'); } } catch (error) { if (error?.name !== 'AbortError') say('Could not open the share sheet.', true); }
    }
  });
  root.addEventListener('change', async event => {
    const resetSelect = event.target.closest('[data-quick-reset]');
    if (resetSelect) {
      if (!requireUser()) { resetSelect.value = 'never'; return; }
      const frequency = resetSelect.value;
      let nextAt = null;
      if (frequency !== 'never') {
        const next = new Date();
        if (frequency === 'daily') next.setUTCDate(next.getUTCDate() + 1);
        else if (frequency === 'weekly') next.setUTCDate(next.getUTCDate() + 7);
        else if (frequency === 'monthly') {
          const day = next.getUTCDate(); next.setUTCDate(1); next.setUTCMonth(next.getUTCMonth() + 1);
          next.setUTCDate(Math.min(day, new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()));
        }
        nextAt = next.toISOString();
      }
      resetSelect.disabled = true;
      try {
        const saved = await client.from('one_shared_quick_lists').update({ reset_frequency: frequency, reset_next_at: nextAt }).eq('id', resetSelect.dataset.quickReset).eq('created_by', user.id);
        if (saved.error) throw saved.error;
        say(frequency === 'never' ? 'Automatic reset turned off.' : 'List will reset ' + frequency + '.');
      } catch (error) { say(error?.message || 'Could not update reset schedule.', true); await load(); }
      finally { resetSelect.disabled = false; }
      return;
    }
    const toggle = event.target.closest('[data-quick-toggle]');
    if (!toggle) return;
    if (!requireUser()) { toggle.checked = !toggle.checked; return; }
    toggle.disabled = true;
    try {
      const result = await client.from('one_shared_quick_list_items').update({ is_done: toggle.checked, updated_by: user.id, updated_at: new Date().toISOString() }).eq('id', toggle.dataset.quickToggle);
      if (result.error) throw result.error;
      say('List updated. Everyone will see the change.');
    } catch (error) { toggle.checked = !toggle.checked; say(error?.message || 'Could not update this item.', true); }
    finally { toggle.disabled = false; }
  });
  root.addEventListener('submit', async event => {
    const form = event.target.closest('[data-quick-add]');
    if (!form) return;
    event.preventDefault();
    if (!requireUser()) return;
    const data = new FormData(form), title = String(data.get('title') || '').trim(), category = String(data.get('category') || '').trim(), remindRaw = String(data.get('remind_at') || '').trim(), remindRepeat = String(data.get('remind_repeat') || 'never');
    if (!title) return;
    const button = form.querySelector('button[type="submit"]'); if (button) button.disabled = true;
    try {
      const remindAt = remindRaw ? new Date(remindRaw).toISOString() : null;
      if (remindAt && new Date(remindAt).getTime() <= Date.now()) throw new Error('Choose a future reminder time.');
      const result = await client.from('one_shared_quick_list_items').insert({ list_id: form.dataset.quickAdd, title, category, remind_at: remindAt, remind_repeat: remindAt ? remindRepeat : 'never', created_by: user.id, updated_by: user.id });
      if (result.error) throw result.error;
      form.reset(); say(remindAt ? 'Item added with a reminder. Keep One open and allow notifications for an alert.' : 'Added to the shared list.');
      await load();
    } catch (error) { say(error?.message || 'Could not add this item.', true); }
    finally { if (button) button.disabled = false; }
  });
  // Browser reminders are delivered while One is open; background delivery needs push setup.
  const notifiedReminders = new Set();
  async function checkQuickReminders(){
    if (!user || !('Notification' in window) || Notification.permission !== 'granted') return;
    const now = Date.now();
    const due = await client.from('one_shared_quick_list_items').select('id,title,remind_at,remind_repeat,is_done').not('remind_at','is',null).eq('is_done',false).lte('remind_at',new Date(now).toISOString()).limit(30);
    if (due.error) return;
    for (const item of due.data || []) {
      if (notifiedReminders.has(item.id)) continue;
      notifiedReminders.add(item.id);
      try { new Notification('One · Quick List reminder', { body: item.title, tag: 'one-quick-list-' + item.id }); } catch {}
      if (item.remind_repeat && item.remind_repeat !== 'never') {
        const next = new Date(item.remind_at);
        if (item.remind_repeat === 'daily') next.setDate(next.getDate()+1);
        if (item.remind_repeat === 'weekly') next.setDate(next.getDate()+7);
        if (item.remind_repeat === 'monthly') next.setMonth(next.getMonth()+1);
        await client.from('one_shared_quick_list_items').update({remind_at:next.toISOString(),updated_by:user.id}).eq('id',item.id);
      } else {
        await client.from('one_shared_quick_list_items').update({remind_at:null,updated_by:user.id}).eq('id',item.id);
      }
    }
    if ((due.data || []).length) await load();
  }
  root.addEventListener('click', async event => {
    if (!event.target.closest('[data-quick-enable-notifications]')) return;
    if (!('Notification' in window)) { say('This browser does not support notifications.', true); return; }
    const permission = await Notification.requestPermission();
    say(permission === 'granted' ? 'Notifications enabled on this device.' : 'Notification permission was not granted.', permission !== 'granted');
    if (permission === 'granted') checkQuickReminders();
  });
  const notificationButton = document.createElement('button');
  notificationButton.type='button'; notificationButton.className='btn small'; notificationButton.dataset.quickEnableNotifications='1'; notificationButton.textContent='Enable reminders';
  createForm?.insertAdjacentElement('afterend', notificationButton);
  setInterval(checkQuickReminders, 60000);
  load();
  client.auth.onAuthStateChange((event, session) => { if (['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)) queueMicrotask(() => { user = session?.user || null; load(); }); });
  }
  // The route module is loaded before the collaboration page HTML exists.
  // Expose an explicit mount hook so app.js can initialise it after rendering.
  window.OneQuickListsMount = mount;
  window.addEventListener('one:page-rendered', mount);
  if (document.readyState !== 'loading') mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();