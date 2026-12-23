(function () {
  "use strict";
  var C = window.WasteCore;
  var NOW_H = 200; // sample campus clock in hours, so ages stay readable
  var DEPOT = { x: 8, y: 62, name: "Depot" };
  var seedBins = [
    { id: "B01", name: "Main gate", stream: "mixed", x: 16, y: 54, fill: 92, capacityL: 240, contamination: 22, lastCollectedH: 152 },
    { id: "B02", name: "Food court", stream: "food", x: 38, y: 44, fill: 88, capacityL: 180, contamination: 12, lastCollectedH: 164 },
    { id: "B03", name: "Library steps", stream: "paper", x: 58, y: 26, fill: 64, capacityL: 120, contamination: 8, lastCollectedH: 140 },
    { id: "B04", name: "Hostel A yard", stream: "plastic", x: 78, y: 50, fill: 81, capacityL: 240, contamination: 30, lastCollectedH: 158 },
    { id: "B05", name: "Science block", stream: "glass", x: 70, y: 16, fill: 42, capacityL: 120, contamination: 5, lastCollectedH: 176 },
    { id: "B06", name: "Sports pavilion", stream: "plastic", x: 28, y: 18, fill: 73, capacityL: 180, contamination: 18, lastCollectedH: 150 },
    { id: "B07", name: "ICT centre", stream: "ewaste", x: 86, y: 30, fill: 57, capacityL: 90, contamination: 4, lastCollectedH: 120 },
    { id: "B08", name: "Chapel close", stream: "mixed", x: 48, y: 60, fill: 31, capacityL: 120, contamination: 10, lastCollectedH: 186 }
  ];
  var state = load();
  var filter = "all";
  var route = null;

  function load() {
    try {
      var raw = localStorage.getItem("wasteproof-v1");
      if (raw) { var p = JSON.parse(raw); if (p.bins && p.receipts) return p; }
    } catch (e) { /* fresh seed below */ }
    return { bins: seedBins.slice(), receipts: [
      C.makeReceipt({ binId: "B02", binName: "Food court", stream: "food", collector: "Campus crew B", beforeFill: 90, afterFill: 6, kg: 71.5, at: "2026-12-22T08:14:00", photoNote: "Before and after photos at the service door" }),
      C.makeReceipt({ binId: "B04", binName: "Hostel A yard", stream: "plastic", collector: "Campus crew A", beforeFill: 84, afterFill: 4, kg: 11.8, at: "2026-12-22T09:02:00", photoNote: "Bottles bagged and weighed at the yard" })
    ] };
  }
  function save() { try { localStorage.setItem("wasteproof-v1", JSON.stringify(state)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pillClass(score) { return score >= 75 ? "red" : score >= 55 ? "amber" : "green"; }
  function pinColour(score) { return score >= 75 ? "#dc2626" : score >= 55 ? "#d97706" : "#15803d"; }

  function buildRoute() {
    var urgent = state.bins.filter(function (b) { return C.urgency(b, NOW_H) >= 55; });
    route = C.optimiseRoute(urgent.length ? urgent : state.bins.slice(0, 3), DEPOT);
  }

  function renderMap() {
    var pts = [DEPOT].concat(route.stops).map(function (p) { return p.x + "," + p.y; }).join(" ");
    var buildings = [[20,30,16,10],[44,14,18,9],[62,38,15,10],[12,8,14,8],[80,58,13,8]].map(function (b) {
      return '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" rx="2" fill="#c4e2c9" stroke="#9cc9a5"/>';
    }).join("");
    var paths = '<path d="M0 62 H100 M30 72 V0 M62 72 V8 M0 34 H100" stroke="#f4fbf0" stroke-width="3.4" fill="none"/>';
    var pins = state.bins.map(function (b) {
      var s = C.urgency(b, NOW_H);
      return '<g class="pin" data-bin="' + b.id + '" tabindex="0" role="button" aria-label="' + esc(b.name) + '"><circle cx="' + b.x + '" cy="' + b.y + '" r="3.1" fill="' + pinColour(s) + '"/><text x="' + b.x + '" y="' + (b.y + 1.15) + '" text-anchor="middle" font-size="3" font-weight="800" fill="#fff">' + Math.round(b.fill) + '</text><text x="' + b.x + '" y="' + (b.y - 4.4) + '" text-anchor="middle" font-size="2.7" font-weight="700" fill="#24513a">' + esc(b.name) + '</text></g>';
    }).join("");
    document.getElementById("campusMap").innerHTML =
      '<rect width="100" height="72" fill="#dff0dc"/>' + paths + buildings +
      '<polyline class="route-path" points="' + pts + '"/>' +
      '<g><rect x="' + (DEPOT.x - 3) + '" y="' + (DEPOT.y - 3) + '" width="6" height="6" rx="1.6" fill="#12291c"/><text x="' + DEPOT.x + '" y="' + (DEPOT.y + 6.4) + '" text-anchor="middle" font-size="2.8" font-weight="800" fill="#12291c">Depot</text></g>' + pins;
    document.querySelectorAll(".pin").forEach(function (pin) {
      function pick() { selectBin(pin.getAttribute("data-bin")); }
      pin.addEventListener("click", pick);
      pin.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
  }

  function selectBin(id) {
    var b = state.bins.find(function (x) { return x.id === id; });
    if (!b) return;
    var s = C.urgency(b, NOW_H);
    document.getElementById("mapTag").textContent = b.name + ": " + b.fill + " percent full, urgency " + s + " (" + C.statusFor(s) + "), about " + C.estimateKg(b) + " kg of " + b.stream + ".";
    document.getElementById("fBin").value = id;
    syncKg();
  }

  function renderBins() {
    var list = state.bins.filter(function (b) {
      if (filter === "urgent") return C.urgency(b, NOW_H) >= 55;
      if (filter === "all") return true;
      return b.stream === filter;
    }).slice().sort(function (a, b) { return C.urgency(b, NOW_H) - C.urgency(a, NOW_H); });
    document.getElementById("binList").innerHTML = list.length ? list.map(function (b) {
      var s = C.urgency(b, NOW_H);
      return '<button type="button" class="bin" data-bin="' + b.id + '"><span class="bin-head"><span>' + esc(b.name) + '</span><span class="pill ' + pillClass(s) + '">' + C.statusFor(s) + " " + s + '</span></span>' +
        '<span class="bar"><i style="width:' + b.fill + '%"></i></span>' +
        '<span class="bin-meta">' + b.stream + " stream, " + b.fill + " percent full, " + (NOW_H - b.lastCollectedH) + " hours since collection, about " + C.estimateKg(b) + " kg waiting.</span></button>";
    }).join("") : '<p class="muted">No bins match this filter.</p>';
    document.querySelectorAll(".bin").forEach(function (el) {
      el.addEventListener("click", function () { selectBin(el.getAttribute("data-bin")); });
    });
    var sel = document.getElementById("fBin");
    var current = sel.value;
    sel.innerHTML = state.bins.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + " (" + b.fill + "% full)</option>"; }).join("");
    if (current) sel.value = current;
  }

  function renderRoute() {
    var scored = C.routeScore(route, state.bins, NOW_H);
    var ring = document.getElementById("routeScore");
    ring.textContent = scored.score;
    ring.parentElement.style.setProperty("--p", scored.score);
    document.getElementById("routeFacts").innerHTML =
      "<li>Route length about <strong>" + scored.metres + " m</strong> from the depot.</li>" +
      "<li>Urgent bins covered <strong>" + scored.coveredUrgent + "</strong>, missed <strong>" + scored.missedUrgent + "</strong>.</li>" +
      "<li>Estimated load <strong>" + Math.round(route.stops.reduce(function (s, b) { return s + C.estimateKg(b); }, 0) * 10) / 10 + " kg</strong> across " + route.stops.length + " stops.</li>";
    document.getElementById("routeStops").innerHTML = route.stops.map(function (b) {
      return "<li>" + esc(b.name) + " <span class=\"muted\">" + b.stream + ", " + b.fill + "%</span></li>";
    }).join("");
  }

  function renderReceipts() {
    document.getElementById("receiptList").innerHTML = state.receipts.slice().reverse().map(function (r, i) {
      var idx = state.receipts.length - 1 - i;
      return '<article class="receipt"><code>' + r.code + '</code><h3>' + esc(r.binName) + '</h3>' +
        "<p>" + r.stream + " stream, fill " + r.beforeFill + "% to " + r.afterFill + "%, " + r.kg + " kg by " + esc(r.collector) + ".</p>" +
        "<p>Estimated diversion " + r.co2eKg + " kg CO2e. " + esc(r.photoNote || "No photo note.") + "</p>" +
        (r.verified ? '<p><strong>Verified collection.</strong></p>' : '<p class="flag">Not verified.</p>') +
        r.flags.map(function (f) { return '<p class="flag">' + esc(f) + "</p>"; }).join("") +
        '<button type="button" data-verify="' + idx + '">Recheck this code</button> <span class="verify-out" role="status"></span></article>';
    }).join("") || '<p class="muted">No receipts yet. Record a collection above.</p>';
    document.querySelectorAll("[data-verify]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var r = state.receipts[Number(btn.getAttribute("data-verify"))];
        var out = btn.parentElement.querySelector(".verify-out");
        var res = C.verifyReceipt(r);
        out.textContent = (res.ok ? "Pass. " : "Fail. ") + res.reason;
      });
    });
  }

  function renderStats() {
    var s = C.summarise(state.bins, state.receipts, NOW_H);
    document.getElementById("stats").innerHTML =
      "<div><dt>Bins mapped</dt><dd>" + s.bins + "</dd></div>" +
      "<div><dt>Urgent now</dt><dd>" + s.urgent + "</dd></div>" +
      "<div><dt>Verified kg</dt><dd>" + s.kg + "</dd></div>" +
      "<div><dt>Receipts</dt><dd>" + s.verifiedReceipts + "/" + s.receipts + "</dd></div>";
  }

  function renderAll() { buildRoute(); renderStats(); renderMap(); renderBins(); renderRoute(); renderReceipts(); save(); }
  function syncKg() {
    var b = state.bins.find(function (x) { return x.id === document.getElementById("fBin").value; });
    if (b) document.getElementById("fKg").value = C.estimateKg(b);
  }

  document.getElementById("fBin").addEventListener("change", syncKg);
  document.getElementById("optimiseBtn").addEventListener("click", renderAll);
  document.querySelectorAll(".filters button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".filters button").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on"); filter = btn.getAttribute("data-filter"); renderBins();
    });
  });

  document.getElementById("collectForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var b = state.bins.find(function (x) { return x.id === document.getElementById("fBin").value; });
    if (!b) return;
    var receipt = C.makeReceipt({
      binId: b.id, binName: b.name, stream: b.stream,
      collector: document.getElementById("fCollector").value,
      beforeFill: b.fill, afterFill: Number(document.getElementById("fAfter").value),
      kg: Number(document.getElementById("fKg").value),
      at: new Date().toISOString(), photoNote: document.getElementById("fNote").value
    });
    state.receipts.push(receipt);
    if (receipt.verified) { b.fill = receipt.afterFill; b.lastCollectedH = NOW_H; }
    renderAll(); selectBin(b.id);
    document.getElementById("receipts").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("addBinForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var n = state.bins.length + 1;
    state.bins.push({
      id: "B" + (n < 10 ? "0" + n : n) + "-" + Date.now().toString(36),
      name: document.getElementById("aName").value.trim(),
      stream: document.getElementById("aStream").value,
      x: 14 + Math.round(Math.random() * 72), y: 12 + Math.round(Math.random() * 48),
      fill: Number(document.getElementById("aFill").value),
      capacityL: 160, contamination: 10, lastCollectedH: NOW_H - 36
    });
    e.target.reset(); document.getElementById("aFill").value = 70;
    renderAll();
  });

  document.getElementById("demoBtn").addEventListener("click", function () {
    var urgent = state.bins.slice().sort(function (a, b) { return C.urgency(b, NOW_H) - C.urgency(a, NOW_H); })[0];
    selectBin(urgent.id);
    document.getElementById("collectCard").scrollIntoView({ behavior: "smooth" });
  });

  var burger = document.getElementById("burger"), menu = document.getElementById("menu");
  burger.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }); });

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (rows) {
    rows.forEach(function (r) { if (r.isIntersecting) r.target.classList.add("in"); });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) { if (io) io.observe(el); else el.classList.add("in"); });

  renderAll(); syncKg();
  if (route.stops[0]) selectBin(route.stops[0].id);
})();
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var m=document.getElementById("menu"),b=document.getElementById("burger");if(m)m.classList.remove("open");if(b){b.setAttribute("aria-expanded","false");b.setAttribute("aria-label","Open menu");}}});
