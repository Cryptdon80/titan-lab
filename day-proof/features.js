(function(){"use strict";
var $=function(id){return document.getElementById(id)};
function tasks(){try{var p=JSON.parse(localStorage.getItem("dayproof-v1")||"{}");return p.tasks||[]}catch(e){return[]}}
function score(){var t=tasks();if(!t.length)return 0;var proved=t.filter(function(x){return x.done&&x.evidence}).length;var focus=t.reduce(function(a,x){return a+(x.focusMinutes||0)},0);var planned=t.reduce(function(a,x){return a+(x.plannedMinutes||0)},0)||1;return Math.min(100,Math.round((proved/t.length)*60+Math.min(1,focus/planned)*40))}
function renderScore(){var s=score();var ring=$("scoreRing");if(ring){ring.style.setProperty("--p",s);$("scoreNum").textContent=s+"%";$("scoreNote").textContent=s>=70?"Strong proof day. Seal and share the receipt.":s>=40?"Proof is building. Add evidence to open tasks.":"Ticked is not proved. Bank focus and attach evidence."}}
function renderSlots(){var start=($("planStart")||{}).value||"09:00";var parts=start.split(":");var mins=(+parts[0])*60+(+parts[1]||0);var list=tasks().slice(0,6);$("slotList").innerHTML=list.length?list.map(function(t){var h=String(Math.floor(mins/60)%24).padStart(2,"0"),m=String(mins%60).padStart(2,"0");var out='<div class="slot"><b>'+h+":"+m+'</b><span>'+t.title.replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})+" · "+t.plannedMinutes+' min</span></div>';mins+=t.plannedMinutes+10;return out}).join(""):'<p class="muted">Load the sample day or add a task.</p>'}
function receipt(){var el=$("paperBody");return el?el.textContent:"DayProof receipt"}
function download(name,text,type){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
document.addEventListener("DOMContentLoaded",function(){
renderScore();renderSlots();
document.querySelectorAll(".checklist input").forEach(function(c){c.addEventListener("change",function(){var done=document.querySelectorAll(".checklist input:checked").length;$("checkNote").textContent=done+" of 4 evidence checks ready."})});
document.querySelectorAll("[data-preset]").forEach(function(b){b.addEventListener("click",function(){var title=$("tTitle");if(title){title.value=b.getAttribute("data-preset");title.dispatchEvent(new Event("input",{bubbles:true}));document.getElementById("today").scrollIntoView({behavior:"smooth"})}})});
var ps=$("planStart");if(ps)ps.addEventListener("change",renderSlots);
var ex=$("exportTxt");if(ex)ex.addEventListener("click",function(){download("dayproof-receipt.txt",receipt(),"text/plain");$("exportNote").textContent="Receipt downloaded as text."});
var ej=$("exportJson");if(ej)ej.addEventListener("click",function(){download("dayproof-day.json",JSON.stringify({exportedAt:new Date().toISOString(),score:score(),tasks:tasks()},null,2),"application/json");$("exportNote").textContent="Day exported as JSON."});
var sh=$("shareBtn");if(sh)sh.addEventListener("click",function(){if(navigator.share){navigator.share({title:"DayProof receipt",text:receipt()})}else if(navigator.clipboard){navigator.clipboard.writeText(receipt());$("exportNote").textContent="Receipt copied for sharing."}});
setInterval(function(){renderScore();renderSlots()},3000);
});
})();
