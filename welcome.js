/* OneBuddy first-visit welcome screen. Loaded early so the app stays behind the welcome dialog. */
(function () {
  'use strict';
  var KEY = 'onebuddy:welcomed:v1';
  if (location.pathname !== '/' && location.pathname !== '/index.html') return;
  if (location.hash) return;
  var params = new URLSearchParams(location.search);
  var hasAppParam = false;
  params.forEach(function (_, key) {
    if (!/^(utm_|fbclid$|gclid$)/i.test(key)) hasAppParam = true;
  });
  if (hasAppParam) return;
  function wasWelcomed() {
    try { if (localStorage.getItem(KEY) === '1') return true; } catch (e) {}
    try { if (sessionStorage.getItem(KEY) === '1') return true; } catch (e) {}
    return false;
  }
  if (wasWelcomed()) return;

  var host = document.createElement('div');
  host.id = 'onebuddy-welcome';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' +
    ':host{all:initial;position:fixed;inset:0;z-index:2147483647}' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    '.page{min-height:100%;height:100%;overflow:auto;display:flex;padding:32px 20px;background:#f4f4f1;color:#1c1c1a;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    'main{margin:auto;width:100%;max-width:780px;text-align:center}' +
    '.logo{width:76px;height:76px;object-fit:contain}.name{font-size:18px;font-weight:750;margin-top:8px}' +
    '.eyebrow{display:inline-block;margin-top:28px;padding:7px 12px;border:1px solid #deded7;border-radius:999px;color:#55554f;font-size:12px;font-weight:650;letter-spacing:.04em}' +
    'h1{font-size:clamp(34px,6vw,56px);line-height:1.08;letter-spacing:-.045em;margin:18px auto 14px;max-width:700px;text-wrap:balance}' +
    '.intro{font-size:clamp(16px,2.2vw,18px);line-height:1.65;color:#55554f;max-width:570px;margin:0 auto}' +
    '.features{list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:30px 0;text-align:left}' +
    '.features li{background:#fff;border:1px solid #e2e2dc;border-radius:16px;padding:18px;min-height:126px}' +
    '.symbol{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#eeeee8;color:#272722;font-size:18px;margin-bottom:12px}' +
    'strong{display:block;font-size:15px;color:#1c1c1a;margin-bottom:6px}.detail{font-size:13px;line-height:1.5;color:#62625b}' +
    'button{font:inherit;font-size:15px;font-weight:700;line-height:1;background:#1c1c1a;color:#fff;border:0;border-radius:999px;padding:17px 34px;cursor:pointer;min-height:52px}' +
    'button:hover{background:#383834}button:focus-visible{outline:3px solid #77776d;outline-offset:4px}' +
    '.foot{font-size:12px;color:#77776f;margin-top:14px}' +
    '@media(max-width:620px){.page{padding:24px 18px}.features{grid-template-columns:1fr;margin:22px 0}.features li{min-height:0;padding:15px}.symbol{display:none}.eyebrow{margin-top:22px}button{width:100%}}' +
    '@media(prefers-reduced-motion:no-preference){main{animation:arrive .35s ease-out}@keyframes arrive{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}}' +
    '</style>' +
    '<div class="page" role="dialog" aria-modal="true" aria-labelledby="onebuddy-welcome-title">' +
    '<main><img class="logo" src="/icons/student-brain.svg" alt=""><div class="name">OneBuddy</div>' +
    '<div class="eyebrow">WELCOME TO ONEBUDDY</div>' +
    '<h1 id="onebuddy-welcome-title">Good to have you here.</h1>' +
    '<p class="intro">Keep today’s tasks, notes and spending in one place. Start with what you need to get done.</p>' +
    '<ul class="features">' +
    '<li><span class="symbol" aria-hidden="true">✓</span><strong>Your tasks</strong><span class="detail">Add what you need to do and keep the important things in view.</span></li>' +
    '<li><span class="symbol" aria-hidden="true">▤</span><strong>Your notes</strong><span class="detail">Keep useful thoughts, project details and documents close by.</span></li>' +
    '<li><span class="symbol" aria-hidden="true">✦</span><strong>Your money</strong><span class="detail">Record spending and check in with Ask One when you need a hand.</span></li>' +
    '</ul><button type="button">Open my workspace</button><p class="foot">You can change things as you go.</p></main></div>';

  var previousInert = false;
  var previousFocus = document.activeElement;
  function activate() {
    if (!host.isConnected) return;
    if (document.body) {
      previousInert = document.body.inert;
      document.body.inert = true;
    }
    var button = root.querySelector('button');
    if (button) button.focus();
  }
  root.querySelector('button').addEventListener('click', function () {
    try { localStorage.setItem(KEY, '1'); } catch (e) {
      try { sessionStorage.setItem(KEY, '1'); } catch (ignored) {}
    }
    host.remove();
    if (document.body) document.body.inert = previousInert;
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  });
  host.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      root.querySelector('button').click();
    }
    event.stopPropagation();
  });
  document.documentElement.appendChild(host);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activate, { once: true });
  else activate();
})();