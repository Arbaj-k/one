/* One privacy choices: optional analytics is off until a visitor explicitly enables it. */
(() => {
  'use strict';
  const KEY = 'one:privacy-consent:v1';
  const VERSION = 1;
  const regions = [
    ['EEA','European Union / EEA'],['UK','United Kingdom'],['US','United States'],
    ['CA','Canada'],['BR','Brazil'],['IN','India'],['JP','Japan'],
    ['AU','Australia'],['OTHER','Other / not listed']
  ];
  const localeRegion = (() => {
    try { return new Intl.Locale(navigator.languages?.[0] || navigator.language || 'en').maximize().region || ''; }
    catch (_) { return ''; }
  })();
  const regionMap = {
    AT:'EEA',BE:'EEA',BG:'EEA',HR:'EEA',CY:'EEA',CZ:'EEA',DK:'EEA',EE:'EEA',FI:'EEA',FR:'EEA',
    DE:'EEA',GR:'EEA',HU:'EEA',IS:'EEA',IE:'EEA',IT:'EEA',LV:'EEA',LI:'EEA',LT:'EEA',LU:'EEA',
    MT:'EEA',NL:'EEA',NO:'EEA',PL:'EEA',PT:'EEA',RO:'EEA',SK:'EEA',SI:'EEA',ES:'EEA',SE:'EEA',
    GB:'UK',UK:'UK',US:'US',CA:'CA',BR:'BR',IN:'IN',JP:'JP',AU:'AU'
  };
  const inferredRegion = regionMap[localeRegion] || 'OTHER';
  const read = () => {
    try { const value = JSON.parse(localStorage.getItem(KEY) || 'null'); return value?.version === VERSION ? value : null; }
    catch (_) { return null; }
  };
  let current = read();
  const regionalNotes = {
    EEA: 'EU/EEA information: optional analytics stays disabled unless you actively opt in. EU guidance distinguishes strictly necessary storage from analytics and other non-essential tracking. See the EU online privacy guidance.',
    UK: 'UK information: optional analytics stays disabled unless you actively opt in. The ICO explains that non-essential storage technologies generally need prior consent, subject to exceptions. See the ICO guidance.',
    US: 'United States information: privacy requirements can vary by state. You can keep optional analytics disabled here; this region selector does not determine your legal rights or replace a state-specific notice.',
    CA: 'Canada information: privacy requirements can depend on the province and activity. Optional analytics is disabled unless you actively opt in. This selector is not a legal assessment.',
    BR: 'Brazil information: One applies a privacy-first default and leaves optional analytics off until you opt in. Review the Privacy Policy for processing details and contact information.',
    IN: 'India information: One applies a privacy-first default and leaves optional analytics off until you opt in. Review the Privacy Policy for processing details and contact information.',
    JP: 'Japan information: One applies a privacy-first default and leaves optional analytics off until you opt in. Review the Privacy Policy for processing details and contact information.',
    AU: 'Australia information: One applies a privacy-first default and leaves optional analytics off until you opt in. Review the Privacy Policy for processing details and contact information.',
    OTHER: 'General information: privacy requirements vary by location. One keeps optional analytics off unless you actively enable it. Review the Privacy Policy for processing details.'
  };
  function hasAnalytics() { return !!current?.analytics; }
  function emit() { window.dispatchEvent(new CustomEvent('one:privacy-consent', { detail: { ...current } })); }
  function save(region, analytics) {
    current = { version: VERSION, region, essential: true, analytics: !!analytics, updatedAt: new Date().toISOString(), source: 'visitor-choice' };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (_) { current.analytics = false; }
    emit(); render();
  }
  const host = document.createElement('div');
  host.id = 'one-privacy-choices';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host{all:initial;position:fixed;z-index:2147483647;inset:auto 16px 16px auto;color:#20221f;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
      *{box-sizing:border-box}
      .panel{width:min(440px,calc(100vw - 32px));background:#fff;border:1px solid #d9ddd8;border-radius:18px;box-shadow:0 14px 48px #0002;padding:20px}
      h2{font-size:18px;line-height:1.25;margin:0 0 8px;color:#171916}
      p{font-size:13px;line-height:1.55;color:#555b55;margin:0 0 13px}
      a{color:#2859a8;text-decoration:underline;text-underline-offset:2px}
      label{display:block;font-size:12px;font-weight:650;color:#343a34;margin:10px 0 5px}
      select{width:100%;min-height:40px;border:1px solid #cbd1cb;border-radius:9px;padding:7px 10px;background:#fff;color:#20221f;font:inherit}
      .choice{display:flex;gap:9px;align-items:flex-start;margin:12px 0;padding:10px;border:1px solid #e0e4df;border-radius:10px}
      .choice input{margin:3px 0 0;accent-color:#243f72}
      .choice strong{display:block;font-size:13px}.choice small{display:block;font-size:11px;line-height:1.45;color:#61675f;margin-top:3px}
      .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
      button{font:inherit;font-size:12px;font-weight:650;border-radius:999px;border:1px solid #cbd1cb;padding:10px 13px;background:#fff;color:#242923;cursor:pointer;min-height:38px}
      button.primary{background:#202d43;color:#fff;border-color:#202d43}
      button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #7198d3;outline-offset:2px}
      .manage{position:fixed;right:16px;bottom:16px;border:1px solid #cbd1cb;background:#fff;color:#20221f;border-radius:999px;padding:9px 13px;box-shadow:0 4px 18px #0002}
      .panel[hidden],.manage[hidden]{display:none}
      @media(max-width:520px){:host{inset:auto 8px 8px}.panel{width:calc(100vw - 16px);padding:16px}.actions button{flex:1}}
    </style>
    <section class="panel" role="dialog" aria-modal="false" aria-labelledby="privacy-title" hidden>
      <h2 id="privacy-title">Your privacy choices</h2>
      <p>One uses browser storage for core workspace features and to remember your privacy choice. Google Analytics and its optional analytics cookies are not loaded unless you actively enable them. Your choice is stored on this device.</p>
      <label for="privacy-region">Your region</label>
      <select id="privacy-region">${regions.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')}</select>
      <p id="privacy-region-note" aria-live="polite"></p><div class="choice"><input id="privacy-essential" type="checkbox" checked disabled><div><strong>Essential storage</strong><small>Stores workspace data and settings needed for core app features and remembers this privacy choice. It cannot be switched off here.</small></div></div>
      <div class="choice"><input id="privacy-analytics" type="checkbox"><div><strong>Optional analytics</strong><small>Allows Google Analytics to measure public website visits and may use cookies or similar identifiers. It is not required to use One.</small></div></div>
      <p>Read the <a href="/privacy.html">Privacy Policy</a> and <a href="/terms.html">Terms</a>. You can reopen these choices at any time.</p>
      <div class="actions"><button type="button" data-choice="essential">Essential only</button><button type="button" data-choice="save">Save choices</button><button type="button" class="primary" data-choice="all">Accept optional</button></div>
    </section>
    <button type="button" class="manage" hidden>Privacy choices</button>`;
  function render(open) {
    if (!host.isConnected) document.documentElement.appendChild(host);
    const panel = shadow.querySelector('.panel'), manage = shadow.querySelector('.manage');
    const select = shadow.querySelector('#privacy-region'), analytics = shadow.querySelector('#privacy-analytics');
    if (select && !select.dataset.ready) { select.value = current?.region || inferredRegion; select.dataset.ready = '1'; }
    if (analytics) analytics.checked = !!current?.analytics;
    const note = shadow.querySelector('#privacy-region-note');
    if (note) note.textContent = regionalNotes[select?.value || inferredRegion] || regionalNotes.OTHER;
    const show = open === true || (!current && open !== false);
    panel.hidden = !show; manage.hidden = show;
  }
  shadow.querySelector('#privacy-region').addEventListener('change', event => {
    const note = shadow.querySelector('#privacy-region-note');
    if (note) note.textContent = regionalNotes[event.target.value] || regionalNotes.OTHER;
  });
  shadow.addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      const region = shadow.querySelector('#privacy-region').value || inferredRegion;
      const analytics = choice.dataset.choice === 'all' ? true : choice.dataset.choice === 'save' ? shadow.querySelector('#privacy-analytics').checked : false;
      save(region, analytics);
      return;
    }
    if (event.target.closest('.manage')) render(true);
  });
  window.OnePrivacy = { hasAnalytics, getConsent: () => current ? { ...current } : null, open: () => render(true), save };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => render(), { once: true });
  else render();
})();