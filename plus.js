(function(){
const $=id=>document.getElementById(id);if(!$("tpIncident"))return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function ranked(){return window.LabScoring.rank({theme:$("theme").value,track:$("track").value,hours:+$("hours").value,team:+$("team").value,demo:+$("demo").value,risk:+$("risk").value})}
function renderIncident(){
 const id=$("tpIncident").value,inc=window.TitanPlus.INCIDENTS[id];
 $("tpSignal").textContent=inc.signal;
 inc.steps.forEach((s,i)=>{const sel=$("tpStep"+i);const keep=sel.value;
  sel.innerHTML=s.options.map((o,j)=>`<option value="${j}">${esc(o[0])}</option>`).join("");
  sel.value=keep&&+keep<s.options.length?keep:"0";$("tpStepLabel"+i).firstChild.textContent=s.q+" ";});
 const r=window.TitanPlus.incidentScore(id,[0,1,2].map(i=>+$("tpStep"+i).value));
 $("tpIncidentOut").innerHTML=`<b>${esc(r.grade)} · ${r.score}/100</b>\n`+r.rows.map(x=>`• ${esc(x.pick)} (${x.points})`).join("\n");
 $("tpIncidentBar").style.width=r.score+"%";$("tpReceipt").value=r.receipt;
}
function renderCapacity(){
 const r=window.TitanPlus.capacity({rows:+$("tpRows").value,traffic:+$("tpTraffic").value,rowKb:+$("tpRowKb").value,retention:+$("tpRetention").value,index:$("tpIndex").checked});
 $("tpCapacityOut").innerHTML=`<b>${r.gb} GB now · +${r.monthlyGb} GB a month · fill in ${r.monthsToFill} months</b>\nQuery latency model: ${r.latencyMs} ms${r.saving?` · index saves about ${r.saving} ms`:""}\n${esc(r.lever)}`;
 $("tpCapacityBar").style.width=Math.min(100,r.gb)+"%";
}
function fillConcepts(){
 const names=window.LabScoring.CONCEPTS.map(c=>c.name);
 ["tpConcept","tpCompareA","tpCompareB"].forEach((id,i)=>{const sel=$(id);const keep=sel.value;
  sel.innerHTML=names.map(n=>`<option>${esc(n)}</option>`).join("");sel.value=names.includes(keep)?keep:names[i===2?1:0];});
}
function renderSprint(){
 const r=window.TitanPlus.sprint({concept:$("tpConcept").value,hours:+$("tpSprintHours").value,team:+$("tpSprintTeam").value});
 $("tpSprintOut").innerHTML=`<b>${esc(r.concept)} · ${r.hours}h · team of ${r.team}</b>\n`+
  r.blocks.map(b=>`• ${esc(b.name)}: ${b.hours}h`).join("\n")+
  `\nCut first: ${esc(r.cutList.join(", "))}\nDemo script: ${esc(r.script)}`;
}
function renderWeights(){
 const weights={Creativity:+$("tpWCreative").value,Technical:+$("tpWTechnical").value,Practical:+$("tpWPractical").value,"Theme fit":+$("tpWTheme").value,Buildable:+$("tpWBuild").value,Demo:+$("tpWDemo").value};
 const r=window.TitanPlus.rerank(ranked(),weights);
 $("tpWeightOut").innerHTML=r.map((x,i)=>`${i+1}. <b>${esc(x.name)}</b> · ${x.weighted}`).join("\n");
}
function renderCompare(){
 const all=ranked(),a=all.find(x=>x.name===$("tpCompareA").value)||all[0],b=all.find(x=>x.name===$("tpCompareB").value)||all[1];
 const rows=a.parts.map((p,i)=>`<div class="plus-bar-row"><span>${esc(p.label)}</span><span class="plus-meter"><i style="width:${p.value}%"></i></span><b>${p.value.toFixed(0)}</b></div>
 <div class="plus-bar-row"><span></span><span class="plus-meter"><i style="width:${b.parts[i].value}%"></i></span><b>${b.parts[i].value.toFixed(0)}</b></div>`).join("");
 $("tpCompareOut").innerHTML=`<b>${esc(a.name)} ${a.total.toFixed(1)} vs ${esc(b.name)} ${b.total.toFixed(1)}</b>\nFirst bar is ${esc(a.name)}, second is ${esc(b.name)}.\n<div class="plus-bars">${rows}</div>`;
}
$("tpIncident").addEventListener("change",renderIncident);
[0,1,2].forEach(i=>$("tpStep"+i).addEventListener("change",renderIncident));
$("tpCopyReceipt").addEventListener("click",async e=>{await navigator.clipboard.writeText($("tpReceipt").value);e.target.textContent="Copied";setTimeout(()=>e.target.textContent="Copy recovery receipt",1400)});
["tpRows","tpTraffic","tpRowKb","tpRetention","tpIndex"].forEach(id=>$(id).addEventListener("input",renderCapacity));
["tpConcept","tpSprintHours","tpSprintTeam"].forEach(id=>$(id).addEventListener("input",renderSprint));
["tpWCreative","tpWTechnical","tpWPractical","tpWTheme","tpWBuild","tpWDemo","theme","track","hours","team","demo","risk"].forEach(id=>$(id)?.addEventListener("input",()=>{renderWeights();renderCompare()}));
["tpCompareA","tpCompareB"].forEach(id=>$(id).addEventListener("change",renderCompare));
$("tpExport").addEventListener("click",()=>{
 const data={exportedAt:new Date().toISOString(),ranking:ranked().map(x=>({name:x.name,total:x.total,parts:x.parts})),incident:$("tpReceipt").value};
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
 a.download="titanlab-plus.json";a.click();URL.revokeObjectURL(a.href);});
fillConcepts();renderIncident();renderCapacity();renderSprint();renderWeights();renderCompare();
})();
