(function () {
  var preference = 'system';
  try {
    var stored = window.localStorage.getItem('ztqing.theme');
    if (stored === 'light' || stored === 'dark' || stored === 'system') preference = stored;
  } catch (error) {
    /* Storage unavailable: stay with system. */
  }
  var resolved = preference;
  try {
    if (preference === 'system') {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    var root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-preference', preference);
    root.style.colorScheme = resolved;
    var themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolved === 'dark' ? '#0B0C0F' : '#FFFFFF');
    }
  } catch (error) {
    /* Keep the light defaults if the environment rejects DOM access. */
  }
})();
