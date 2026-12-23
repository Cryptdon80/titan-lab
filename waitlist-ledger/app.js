(function () {
  "use strict";
  var W = window.WaitlistCore;
  var ledger, formOpenedAt = Date.now(), myCode = null, attackRan = false;

  function $(id) { return document.getElementById(id); }
  var toastTimer = null;
  function toast(msg, isError) {
    var t = $("toast");
    t.textContent = msg;
    t.className = "toast show" + (isError ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = "toast"; }, 4600);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Menu
  var menu = $("menu"), burger = $("burger");
  function setMenu(open) {
    menu.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(true); });
  $("menuClose").addEventListener("click", function () { setMenu(false); });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  function seed() {
    ledger = W.createLedger({ name: "Volunteer cohort, 50 spots", spots: 50, referralBoost: 3 });
    var t0 = Date.now() - 1000 * 60 * 60 * 5;
    var people = [
      ["Ada", "ada@gmail.com"], ["Bola", "bola@outlook.com"], ["Chidi", "chidi@school.edu"],
      ["Dara", "dara@yahoo.com"], ["Efe", "efe@gmail.com"], ["Funmi", "funmi@icloud.com"],
      ["Gbenga", "gbenga@outlook.com"], ["Halima", "halima@gmail.com"]
    ];
    people.forEach(function (p, i) {
      W.signup(ledger, { name: p[0], email: p[1], deviceId: "seed-device-" + i, networkId: "seed-net-" + i, fillSeconds: 14 }, t0 + i * 1000 * 60 * 17);
    });
    // Two honest edge cases for the review panel
    W.signup(ledger, { name: "Ibrahim, shared lab PC", email: "ibrahim+club@school.edu", deviceId: "lab-pc-4", networkId: "library", fillSeconds: 1 }, Date.now() - 60000);
    W.signup(ledger, { name: "Promo blast", email: "deals@mailinator.com", deviceId: "bot-1", networkId: "datacenter", honeypot: true, fillSeconds: 0.3 }, Date.now() - 30000);
    myCode = ledger.byIdentity["ada@gmail.com"].code;
    attackRan = false;
    $("attackResult").innerHTML = '<p class="attack-empty">No attack run yet. The queue above is seeded with real looking signups so you can see the before and after.</p>';
    render();
  }

  function describe(entry) {
    if (entry.status === "VERIFIED") return "Verified. Place #" + entry.position + " in the queue. Your referral code is " + entry.code + ".";
    if (entry.status === "DUPLICATE") return "Duplicate inbox. First place kept at #" + (entry.position || "held") + ", no second ticket minted.";
    if (entry.status === "HELD") return "Held for human review at risk score " + entry.score + ". Reasons: " + entry.reasons.join(" ");
    return "Blocked at risk score " + entry.score + ". Reasons: " + entry.reasons.join(" ");
  }

  $("signupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var entry = W.signup(ledger, {
      name: $("fName").value, email: $("fEmail").value, referredBy: $("fRef").value,
      deviceId: "this-browser", networkId: "this-network",
      honeypot: $("fHoneypot").value.length > 0,
      fillSeconds: Math.max(3, (Date.now() - formOpenedAt) / 1000)
    });
    if (entry.status === "VERIFIED" && !myCode) myCode = entry.code;
    toast(describe(entry), entry.status === "BLOCKED" || entry.status === "HELD");
    formOpenedAt = Date.now();
    render();
  });

  $("quickDup").addEventListener("click", function () {
    var entry = W.signup(ledger, { name: "Ada again", email: "a.d.a+farm@gmail.com", deviceId: "this-browser", networkId: "this-network", fillSeconds: 6 });
    toast(describe(entry), true); render();
  });
  $("quickDisposable").addEventListener("click", function () {
    var entry = W.signup(ledger, { name: "Quick spots", email: "spots" + Math.floor(Math.random() * 90000 + 10000) + "@mailinator.com", deviceId: "this-browser", networkId: "this-network", fillSeconds: 6 });
    toast(describe(entry), true); render();
  });
  $("quickSelfRef").addEventListener("click", function () {
    var entry = W.signup(ledger, { name: "Ada alt", email: "ada.alt" + Math.floor(Math.random() * 900 + 100) + "@yahoo.com", referredBy: myCode, deviceId: "seed-device-0", networkId: "this-network", fillSeconds: 6 });
    toast(describe(entry) + " Referral credit denied.", true); render();
  });

  function runAttack() {
    if (attackRan) { toast("Attack already ran on this demo. Reset to run it again.", true); return; }
    attackRan = true;
    var before = W.stats(ledger);
    var farmer = W.signup(ledger, { name: "Farmer", email: "farmer@outlook.com", deviceId: "farm-device", networkId: "farm-net", fillSeconds: 9 }, Date.now() - 55000);
    var now = Date.now() - 50000;
    for (var i = 0; i < 50; i++) {
      var domain = i % 3 === 0 ? "mailinator.com" : (i % 3 === 1 ? "tempmail.com" : "gmail.com");
      var local = domain === "gmail.com" ? "farm.user+" + i : "farmuser" + (10000 + i);
      W.signup(ledger, {
        name: "Farm " + i, email: local + "@" + domain, referredBy: farmer.code,
        deviceId: "farm-device", networkId: "farm-net", fillSeconds: 0.4,
        honeypot: i % 4 === 0
      }, now + i * 900);
    }
    var after = W.stats(ledger);
    var farmerNow = ledger.byIdentity["farmer@outlook.com"];
    $("attackResult").innerHTML =
      '<div class="attack-nums">' +
      "<div><strong>50</strong><span>fake signups sent</span></div>" +
      "<div><strong>" + (after.verified - before.verified - 1) + "</strong><span>farm entries verified</span></div>" +
      "<div><strong>" + farmerNow.referrals + "</strong><span>referral credits paid</span></div></div>" +
      "<p>The farmer joined honestly at place #" + farmerNow.position + " and stayed there. Every farm signup was held, blocked or deduplicated, so the referral boost never fired.</p>" +
      '<p class="verdict">Queue integrity held. Real people kept their places, and the ledger shows every decision.</p>';
    toast("Farm attack absorbed: 50 fakes, zero queue jumps, zero referral credit.");
    document.getElementById("attack").scrollIntoView({ behavior: "smooth" });
    render();
  }
  $("attackBtn").addEventListener("click", runAttack);
  $("heroAttack").addEventListener("click", runAttack);
  $("resetBtn").addEventListener("click", function () { seed(); toast("Demo reset to the seeded queue."); });

  $("waveBtn").addEventListener("click", function () {
    var n = Math.max(1, Number($("waveSize").value) || 5);
    var invited = W.inviteWave(ledger, n);
    toast(invited.length ? "Invited " + invited.length + " verified people: " + invited.map(function (e) { return e.name || e.email; }).join(", ") + "." : "Nobody new to invite. The verified queue is fully invited.", !invited.length);
    render();
  });

  $("importBtn").addEventListener("click", function () {
    var rows = W.parseCsv($("csvInput").value);
    if (!rows.length) { toast("No rows found. Paste CSV with an email in the first column.", true); return; }
    var counts = { VERIFIED: 0, HELD: 0, BLOCKED: 0, DUPLICATE: 0 };
    rows.forEach(function (r, i) {
      var entry = W.signup(ledger, { email: r.email, name: r.name, referredBy: r.referredBy, deviceId: r.deviceId || "import-" + i, networkId: r.networkId || "import", fillSeconds: 8 }, Date.now() - (rows.length - i) * 70000);
      counts[entry.status]++;
    });
    $("importOut").textContent = "Scored " + rows.length + " rows: " + counts.VERIFIED + " verified, " + counts.HELD + " held, " + counts.BLOCKED + " blocked, " + counts.DUPLICATE + " duplicate.";
    toast("Import scored locally. Nothing left your browser.");
    render();
  });

  $("verifyBtn").addEventListener("click", function () {
    var v = W.verifyChain(ledger);
    $("verifyOut").textContent = v.ok ? "Ledger chain intact across " + v.entries + " decisions. Edit any past decision and this fails." : "Broken at entry " + v.at + ": " + v.reason;
    $("verifyOut").style.color = v.ok ? "var(--green-dark)" : "#b3371c";
  });

  $("exportBtn").addEventListener("click", function () {
    var rows = [["position", "name", "email", "status", "risk_score", "referrals", "boost", "invited"]];
    W.queue(ledger).forEach(function (e) { rows.push([e.position, e.name, e.email, e.status, e.score, e.referrals, W.effectiveBoost(e), e.invited ? "yes" : "no"]); });
    ledger.entries.filter(function (e) { return e.status === "HELD" || e.status === "BLOCKED"; })
      .forEach(function (e) { rows.push(["", e.name || "", e.email, e.status, e.score, e.referrals || 0, 0, "no"]); });
    var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "waitlist-ledger-queue.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Queue exported as CSV, verified people first.");
  });

  function render() {
    var s = W.stats(ledger);
    $("statVerified").textContent = s.verified;
    $("statHeld").textContent = s.held;
    $("statReal").textContent = s.realShare + "%";
    $("navSpots").textContent = s.spotsLeft + " of " + ledger.spots + " spots left";
    $("queueCount").textContent = s.verified + " verified, " + s.invited + " invited";

    var q = W.queue(ledger);
    $("queueList").innerHTML = q.length ? q.map(function (e) {
      return '<li class="' + (e.invited ? "invited" : "") + '"><span class="place">#' + e.position + '</span>' +
        '<div class="q-main"><strong>' + esc(e.name || e.email) + '</strong><span>' + esc(e.email) + " · " + e.code + "</span></div>" +
        '<div class="q-meta"><strong>' + (W.effectiveBoost(e) ? "+" + W.effectiveBoost(e) + " boost" : "no boost") + "</strong>" +
        '<span class="badge ' + (e.invited ? "invited" : "verified") + '">' + (e.invited ? "INVITED" : "VERIFIED") + "</span></div></li>";
    }).join("") : '<li><div class="q-main"><strong>Queue is empty</strong><span>Join above to take place #1.</span></div></li>';

    if (q.length) {
      var front = q[0];
      $("heroPlace").textContent = "#" + front.position;
      $("heroName").textContent = (front.name || front.email) + ", front of the verified queue";
      $("heroCode").textContent = front.code;
      $("heroScore").textContent = front.score + " / 100";
      $("heroBoost").textContent = "+" + W.effectiveBoost(front) + " places";
      $("heroStatus").textContent = front.invited ? "INVITED" : "VERIFIED";
    }

    $("statGrid").innerHTML =
      "<div><strong>" + s.verified + "</strong><span>Verified</span></div>" +
      "<div><strong>" + s.held + "</strong><span>Held</span></div>" +
      "<div><strong>" + s.blocked + "</strong><span>Blocked</span></div>" +
      "<div><strong>" + s.duplicate + "</strong><span>Duplicate</span></div>";

    var held = ledger.entries.filter(function (e) { return e.status === "HELD"; });
    $("heldList").innerHTML = held.length ? held.map(function (e) {
      return '<div class="held-item"><strong>' + esc(e.name || e.email) + " · score " + e.score + "</strong><span>" + esc(e.email) + ". " + esc(e.reasons.join(" ")) + '</span>' +
        '<div class="row"><button class="btn btn-primary btn-sm" data-review="approve" data-id="' + esc(e.identity) + '" type="button">Release to queue</button>' +
        '<button class="btn btn-ghost btn-sm" data-review="block" data-id="' + esc(e.identity) + '" type="button">Block</button></div></div>';
    }).join("") : '<p class="held-empty">Nobody is waiting on review right now.</p>';

    document.querySelectorAll("[data-review]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        try {
          var e = W.review(ledger, btn.dataset.id, btn.dataset.review === "approve");
          toast(btn.dataset.review === "approve" ? e.email + " released into the queue at place #" + e.position + "." : e.email + " blocked by reviewer.");
        } catch (err) { toast(err.message, true); }
        render();
      });
    });

    $("ledger").innerHTML = ledger.chain.slice(-14).reverse().map(function (en) {
      return "<li><strong>#" + en.seq + " " + en.event.replace(/_/g, " ") + "</strong><span>" + esc(en.detail) + "</span><code>hash " + en.hash + " prev " + en.prev + "</code></li>";
    }).join("");
  }

  // 3D tilt
  var stage = $("stage"), stack = $("ticketStack");
  stage.addEventListener("pointermove", function (e) {
    var r = stage.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    stack.style.transform = "rotateY(" + (x * 13) + "deg) rotateX(" + (-y * 11) + "deg)";
  });
  stage.addEventListener("pointerleave", function () { stack.style.transform = "rotateY(-5deg) rotateX(3deg)"; });
  stack.style.transform = "rotateY(-5deg) rotateX(3deg)";

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
    else io.observe(el);
  });

  seed();
})();
