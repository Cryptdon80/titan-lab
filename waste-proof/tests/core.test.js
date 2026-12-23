"use strict";
const assert = require("node:assert");
const C = require("../core.js");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok - " + name); }

const NOW = 200;
const bins = [
  { id: "A", name: "Gate", stream: "mixed", x: 10, y: 10, fill: 95, capacityL: 240, contamination: 20, lastCollectedH: 130 },
  { id: "B", name: "Food court", stream: "food", x: 40, y: 30, fill: 85, capacityL: 180, contamination: 10, lastCollectedH: 160 },
  { id: "C", name: "Library", stream: "paper", x: 70, y: 15, fill: 30, capacityL: 120, contamination: 0, lastCollectedH: 195 },
  { id: "D", name: "Hostel", stream: "plastic", x: 80, y: 55, fill: 78, capacityL: 240, contamination: 35, lastCollectedH: 150 }
];

check("urgency ranks a full old bin above a fresh light bin", () => {
  assert.ok(C.urgency(bins[0], NOW) > C.urgency(bins[2], NOW));
  assert.strictEqual(C.statusFor(C.urgency(bins[0], NOW)), "Collect now");
  assert.strictEqual(C.statusFor(10), "Healthy");
});

check("urgency is clamped to 0..100", () => {
  assert.ok(C.urgency({ fill: 500, contamination: 500, lastCollectedH: -999 }, NOW) <= 100);
  assert.ok(C.urgency({ fill: -5, contamination: -5, lastCollectedH: NOW }, NOW) >= 0);
});

check("route visits every requested bin once and beats naive order", () => {
  const depot = { x: 0, y: 60 };
  const route = C.optimiseRoute(bins, depot);
  assert.strictEqual(route.stops.length, 4);
  assert.strictEqual(new Set(route.stops.map(b => b.id)).size, 4);
  const naive = Math.round(C.routeLength([depot].concat(bins)) * 10);
  assert.ok(route.metres <= naive, route.metres + " should be <= " + naive);
});

check("route score rewards urgent coverage", () => {
  const depot = { x: 0, y: 60 };
  const full = C.routeScore(C.optimiseRoute(bins, depot), bins, NOW);
  const partial = C.routeScore(C.optimiseRoute([bins[2]], depot), bins, NOW);
  assert.ok(full.score > partial.score);
  assert.strictEqual(full.missedUrgent, 0);
  assert.ok(partial.missedUrgent >= 2);
});

check("verified receipt passes recheck and tampering fails", () => {
  const r = C.makeReceipt({ binId: "B", binName: "Food court", stream: "food", collector: "Crew A", beforeFill: 88, afterFill: 5, kg: 70.2, at: "2026-12-23T08:00:00", photoNote: "photos taken" });
  assert.strictEqual(r.verified, true);
  assert.ok(r.code.startsWith("WP-"));
  assert.strictEqual(C.verifyReceipt(r).ok, true);
  const tampered = Object.assign({}, r, { kg: 700 });
  assert.strictEqual(C.verifyReceipt(tampered).ok, false);
});

check("fake collection is flagged, not verified", () => {
  const r = C.makeReceipt({ binId: "A", binName: "Gate", stream: "mixed", collector: "Crew A", beforeFill: 60, afterFill: 65, kg: 0, at: "2026-12-23T09:00:00" });
  assert.strictEqual(r.verified, false);
  assert.ok(r.flags.length >= 2);
  assert.strictEqual(C.verifyReceipt(r).ok, false);
});

check("needless early collection is flagged", () => {
  const r = C.makeReceipt({ binId: "C", binName: "Library", stream: "paper", collector: "Crew A", beforeFill: 20, afterFill: 2, kg: 3, at: "2026-12-23T10:00:00" });
  assert.ok(r.flags.some(f => f.includes("below 30 percent")));
});

check("kg estimate follows stream density", () => {
  const food = C.estimateKg({ stream: "food", fill: 100, capacityL: 100 });
  const plastic = C.estimateKg({ stream: "plastic", fill: 100, capacityL: 100 });
  assert.ok(food > plastic);
});

check("summary counts only verified receipts", () => {
  const good = C.makeReceipt({ binId: "B", binName: "Food court", stream: "food", collector: "A", beforeFill: 90, afterFill: 5, kg: 50, at: "2026-12-23T08:00:00" });
  const bad = C.makeReceipt({ binId: "A", binName: "Gate", stream: "mixed", collector: "A", beforeFill: 50, afterFill: 50, kg: 10, at: "2026-12-23T08:30:00" });
  const s = C.summarise(bins, [good, bad], NOW);
  assert.strictEqual(s.verifiedReceipts, 1);
  assert.strictEqual(s.kg, 50);
  assert.ok(s.urgent >= 2);
});

console.log("\n" + passed + " WasteProof core tests passed.");
