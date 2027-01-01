(function () {
  "use strict";

  var hostname = window.location.hostname.toLowerCase();
  var pathname = window.location.pathname;

  if (hostname === "arbaj-k.github.io") {
    // The project Pages host is a legacy duplicate of the custom domain.
    // Add a noindex directive before navigating to the preferred hostname.
    var robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, follow";
    (document.head || document.documentElement).appendChild(robots);

    pathname = pathname.replace(/^\/one(?:\/|$)/, "/");
    window.location.replace("https://onebuddy.cv" + pathname + window.location.search + window.location.hash);
    return;
  }

  if (hostname === "one-7na.pages.dev" || hostname === "www.onebuddy.cv") {
    window.location.replace("https://onebuddy.cv" + pathname + window.location.search + window.location.hash);
  }
})();
