(function () {
  "use strict";

  // location already points at the destination when popstate runs. Track the
  // document actually on screen separately, and let newer navigation win.
  var renderedPage = window.location.pathname + window.location.search;
  var navigationId = 0;
  var controller = null;

  function saveScrollPosition() {
    var state = Object.assign({}, window.history.state, { scrollY: window.pageYOffset });
    window.history.replaceState(state, "", window.location.href);
  }

  function currentSection() {
    var anchors = document.querySelectorAll(".page__content .anchor[id]");
    var masthead = document.querySelector(".masthead");
    var threshold = window.pageYOffset + (masthead ? masthead.offsetHeight : 0) + 24;
    var section = "";
    var selected = document.getElementById(window.location.hash.slice(1));
    // The final section may be too short to reach the top of the viewport.
    if (selected && selected.matches(".page__content .anchor[id]") && window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 2 && selected.getBoundingClientRect().top >= (masthead ? masthead.offsetHeight : 0)) {
      return window.location.hash;
    }

    for (var index = 0; index < anchors.length; index += 1) {
      var top = anchors[index].getBoundingClientRect().top + window.pageYOffset;
      if (top > threshold) break;
      section = "#" + anchors[index].id;
    }
    return section;
  }

  function scrollToSection(hash) {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    var id;
    try { id = decodeURIComponent(hash.slice(1)); }
    catch (error) { id = hash.slice(1); }
    var target = document.getElementById(id);
    if (target) target.scrollIntoView();
  }

  function updateDocument(source) {
    var next = source.querySelector("#main");
    var nextMasthead = source.querySelector(".masthead");
    var main = document.querySelector("#main");
    var masthead = document.querySelector(".masthead");

    if (!next || !nextMasthead || !main || !masthead) throw new Error("Incomplete language page");
    if (window.destroyMasthead) window.destroyMasthead();
    masthead.replaceWith(nextMasthead);
    main.replaceWith(next);
    document.documentElement.lang = source.documentElement.lang;
    document.title = source.title;

    [
      'meta[name="description"]', 'link[rel="canonical"]',
      'meta[property="og:locale"]', 'meta[property="og:title"]',
      'meta[property="og:url"]', 'meta[property="og:description"]'
    ].forEach(function (selector) {
      var previous = document.head.querySelector(selector);
      var replacement = source.head.querySelector(selector);
      if (previous && replacement) previous.replaceWith(replacement);
      else if (replacement) document.head.appendChild(replacement);
      else if (previous) previous.remove();
    });

    if (window.initMasthead) window.initMasthead();
  }

  function loadLanguage(url, addHistory) {
    var id = ++navigationId;
    if (controller) controller.abort();
    controller = null;
    var requestedUrl = new URL(url, window.location.href);
    var savedY = !addHistory && window.history.state && window.history.state.scrollY;
    if (addHistory) saveScrollPosition();
    if (addHistory && !requestedUrl.hash) requestedUrl.hash = currentSection();

    function restorePosition() {
      if (typeof savedY === "number") window.scrollTo({ top: savedY, behavior: "instant" });
      else scrollToSection(requestedUrl.hash);
    }

    if (requestedUrl.pathname + requestedUrl.search === renderedPage) {
      restorePosition();
      return;
    }

    controller = new AbortController();
    fetch(requestedUrl.href, { headers: { "X-Requested-With": "SPA" }, signal: controller.signal })
      .then(function (response) {
        if (!response.ok) throw new Error("Language page unavailable");
        return response.text();
      })
      .then(function (html) {
        if (id !== navigationId) return;
        var source = new DOMParser().parseFromString(html, "text/html");
        updateDocument(source);
        renderedPage = requestedUrl.pathname + requestedUrl.search;
        if (addHistory) window.history.pushState({ language: true }, "", requestedUrl.href);
        restorePosition();
      })
      .catch(function (error) {
        if (id === navigationId && error.name !== "AbortError") window.location.href = requestedUrl.href;
      })
      .finally(function () {
        if (id === navigationId) controller = null;
      });
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a");
    if (!link) return;
    if (link.hasAttribute("data-language-switch")) {
      var languageUrl = new URL(link.href, window.location.href);
      languageUrl.hash = currentSection();
      link.href = languageUrl.href;
    }
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.hasAttribute("data-language-switch")) {
      event.preventDefault();
      loadLanguage(link.href, true);
      return;
    }
    // A newer native section/home navigation also supersedes a pending switch.
    var target = new URL(link.href, window.location.href);
    if (controller && target.origin === window.location.origin && target.pathname + target.search === renderedPage && !link.hasAttribute("download") && (!link.target || link.target === "_self")) {
      navigationId += 1;
      controller.abort();
      controller = null;
    }
  });

  window.addEventListener("popstate", function () {
    loadLanguage(window.location.href, false);
  });
}());
