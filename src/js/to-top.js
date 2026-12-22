/*
 * Lightweight back-to-top button.
 *
 * The server renders <button class="to-top" data-to-top hidden> after the
 * footer, so without JavaScript it never appears. Once scrolled past 320px
 * the button drops its hidden attribute; clicking it (or activating it with
 * Enter/Space) scrolls to the top. Smooth scrolling respects
 * prefers-reduced-motion by falling back to an instant jump. The URL, hash
 * and history are never touched. Pages without the button return silently.
 */
(function () {
  'use strict';

  var button = document.querySelector('[data-to-top]');
  if (!button) return;

  var THRESHOLD = 320;
  var scheduled = false;

  function sync() {
    scheduled = false;
    if (window.scrollY > THRESHOLD) {
      button.removeAttribute('hidden');
    } else {
      button.setAttribute('hidden', '');
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(sync);
    } else {
      sync();
    }
  }

  button.addEventListener('click', function () {
    var reduce = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      var root = document.documentElement;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      root.style.scrollBehavior = previous;
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  });

  sync();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', sync);
})();
