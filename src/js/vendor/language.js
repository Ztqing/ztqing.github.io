/* Managed by folio-design (folio-design/v1.2.1). Do not edit directly. */
/*
 * Folio Design language route switching enhancement.
 *
 * The two languages are two static routes: / (en) and /zh/ (zh-CN).
 * - The URL is the only state: the page language is never read from or
 *   written to browser storage, and no route ever redirects to the other one.
 * - The language control is a plain link, so without JavaScript it still
 *   navigates to the other language's home page.
 * - With JavaScript the link keeps the current #hash so switching languages
 *   stays on the same section. The click is not intercepted: the browser
 *   follows the updated href.
 * - Protocol: [data-lang-toggle] controls with data-target-base; runs on
 *   load, hashchange and pageshow.
 */
(function () {
  'use strict';

  var links = document.querySelectorAll('[data-lang-toggle]');

  function updateHref() {
    for (var i = 0; i < links.length; i++) {
      var base = links[i].getAttribute('data-target-base');
      if (typeof base === 'string' && base !== '') {
        links[i].setAttribute('href', base + location.hash);
      }
    }
  }

  updateHref();
  window.addEventListener('hashchange', updateHref);
  window.addEventListener('pageshow', updateHref);
})();
