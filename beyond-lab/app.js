"use strict";
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString("en-US");
let current = CONCEPTS[0];
const menuBtn = $("menuBtn"), menu = $("menu");
function closeMenu(){
  menu.classList.remove("open"); menuBtn.classList.remove("open");
  menuBtn.setAttribute("aria-expanded","false"); menuBtn.setAttribute("aria-label","Open menu");
  menu.setAttribute("aria-hidden","true");
}
menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.setAttribute("aria-hidden", String(!open));
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu, true));
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
document.addEventListener("click", e => {
  if (!menu.classList.contains("open")) return;
  if (menu.contains(e.target) || menuBtn.contains(e.target)) return;
  closeMenu();
});
const ranked = rankConcepts();
$("topName").textContent = ranked[0].name;
$("topHours").textContent = fmt(ranked[0].annualHours);
$("topScore").textContent = ranked[0].impact + " / 100";
function heroCard(el, r){
  const c = CONCEPTS.find(x => x.id === r.id);
  el.innerHTML = `<div><div class="card-brand">BeyondLab</div><p>${c.tag}</p></div>` +
    `<div class="chip" aria-hidden="true"></div>` +
    `<div><h3>${r.name}</h3><p class="card-score">Impact ${r.impact} / 100 · ${r.verdict}</p></div>`;
}
heroCard($("heroCard1"), ranked[0]);
heroCard($("heroCard2"), ranked[1]);
heroCard($("heroCard3"), ranked[2]);
let watch = [];
try { watch = JSON.parse(localStorage.getItem("beyondlab-watch") || "[]"); } catch(e){ watch = []; }
function renderCards(){
  $("cards").innerHTML = CONCEPTS.map(c => {
    const r = simulate(c);
    const on = watch.includes(c.id);
    return `<article class="card tilt ${c.id===current.id?"active":""}" data-id="${c.id}" tabindex="0" role="button" aria-label="Load ${c.name} in simulator">` +
      `<span class="badge">${r.verdict}</span>` +
      `<button type="button" class="star ${on?"on":""}" data-star="${c.id}" aria-label="${on?"Remove":"Add"} ${c.name} ${on?"from":"to"} watchlist" aria-pressed="${on}"><svg viewBox="0 0 24 24" fill="${on?"currentColor":"none"}" stroke="currentColor" stroke-width="2"><path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/></svg></button>` +
      `<h3>${c.name}</h3><p>${c.tag}</p><div class="bar"><i style="width:${r.impact}%"></i></div>` +
      `<div class="meta"><span>Impact ${r.impact}</span><span>${fmt(r.annualHours)} hrs/yr</span></div></article>`;
  }).join("");
  document.querySelectorAll(".card").forEach(el => {
    const load = () => {
      loadConcept(CONCEPTS.find(c => c.id === el.dataset.id));
      document.getElementById("simulator").scrollIntoView({ behavior:"smooth" });
    };
    el.addEventListener("click", e => { if (!e.target.closest(".star")) load(); });
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); load(); } });
  });
  document.querySelectorAll("[data-star]").forEach(btn => btn.addEventListener("click", e => {
    e.stopPropagation();
    const id = btn.dataset.star;
    const name = CONCEPTS.find(c => c.id === id).name;
    if (watch.includes(id)) { watch = watch.filter(x => x !== id); $("watchMsg").textContent = name + " removed from watchlist."; }
    else { watch.push(id); $("watchMsg").textContent = name + " pinned to watchlist. " + watch.length + " pinned."; }
    try { localStorage.setItem("beyondlab-watch", JSON.stringify(watch)); } catch(err){}
    renderCards(); bindTilt();
  }));
}
$("rankList").innerHTML = ranked.map((r,i) => {
  const c = CONCEPTS.find(x => x.id === r.id);
  return `<div class="rank"><span class="n">${i+1}</span><div><b>${r.name}</b><small>${c.tag}</small></div><div class="bar"><i style="width:${r.impact}%"></i></div><span class="score">${r.impact}</span></div>`;
}).join("");
function readInputs(){
  return { people:+$("inPeople").value, adoption:+$("inAdoption").value, hours:+$("inHours").value, cost:+$("inCost").value, confidence:+$("inConfidence").value };
}
function setInputs(o){
  $("inPeople").value = o.people; $("inAdoption").value = o.adoption;
  $("inHours").value = o.hours; $("inCost").value = o.cost; $("inConfidence").value = o.confidence;
}
function loadConcept(c){
  current = c;
  $("simName").textContent = c.name;
  $("simPain").textContent = c.pain;
  setInputs(c);
  document.querySelectorAll(".preset").forEach(b => b.classList.toggle("active", b.dataset.preset === "base"));
  renderCards(); bindTilt(); update(); renderValidation();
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
  $("rBreakeven").textContent = breakevenAdoption(current, o) + "%";
  $("rRisk").textContent = r.risk;
  $("rVerdict").textContent = r.verdict;
  $("sLow").textContent = s.low.impact; $("sBase").textContent = s.base.impact; $("sHigh").textContent = s.high.impact;
  const mc = monteCarlo(current, o, 400);
  $("mP10").textContent = mc.p10; $("mP50").textContent = mc.p50; $("mP90").textContent = mc.p90;
  $("mStrong").textContent = mc.strongPct + "%";
  $("tornado").innerHTML = tornado(current, o).map(t =>
    `<div class="torn-row"><span>${t.label}</span><div class="bar"><i style="width:${Math.min(100, t.swing*4)}%"></i></div><b>${t.low} to ${t.high}</b></div>`
  ).join("");
}
["inPeople","inAdoption","inHours","inCost","inConfidence"].forEach(id => $(id).addEventListener("input", update));
document.querySelectorAll(".preset").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".preset").forEach(b => b.classList.toggle("active", b === btn));
  setInputs(applyPreset(current, btn.dataset.preset));
  update();
  $("exportMsg").textContent = PRESETS[btn.dataset.preset].label + " scenario loaded for " + current.name + ".";
}));
function briefText(){
  const r = simulate(current, readInputs());
  const mc = monteCarlo(current, readInputs(), 400);
  const plan = validationPlan(current);
  return `BeyondLab decision brief (prep, Build Beyond 1 to 15 Mar 2027)\nConcept: ${r.name}\nImpact: ${r.impact}/100, verdict: ${r.verdict}, risk: ${r.risk}\nActive users modelled: ${fmt(r.active)}\nHours saved yearly: ${fmt(r.annualHours)}\nValue at $6 per hour: $${fmt(r.annualValue)}\nPayback: ${r.paybackMonths} months, break even adoption: ${breakevenAdoption(current, readInputs())}%\nMonte Carlo median ${mc.p50}, strong runs ${mc.strongPct}%\nFirst validation step: ${plan.interviews} interviews, then ${plan.landingTest}\nNote: modelled assumptions, not measured data.`;
}
$("exportBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(briefText()); $("exportMsg").textContent = "Decision brief copied."; }
  catch(e){ $("exportMsg").textContent = briefText(); }
});
function download(name, text, type){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("jsonBtn").addEventListener("click", () => {
  const payload = { concept: current, inputs: readInputs(), result: simulate(current, readInputs()),
    sensitivity: sensitivity(current, readInputs()), monteCarlo: monteCarlo(current, readInputs(), 400),
    tornado: tornado(current, readInputs()), validation: validationPlan(current),
    note: "Modelled assumptions, not measured data. Prep prototype." };
  download("beyondlab-" + current.id + ".json", JSON.stringify(payload, null, 2), "application/json");
  $("exportMsg").textContent = "JSON downloaded for " + current.name + ".";
});
$("csvBtn").addEventListener("click", () => {
  const rows = [["rank","concept","impact","active_users","hours_saved_yearly","value_usd","payback_months","risk","verdict"]];
  ranked.forEach((r,i) => rows.push([i+1, r.name, r.impact, r.active, r.annualHours, r.annualValue, r.paybackMonths, r.risk, r.verdict]));
  download("beyondlab-ranking.csv", rows.map(r => r.join(",")).join("\n"), "text/csv");
  $("exportMsg").textContent = "Ranking CSV downloaded.";
});
const weightIds = [["wReach","reach"],["wTime","time"],["wNovelty","novelty"],["wFeasibility","feasibility"],["wConfidence","confidence"]];
function renderWeights(){
  const w = {};
  weightIds.forEach(([id,key]) => { w[key] = +$(id).value; $(id+"Out").textContent = $(id).value; });
  $("weightedList").innerHTML = weightedRank(w).map((r,i) =>
    `<div class="rank"><span class="n">${i+1}</span><div><b>${r.name}</b><small>Simulator impact ${r.impact}</small></div><div class="bar"><i style="width:${r.score}%"></i></div><span class="score">${r.score}</span></div>`
  ).join("");
}
weightIds.forEach(([id]) => $(id).addEventListener("input", renderWeights));
$("weightsReset").addEventListener("click", () => {
  const d = { wReach:28, wTime:22, wNovelty:18, wFeasibility:17, wConfidence:15 };
  Object.keys(d).forEach(id => $(id).value = d[id]);
  renderWeights();
});
function fillDuel(){
  const opts = CONCEPTS.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
  $("duelA").innerHTML = opts; $("duelB").innerHTML = opts;
  $("duelA").value = ranked[0].id; $("duelB").value = ranked[1].id;
}
function renderDuel(){
  const a = CONCEPTS.find(c => c.id === $("duelA").value);
  const b = CONCEPTS.find(c => c.id === $("duelB").value);
  const ra = simulate(a), rb = simulate(b);
  const card = (c, r, win) => `<article class="duel-card ${win?"winner":""}"><span class="badge">${win?"Wins this duel":r.verdict}</span><h3>${c.name}</h3><p>${c.tag}</p><p><b>Impact ${r.impact}</b> · ${fmt(r.active)} active · ${fmt(r.annualHours)} hrs/yr<br>Value $${fmt(r.annualValue)} · payback ${r.paybackMonths} months · risk ${r.risk}<br>Break even adoption ${breakevenAdoption(c)}%</p></article>`;
  $("duelOut").innerHTML = card(a, ra, ra.impact >= rb.impact) + card(b, rb, rb.impact > ra.impact);
}
$("duelA").addEventListener("change", renderDuel);
$("duelB").addEventListener("change", renderDuel);
function renderValidation(){
  const plan = validationPlan(current);
  $("valName").textContent = plan.concept + " validation";
  const steps = [
    plan.interviews + " problem interviews, pain named unprompted",
    plan.landingTest,
    plan.conciergeTest,
    "Week two return check with the first 10 users",
    "Lock or kill decision written before the March window"
  ];
  let done = {};
  try { done = JSON.parse(localStorage.getItem("beyondlab-checks") || "{}"); } catch(e){}
  $("valSteps").innerHTML = steps.map((s,i) => {
    const key = current.id + ":" + i;
    return `<label class="check ${done[key]?"done":""}"><input type="checkbox" data-check="${key}" ${done[key]?"checked":""}><span>${s}</span></label>`;
  }).join("");
  document.querySelectorAll("[data-check]").forEach(box => box.addEventListener("change", () => {
    let d = {};
    try { d = JSON.parse(localStorage.getItem("beyondlab-checks") || "{}"); } catch(e){}
    d[box.dataset.check] = box.checked;
    try { localStorage.setItem("beyondlab-checks", JSON.stringify(d)); } catch(e){}
    box.closest(".check").classList.toggle("done", box.checked);
  }));
  $("valKill").innerHTML = plan.killCriteria.map(k => `<li>${k}</li>`).join("");
  $("valSlice").textContent = plan.buildSlice;
}
function bindTilt(){
  document.querySelectorAll(".tilt").forEach(el => {
    if (el.dataset.tiltBound) return;
    el.dataset.tiltBound = "1";
    el.addEventListener("pointermove", e => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      el.style.transform = `perspective(800px) rotateY(${x*9}deg) rotateX(${-y*9}deg) translateY(-3px)`;
    });
    el.addEventListener("pointerleave", () => el.style.transform = "");
  });
}
renderWeights(); fillDuel(); renderDuel();
loadConcept(CONCEPTS.find(c => c.id === ranked[0].id));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }), { threshold:.1 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));
