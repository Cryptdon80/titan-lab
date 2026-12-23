"use strict";
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString("en-US");
let current = CONCEPTS[0];
const menuBtn = $("menuBtn"), menu = $("menu");
menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.setAttribute("aria-hidden", !open);
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  menu.classList.remove("open"); menuBtn.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "Open menu");
  menu.setAttribute("aria-hidden", "true");
}));
const ranked = rankConcepts();
$("topName").textContent = ranked[0].name;
$("topHours").textContent = fmt(ranked[0].annualHours);
$("topScore").textContent = ranked[0].impact + " / 100";
$("cards").innerHTML = CONCEPTS.map(c => {
  const r = simulate(c);
  return `<button class="card tilt" data-id="${c.id}"><span class="badge">${r.verdict}</span><h3>${c.name}</h3><p>${c.tag}</p><div class="bar"><i style="width:${r.impact}%"></i></div><div class="meta"><span>Impact ${r.impact}</span><span>${fmt(r.annualHours)} hrs/yr</span></div></button>`;
}).join("");
$("rankList").innerHTML = ranked.map((r,i) => {
  const c = CONCEPTS.find(x => x.id === r.id);
  return `<div class="rank"><span class="n">${i+1}</span><div><b>${r.name}</b><small>${c.tag}</small></div><div class="bar"><i style="width:${r.impact}%"></i></div><span class="score">${r.impact}</span></div>`;
}).join("");
function loadConcept(c){
  current = c;
  document.querySelectorAll(".card").forEach(el => el.classList.toggle("active", el.dataset.id === c.id));
  $("simName").textContent = c.name;
  $("simPain").textContent = c.pain;
  $("inPeople").value = c.people; $("inAdoption").value = c.adoption;
  $("inHours").value = c.hours; $("inCost").value = c.cost; $("inConfidence").value = c.confidence;
  update();
}
function readInputs(){
  return { people:+$("inPeople").value, adoption:+$("inAdoption").value, hours:+$("inHours").value, cost:+$("inCost").value, confidence:+$("inConfidence").value };
}
function update(){
  const o = readInputs();
  $("oPeople").textContent = fmt(o.people); $("oAdoption").textContent = o.adoption + "%";
  $("oHours").textContent = o.hours; $("oCost").textContent = "$" + fmt(o.cost); $("oConfidence").textContent = o.confidence + "%";
  const s = sensitivity(current, o), r = s.base;
  $("rImpact").textContent = r.impact;
  $("ring").style.strokeDashoffset = 327 - 327 * r.impact / 100;
  $("rActive").textContent = fmt(r.active);
  $("rHours").textContent = fmt(r.annualHours);
  $("rValue").textContent = "$" + fmt(r.annualValue);
  $("rPayback").textContent = r.paybackMonths + " months";
  $("rRisk").textContent = r.risk;
  $("rVerdict").textContent = r.verdict;
  $("sLow").textContent = s.low.impact; $("sBase").textContent = s.base.impact; $("sHigh").textContent = s.high.impact;
}
document.querySelectorAll(".card").forEach(el => el.addEventListener("click", () => {
  loadConcept(CONCEPTS.find(c => c.id === el.dataset.id));
  document.getElementById("simulator").scrollIntoView({ behavior:"smooth" });
}));
["inPeople","inAdoption","inHours","inCost","inConfidence"].forEach(id => $(id).addEventListener("input", update));
$("exportBtn").addEventListener("click", async () => {
  const r = simulate(current, readInputs());
  const brief = `BeyondLab decision brief (prep, Build Beyond 1 to 15 Mar 2027)\nConcept: ${r.name}\nImpact: ${r.impact}/100, verdict: ${r.verdict}, risk: ${r.risk}\nActive users modelled: ${fmt(r.active)}\nHours saved yearly: ${fmt(r.annualHours)}\nValue at $6 per hour: $${fmt(r.annualValue)}\nPayback: ${r.paybackMonths} months\nNote: modelled assumptions, not measured data.`;
  try { await navigator.clipboard.writeText(brief); $("exportMsg").textContent = "Decision brief copied."; }
  catch(e){ $("exportMsg").textContent = brief; }
});
loadConcept(CONCEPTS.find(c => c.id === ranked[0].id));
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
