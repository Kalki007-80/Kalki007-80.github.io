// Shows /nova instead of /nova.html in the address bar. Tidier, but not a lock: every file on a public website can still be opened.
(function () {
  var path = location.pathname, tidy = path.replace(/index\.html$/, "").replace(/\.html$/, "");
  if (tidy !== path && location.protocol.indexOf("http") === 0) try { history.replaceState(history.state, "", tidy + location.search + location.hash); } catch (e) { /* the address stays as it is */ }
})();
