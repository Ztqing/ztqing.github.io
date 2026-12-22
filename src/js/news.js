/*
 * Foldable News timeline.
 *
 * The server renders every news item and no collapsed class, so without
 * JavaScript all entries stay visible and the toggle keeps its `hidden`
 * attribute. Once this script runs, the list starts collapsed (the first five
 * entries stay visible via CSS) and the toggle is revealed. Labels are read
 * from data-label-expand / data-label-collapse; the URL and focus are untouched.
 */
(function () {
  'use strict';

  var toggle = document.querySelector('[data-news-toggle]');
  if (!toggle) return;

  var list = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!list) return;

  var expandLabel = toggle.getAttribute('data-label-expand') || '';
  var collapseLabel = toggle.getAttribute('data-label-collapse') || '';
  var labelEl = toggle.querySelector('[data-news-toggle-label]');
  var iconExpand = toggle.querySelector('[data-news-icon="expand"]');
  var iconCollapse = toggle.querySelector('[data-news-icon="collapse"]');
  var collapsed = true;

  function render() {
    list.classList.toggle('is-collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    if (labelEl) labelEl.textContent = collapsed ? expandLabel : collapseLabel;

    if (iconExpand) {
      if (collapsed) iconExpand.removeAttribute('hidden');
      else iconExpand.setAttribute('hidden', '');
    }
    if (iconCollapse) {
      if (collapsed) iconCollapse.setAttribute('hidden', '');
      else iconCollapse.removeAttribute('hidden');
    }
  }

  toggle.addEventListener('click', function () {
    collapsed = !collapsed;
    render();
  });

  collapsed = true;
  toggle.removeAttribute('hidden');
  render();
})();
