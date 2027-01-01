/* Google Analytics is loaded only after explicit optional-analytics consent. */
(function (window, document) {
  'use strict';
  var started = false;
  function consentUpdate(allowed) {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: allowed ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    }
  }
  function startAnalytics() {
    if (!window.OnePrivacy || !window.OnePrivacy.hasAnalytics()) return;
    if (started) { consentUpdate(true); return; }
    started = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', 'G-HELE44ZGB0');
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-HELE44ZGB0';
    (document.head || document.documentElement).appendChild(script);
  }
  function onConsent(event) {
    var allowed = !!event.detail?.analytics;
    if (allowed) startAnalytics();
    else consentUpdate(false);
  }
  window.addEventListener('one:privacy-consent', onConsent);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAnalytics, { once: true });
  else startAnalytics();
})(window, document);
