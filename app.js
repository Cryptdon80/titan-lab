
const $=id=>document.getElementById(id);
const burger=$("burger"),menu=$("menu"),scrim=$("scrim");
function setMenu(open){menu.classList.toggle("open",open);burger.classList.toggle("open",open);scrim.classList.toggle("show",open);document.body.classList.toggle("menu-open",open);burger.setAttribute("aria-expanded",String(open));burger.setAttribute("aria-label",open?"Close menu":"Open menu")}
burger.addEventListener("click",()=>setMenu(!menu.classList.contains("open")));
scrim.addEventListener("click",()=>setMenu(false));
menu.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setMenu(false),true));
window.addEventListener("hashchange",()=>setMenu(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.classList.contains("open")){setMenu(false);burger.focus()}});
const tilt=$("tilt"),stage=$("stage");
if(tilt&&matchMedia("(pointer:fine)").matches&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
 tilt.addEventListener("mousemove",e=>{const r=tilt.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  tilt.style.transform=`rotateY(${x*14}deg) rotateX(${-y*12}deg) translateZ(0)`;
  tilt.style.setProperty("--mx",((x+.5)*100)+"%");tilt.style.setProperty("--my",((y+.5)*100)+"%");
  if(stage)stage.querySelectorAll(".chip3d").forEach((c,i)=>{const d=(i+1)*4;c.style.translate=`${-x*d}px ${-y*d}px`})});
 tilt.addEventListener("mouseleave",()=>{tilt.style.transform="";if(stage)stage.querySelectorAll(".chip3d").forEach(c=>c.style.translate="")})}
let selected=null,last=null;
function inputs(){return{theme:$("theme").value,track:$("track").value,hours:+$("hours").value,team:+$("team").value,demo:+$("demo").value,risk:+$("risk").value}}
function render(){
 const inp=inputs();$("hoursVal").textContent=inp.hours+"h";$("teamVal").textContent=inp.team;$("demoVal").textContent=inp.demo+"/10";$("riskVal").textContent=inp.risk+"/10";
 const ranked=window.LabScoring.rank(inp);last=ranked;
 if(!selected||!ranked.find(r=>r.id===selected))selected=ranked[0].id;
 $("rank").innerHTML=ranked.map((r,i)=>`<article class="concept ${i===0?"top":""}" data-id="${r.id}" tabindex="0" role="button" aria-label="Select ${r.name}">
 <div class="row"><div><span class="pill">#${i+1} ${r.tag}</span><h3>${r.name}</h3></div><div class="score">${r.total.toFixed(1)}</div></div>
 <p>${r.pitch}</p><div class="bar"><i style="width:${r.total}%"></i></div>
 <div class="mini">${r.parts.map(p=>`<div>${p.label}<b>${p.value.toFixed(0)}</b></div>`).join("")}</div>
 <p style="font-size:14px"><strong style="color:var(--ink)">Demo moment:</strong> ${r.demoMoment}<br><strong style="color:var(--ink)">Kill risk:</strong> ${r.killRisk}</p></article>`).join("");
 document.querySelectorAll(".concept").forEach(c=>{const pick=()=>{selected=c.dataset.id;render()};c.addEventListener("click",pick);c.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}})});
 const top=ranked[0],sel=ranked.find(r=>r.id===selected);
 $("heroScore").textContent=top.total.toFixed(1);$("heroPick").textContent=top.name;$("heroWhy").textContent=top.why;$("heroBar").style.width=top.total+"%";
 $("verdictTitle").textContent="Build "+sel.name+" in the event window";
 $("verdictBody").textContent=sel.why+" First move: "+sel.firstMove+" Fallback if it stalls: "+ranked.find(r=>r.id!==sel.id).name+". Proof and roadmap: rehearsal receipt first, fresh event repository at kickoff.";
}
["theme","track","hours","team","demo","risk"].forEach(id=>$(id).addEventListener("input",render));
document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{const p=JSON.parse(b.dataset.preset);Object.entries(p).forEach(([k,v])=>{if($(k))$(k).value=v});selected=null;render()}));
$("copyBtn").addEventListener("click",async()=>{const sel=last.find(r=>r.id===selected),inp=inputs();
 const text=`TITANLAB BRIEF.\nConcept: ${sel.name} (${sel.total.toFixed(1)}/100)\nTheme input: ${inp.theme||"not set"}\nTarget: ${inp.track}, ${inp.hours} build hours, team of ${inp.team}\nPitch: ${sel.pitch}\nDemo moment: ${sel.demoMoment}\nFirst move in window: ${sel.firstMove}\nKill risk: ${sel.killRisk}`;
 try{await navigator.clipboard.writeText(text);$("copyMsg").textContent="Copied."}catch(e){$("copyMsg").textContent=text}});
function gates(){const all=[...document.querySelectorAll(".gate")],done=all.filter(x=>x.checked).length;
 $("gateMsg").textContent=done===all.length?"All gates checked. Still reconfirm official rules at kickoff.":done+" of "+all.length+" gates checked."}
document.querySelectorAll(".gate").forEach(g=>g.addEventListener("change",gates));gates();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add("in")}),{threshold:.12});
document.querySelectorAll(".reveal").forEach(el=>io.observe(el));render();

/* Theme switch: light default, persisted, switch sits before Menu. */
(function(){
 const btn=$("themeToggle");if(!btn)return;
 function apply(dark){document.documentElement.dataset.theme=dark?"dark":"light";
  btn.setAttribute("aria-pressed",String(dark));
  btn.setAttribute("aria-label",dark?"Switch to light mode":"Switch to dark mode");}
 apply(document.documentElement.dataset.theme==="dark");
 btn.addEventListener("click",()=>{const dark=document.documentElement.dataset.theme!=="dark";
  apply(dark);try{localStorage.setItem("titanlab-theme",dark?"dark":"light")}catch(e){}});
})();
