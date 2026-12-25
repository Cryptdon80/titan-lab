// WasteProof core logic. Pure functions, shared by the browser app and Node tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WasteCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var STREAMS = ["mixed", "plastic", "paper", "food", "glass", "ewaste"];
  // Illustrative diversion factors in kg CO2e avoided per kg collected, for
  // ranking only. They are planning estimates, audit next release carbon accounting.
  var CO2_FACTOR = { mixed: 0.45, plastic: 1.5, paper: 0.9, food: 0.6, glass: 0.3, ewaste: 2.1 };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function hashString(str) {
    // FNV-1a 32 bit. Tamper evident for a demo receipt, not a signature.
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8).toUpperCase();
  }

  function urgency(bin, nowHours) {
    // 0 to 100. Fill dominates, then hours since last collection, then a
    // contamination penalty because a contaminated bin needs a slower sort.
    var fill = clamp(Number(bin.fill) || 0, 0, 100);
    var age = clamp((nowHours - (Number(bin.lastCollectedH) || 0)), 0, 96);
    var contamination = clamp(Number(bin.contamination) || 0, 0, 100);
    var score = fill * 0.72 + (age / 96) * 20 + contamination * 0.08;
    return Math.round(clamp(score, 0, 100) * 10) / 10;
  }

  function statusFor(score) {
    if (score >= 75) return "Collect now";
    if (score >= 55) return "Collect today";
    if (score >= 35) return "Watch";
    return "Healthy";
  }

  function distance(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function routeLength(points) {
    var total = 0;
    for (var i = 1; i < points.length; i++) total += distance(points[i - 1], points[i]);
    return total;
  }

  // Nearest neighbour from the depot, then 2-opt passes until no gain.
  // Coordinates are campus map units where 1 unit is treated as 10 metres.
  function optimiseRoute(bins, depot) {
    var remaining = bins.slice();
    var route = [];
    var cursor = depot;
    while (remaining.length) {
      var best = 0, bestD = Infinity;
      for (var i = 0; i < remaining.length; i++) {
        var d = distance(cursor, remaining[i]);
        if (d < bestD) { bestD = d; best = i; }
      }
      cursor = remaining.splice(best, 1)[0];
      route.push(cursor);
    }
    var improved = true, guard = 0;
    while (improved && guard++ < 50) {
      improved = false;
      for (var a = 0; a < route.length - 1; a++) {
        for (var b = a + 1; b < route.length; b++) {
          var before = [depot].concat(route);
          var candidate = route.slice(0, a).concat(route.slice(a, b + 1).reverse(), route.slice(b + 1));
          if (routeLength([depot].concat(candidate)) < routeLength(before) - 1e-9) {
            route = candidate; improved = true;
          }
        }
      }
    }
    var metres = Math.round(routeLength([depot].concat(route)) * 10);
    return { stops: route, metres: metres };
  }

  function routeScore(route, bins, nowHours) {
    // Rewards covering urgent bins, penalises distance and missed urgent bins.
    if (!bins.length) return { score: 0, coveredUrgent: 0, missedUrgent: 0, metres: 0 };
    var urgent = bins.filter(function (b) { return urgency(b, nowHours) >= 55; });
    var inRoute = {};
    route.stops.forEach(function (b) { inRoute[b.id] = true; });
    var covered = urgent.filter(function (b) { return inRoute[b.id]; }).length;
    var missed = urgent.length - covered;
    var coverage = urgent.length ? covered / urgent.length : 1;
    var distancePenalty = clamp(route.metres / 4000, 0, 1) * 25;
    var score = clamp(Math.round(coverage * 75 + 25 - distancePenalty - missed * 4), 0, 100);
    return { score: score, coveredUrgent: covered, missedUrgent: missed, metres: route.metres };
  }

  function estimateKg(bin) {
    // Capacity in litres, fill percent, rough density per stream.
    var density = { mixed: 0.18, plastic: 0.06, paper: 0.12, food: 0.55, glass: 0.4, ewaste: 0.35 };
    var kg = (Number(bin.capacityL) || 120) * (clamp(bin.fill, 0, 100) / 100) * (density[bin.stream] || 0.18);
    return Math.round(kg * 10) / 10;
  }

  function makeReceipt(input) {
    var kg = Math.round((Number(input.kg) || 0) * 10) / 10;
    var body = {
      binId: String(input.binId),
      binName: String(input.binName || input.binId),
      stream: STREAMS.indexOf(input.stream) >= 0 ? input.stream : "mixed",
      collector: String(input.collector || "Campus crew"),
      beforeFill: clamp(Math.round(Number(input.beforeFill) || 0), 0, 100),
      afterFill: clamp(Math.round(Number(input.afterFill) || 0), 0, 100),
      kg: kg,
      at: String(input.at || new Date().toISOString()),
      photoNote: String(input.photoNote || "")
    };
    body.co2eKg = Math.round(kg * CO2_FACTOR[body.stream] * 100) / 100;
    body.code = "WP-" + hashString([body.binId, body.stream, body.beforeFill, body.afterFill, body.kg, body.at, body.collector].join("|"));
    body.verified = body.afterFill < body.beforeFill && body.kg > 0;
    body.flags = [];
    if (body.afterFill >= body.beforeFill) body.flags.push("Fill did not drop, so this collection is not verified.");
    if (body.kg <= 0) body.flags.push("No weight recorded.");
    if (body.beforeFill < 30) body.flags.push("Collected below 30 percent fill. Check whether the trip was needed.");
    return body;
  }

  function verifyReceipt(receipt) {
    if (!receipt || !receipt.code) return { ok: false, reason: "No receipt code." };
    var rebuilt = makeReceipt(receipt);
    if (rebuilt.code !== receipt.code) return { ok: false, reason: "Code does not match the receipt fields. Something was edited after issue." };
    if (!receipt.verified) return { ok: false, reason: "Receipt exists but the collection itself was not verified." };
    return { ok: true, reason: "Code matches every field and the fill drop plus weight check passed." };
  }

  function summarise(bins, receipts, nowHours) {
    var urgent = bins.filter(function (b) { return urgency(b, nowHours) >= 55; }).length;
    var verified = receipts.filter(function (r) { return r.verified; });
    var kg = verified.reduce(function (s, r) { return s + r.kg; }, 0);
    var co2 = verified.reduce(function (s, r) { return s + r.co2eKg; }, 0);
    return {
      bins: bins.length, urgent: urgent, receipts: receipts.length,
      verifiedReceipts: verified.length,
      kg: Math.round(kg * 10) / 10, co2eKg: Math.round(co2 * 100) / 100,
      avgFill: bins.length ? Math.round(bins.reduce(function (s, b) { return s + b.fill; }, 0) / bins.length) : 0
    };
  }

  return { STREAMS: STREAMS, CO2_FACTOR: CO2_FACTOR, hashString: hashString, urgency: urgency,
    statusFor: statusFor, distance: distance, routeLength: routeLength, optimiseRoute: optimiseRoute,
    routeScore: routeScore, estimateKg: estimateKg, makeReceipt: makeReceipt,
    verifyReceipt: verifyReceipt, summarise: summarise };
});
