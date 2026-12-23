(function(){
"use strict";
const C = window.NodeProofCore;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let ledger = [];
try { ledger = JSON.parse(sessionStorage.getItem("nodeproof-ledger") || "[]"); } catch(e){ ledger = []; }
let latest = ledger[ledger.length-1] || null;

// Hamburger to X
const burger = $("burger"), menu = $("menu");
burger.addEventListener("click", () => {
  const open = burger.classList.toggle("open");
  menu.hidden = !open;
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  burger.classList.remove("open"); menu.hidden = true; burger.setAttribute("aria-expanded","false");
}));

// Reveal on scroll
const revealEls = document.querySelectorAll(".reveal");
function checkReveal(){
  revealEls.forEach(el => {
    const r = el.getBoundingClientRect();
    if(r.top < window.innerHeight * 0.92 && r.bottom > 0) el.classList.add("in");
  });
}
if("IntersectionObserver" in window){
  const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }), {threshold:.08});
  revealEls.forEach(el => io.observe(el));
}
window.addEventListener("scroll", checkReveal, {passive:true});
window.addEventListener("resize", checkReveal);
checkReveal(); setTimeout(checkReveal, 300); setTimeout(checkReveal, 1200);

// 3D tilt
function tilt(el){
  el.addEventListener("pointermove", e => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left)/r.width - .5, y = (e.clientY - r.top)/r.height - .5;
    el.style.transform = "perspective(900px) rotateY("+(x*10)+"deg) rotateX("+(-y*10)+"deg) translateY(-3px)";
  });
  el.addEventListener("pointerleave", () => el.style.transform = "");
}
document.querySelectorAll(".tilt").forEach(tilt);

// Animated node network canvas
(function network(){
  const cv = $("net"); if(!cv) return;
  const ctx = cv.getContext("2d");
  const pts = Array.from({length:34}, (_,i)=>({x:Math.random()*cv.width,y:Math.random()*cv.height,vx:(Math.random()-.5)*.45,vy:(Math.random()-.5)*.45,r:i%7===0?3.4:2}));
  let t = 0;
  (function frame(){
    t += .012; ctx.clearRect(0,0,cv.width,cv.height);
    for(const p of pts){ p.x+=p.vx; p.y+=p.vy; if(p.x<0||p.x>cv.width)p.vx*=-1; if(p.y<0||p.y>cv.height)p.vy*=-1; }
    for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++){
      const a=pts[i],b=pts[j],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(d<125){ ctx.strokeStyle="rgba(124,199,255,"+(0.28*(1-d/125))+")"; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); }
    }
    for(const p of pts){ ctx.fillStyle="#38f2c2"; ctx.beginPath(); ctx.arc(p.x,p.y,p.r+Math.sin(t*3+p.x)*.5,0,7); ctx.fill(); }
    requestAnimationFrame(frame);
  })();
})();

const gpuIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="9" cy="12" r="2.6"/><path d="M15 10h4M15 14h4M6 7V4M11 7V4M16 7V4"/></svg>';

function renderNodes(){
  const model = $("model-filter").value, sort = $("sort").value, q = $("search").value.trim().toLowerCase();
  let rows = C.rankNodes(model || null);
  if(q) rows = rows.filter(n => (n.name+" "+n.region+" "+n.gpu+" "+n.models.join(" ")).toLowerCase().includes(q));
  if(sort==="price") rows.sort((a,b)=>a.pricePer1k-b.pricePer1k);
  if(sort==="latency") rows.sort((a,b)=>a.latencyMs-b.latencyMs);
  if(sort==="reputation") rows.sort((a,b)=>b.reputation-a.reputation);
  $("node-empty").hidden = rows.length > 0;
  $("node-cards").innerHTML = rows.map((n,i)=>`
    <article class="card">
      <div class="card-top"><div><h3>${esc(n.name)}</h3><div class="region">${esc(n.region)} · demo listing</div></div>
      <div class="score">${n.score.toFixed(1)}<small>SCORE</small></div></div>
      <div class="gpu">${gpuIcon}<span>${esc(n.gpu)} · ${n.vram} GB VRAM</span></div>
      <div class="bar" aria-hidden="true"><i style="width:${n.score}%"></i></div>
      <div class="metrics">
        <div><b>$${n.pricePer1k.toFixed(2)}</b><span>per 1k tokens</span></div>
        <div><b>${n.latencyMs} ms</b><span>listed latency</span></div>
        <div><b>${n.proofRate}%</b><span>proof pass rate</span></div>
        <div><b>${n.reputation}/100</b><span>reputation</span></div>
      </div>
      <p class="models">Models: ${esc(n.models.join(", "))}<br>Stake listed: ${n.stake} units · Uptime: ${n.uptime}%</p>
      <button class="btn btn-small ${i===0 && sort==="score" ? "btn-primary" : ""}" data-pick="${esc(n.id)}">${i===0 && sort==="score" ? "Use top ranked node" : "Use this node"}</button>
    </article>`).join("");
  document.querySelectorAll("[data-pick]").forEach(btn => btn.addEventListener("click", () => {
    $("job-node").value = btn.dataset.pick;
    document.getElementById("run").scrollIntoView({behavior:"smooth"});
    $("job-hint").textContent = "Node selected: " + btn.dataset.pick + ". Run the job to seal a receipt.";
  }));
  document.querySelectorAll(".card").forEach(tilt);
  // Keep job node select in sync with ranked order for the chosen model
  const current = $("job-node").value;
  const ranked = C.rankNodes($("job-model").value);
  $("job-node").innerHTML = ranked.map(n=>`<option value="${esc(n.id)}">${esc(n.name)} · ${esc(n.region)} · score ${n.score.toFixed(1)} · $${n.pricePer1k.toFixed(2)}/1k</option>`).join("");
  if(ranked.some(n=>n.id===current)) $("job-node").value = current;
}
["model-filter","sort","search"].forEach(id => $(id).addEventListener("input", renderNodes));
$("job-model").addEventListener("change", renderNodes);

function outputSummary(r){
  if(!r || !r.output) return "-";
  if(r.output.kind==="sentiment") return r.output.label + " (" + r.output.score + ")";
  if(r.output.kind==="embedding") return "8d vector";
  return r.output.kind;
}
function renderLedger(){
  $("stat-receipts").textContent = String(ledger.length);
  $("merkle-root").textContent = C.merkleRoot(ledger.map(r=>r.receiptHash));
  $("ledger-body").innerHTML = ledger.length ? ledger.map((r,i)=>`
    <tr><td><code>${esc(r.jobId)}</code></td><td>${esc(r.nodeId)}</td><td>${esc(r.model)}</td>
    <td>${esc(outputSummary(r))}</td><td>$${Number(r.estimatedCostUsd).toFixed(6)}</td>
    <td><code>${esc(r.receiptHash.slice(0,18))}...</code></td>
    <td><button class="btn btn-small" data-verify-row="${i}">Verify</button></td></tr>`).join("")
    : '<tr><td colspan="7">No receipts yet. Run a job above.</td></tr>';
  document.querySelectorAll("[data-verify-row]").forEach(b => b.addEventListener("click", () => {
    $("verify-input").value = JSON.stringify(ledger[Number(b.dataset.verifyRow)], null, 2);
    runVerify();
    document.getElementById("verify").scrollIntoView({behavior:"smooth"});
  }));
  try { sessionStorage.setItem("nodeproof-ledger", JSON.stringify(ledger)); } catch(e){}
}
function showLatest(){
  const has = !!latest;
  $("download-receipt").disabled = !has; $("copy-receipt").disabled = !has; $("tamper").disabled = !has;
  if(!has) return;
  $("receipt-out").textContent = JSON.stringify(latest, null, 2);
  const v = C.verifyReceipt(latest);
  const badge = $("receipt-badge");
  badge.textContent = v.ok ? "proof verified" : "proof failed";
  badge.className = "badge " + (v.ok ? "ok" : "bad");
  $("float-hash").textContent = latest.receiptHash.slice(0,22) + "...";
}

$("job-form").addEventListener("submit", e => {
  e.preventDefault();
  const nodeId = $("job-node").value, model = $("job-model").value, prompt = $("job-prompt").value.trim();
  if(!prompt){ $("job-hint").textContent = "Add a prompt first. Empty jobs do not get receipts."; return; }
  const node = C.NODES.find(n=>n.id===nodeId);
  if(!node){ $("job-hint").textContent = "No listed node supports that model. Pick another model."; return; }
  latest = C.createReceipt({ nodeId, model, prompt, pricePer1k: node.pricePer1k,
    nonce: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,8) });
  ledger.push(latest);
  $("tamper-verdict").textContent = "";
  showLatest(); renderLedger();
  $("job-hint").textContent = "Sealed " + latest.jobId + " on " + node.name + ". Verify it below, then try the tamper test.";
});
$("sample-negative").addEventListener("click", () => {
  $("job-model").value = "sentiment-v1"; renderNodes();
  $("job-prompt").value = "This is slow, broken and risky. A fake unverified scam.";
});
$("download-receipt").addEventListener("click", () => {
  if(!latest) return;
  const blob = new Blob([JSON.stringify(latest,null,2)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = latest.jobId + "-receipt.json"; a.click(); URL.revokeObjectURL(a.href);
});
$("copy-receipt").addEventListener("click", async () => {
  if(!latest) return;
  try { await navigator.clipboard.writeText(JSON.stringify(latest,null,2)); $("tamper-verdict").textContent = "Receipt copied."; }
  catch(e){ $("tamper-verdict").textContent = "Copy blocked by the browser. Use Download JSON instead."; }
});
$("tamper").addEventListener("click", () => {
  if(!latest) return;
  const r = C.challengeNode(latest, true);
  $("tamper-verdict").textContent = "Tamper test: output was altered after sealing. " + r.verdict;
});

function runVerify(){
  const raw = $("verify-input").value.trim();
  const badge = $("verify-badge");
  if(!raw){ $("checks").innerHTML = "<li>Paste a receipt first.</li>"; badge.textContent="waiting"; badge.className="badge"; return; }
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch(e){
    $("checks").innerHTML = '<li class="fail"><span class="mark">x</span><div>That is not valid JSON.<small>'+esc(e.message)+'</small></div></li>';
    badge.textContent = "invalid"; badge.className = "badge bad"; return;
  }
  const r = C.verifyReceipt(parsed);
  $("checks").innerHTML = r.checks.map(c=>'<li class="'+(c.ok?"pass":"fail")+'"><span class="mark">'+(c.ok?"&#10003;":"x")+'</span><div>'+esc(c.name)+(c.note?'<small>'+esc(c.note)+'</small>':'')+'</div></li>').join("");
  badge.textContent = r.ok ? "proof holds" : "proof failed";
  badge.className = "badge " + (r.ok ? "ok" : "bad");
}
$("verify-btn").addEventListener("click", runVerify);
$("verify-latest").addEventListener("click", () => {
  if(!latest){ $("checks").innerHTML = "<li>No receipt yet. Run a job first.</li>"; return; }
  $("verify-input").value = JSON.stringify(latest, null, 2); runVerify();
});
$("clear-ledger").addEventListener("click", () => {
  ledger = []; latest = null;
  $("receipt-out").textContent = "Run a job and the sealed receipt will appear here.";
  $("receipt-badge").textContent = "none yet"; $("receipt-badge").className = "badge";
  $("float-hash").textContent = "run a job to seal one";
  showLatest(); renderLedger();
});

$("stat-nodes").textContent = String(C.NODES.length);
renderNodes(); renderLedger(); showLatest();
// Judge friendly demo link: index.html?demo=1 runs one real local job and verifies it.
if(new URLSearchParams(location.search).get("demo") === "1"){
  document.body.classList.add("demo");
  if(!latest){
    $("job-form").dispatchEvent(new Event("submit", {cancelable:true}));
    $("verify-input").value = JSON.stringify(latest, null, 2); runVerify();
  }
  if(location.hash){
    const target = document.querySelector(location.hash);
    if(target) setTimeout(() => target.scrollIntoView({behavior:"instant", block:"start"}), 60);
  }
}
})();
