/* Managed by folio-design (folio-design/v1.2.10). Do not edit directly. */
/*
 * Folio Design mobile navigation menu.
 *
 * Enhances every `[data-nav-toggle]` button: the button's own `aria-controls`
 * names the panel it opens (the `.mobile-nav` element). Each paired button is
 * initialised closed — panel `hidden`, `aria-expanded="false"`, the
 * `[data-nav-icon="open"]` icon shown and `[data-nav-icon="close"]` hidden —
 * and toggles that state on click. Title / aria-label are read from the
 * button's own `data-label-open` / `data-label-close` attributes, so no site
 * name or visible string is hard-coded here (missing or empty labels keep the
 * markup's existing values).
 *
 * Closing paths: activating any link inside the panel, clicking outside the
 * button and its panel, pressing Escape while open (focus returns to the
 * button), and the viewport widening past 760px
 * (`matchMedia('(min-width: 761px)')`). Buttons without a resolvable panel
 * are skipped; pages without any toggle return silently. A button is never
 * bound twice, and link navigation is never intercepted.
 */
(function () {
  'use strict';

  var DESKTOP_QUERY = '(min-width: 761px)';
  var BOUND_ATTR = 'data-nav-bound';

  /** Show or hide every matching icon through the `hidden` attribute (SVG-safe). */
  function setIconsHidden(button, name, hidden) {
    var icons = button.querySelectorAll('[data-nav-icon="' + name + '"]');
    Array.prototype.forEach.call(icons, function (icon) {
      if (hidden) {
        icon.setAttribute('hidden', '');
      } else {
        icon.removeAttribute('hidden');
      }
    });
  }

  /** Refresh title and aria-label from the button's own data-label-open|close. */
  function renderLabel(button, state) {
    var label = button.getAttribute('data-label-' + state);
    if (typeof label !== 'string' || label === '') return;
    button.setAttribute('title', label);
    button.setAttribute('aria-label', label);
  }

  var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-nav-toggle]'));
  if (!toggles.length) return;

  // Pair each button with the panel named by its own aria-controls. A missing
  // or dangling reference is skipped safely; already-bound buttons are left
  // untouched so a repeated script include cannot double-toggle.
  var entries = [];
  toggles.forEach(function (button) {
    if (button.getAttribute(BOUND_ATTR) === 'true') return;
    var id = button.getAttribute('aria-controls');
    if (!id) return;
    var panel = document.getElementById(id);
    if (!panel) return;
    button.setAttribute(BOUND_ATTR, 'true');
    entries.push({ button: button, panel: panel, open: false });
  });
  if (!entries.length) return;

  // At most one menu is open at a time; openEntry points at it.
  var openEntry = null;

  /** Paint one button + panel for its current open state. */
  function render(entry) {
    var button = entry.button;
    var open = entry.open;
    if (open) {
      entry.panel.removeAttribute('hidden');
    } else {
      entry.panel.setAttribute('hidden', '');
    }
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    // Closed: show the open (☰) icon and open label. Open: show the close icon and close label.
    setIconsHidden(button, 'open', open);
    setIconsHidden(button, 'close', !open);
    renderLabel(button, open ? 'close' : 'open');
  }

  /** Open or close one entry, closing any other open menu first. */
  function setOpen(entry, open) {
    if (open) {
      if (openEntry && openEntry !== entry) {
        setOpen(openEntry, false);
      }
      openEntry = entry;
    } else if (openEntry === entry) {
      openEntry = null;
    }
    entry.open = open;
    render(entry);
  }

  entries.forEach(function (entry) {
    var button = entry.button;
    var panel = entry.panel;

    render(entry);

    button.addEventListener('click', function () {
      setOpen(entry, !entry.open);
    });

    // Activating any link inside the panel closes the menu; the link's
    // default navigation is deliberately left untouched.
    panel.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      if (!target.closest('a')) return;
      if (entry.open) setOpen(entry, false);
    });
  });

  // Clicks outside the open button and its panel close the menu. Clicks on
  // the button itself are ignored here; its own handler already toggled.
  document.addEventListener('click', function (event) {
    if (!openEntry) return;
    var target = event.target;
    if (!target) return;
    if (openEntry.button.contains(target) || openEntry.panel.contains(target)) return;
    setOpen(openEntry, false);
  });

  // Escape closes the open menu and returns focus to its button.
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' && event.key !== 'Esc') return;
    if (!openEntry) return;
    var entry = openEntry;
    setOpen(entry, false);
    entry.button.focus();
  });

  // Widening past 760px restores the inline desktop nav: close without focusing.
  if (typeof window.matchMedia === 'function') {
    var desktopQuery = window.matchMedia(DESKTOP_QUERY);
    var handleBreakpointChange = function (event) {
      if (event.matches && openEntry) {
        setOpen(openEntry, false);
      }
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleBreakpointChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleBreakpointChange);
    }
  }
})();
