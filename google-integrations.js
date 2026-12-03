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
        if (status) status.textContent = connection ? 'Connected · ' + connection.account_email : 'Not connected';
        if (button) {
          button.disabled = false;
          button.textContent = connection ? 'Disconnect' : 'Connect Google';
          button.dataset.googleAction = connection ? 'disconnect' : 'connect';
        }
      }
    } catch (error) {
      // Keep the UI honest: status is unknown when the signed-in status request fails.
      for (const provider of providers) {
        const card = root.querySelector('[data-integration-info="' + provider + '"]')?.closest('.integration-card');
        const status = card?.querySelector('.integration-status');
        if (status) status.textContent = 'Sign in to check status';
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
    if (button.dataset.googleAction === 'disconnect') disconnect(provider);
    else connect(provider);
  }, true);
  document.addEventListener('one:auth-changed', refreshStatus);
  const observer = new MutationObserver(() => {
    patchPage();
    refreshStatus();
  });
  const startObserver = () => {
    const root = document.querySelector('#page-content');
    if (root) observer.observe(root, { childList: true, subtree: true });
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
  window.OneGoogleIntegrations = { refreshStatus };
})();
