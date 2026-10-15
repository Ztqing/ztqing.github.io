function initMasthead() {
  "use strict";

  if (window.destroyMasthead) window.destroyMasthead();
  var nav = document.getElementById("site-nav");
  if (!nav) return;

  var masthead = nav.closest(".masthead");
  var button = nav.querySelector(".masthead__menu-toggle");
  var visibleLinks = nav.querySelector(".visible-links");
  var hiddenLinks = nav.querySelector(".hidden-links");
  var navItems = Array.prototype.slice.call(nav.querySelectorAll("[data-nav-order]"));
  var compactLayout = window.matchMedia("(max-width: 899px)");

  navItems.sort(function (first, second) {
    return Number(first.getAttribute("data-nav-order")) - Number(second.getAttribute("data-nav-order"));
  });

  function setMenuState(open) {
    hiddenLinks.classList.toggle("hidden", !open);
    button.classList.toggle("close", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", button.getAttribute(open ? "data-close-label" : "data-open-label"));
  }

  function updateMastheadHeight() {
    document.documentElement.style.setProperty("--masthead-height", masthead.offsetHeight + "px");
  }

  function updateNavigationLayout() {
    setMenuState(false);
    navItems.forEach(function (item) {
      (compactLayout.matches ? hiddenLinks : visibleLinks).appendChild(item);
    });
    button.classList.toggle("hidden", !compactLayout.matches);
    button.setAttribute("count", String(compactLayout.matches ? hiddenLinks.children.length : 0));
    updateMastheadHeight();
  }

  function toggleMenu() {
    setMenuState(hiddenLinks.classList.contains("hidden"));
  }

  function closeOnLink(event) {
    if (event.target.closest("a")) setMenuState(false);
  }

  function closeOutside(event) {
    if (!nav.contains(event.target)) setMenuState(false);
  }

  function closeOnEscape(event) {
    if (event.key === "Escape" && !hiddenLinks.classList.contains("hidden")) {
      setMenuState(false);
      button.focus();
    }
  }

  button.addEventListener("click", toggleMenu);
  hiddenLinks.addEventListener("click", closeOnLink);
  document.addEventListener("click", closeOutside);
  document.addEventListener("keydown", closeOnEscape);
  window.addEventListener("resize", updateNavigationLayout);
  var observer = window.ResizeObserver ? new ResizeObserver(updateMastheadHeight) : null;
  if (observer) observer.observe(masthead);

  window.destroyMasthead = function () {
    button.removeEventListener("click", toggleMenu);
    hiddenLinks.removeEventListener("click", closeOnLink);
    document.removeEventListener("click", closeOutside);
    document.removeEventListener("keydown", closeOnEscape);
    window.removeEventListener("resize", updateNavigationLayout);
    if (observer) observer.disconnect();
    window.destroyMasthead = null;
  };
  updateNavigationLayout();
}

window.initMasthead = initMasthead;
initMasthead();
