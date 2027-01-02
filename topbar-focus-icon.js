/* Keep the Focus header control icon-only while preserving its action. */
(function () {
  'use strict';
  function compactFocusControl() {
    document.querySelectorAll('.topbar button, .topbar a, .topbar-right button, .topbar-right a').forEach(function (control) {
      if (control.dataset.oneFocusIconOnly === 'true') return;
      const label = (control.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^(?:⏱\s*)?Focus$/.test(label)) return;
      control.childNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          node.textContent = node.textContent.replace(/\bFocus\b/, '').replace(/\s{2,}/g, ' ');
        }
      });
      control.setAttribute('aria-label', 'Focus timer');
      control.setAttribute('title', 'Focus timer');
      control.dataset.oneFocusIconOnly = 'true';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', compactFocusControl, { once: true });
  else compactFocusControl();
  new MutationObserver(compactFocusControl).observe(document.documentElement, { childList: true, subtree: true });
})();