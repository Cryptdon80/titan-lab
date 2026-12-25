/* Menu guarantee, 24 Dec 2026. Every menu link closes the panel in the
   capture phase, before the browser follows the link or jumps to the hash.
   Escape, hash change and scrim taps close it too. Aria state stays in sync
   and the closed panel is inert, so it cannot sit over the page at the top. */
(function () {
  if (typeof document === "undefined") return;
  var burger = document.getElementById("burger");
  var menu = document.getElementById("mobilemenu") || document.getElementById("menu");
  if (!burger || !menu) return;
  document.querySelectorAll(".cl-burger,.cl-panel,[class*='email-pill'],[class*='mail-pill']").forEach(function (el) { el.remove(); });
  if (!burger.getAttribute("aria-controls")) burger.setAttribute("aria-controls", menu.id);
  var hiddenPattern = menu.hasAttribute("hidden") || menu.id === "mobilemenu";
  function isOpen() { return hiddenPattern ? !menu.hidden : menu.classList.contains("open"); }
  function sync() {
    var open = isOpen();
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    burger.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    if ("inert" in menu) menu.inert = !open;
  }
  function closeMenu() {
    menu.classList.remove("open");
    if (hiddenPattern) menu.hidden = true;
    var scrim = document.getElementById("scrim");
    if (scrim) scrim.classList.remove("show");
    document.body.classList.remove("menu-open", "menuOpen", "nav-open", "cl-open");
    document.body.style.overflow = "";
    sync();
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a && menu.contains(a)) closeMenu();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { closeMenu(); burger.focus(); }
  }, true);
  window.addEventListener("hashchange", closeMenu);
  window.addEventListener("pageshow", closeMenu);
  var scrimEl = document.getElementById("scrim");
  if (scrimEl) scrimEl.addEventListener("click", closeMenu);
  burger.addEventListener("click", function () { setTimeout(sync, 0); });
  var closeBtn = document.getElementById("menuClose");
  if (closeBtn) closeBtn.addEventListener("click", function () { setTimeout(sync, 0); });
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ["class", "hidden"] });
  }
  closeMenu();
})();

/* WasteProof new tools, computed with the same WasteCore as the map. */
(function (root) {
  "use strict";
  var SEED = [
    { id: "B01", name: "Main gate", stream: "mixed", x: 16, y: 54, fill: 92, capacityL: 240, contamination: 22, lastCollectedH: 152 },
    { id: "B02", name: "Food court", stream: "food", x: 38, y: 44, fill: 88, capacityL: 180, contamination: 12, lastCollectedH: 164 },
    { id: "B03", name: "Library steps", stream: "paper", x: 58, y: 26, fill: 64, capacityL: 120, contamination: 8, lastCollectedH: 140 },
    { id: "B04", name: "Hostel A yard", stream: "plastic", x: 78, y: 50, fill: 81, capacityL: 240, contamination: 30, lastCollectedH: 158 },
    { id: "B05", name: "Science block", stream: "glass", x: 70, y: 16, fill: 42, capacityL: 120, contamination: 5, lastCollectedH: 176 },
    { id: "B06", name: "Sports pavilion", stream: "plastic", x: 28, y: 18, fill: 73, capacityL: 180, contamination: 18, lastCollectedH: 150 },
    { id: "B07", name: "ICT centre", stream: "ewaste", x: 86, y: 30, fill: 57, capacityL: 90, contamination: 4, lastCollectedH: 120 },
    { id: "B08", name: "Chapel close", stream: "mixed", x: 48, y: 60, fill: 31, capacityL: 120, contamination: 10, lastCollectedH: 186 }
  ];
  function daysToThreshold(fill, ratePerDay, threshold) {
    if (fill >= threshold) return 0;
    if (!(ratePerDay > 0)) return Infinity;
    return Math.ceil((threshold - fill) / ratePerDay);
  }
  function forecast(bins, ratePerDay, threshold, core) {
    return bins.map(function (b) {
      var days = daysToThreshold(b.fill, ratePerDay, threshold);
      return { id: b.id, name: b.name, fill: b.fill, days: days,
        urgencyThen: core ? core.urgency(b, 200 + (isFinite(days) ? days : 30) * 24) : null };
    }).sort(function (a, b) { return a.days - b.days || b.fill - a.fill; });
  }
  function thresholdRoute(bins, threshold, core, depot) {
    var stops = bins.filter(function (b) { return b.fill >= threshold; });
    if (!stops.length || !core) return { stops: [], metres: 0, kg: 0, names: [] };
    var route = core.optimiseRoute(stops, depot);
    var scored = core.routeScore(route, bins, 200);
    return { stops: route.stops, names: route.stops.map(function (s) { return s.name; }),
      metres: scored.metres, score: scored.score,
      kg: Math.round(stops.reduce(function (s, b) { return s + core.estimateKg(b); }, 0) * 10) / 10 };
  }
  var api = { SEED: SEED, daysToThreshold: daysToThreshold, forecast: forecast, thresholdRoute: thresholdRoute };
  root.SuperTools = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;
  function bins() {
    try { var p = JSON.parse(localStorage.getItem("wasteproof-v1") || "null"); if (p && p.bins && p.bins.length) return p.bins; } catch (e) {}
    return SEED;
  }
  var fcBtn = document.getElementById("sx-forecast-run");
  if (fcBtn) fcBtn.addEventListener("click", function () {
    var rate = +document.getElementById("sx-rate").value, th = +document.getElementById("sx-threshold").value;
    var rows = forecast(bins(), rate, th, root.WasteCore);
    document.getElementById("sx-forecast-out").innerHTML = "<table><tr><th>Bin</th><th>Fill now</th><th>Hits " + th + "%</th><th>Urgency then</th></tr>" +
      rows.map(function (r) { return "<tr><td>" + r.name + "</td><td>" + r.fill + "%</td><td>" + (r.days === 0 ? "already there" : isFinite(r.days) ? "in " + r.days + (r.days === 1 ? " day" : " days") : "never at this rate") + "</td><td>" + r.urgencyThen + "</td></tr>"; }).join("") + "</table>" +
      '<p class="sx-note" style="margin:8px 0 0">Straight line fill at your rate. Real fill jumps after events, so treat the day count as a planning line, not a sensor reading.</p>';
  });
  var rtBtn = document.getElementById("sx-route-run");
  if (rtBtn) rtBtn.addEventListener("click", function () {
    var th = +document.getElementById("sx-route-threshold").value;
    var depot = { x: 8, y: 62, name: "Depot" };
    var a = thresholdRoute(bins(), th, root.WasteCore, depot);
    var b = thresholdRoute(bins(), 55, root.WasteCore, depot);
    document.getElementById("sx-route-out").innerHTML = a.stops.length ?
      "<table><tr><th>Collect at " + th + "% fill or more</th><td>" + a.stops.length + " stops, about " + a.metres + " m, est. " + a.kg + " kg, route score " + a.score + ". Order: " + a.names.join(", then ") + ".</td></tr>" +
      "<tr><th>For comparison at 55%</th><td>" + b.stops.length + " stops, about " + b.metres + " m, est. " + b.kg + " kg, route score " + b.score + ".</td></tr></table>" +
      '<p class="sx-note" style="margin:8px 0 0">Same nearest neighbour plus 2-opt route builder as the map. Distance uses the campus map scale.</p>'
      : "No bin is at " + th + "% fill yet. Lower the threshold or add fill on the map first.";
  });
})(typeof window !== "undefined" ? window : globalThis);
