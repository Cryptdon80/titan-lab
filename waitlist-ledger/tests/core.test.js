const test = require("node:test");
const assert = require("node:assert");
const W = require("../core.js");

const T0 = 1700000000000;
function fresh() { return W.createLedger({ name: "Volunteer cohort", spots: 3, referralBoost: 3 }); }

test("gmail dots and plus tags collapse to one identity", () => {
  assert.equal(W.normalizeEmail("Ada.Lovelace+club@googlemail.com").identity, "adalovelace@gmail.com");
  assert.equal(W.normalizeEmail("not-an-email"), null);
});

test("duplicate inbox keeps first place, no second ticket", () => {
  const l = fresh();
  const a = W.signup(l, { email: "ada@gmail.com", deviceId: "d1" }, T0);
  W.signup(l, { email: "bola@gmail.com", deviceId: "d2" }, T0 + 60000);
  const dup = W.signup(l, { email: "a.d.a+farm@gmail.com", deviceId: "d9" }, T0 + 120000);
  assert.equal(dup.status, "DUPLICATE");
  assert.equal(dup.position, a.position);
  assert.equal(W.queue(l).length, 2);
});

test("disposable plus honeypot is blocked and holds no place", () => {
  const l = fresh();
  const e = W.signup(l, { email: "x@mailinator.com", honeypot: true, fillSeconds: 0.4, deviceId: "bot1" }, T0);
  assert.equal(e.status, "BLOCKED");
  assert.equal(e.position, null);
  assert.equal(W.queue(l).length, 0);
});

test("self referral earns no credit and gets held or blocked", () => {
  const l = fresh();
  const a = W.signup(l, { email: "ada@gmail.com", deviceId: "same-device" }, T0);
  const fake = W.signup(l, { email: "ada2@yahoo.com", deviceId: "same-device", referredBy: a.code }, T0 + 30000);
  assert.notEqual(fake.status, "VERIFIED");
  assert.equal(a.referrals, 0);
  assert.equal(a.boost, 0);
});

test("verified referral gives a capped boost, never an unlimited jump", () => {
  const l = fresh();
  for (let i = 0; i < 8; i++) W.signup(l, { email: "person" + i + "@gmail.com", deviceId: "dev" + i }, T0 + i * 70000);
  const late = W.queue(l)[7];
  for (let i = 0; i < 20; i++) {
    W.signup(l, { email: "friend" + i + "@outlook.com", deviceId: "friend-dev" + i, referredBy: late.code }, T0 + 900000 + i * 70000);
  }
  assert.equal(late.referrals, 20);
  assert.ok(late.boost <= 15, "boost is capped at 5 referrals worth");
  assert.ok(late.position > 1, "a farm cannot buy the very front");
});

test("velocity burst from one device is scored and explained", () => {
  const l = fresh();
  W.signup(l, { email: "one@gmail.com", deviceId: "farm" }, T0);
  W.signup(l, { email: "two@gmail.com", deviceId: "farm" }, T0 + 5000);
  const third = W.signup(l, { email: "three@gmail.com", deviceId: "farm" }, T0 + 10000);
  assert.ok(third.score >= 35);
  assert.ok(third.reasons.some((r) => /Same device/.test(r)));
});

test("invite wave skips held and blocked entries", () => {
  const l = fresh();
  W.signup(l, { email: "real1@gmail.com", deviceId: "a" }, T0);
  W.signup(l, { email: "junk@mailinator.com", honeypot: true, deviceId: "b" }, T0 + 1000);
  W.signup(l, { email: "real2@gmail.com", deviceId: "c" }, T0 + 70000);
  const invited = W.inviteWave(l, 5);
  assert.equal(invited.length, 2);
  assert.ok(invited.every((e) => e.status === "VERIFIED"));
  assert.equal(W.stats(l).spotsLeft, 1);
});

test("human review can release a held entry into the queue", () => {
  const l = fresh();
  const held = W.signup(l, { email: "club+signups@school.edu", fillSeconds: 1, deviceId: "shared-lab-pc" }, T0);
  assert.equal(held.status, "HELD");
  W.review(l, held.identity, true);
  assert.equal(held.status, "VERIFIED");
  assert.equal(held.position, 1);
  assert.throws(() => W.review(l, held.identity, true), /Only HELD/);
});

test("csv import parses and chain detects tampering", () => {
  const rows = W.parseCsv("email,name,code\nada@gmail.com,Ada,\nbola@outlook.com,Bola,WL-XXXXXX");
  assert.equal(rows.length, 2);
  const l = fresh();
  rows.forEach((r, i) => W.signup(l, r, T0 + i * 70000));
  assert.ok(W.verifyChain(l).ok);
  l.chain[0].detail = "edited";
  assert.equal(W.verifyChain(l).ok, false);
});

test("stats tell the real share honestly", () => {
  const l = fresh();
  W.signup(l, { email: "real@gmail.com", deviceId: "a" }, T0);
  W.signup(l, { email: "fake@mailinator.com", honeypot: true, deviceId: "b" }, T0 + 1000);
  const s = W.stats(l);
  assert.equal(s.verified, 1);
  assert.equal(s.blocked, 1);
  assert.equal(s.realShare, 50);
});
