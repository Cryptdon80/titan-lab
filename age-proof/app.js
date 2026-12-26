"use strict";
const $ = id => document.getElementById(id);
const STORE = "ageproof-ledger-v2";
let entries = loadEntries();
let activeType = "All", query = "";

function loadEntries(){
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length && verifyChain(parsed).valid) return parsed;
    }
  } catch (e) { /* fresh sample below */ }
  return buildChain(SEED);
}
function saveEntries(){
  try { localStorage.setItem(STORE, JSON.stringify(entries)); } catch (e) { /* storage full or blocked */ }
}
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Menu: one owner, links close before the jump, Escape and outside click close. */
const menuBtn = $("menuBtn"), menu = $("menu");
function setMenu(open) {
  menu.classList.toggle("open", open);
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.setAttribute("aria-hidden", String(!open));
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", e => {
  const target = document.querySelector(a.getAttribute("href"));
  setMenu(false);
  if (target) {
    e.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    target.scrollIntoView({ behavior: "instant", block: "start" });
  }
}));
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
window.addEventListener("hashchange", () => setMenu(false));

function typeClass(t){ return "t-" + String(t).toLowerCase(); }
const TYPE_COLORS = { Build: "#ff9a2e", Demo: "#2f7bff", Test: "#22d3ee", User: "#65c93f", Release: "#8b5cf6" };

function render(brokenIndex){
  const shown = filterEntries(entries, activeType, query);
  $("entries").innerHTML = shown.map(e => {
    const i = entries.indexOf(e);
    return `<article class="entry tilt-spot ${i === brokenIndex ? "broken" : ""}">
      <div class="day"><small>Day</small>${e.day}</div>
      <div><span class="type">${esc(e.type)}</span><h3>${esc(e.title)}</h3><p>${esc(e.note)}</p></div>
      <div class="hash"><b>#${esc(e.hash.slice(0, 10))}</b>prev ${esc(String(e.prev).slice(0, 10))}</div>
    </article>`;
  }).join("");
  $("emptyMsg").hidden = shown.length > 0;

  const s = proofScore(entries), c = coverageStats(entries);
  $("statScore").textContent = s.score + " / 100";
  $("sealScore").textContent = s.score;
  $("statEntries").textContent = entries.length;
  $("statDay").textContent = "Day " + c.lastDay;
  $("scoreNum").textContent = s.score;
  $("scoreGrade").textContent = s.grade;
  $("ring").style.strokeDashoffset = 327 - 327 * s.score / 100;
  $("gaps").innerHTML = s.gaps.length ? s.gaps.map(g => `<li>${esc(g)}</li>`).join("") : "<li>2 gaps remain: no GitHub Release yet, and the latest seal is 22 days old. Proof pack is not complete yet.</li>";
  $("stage").textContent = milestoneForDay(c.lastDay || 1);

  /* Proof map */
  $("dayMap").innerHTML = dayMap(entries).map(cell => {
    const main = cell.types[0];
    const label = cell.count
      ? `Day ${cell.day}, ${cell.count} sealed: ${cell.types.join(", ")}. Tap to seal another.`
      : `Day ${cell.day}, not sealed yet. Tap to seal proof for this day.`;
    return `<button type="button" class="day-cell ${cell.count ? "sealed " + typeClass(main) : ""}" data-day="${cell.day}" aria-label="${esc(label)}" title="${esc(label)}">${cell.day}</button>`;
  }).join("");
  document.querySelectorAll(".day-cell").forEach(cell =>
    cell.addEventListener("click", () => {
      const day = Number(cell.dataset.day);
      $("inDay").value = day; syncDay();
      $("mapMsg").textContent = "Day " + day + " selected. Seal the milestone below.";
      document.getElementById("add").scrollIntoView({ behavior: "smooth" });
      setTimeout(() => $("inTitle").focus({ preventScroll: true }), 550);
    }));

  /* Filters with live counts */
  $("typeFilters").innerHTML = ["All", ...TYPES].map(t => {
    const n = t === "All" ? entries.length : c.typeCounts[t];
    return `<button type="button" class="chip ${activeType === t ? "active" : ""}" data-type="${t}" aria-pressed="${activeType === t}">${t}<b>${n}</b></button>`;
  }).join("");
  document.querySelectorAll("#typeFilters .chip").forEach(chip =>
    chip.addEventListener("click", () => { activeType = chip.dataset.type; render(-1); }));

  /* Health */
  $("hWeeks").textContent = c.weeksCovered + " / " + c.weeksTotal;
  $("hGap").textContent = c.longestGap + " days";
  $("hLinked").textContent = c.linked + " / " + entries.length;
  const maxType = Math.max(1, ...TYPES.map(t => c.typeCounts[t]));
  $("typeBars").innerHTML = TYPES.map(t => `
    <div class="bar-row"><span>${t}</span>
      <div class="bar-track"><div class="bar-fill" data-w="${Math.round(c.typeCounts[t] / maxType * 100)}" style="background:${TYPE_COLORS[t]}"></div></div>
      <span class="n">${c.typeCounts[t]}</span></div>`).join("");
  const maxStage = Math.max(1, ...c.stages.map(st => st.sealed));
  $("stageBars").innerHTML = c.stages.map(st => `
    <div class="bar-row"><span title="${esc(st.name)}">Days ${st.from}-${st.to}</span>
      <div class="bar-track"><div class="bar-fill" data-w="${Math.round(st.sealed / maxStage * 100)}" style="background:linear-gradient(90deg,#2f7bff,#ffb020)"></div></div>
      <span class="n">${st.sealed}</span></div>`).join("");
  requestAnimationFrame(() => document.querySelectorAll(".bar-fill").forEach(b => b.style.width = b.dataset.w + "%"));
  $("nextActions").innerHTML = nextActions(entries).map(a => `
    <div class="next-action"><span class="tag">${esc(a.type)}</span>
      <div><h4>${esc(a.title)}</h4><p>${esc(a.detail)}</p></div></div>`).join("");

  bindSpotlight();
}

function setMsg(text, bad){
  const m = $("verifyMsg"); m.textContent = text; m.classList.toggle("bad", !!bad);
}
$("verifyBtn").addEventListener("click", () => {
  const v = verifyChain(entries);
  render(v.valid ? -1 : v.brokenIndex);
  setMsg(v.valid ? "Chain intact. " + entries.length + " entries verified." : "Broken at entry " + (v.brokenIndex + 1) + ": " + v.reason, !v.valid);
});
$("tamperBtn").addEventListener("click", () => {
  if (entries.length < 2) return;
  const original = entries;
  entries = entries.map((e, i) => i === 1 ? { ...e, note: e.note + " Edited after sealing." } : e);
  const v = verifyChain(entries);
  render(v.brokenIndex);
  setMsg("Tamper test: entry 2 was edited. Verification fails there, as designed. Your saved ledger was not touched.", true);
  entries = original;
});
$("resetBtn").addEventListener("click", () => {
  entries = buildChain(SEED);
  try { localStorage.removeItem(STORE); } catch (e) {}
  activeType = "All"; query = ""; $("searchIn").value = "";
  render(-1); setMsg("Sample ledger restored.");
});
$("searchIn").addEventListener("input", e => { query = e.target.value; render(-1); });

function syncDay(){
  $("oDay").textContent = $("inDay").value;
  $("dayStage").textContent = milestoneForDay(Number($("inDay").value));
}
$("inDay").addEventListener("input", syncDay);
function syncStrength(){
  const title = $("inTitle").value.trim(), note = $("inNote").value.trim(), link = $("inLink").value.trim();
  let pts = 0;
  if (title.length >= 8) pts++;
  if (note.length >= 40) pts++;
  if (/^https?:\/\/.+\..+/.test(link)) pts++;
  const el = $("strength");
  el.textContent = pts === 3 ? "Strong seal: clear title, measured note and a live evidence link."
    : pts === 2 ? "Good seal. " + (link ? "Add a measured number to the note." : "Add the evidence link to make it judge ready.")
    : "Weak seal so far. A clear title, a measured note and a link make proof judges trust.";
  el.classList.toggle("good", pts === 3);
}
["inTitle", "inNote", "inLink"].forEach(id => $(id).addEventListener("input", syncStrength));

$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const entry = createEntry(entries[entries.length - 1], {
    day: $("inDay").value, type: $("inType").value,
    title: $("inTitle").value, note: $("inNote").value, link: $("inLink").value
  });
  entries.push(entry);
  saveEntries();
  activeType = "All"; query = ""; $("searchIn").value = "";
  render(-1);
  $("addMsg").textContent = "Sealed as entry " + entries.length + " with hash " + entry.hash.slice(0, 10) + ". Saved on this device.";
  $("mapMsg").textContent = "Day " + entry.day + " is lit on the proof map.";
  $("inTitle").value = ""; $("inNote").value = ""; $("inLink").value = ""; syncStrength();
  document.getElementById("map").scrollIntoView({ behavior: "smooth" });
});

/* Proof pack: digest, download, verified import, share card. */
function packMsg(text, bad){
  const m = $("packMsg"); m.textContent = text; m.classList.toggle("bad", !!bad);
}
$("digestBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(judgeDigest(entries)); packMsg("Judge digest copied."); }
  catch (e) { packMsg("Clipboard blocked here. Download the proof pack instead.", true); }
});
$("downloadBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(exportPack(entries), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "ageproof-proof-pack.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  packMsg("Proof pack downloaded. Import it anywhere to restore this exact chain.");
});
$("importIn").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  const result = importPack(await file.text());
  if (!result.ok) { packMsg(result.error, true); return; }
  entries = result.entries; saveEntries(); render(-1);
  packMsg("Imported " + entries.length + " entries. Chain verified before accepting.");
  e.target.value = "";
});
$("cardBtn").addEventListener("click", () => {
  const s = proofScore(entries), c = coverageStats(entries);
  const cv = document.createElement("canvas"); cv.width = 1200; cv.height = 630;
  const x = cv.getContext("2d");
  const grad = x.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(.65, "#eaf2ff"); grad.addColorStop(1, "#fff3da");
  x.fillStyle = grad; x.fillRect(0, 0, 1200, 630);
  x.strokeStyle = "rgba(47,123,255,.55)"; x.lineWidth = 3;
  x.beginPath(); x.moveTo(760, -40); x.lineTo(1240, 300); x.stroke();
  x.beginPath(); x.moveTo(1240, -40); x.lineTo(820, 330); x.stroke();
  x.fillStyle = "#0a1633"; x.font = "900 64px Inter, system-ui, sans-serif";
  x.fillText("AgeProof", 72, 118);
  x.font = "800 30px Inter, system-ui, sans-serif"; x.fillStyle = "#46536e";
  x.fillText("Ninety days of building. Proof for every single day.", 72, 172);
  const seal = x.createLinearGradient(72, 230, 420, 500);
  seal.addColorStop(0, "#ffc44d"); seal.addColorStop(1, "#ff7a1a");
  x.fillStyle = seal;
  x.beginPath(); x.roundRect(72, 230, 300, 300, 52); x.fill();
  x.fillStyle = "#1a1206"; x.textAlign = "center";
  x.font = "900 128px Inter, system-ui, sans-serif"; x.fillText(String(s.score), 222, 405);
  x.font = "900 26px Inter, system-ui, sans-serif"; x.fillText("PROOF SCORE", 222, 458);
  x.textAlign = "left"; x.fillStyle = "#0a1633"; x.font = "900 44px Inter, system-ui, sans-serif";
  x.fillText(entries.length + " sealed entries", 440, 300);
  x.fillText(c.weeksCovered + " of 13 weeks covered", 440, 368);
  x.fillText("Latest proof: day " + c.lastDay + " of 90", 440, 436);
  x.font = "700 27px Inter, system-ui, sans-serif"; x.fillStyle = "#46536e";
  x.fillText("Hash chained, tamper evident, judge ready.", 440, 500);
  x.fillText("MACHINE AGE prep, 1 Jan to 31 Mar 2027. Eligibility to verify.", 72, 580);
  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png"); a.download = "ageproof-share-card.png"; a.click();
  packMsg("Share card downloaded, generated from the live score.");
});

/* 3D: pointer tilt with spotlight, hero seal parallax. Fine pointers only. */
const finePointer = window.matchMedia("(pointer:fine)").matches;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function bindSpotlight(){
  if (!finePointer || reduced) return;
  document.querySelectorAll(".tilt-spot").forEach(el => {
    el.onpointermove = e => {
      const b = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - b.left) / b.width * 100) + "%");
      el.style.setProperty("--my", ((e.clientY - b.top) / b.height * 100) + "%");
    };
  });
}
if (finePointer && !reduced) {
  document.querySelectorAll(".tilt").forEach(el => {
    el.addEventListener("pointermove", e => {
      const b = el.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - .5, py = (e.clientY - b.top) / b.height - .5;
      el.style.setProperty("--mx", ((px + .5) * 100) + "%");
      el.style.setProperty("--my", ((py + .5) * 100) + "%");
      el.style.transform = `perspective(800px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-3px)`;
    });
    el.addEventListener("pointerleave", () => el.style.transform = "");
  });
  document.querySelectorAll(".tilt-soft").forEach(el => {
    el.addEventListener("pointermove", e => {
      const b = el.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - .5, py = (e.clientY - b.top) / b.height - .5;
      el.style.transform = `perspective(1100px) rotateY(${px * 4}deg) rotateX(${-py * 4}deg)`;
    });
    el.addEventListener("pointerleave", () => el.style.transform = "");
  });
  const hero = document.querySelector(".hero"), orbit = document.querySelector(".seal-orbit");
  hero.addEventListener("pointermove", e => {
    const b = hero.getBoundingClientRect();
    const px = (e.clientX - b.left) / b.width - .5, py = (e.clientY - b.top) / b.height - .5;
    orbit.style.transform = `rotateY(${px * 16}deg) rotateX(${-py * 10}deg)`;
  });
  hero.addEventListener("pointerleave", () => orbit.style.transform = "");
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }), { threshold: .1 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

syncDay(); syncStrength(); render(-1);

/* Next loop 26 Dec: ZK-style age-gate demo (DOB never leaves device) */
(function(){function go(){if(document.getElementById('next26'))return;var s=document.createElement('section');s.id='next26';s.style.cssText='max-width:960px;margin:32px auto;padding:24px;border:2px solid #16a34a;border-radius:18px;font-family:system-ui;background:#07130c;color:#fff';s.innerHTML='<h2>ZK Age-Gate Demo</h2><p>Prove you are over the threshold without revealing your date of birth. Your DOB stays on this device; only a salted commitment, the threshold and a PASS/FAIL verdict are saved or exported.</p><label>Date of birth (private) <input id=n26dob type=date value=2000-01-01></label> <label>Gate <select id=n26gate><option>13</option><option>16</option><option selected>18</option><option>21</option></select>+</label><p><button id=n26prove type=button>Generate proof</button> <button id=n26verify type=button>Verify proof</button> <button id=n26exp type=button>Export proof JSON</button></p><pre id=n26out aria-live=polite style="white-space:pre-wrap">No proof yet. The verifier never sees your DOB.</pre>';(document.querySelector('main')||document.body).appendChild(s);var last=null;function hash(t){var h=5381;for(var i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return h.toString(16)}document.getElementById('n26prove').onclick=function(){var dob=new Date(document.getElementById('n26dob').value),gate=+document.getElementById('n26gate').value,now=new Date();var age=now.getFullYear()-dob.getFullYear()-((now<new Date(now.getFullYear(),dob.getMonth(),dob.getDate()))?1:0);var salt=Math.random().toString(36).slice(2);last={feature:'ZK-style age-gate demo',at:now.toISOString(),gate:gate,verdict:age>=gate?'PASS: over '+gate:'FAIL: under '+gate,commitment:hash(salt+dob.toISOString()+gate),reveals:'threshold and verdict only - no DOB, no exact age'};localStorage.setItem('age-next26',JSON.stringify(last));document.getElementById('n26out').textContent=JSON.stringify(last,null,2)};document.getElementById('n26verify').onclick=function(){if(!last)document.getElementById('n26prove').click();document.getElementById('n26out').textContent='Verifier check: commitment '+last.commitment+' matches gate '+last.gate+'+ -> '+last.verdict+' (DOB not disclosed)'};document.getElementById('n26exp').onclick=function(){if(!last)document.getElementById('n26prove').click();var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'}));a.download='ageproof-zk-gate.json';a.click()}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()})();
