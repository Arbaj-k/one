/* One now uses a consistent light appearance; remove any previously saved dark-mode preference. */
try {
  document.documentElement.removeAttribute('data-kuro');
  localStorage.removeItem('one-kuro-theme');
} catch (_) {}
