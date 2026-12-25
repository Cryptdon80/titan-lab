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

/* WaitlistLedger new tools. The farm test runs the real WaitlistCore scorer. */
(function (root) {
  "use strict";
  function farmRun(core, bots, devices, disposablePct, honeypotPct) {
    bots = Math.min(400, Math.max(1, Math.floor(bots))); devices = Math.max(1, Math.floor(devices));
    var ledger = core.createLedger({ name: "Farm test", spots: 50, referralBoost: 3 });
    var counts = { VERIFIED: 0, HELD: 0, BLOCKED: 0 }, reasons = {};
    var t0 = 1766534400000;
    for (var i = 0; i < bots; i++) {
      var disposable = (i % 100) < disposablePct;
      var entry = core.signup(ledger, {
        name: "Bot " + i,
        email: "runner" + i + "@" + (disposable ? "mailinator.com" : "gmail.com"),
        deviceId: "farm-device-" + (i % devices),
        networkId: "farm-net-" + (i % Math.max(1, Math.floor(devices / 2))),
        honeypot: (i % 100) < honeypotPct,
        fillSeconds: 0.5
      }, t0 + i * 1000);
      counts[entry.status] = (counts[entry.status] || 0) + 1;
      (entry.reasons || []).forEach(function (r) { var k = r.replace(/\(.*\)/, "").trim(); reasons[k] = (reasons[k] || 0) + 1; });
    }
    var top = Object.keys(reasons).sort(function (a, b) { return reasons[b] - reasons[a]; }).slice(0, 3)
      .map(function (k) { return { reason: k, count: reasons[k] }; });
    return { bots: bots, counts: counts, topReasons: top, chainOk: core.verifyChain(ledger).ok };
  }
  function wavePlan(spots, waveSize, confirmPct, expiryHours) {
    spots = Math.max(1, Math.floor(spots)); waveSize = Math.max(1, Math.floor(waveSize));
    var rate = Math.min(100, Math.max(1, confirmPct)) / 100;
    var invitesNeeded = Math.ceil(spots / rate);
    var waves = Math.ceil(invitesNeeded / waveSize);
    var rows = [], invited = 0, expected = 0;
    for (var w = 1; w <= waves; w++) {
      var size = Math.min(waveSize, invitesNeeded - invited);
      invited += size; expected += size * rate;
      rows.push({ wave: w, invites: size, expectedConfirmed: Math.round(expected * 10) / 10, startsAfterHours: (w - 1) * expiryHours });
    }
    return { invitesNeeded: invitesNeeded, waves: waves, rows: rows, totalHours: waves * expiryHours };
  }
  var api = { farmRun: farmRun, wavePlan: wavePlan };
  root.SuperTools = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;
  var farmBtn = document.getElementById("sx-farm-run");
  if (farmBtn) farmBtn.addEventListener("click", function () {
    var r = farmRun(root.WaitlistCore, +document.getElementById("sx-farm-bots").value,
      +document.getElementById("sx-farm-devices").value, +document.getElementById("sx-farm-disposable").value,
      +document.getElementById("sx-farm-honeypot").value);
    document.getElementById("sx-farm-out").innerHTML =
      '<div class="sx-big">' + r.counts.VERIFIED + " of " + r.bots + " slipped through</div>" +
      "<table><tr><th>Held for review</th><td>" + r.counts.HELD + "</td></tr><tr><th>Blocked</th><td>" + r.counts.BLOCKED + "</td></tr>" +
      "<tr><th>Ledger chain</th><td>" + (r.chainOk ? "verifies end to end" : "broken") + "</td></tr></table>" +
      '<p style="margin:10px 0 0"><strong>Top flags:</strong> ' + r.topReasons.map(function (t) { return t.reason + " (" + t.count + ")"; }).join("; ") + "</p>" +
      '<p class="sx-note" style="margin:8px 0 0">Reference signups on a throwaway ledger. Your live queue above is untouched. Held entries still get human review, never a silent delete.</p>';
  });
  var waveBtn = document.getElementById("sx-wave-run");
  if (waveBtn) waveBtn.addEventListener("click", function () {
    var r = wavePlan(+document.getElementById("sx-wave-spots").value, +document.getElementById("sx-wave-size").value,
      +document.getElementById("sx-wave-confirm").value, +document.getElementById("sx-wave-expiry").value);
    document.getElementById("sx-wave-out").innerHTML =
      "<p style='margin:0 0 10px'>Invite <strong>" + r.invitesNeeded + " people</strong> in <strong>" + r.waves + " waves</strong> to fill the spots at that confirm rate. Full cycle about " + r.totalHours + " hours if each wave waits for the last to expire.</p>" +
      "<table><tr><th>Wave</th><th>Invites</th><th>Expected confirmed by then</th><th>Starts after</th></tr>" +
      r.rows.map(function (x) { return "<tr><td>" + x.wave + "</td><td>" + x.invites + "</td><td>" + x.expectedConfirmed + "</td><td>" + x.startsAfterHours + "h</td></tr>"; }).join("") + "</table>" +
      '<p class="sx-note" style="margin:8px 0 0">Expected counts are arithmetic from your confirm rate. Invite in queue order so the front of the line stays fair.</p>';
  });
})(typeof window !== "undefined" ? window : globalThis);
