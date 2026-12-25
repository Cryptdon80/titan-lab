/* Burger contrast and theme switch 2026-12-25.
   Root cause fixed here: navfix.css forced display:flex (row) on burgers
   built as display:grid stacks, crushing the three lines into tiny dashes
   at the top edge of the button. burger-contrast.css restores the column.
   This script adds the light and dark switch before the hamburger. */
(function () {
  "use strict";
  var KEY = "wasteproof-theme";
  var DEFAULT = "light";
  var BURGER = "header #burger";
  function current() {
    return document.documentElement.getAttribute("data-theme") || DEFAULT;
  }
  function apply(theme, save) {
    document.documentElement.setAttribute("data-theme", theme);
    if (save) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
    var btn = document.querySelector(".bc-theme");
    if (btn) btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  function run() {
    var burger = document.querySelector(BURGER);
    if (!burger || document.querySelector(".bc-theme")) { apply(current(), false); return; }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bc-theme";
    btn.id = "themeBtn";
    btn.innerHTML =
      '<svg class="ic-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="ic-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    burger.parentNode.insertBefore(btn, burger);
    btn.addEventListener("click", function () {
      apply(current() === "dark" ? "light" : "dark", true);
    });
    apply(current(), false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
