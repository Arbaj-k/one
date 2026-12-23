(() => {
  'use strict';
  const providers = ['calendar', 'gmail', 'drive'];
  const names = { calendar: 'Google Calendar', gmail: 'Gmail', drive: 'Google Drive' };
  let loading = false;
  const client = () => window.getOneSupabaseClient?.();
  async function invoke(name, body) {
    const supabase = client();
    if (!supabase) throw new Error('Supabase client is not ready. Refresh and try again.');
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  }
  function toast(message) {
    if (typeof window.toast === 'function') window.toast(message);
    else console.info(message);
  }
  async function connect(provider) {
    if (loading) return;
    loading = true;
    try {
      const result = await invoke('google-oauth-start', { provider });
      if (!result.authorization_url || !/^https:\/\/accounts\.google\.com\//.test(result.authorization_url)) throw new Error('Google returned an invalid authorization URL.');
      location.assign(result.authorization_url);
    } catch (error) {
      toast(error?.message || 'Could not start Google connection.');
    } finally {
      loading = false;
    }
  }
  async function disconnect(provider) {
    if (!confirm('Disconnect ' + names[provider] + ' from One?')) return;
    try {
      await invoke('google-integrations', { action: 'disconnect', provider });
      toast(names[provider] + ' disconnected.');
      await refreshStatus();
    } catch (error) {
      toast(error?.message || 'Could not disconnect Google.');
    }
  }
  function plusDays(date, amount) {
    const [y,m,d] = date.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + amount)).toISOString().slice(0,10);
  }
  function calendarEvents() {
    const workspaceData = typeof data !== 'undefined' ? data : null;
    if (!workspaceData) throw new Error('One workspace is not ready. Refresh and try again.');
    const events = [];
    const allDay = (sourceId, sourceType, summary, date, description, updatedAt) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return;
      events.push({ sourceId, sourceType, summary, description, start:{date}, end:{date:plusDays(date,1)}, updatedAt:new Date(updatedAt || Date.now()).toISOString() });
    };
    for (const task of workspaceData.tasks || []) {
      if (!task?.id || task.done || task.paused || !task.due) continue;
      const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(task.reminderTime || '') ? task.reminderTime : '09:00';
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      const start = task.due + 'T' + time + ':00';
      const [year,month,day] = task.due.split('-').map(Number);
      const [hour,minute] = time.split(':').map(Number);
      const end = new Date(Date.UTC(year,month-1,day,hour,minute+30)).toISOString().slice(0,19);
      events.push({ sourceId:'task:'+task.id, sourceType:'task', summary:'One · '+String(task.title || 'Task').slice(0,450), description:'Task deadline from One. Priority: '+String(task.priority || 'Normal')+'.', start:{dateTime:start,timeZone:zone}, end:{dateTime:end,timeZone:zone}, updatedAt:new Date(task.updated || task.created || Date.now()).toISOString() });
    }
    for (const project of workspaceData.projects || []) {
      if (!project?.id || String(project.status || '').toLowerCase() === 'completed' || !project.targetDate) continue;
      allDay('project:'+project.id,'project','One · Project deadline: '+String(project.name || 'Project').slice(0,420),project.targetDate,String(project.description || 'Project target date from One.').slice(0,600),project.updated || project.created);
    }
    for (const doc of workspaceData.documents || []) {
      if (!doc?.id || !doc.expiresOn) continue;
      allDay('document:'+doc.id,'document','One · Document expiry: '+String(doc.name || 'Document').slice(0,420),doc.expiresOn,'Document expiry / renewal reminder from One.',doc.updated || doc.created);
    }
    if (events.length > 500) throw new Error('One can sync up to 500 calendar items at a time. Complete or remove older items, then sync again.');
    return events;
  }
  async function syncCalendar() {
    if (loading) return;
    loading = true;
    const root = document.querySelector('#page-content');
    const button = root?.querySelector('[data-integration-info="calendar"]');
    if (button) { button.disabled = true; button.textContent = 'Syncing…'; }
    try {
      const events = calendarEvents();
      let created = 0, updated = 0, synced = 0;
      for (let index = 0; index < events.length; index += 50) {
        const result = await invoke('google-integrations', { action:'calendar-sync', events:events.slice(index,index+50) });
        created += Number(result.created || 0); updated += Number(result.updated || 0); synced += Number(result.synced || 0);
      }
      toast('Google Calendar synced · '+synced+' items · '+created+' created · '+updated+' updated.');
      if (button) button.dataset.lastSynced = new Date().toISOString();
    } catch (error) {
      toast(error?.message || 'Google Calendar sync failed.');
    } finally {
      loading = false;
      await refreshStatus();
    }
  }
  async function refreshStatus() {
    const root = document.querySelector('#page-content');
    if (!root || !root.querySelector('.integrations-page')) return;
    try {
      const result = await invoke('google-integrations', { action: 'status' });
      const map = new Map((result.connections || []).map(item => [item.provider, item]));
      for (const provider of providers) {
        const card = root.querySelector('[data-integration-info="' + provider + '"]')?.closest('.integration-card');
        if (!card) continue;
        const status = card.querySelector('.integration-status');
        const button = card.querySelector('.integration-connect');
        const connection = map.get(provider);
        if (status) { const label = connection ? 'Connected · ' + connection.account_email : 'Not connected'; if (status.textContent !== label) status.textContent = label; }
        if (button) {
          button.disabled = false;
          const label = connection ? (provider === 'calendar' ? 'Sync now' : 'Disconnect') : 'Connect Google';
          if (button.textContent !== label) button.textContent = label;
          button.dataset.googleAction = connection ? (provider === 'calendar' ? 'sync' : 'disconnect') : 'connect';
          button.title = connection && provider === 'calendar' ? 'Sync tasks, project deadlines and document expiry dates to Google Calendar' : '';
        }
      }
    } catch (error) {
      for (const provider of providers) {
        const card = root.querySelector('[data-integration-info="' + provider + '"]')?.closest('.integration-card');
        const status = card?.querySelector('.integration-status');
        if (status && status.textContent !== 'Sign in to check status') status.textContent = 'Sign in to check status';
      }
    }
  }
  function patchPage() {
    if (!window.OneIntegrations?.page || window.OneIntegrations.__googlePatched) return;
    const original = window.OneIntegrations.page;
    window.OneIntegrations.page = function () {
      return original().replace(/data-integration-info="(calendar|gmail|drive)" disabled>Setup required/g, 'data-integration-info="$1">Connect Google');
    };
    window.OneIntegrations.__googlePatched = true;
  }
  patchPage();
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-integration-info="calendar"],[data-integration-info="gmail"],[data-integration-info="drive"]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const provider = button.dataset.integrationInfo;
    const action = button.dataset.googleAction;
    if (action === 'disconnect') disconnect(provider);
    else if (action === 'sync' && provider === 'calendar') syncCalendar();
    else connect(provider);
  }, true);
  document.addEventListener('one:auth-changed', refreshStatus);
  const observer = new MutationObserver(() => { patchPage(); refreshStatus(); });
  const startObserver = () => {
    const root = document.querySelector('#page-content');
    if (root) observer.observe(root, { childList: true });
    const params = new URLSearchParams(location.search);
    if (params.get('integration') === 'google') {
      const nav = document.querySelector('[data-page="integrations"]');
      nav?.click();
      const status = params.get('status');
      if (status === 'connected') toast('Google ' + (params.get('provider') || '') + ' connected successfully.');
      else if (status) toast('Google connection: ' + status.replaceAll('_', ' ') + '.');
      history.replaceState({}, '', location.pathname);
    }
    refreshStatus();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  else startObserver();
  window.OneGoogleIntegrations = { refreshStatus, syncCalendar };
})();
