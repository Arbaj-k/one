(function () {
  "use strict";

  var hostname = window.location.hostname.toLowerCase();
  var pathname = window.location.pathname;

  if (hostname === "arbaj-k.github.io") {
    pathname = pathname.replace(/^\\/one(?:\\/|$)/, "/");
    window.location.replace("https://onebuddy.cv" + pathname + window.location.search + window.location.hash);
    return;
  }

  if (hostname === "one-7na.pages.dev" || hostname === "www.onebuddy.cv") {
    window.location.replace("https://onebuddy.cv" + pathname + window.location.search + window.location.hash);
  }
})();
