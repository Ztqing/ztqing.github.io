/*
 * Language preference and route switching.
 *
 * The two languages are two static routes: / (en) and /zh/ (zh-CN).
 * - The language control is a plain link, so without JavaScript it still
 *   navigates to the other language's home page.
 * - With JavaScript the link keeps the current #hash, and clicking it stores
 *   the target language in localStorage['ztqing.lang'] before navigation.
 * - Visiting the root entry (/, /index.html) with a stored 'zh' preference
 *   replaces the location with /zh/ + hash. /zh/ itself is never in the
 *   redirect source set, so the redirect cannot loop.
 */
(function () {
  'use strict';

  var KEY = 'ztqing.lang';
  var VALID = ['en', 'zh'];

  function read() {
    try {
      var value = localStorage.getItem(KEY);
      return VALID.indexOf(value) !== -1 ? value : null;
    } catch (error) {
      return null;
    }
  }

  function save(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (error) {
      /* Storage unavailable: navigation still works through the static href. */
    }
  }

  var stored = read();
  var path = location.pathname;

  // Only the root entry honours a stored Chinese preference; /zh/ never redirects.
  if (stored === 'zh' && (path === '/' || path === '/index.html')) {
    location.replace('/zh/' + location.hash);
    return;
  }

  var links = document.querySelectorAll('[data-lang-toggle]');

  function updateHref() {
    for (var i = 0; i < links.length; i++) {
      links[i].setAttribute('href', links[i].getAttribute('data-target-base') + location.hash);
    }
  }

  for (var i = 0; i < links.length; i++) {
    (function (link) {
      link.addEventListener('click', function () {
        save(link.getAttribute('data-target-lang'));
      });
      // No preventDefault: the default navigation follows the updated href.
    })(links[i]);
  }

  updateHref();
  window.addEventListener('hashchange', updateHref);
  window.addEventListener('pageshow', updateHref);
})();
