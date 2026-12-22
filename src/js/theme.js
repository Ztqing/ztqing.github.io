/*
 * Three-state theme controller.
 *
 * - Click cycle: system -> light -> dark -> system.
 * - Storage key: localStorage['ztqing.theme'], default 'system'.
 * - Resolves system via matchMedia('(prefers-color-scheme: dark)').
 * - Syncs <html data-theme>, <html data-theme-preference>, style.colorScheme,
 *   <meta name="theme-color">, the single theme-toggle icon, title and aria-label.
 * - Labels come from the button's data-label-system|light|dark attributes, so
 *   every visible string stays in data/site.yml.
 * - Parsing rules mirror the inline theme-boot.js script in <head>.
 * - Every storage access is guarded; failures keep in-session switching alive.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'ztqing.theme';
  var DEFAULT_PREFERENCE = 'system';
  var VALID_PREFERENCES = ['light', 'dark', 'system'];
  var NEXT_PREFERENCE = { system: 'light', light: 'dark', dark: 'system' };
  var THEME_COLORS = { light: '#FFFFFF', dark: '#0B0C0F' };

  var root = document.documentElement;
  var metaThemeColor = document.querySelector('meta[name="theme-color"]');
  var mediaQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  var toggle = document.querySelector('[data-theme-toggle]');
  var icons = toggle
    ? Array.prototype.slice.call(toggle.querySelectorAll('[data-theme-icon]'))
    : [];
  var preference = DEFAULT_PREFERENCE;

  /** Normalise a stored or requested value; anything unknown falls back to system. */
  function normalizePreference(value) {
    return VALID_PREFERENCES.indexOf(value) === -1 ? DEFAULT_PREFERENCE : value;
  }

  /** Read the stored preference; throw-safe (SecurityError etc.) and invalid values fall back. */
  function readStoredPreference() {
    try {
      return normalizePreference(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return DEFAULT_PREFERENCE;
    }
  }

  /** Persist the preference; disabled/quota-full storage must never break the click. */
  function savePreference(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      // Keep the in-memory preference for this page session.
    }
  }

  /** Resolve the preference to the concrete palette currently in effect. */
  function resolveTheme(pref) {
    if (pref !== 'system') return pref;
    return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
  }

  /** Refresh title and aria-label from the data-label-* attributes of the button. */
  function renderLabels(pref) {
    if (!toggle) return;
    var label = toggle.getAttribute('data-label-' + pref);
    if (typeof label !== 'string' || label === '') return;
    toggle.setAttribute('title', label);
    toggle.setAttribute('aria-label', label);
  }

  /** Apply root attributes, browser hints, the toggle icon and label. */
  function renderTheme(pref) {
    var resolved = resolveTheme(pref);
    root.dataset.theme = resolved;
    root.dataset.themePreference = pref;
    root.style.colorScheme = resolved;

    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', THEME_COLORS[resolved]);
    }

    if (toggle) {
      toggle.dataset.themePreference = pref;
      icons.forEach(function (icon) {
        // SVG elements do not reliably reflect the HTMLElement `hidden` IDL
        // property, so toggle the attribute that `[hidden]` in base.css targets.
        if (icon.getAttribute('data-theme-icon') === pref) {
          icon.removeAttribute('hidden');
        } else {
          icon.setAttribute('hidden', '');
        }
      });
    }
    renderLabels(pref);
  }

  /** Change preference (optionally persisting it) and repaint. */
  function applyPreference(value, options) {
    preference = normalizePreference(value);
    if (options && options.persist === true) {
      savePreference(preference);
    }
    renderTheme(preference);
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      applyPreference(NEXT_PREFERENCE[preference], { persist: true });
    });
  }

  // System mode follows OS changes live; explicit light/dark modes ignore them.
  if (mediaQuery) {
    var handleSystemChange = function () {
      if (preference === 'system') {
        renderTheme(preference);
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleSystemChange);
    }
  }

  // Another tab changed, removed or cleared the preference: mirror it without re-saving.
  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    applyPreference(event.key === null ? DEFAULT_PREFERENCE : normalizePreference(event.newValue), {
      persist: false
    });
  });

  // Initial paint: mirror the head boot script and finish the JS-only sync.
  preference = readStoredPreference();
  renderTheme(preference);
})();
