/*
 * Language route switching.
 *
 * The two languages are two static routes: / (en) and /zh/ (zh-CN).
 * - The URL is the only state: the page language is never read from or
 *   written to browser storage, and no route ever redirects to the other one.
 * - The language control is a plain link, so without JavaScript it still
 *   navigates to the other language's home page.
 * - With JavaScript the link keeps the current #hash so switching languages
 *   stays on the same section. The click is not intercepted: the browser
 *   follows the updated href.
 */
(function () {
  'use strict';

  var links = document.querySelectorAll('[data-lang-toggle]');

  function updateHref() {
    for (var i = 0; i < links.length; i++) {
      links[i].setAttribute('href', links[i].getAttribute('data-target-base') + location.hash);
    }
  }

  updateHref();
  window.addEventListener('hashchange', updateHref);
  window.addEventListener('pageshow', updateHref);
})();
