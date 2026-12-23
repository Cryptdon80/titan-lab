"use strict";
const $ = id => document.getElementById(id);
let entries = buildChain(SEED);
const menuBtn = $("menuBtn"), menu = $("menu");
function setMenu(open) {
  menu.classList.toggle("open", open);
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.setAttribute("aria-hidden", String(!open));
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
function render(brokenIndex){
  $("entries").innerHTML = entries.map((e,i) => `
    <article class="entry ${i === brokenIndex ? "broken" : ""}">
      <div class="day"><small>Day</small>${e.day}</div>
      <div><span class="type">${e.type}</span><h3>${e.title}</h3><p>${e.note}</p></div>
      <div class="hash"><b>#${e.hash.slice(0,10)}</b>prev ${String(e.prev).slice(0,10)}</div>
    </article>`).join("");
  const s = proofScore(entries);
  $("statScore").textContent = s.score + " / 100";
  $("statEntries").textContent = entries.length;
  $("statDay").textContent = "Day " + Math.max(...entries.map(e => e.day));
  $("scoreNum").textContent = s.score;
  $("scoreGrade").textContent = s.grade;
  $("ring").style.strokeDashoffset = 327 - 327 * s.score / 100;
  $("gaps").innerHTML = s.gaps.length ? s.gaps.map(g => `<li>${g}</li>`).join("") : "<li>No gaps. Proof pack is complete.</li>";
  $("stage").textContent = milestoneForDay(Math.max(...entries.map(e => e.day)));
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
  entries[1] = Object.assign({}, entries[1], { note: entries[1].note + " Edited after sealing." });
  const v = verifyChain(entries);
  render(v.brokenIndex);
  setMsg("Tamper test: entry 2 was edited. Verification fails there, as designed. Reset to restore.", true);
});
$("resetBtn").addEventListener("click", () => { entries = buildChain(SEED); render(-1); setMsg("Sample ledger restored."); });
$("inDay").addEventListener("input", e => $("oDay").textContent = e.target.value);
$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const entry = createEntry(entries[entries.length - 1], {
    day: $("inDay").value, type: $("inType").value,
    title: $("inTitle").value, note: $("inNote").value, link: $("inLink").value
  });
  entries.push(entry);
  entries.sort((a,b) => 0);
  render(-1);
  $("addMsg").textContent = "Sealed as entry " + entries.length + " with hash " + entry.hash.slice(0,10) + ".";
  $("inTitle").value = ""; $("inNote").value = ""; $("inLink").value = "";
});
$("exportBtn").addEventListener("click", async () => {
  const s = proofScore(entries), v = verifyChain(entries);
  const pack = "AgeProof proof pack (conditional prep, MACHINE AGE 1 Jan to 31 Mar 2027)\n" +
    "Proof score: " + s.score + "/100 (" + s.grade + "). Chain: " + (v.valid ? "intact" : "broken at entry " + (v.brokenIndex + 1)) + ".\n" +
    entries.map((e,i) => `${i+1}. Day ${e.day} [${e.type}] ${e.title} - ${e.note} ${e.link} (#${e.hash.slice(0,10)})`).join("\n") +
    "\nNote: sample links are placeholders until real evidence replaces them.";
  try { await navigator.clipboard.writeText(pack); $("addMsg").textContent = "Proof pack copied."; }
  catch(err){ $("addMsg").textContent = pack; }
});
render(-1);
document.querySelectorAll(".tilt").forEach(el => {
  el.addEventListener("pointermove", e => {
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    el.style.transform = `perspective(800px) rotateY(${x*10}deg) rotateX(${-y*10}deg) translateY(-3px)`;
  });
  el.addEventListener("pointerleave", () => el.style.transform = "");
});
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }), { threshold:.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));
