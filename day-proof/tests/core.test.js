"use strict";
const assert = require("node:assert");
const C = require("../core.js");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok - " + name); }

const tasks = [
  { id: "t1", title: "Revise chapter 4", category: "Study", plannedMinutes: 50, focusMinutes: 48, done: true, evidence: "Past questions scored 17 of 20", at: "2026-12-23T08:00:00" },
  { id: "t2", title: "Build landing page", category: "Build", plannedMinutes: 60, focusMinutes: 60, done: true, evidence: "Shipped, commit a1b2c3 https://example.com", at: "2026-12-23T10:00:00" },
  { id: "t3", title: "Email mentor", category: "Admin", plannedMinutes: 15, focusMinutes: 0, done: true, evidence: "", at: "2026-12-23T12:00:00" },
  { id: "t4", title: "Evening run", category: "Health", plannedMinutes: 30, focusMinutes: 0, done: false, evidence: "", at: "2026-12-23T17:00:00" }
];

check("categorise uses transparent keyword rules", () => {
  assert.strictEqual(C.categorise("Revise chapter 4 for the exam").category, "Study");
  assert.strictEqual(C.categorise("Debug and ship the app").category, "Build");
  assert.strictEqual(C.categorise("Something entirely new").category, "Focus");
  assert.ok(C.categorise("Revise chapter 4").hits.length >= 1);
});

check("a bare tick scores far below evidenced focus", () => {
  assert.ok(C.evidenceScore(tasks[2]) < 35);
  assert.strictEqual(C.proofLabel(C.evidenceScore(tasks[2])), "Claim only");
  assert.ok(C.evidenceScore(tasks[1]) >= 85);
  assert.strictEqual(C.proofLabel(C.evidenceScore(tasks[1])), "Strong proof");
});

check("evidence quality matters, not just presence", () => {
  const thin = C.evidenceScore({ done: true, evidence: "done", plannedMinutes: 25, focusMinutes: 25 });
  const rich = C.evidenceScore({ done: true, evidence: "Submitted the form, reference page 42", plannedMinutes: 25, focusMinutes: 25 });
  assert.ok(rich > thin);
});

check("chain links each entry to the previous code", () => {
  const entries = C.chainEntries(tasks);
  assert.strictEqual(entries[0].prev, "GENESIS");
  assert.strictEqual(entries[1].prev, entries[0].code);
  assert.strictEqual(C.verifyChain(entries).ok, true);
});

check("editing history breaks the chain at that entry", () => {
  const entries = C.chainEntries(tasks);
  const tampered = entries.map(e => Object.assign({}, e));
  tampered[0].evidence = "Actually I did nothing";
  const res = C.verifyChain(tampered);
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.brokenAt, "Revise chapter 4");
});

check("deleting an entry breaks the chain", () => {
  const entries = C.chainEntries(tasks);
  const cut = entries.filter((_, i) => i !== 1);
  assert.strictEqual(C.verifyChain(cut).ok, false);
});

check("day summary grades proof, not just completion", () => {
  const s = C.daySummary(tasks);
  assert.strictEqual(s.done, 3);
  assert.strictEqual(s.proved, 2);
  assert.strictEqual(s.focusMinutes, 108);
  assert.ok(s.headCode.startsWith("DP-"));
});

check("receipt text carries codes and honest totals", () => {
  const text = C.receiptText(tasks, "Wednesday 23 December 2026");
  assert.ok(text.includes("DayProof receipt"));
  assert.ok(text.includes("Head code DP-"));
  assert.ok(text.includes("[done] Revise chapter 4"));
  assert.ok(text.includes("[open] Evening run"));
});

check("next step pushes evidence after completion", () => {
  assert.ok(C.nextStep(tasks[2]).includes("evidence"));
  assert.ok(C.nextStep(tasks[3]).includes("focus block"));
});

console.log("\n" + passed + " DayProof core tests passed.");
