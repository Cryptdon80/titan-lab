// WaitlistLedger core: dedupe, velocity scoring and a fair queue.
// Built for community launches with scarce spots: volunteer cohorts,
// nonprofit programs, school clubs and youth project launches.
// A signup can join, but only a verified signup earns a queue place
// or referral credit. Suspicious entries are held, never silently deleted.
(function (root) {
  "use strict";

  var DISPOSABLE = ["mailinator.com","tempmail.com","temp-mail.org","guerrillamail.com","10minutemail.com","yopmail.com","throwaway.email","getnada.com","sharklasers.com","dispostable.com","fakeinbox.com","maildrop.cc"];
  var ROLE_LOCAL = ["admin","test","noreply","no-reply","postmaster","webmaster","abuse"];

  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  // One inbox, one identity. Plus tags and Gmail dots do not mint new people.
  function normalizeEmail(raw) {
    var email = String(raw || "").trim().toLowerCase();
    var parts = email.split("@");
    if (parts.length !== 2 || !parts[0] || !parts[1] || parts[1].indexOf(".") === -1) return null;
    var local = parts[0].split("+")[0];
    var domain = parts[1];
    if (domain === "googlemail.com") domain = "gmail.com";
    if (domain === "gmail.com") local = local.replace(/\./g, "");
    if (!local) return null;
    return { email: email, identity: local + "@" + domain, local: local, domain: domain,
             plusTagged: parts[0].indexOf("+") !== -1 };
  }

  function createLedger(opts) {
    opts = opts || {};
    return {
      name: String(opts.name || "Community launch"),
      spots: Number(opts.spots || 50),
      referralBoost: Number(opts.referralBoost || 3), // max places one verified referral can move you
      entries: [], byIdentity: {}, byCode: {}, chain: [], invited: 0
    };
  }

  function chainLog(l, event, detail) {
    var prev = l.chain.length ? l.chain[l.chain.length - 1].hash : "GENESIS";
    var entry = { seq: l.chain.length + 1, event: event, detail: detail, prev: prev };
    entry.hash = hash(prev + entry.seq + event + detail);
    l.chain.push(entry);
    return entry;
  }

  // Risk score 0 to 100. Every point is explained, nothing is a black box.
  function scoreSignup(l, s, now) {
    var reasons = [], score = 0;
    var norm = normalizeEmail(s.email);
    if (!norm) return { score: 100, reasons: ["Email address is not valid."], norm: null };
    if (DISPOSABLE.indexOf(norm.domain) !== -1) { score += 45; reasons.push("Disposable email domain: " + norm.domain + " (+45)"); }
    if (norm.plusTagged) { score += 10; reasons.push("Plus tagged address, a classic duplicate trick (+10)"); }
    if (ROLE_LOCAL.indexOf(norm.local) !== -1) { score += 20; reasons.push("Role inbox, not a person: " + norm.local + " (+20)"); }
    if (/\d{5,}/.test(norm.local)) { score += 10; reasons.push("Long digit run in the name, looks generated (+10)"); }
    if (s.honeypot) { score += 60; reasons.push("Hidden honeypot field was filled. Humans never see it (+60)"); }
    if (typeof s.fillSeconds === "number" && s.fillSeconds < 2) { score += 25; reasons.push("Form filled in under 2 seconds (+25)"); }

    var windowMs = 10 * 60 * 1000;
    var sameDevice = 0, sameNetwork = 0, burst = 0;
    l.entries.forEach(function (e) {
      if (now - e.at <= windowMs) {
        burst++;
        if (s.deviceId && e.deviceId === s.deviceId) sameDevice++;
        if (s.networkId && e.networkId === s.networkId) sameNetwork++;
      }
    });
    if (sameDevice >= 2) { score += 35; reasons.push("Same device already signed up " + sameDevice + " times in 10 minutes (+35)"); }
    else if (sameDevice === 1) { score += 15; reasons.push("Same device signed up once in the last 10 minutes (+15)"); }
    if (sameNetwork >= 5) { score += 20; reasons.push("Network cluster: " + sameNetwork + " signups in 10 minutes (+20)"); }
    if (burst >= 20) { score += 15; reasons.push("Velocity burst across the whole list: " + burst + " in 10 minutes (+15)"); }

    var referrer = s.referredBy ? l.byCode[String(s.referredBy).trim().toUpperCase()] : null;
    if (s.referredBy && !referrer) { score += 15; reasons.push("Referral code does not exist (+15)"); }
    if (referrer && s.deviceId && referrer.deviceId === s.deviceId) { score += 40; reasons.push("Self referral: same device as the referrer (+40)"); }
    if (referrer && referrer.identity === norm.identity) { score += 40; reasons.push("Self referral: same inbox as the referrer (+40)"); }

    return { score: Math.min(100, score), reasons: reasons, norm: norm, referrer: referrer || null };
  }

  function decisionFor(score) {
    if (score >= 70) return "BLOCKED";
    if (score >= 35) return "HELD";
    return "VERIFIED";
  }

  function signup(l, s, now) {
    now = typeof now === "number" ? now : Date.now();
    var scored = scoreSignup(l, s, now);
    if (!scored.norm) {
      var bad = { email: String(s.email || ""), identity: null, status: "BLOCKED", score: 100,
                  reasons: scored.reasons, at: now, position: null, code: null, referrals: 0, boost: 0 };
      l.entries.push(bad);
      chainLog(l, "BLOCKED", bad.email + " invalid address");
      return bad;
    }
    var existing = l.byIdentity[scored.norm.identity];
    if (existing) {
      // Dedupe: the same inbox keeps its first place. No second ticket, no queue jump.
      var dup = { email: scored.norm.email, identity: scored.norm.identity, status: "DUPLICATE",
                  score: scored.score, reasons: ["Same inbox as entry #" + existing.seq + ". First place kept, duplicate ignored."],
                  at: now, position: existing.position, code: existing.code, referrals: 0, boost: 0, duplicateOf: existing.seq };
      l.entries.push(dup);
      chainLog(l, "DUPLICATE", dup.identity + " kept place " + (existing.position || "held"));
      return dup;
    }
    var status = decisionFor(scored.score);
    var entry = {
      seq: l.entries.filter(function (e) { return e.status !== "DUPLICATE"; }).length + 1,
      email: scored.norm.email, identity: scored.norm.identity, name: String(s.name || "").slice(0, 40),
      status: status, score: scored.score, reasons: scored.reasons, at: now,
      deviceId: s.deviceId || null, networkId: s.networkId || null,
      referredBy: s.referredBy ? String(s.referredBy).trim().toUpperCase() : null,
      code: "WL-" + hash(scored.norm.identity).slice(0, 6).toUpperCase(),
      referrals: 0, boost: 0, position: null, invited: false
    };
    l.entries.push(entry);
    l.byIdentity[entry.identity] = entry;
    l.byCode[entry.code] = entry;

    if (status === "VERIFIED" && scored.referrer && scored.referrer.status === "VERIFIED") {
      // Referral credit only flows from a verified signup to a verified referrer,
      // and the boost is capped so nobody can buy the front of the queue with a farm.
      scored.referrer.referrals++;
      scored.referrer.boost = Math.min(scored.referrer.boost + l.referralBoost, l.referralBoost * 5);
      chainLog(l, "REFERRAL_CREDIT", scored.referrer.code + " earned a capped boost from a verified signup");
    } else if (scored.referrer && status !== "VERIFIED") {
      chainLog(l, "REFERRAL_WITHHELD", "Referrer " + scored.referrer.code + " gets no credit: signup is " + status);
    }
    chainLog(l, status, entry.identity + " score " + entry.score);
    recomputePositions(l);
    return entry;
  }

  // Fair queue: verified entries ordered by arrival, then capped boost.
  // Boost can lift you, but arrival order is the backbone. Held and blocked
  // entries hold no place at all, so a farm cannot squat the front.
  // Boost is capped twice: by total places, and by fairness. It can never
  // overtake more than half the people who arrived before you, so the
  // front of a short queue cannot be bought with referrals.
  function effectiveBoost(e) {
    return Math.min(e.boost, Math.ceil(Math.max(0, e.seq - 1) * 0.5));
  }

  function queue(l) {
    return l.entries
      .filter(function (e) { return e.status === "VERIFIED"; })
      .slice()
      .sort(function (a, b) { return (a.seq - effectiveBoost(a)) - (b.seq - effectiveBoost(b)) || a.seq - b.seq; });
  }

  function recomputePositions(l) {
    queue(l).forEach(function (e, i) { e.position = i + 1; });
    l.entries.forEach(function (e) { if (e.status !== "VERIFIED" && e.status !== "DUPLICATE") e.position = null; });
  }

  function review(l, identity, approve) {
    var e = l.byIdentity[identity];
    if (!e) throw new Error("No entry for " + identity);
    if (e.status !== "HELD") throw new Error("Only HELD entries can be reviewed. This one is " + e.status + ".");
    e.status = approve ? "VERIFIED" : "BLOCKED";
    e.reasons.push(approve ? "Released by a human reviewer." : "Blocked by a human reviewer.");
    chainLog(l, approve ? "REVIEW_RELEASED" : "REVIEW_BLOCKED", identity);
    recomputePositions(l);
    return e;
  }

  function inviteWave(l, count) {
    var next = queue(l).filter(function (e) { return !e.invited; }).slice(0, count);
    next.forEach(function (e) { e.invited = true; });
    l.invited += next.length;
    chainLog(l, "INVITE_WAVE", next.length + " verified people invited. Held and blocked entries were skipped.");
    return next;
  }

  function stats(l) {
    var s = { total: l.entries.length, verified: 0, held: 0, blocked: 0, duplicate: 0, invited: l.invited, spotsLeft: 0 };
    l.entries.forEach(function (e) {
      if (e.status === "VERIFIED") s.verified++;
      else if (e.status === "HELD") s.held++;
      else if (e.status === "BLOCKED") s.blocked++;
      else if (e.status === "DUPLICATE") s.duplicate++;
    });
    s.spotsLeft = Math.max(0, l.spots - s.invited);
    s.realShare = s.total ? Math.round(s.verified / s.total * 100) : 100;
    return s;
  }

  function parseCsv(text) {
    return String(text || "").split(/\r?\n/).map(function (line) { return line.trim(); })
      .filter(Boolean)
      .map(function (line) {
        var cells = line.split(",").map(function (c) { return c.trim(); });
        return { email: cells[0], name: cells[1] || "", referredBy: cells[2] || "", deviceId: cells[3] || "", networkId: cells[4] || "" };
      })
      .filter(function (r) { return r.email && r.email.toLowerCase() !== "email"; });
  }

  function verifyChain(l) {
    var prev = "GENESIS";
    for (var i = 0; i < l.chain.length; i++) {
      var en = l.chain[i];
      if (en.prev !== prev) return { ok: false, at: en.seq, reason: "Broken link to previous entry." };
      if (en.hash !== hash(en.prev + en.seq + en.event + en.detail)) return { ok: false, at: en.seq, reason: "Entry was edited after it was written." };
      prev = en.hash;
    }
    return { ok: true, entries: l.chain.length };
  }

  var api = { DISPOSABLE: DISPOSABLE, normalizeEmail: normalizeEmail, createLedger: createLedger,
    scoreSignup: scoreSignup, decisionFor: decisionFor, signup: signup, queue: queue,
    review: review, effectiveBoost: effectiveBoost, inviteWave: inviteWave, stats: stats, parseCsv: parseCsv, verifyChain: verifyChain, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WaitlistCore = api;
})(typeof window !== "undefined" ? window : globalThis);
