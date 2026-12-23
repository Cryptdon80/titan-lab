const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const C = require("../js/core.js");

test("sha256 matches known vectors and Node crypto", () => {
  assert.equal(C.sha256(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(C.sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const s of ["NodeProof", "Lagos, Nigeria", "x".repeat(500), "emoji test"]) {
    assert.equal(C.sha256(s), crypto.createHash("sha256").update(s).digest("hex"));
  }
});
test("canonical JSON is key order independent", () => {
  assert.equal(C.hashObject({b:1,a:{d:4,c:3}}), C.hashObject({a:{c:3,d:4},b:1}));
  assert.notEqual(C.hashObject({a:1}), C.hashObject({a:2}));
});
test("ranking filters by model and sorts by score", () => {
  const rows = C.rankNodes("sentiment-v1");
  assert.ok(rows.length >= 4);
  assert.ok(rows.every(n => n.models.includes("sentiment-v1")));
  for (let i=1;i<rows.length;i++) assert.ok(rows[i-1].score >= rows[i].score);
  assert.equal(C.rankNodes("mistral-7b").length, 2);
  assert.equal(C.rankNodes("no-such-model").length, 0);
});
test("sentiment inference is real and directional", () => {
  assert.equal(C.inferSentiment("great trusted fast love").label, "positive");
  assert.equal(C.inferSentiment("terrible scam broken").label, "negative");
  assert.equal(C.inferSentiment("the table is wooden").label, "neutral");
  assert.equal(C.inferSentiment("").confidence, 0);
});
test("embed-lite is deterministic and unit length", () => {
  const a = C.embedLite("decentralized ai proof", 8);
  assert.deepEqual(a, C.embedLite("decentralized ai proof", 8));
  assert.notDeepEqual(a, C.embedLite("something else entirely", 8));
  const norm = Math.sqrt(a.reduce((s,v)=>s+v*v,0));
  assert.ok(Math.abs(norm - 1) < 0.01);
});
test("large models are not faked locally", () => {
  const out = C.runInference("llama-3-8b", "hello");
  assert.equal(out.kind, "unavailable-locally");
  assert.match(out.note, /does not run/);
});
test("receipt verifies, tampering fails, challenge verdict flips", () => {
  const r = C.createReceipt({nodeId:"node-lagos-01", model:"sentiment-v1",
    prompt:"fast trusted verified proof, I love it", pricePer1k:0.42, nonce:"test-1",
    createdAt:"2026-12-23T20:40:00.000Z"});
  assert.equal(C.verifyReceipt(r).ok, true);
  assert.equal(C.challengeNode(r, false).ok, true);
  const bad = C.challengeNode(r, true);
  assert.equal(bad.ok, false);
  assert.match(bad.verdict, /Escrow would stay locked/);
  const edited = {...r, pricePer1k: 0.01};
  assert.equal(C.verifyReceipt(edited).ok, false);
});
test("merkle root changes when any receipt changes", () => {
  const a = C.merkleRoot(["aa","bb","cc"]);
  assert.equal(a, C.merkleRoot(["aa","bb","cc"]));
  assert.notEqual(a, C.merkleRoot(["aa","bb","dd"]));
  assert.equal(C.merkleRoot([]), C.sha256("nodeproof:empty-ledger"));
});
test("garbage receipts fail cleanly", () => {
  assert.equal(C.verifyReceipt(null).ok, false);
  assert.equal(C.verifyReceipt({}).ok, false);
  assert.equal(C.verifyReceipt("nope").ok, false);
});
