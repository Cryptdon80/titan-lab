// TitanLab Plus pure logic. Deterministic, local, no network.
(function(root){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const INCIDENTS={
 "bad-deploy":{name:"Bad deploy",signal:"Error rate jumps after release 2.4. Checkout latency triples.",steps:[
  {q:"First move?",options:[["Freeze deploys and pin the release",30],["Restart everything at once",5],["Wait for more data",12]]},
  {q:"Blast radius check?",options:[["Compare one healthy region with the bad release",30],["Read every log line by hand",8],["Blame the database first",4]]},
  {q:"Recovery proof?",options:[["Roll back, rerun the failing check, publish a receipt",40],["Say it looks fine now",6],["Close the incident with no test",0]]}]},
 "slow-query":{name:"Slow query",signal:"Orders page times out. One query scans the full table.",steps:[
  {q:"First move?",options:[["Capture the query shape and row count",30],["Add a bigger server",10],["Cache the whole page forever",6]]},
  {q:"Diagnosis?",options:[["Compare scan cost with an index lookup",30],["Guess a column and index it",12],["Delete old orders",0]]},
  {q:"Recovery proof?",options:[["Show before and after cost with the same seeded rows",40],["Claim it feels faster",5],["Ship with no measurement",0]]}]},
 "corrupt-backup":{name:"Corrupt backup",signal:"Restore drill fails checksum on the newest snapshot.",steps:[
  {q:"First move?",options:[["Quarantine the bad snapshot and keep the last verified one",30],["Overwrite it with a fresh copy",4],["Ignore the checksum",0]]},
  {q:"Restore path?",options:[["Restore the one critical table from the verified snapshot",30],["Restore everything blind",8],["Wait until morning",3]]},
  {q:"Recovery proof?",options:[["Run row counts and a checksum receipt after restore",40],["Open the app once and hope",7],["Mark the drill passed",0]]}]}
};
function incidentScore(id,picks=[]){
 const inc=INCIDENTS[id]||INCIDENTS["bad-deploy"];
 let score=0; const rows=inc.steps.map((s,i)=>{const pick=s.options[picks[i]]||s.options[0];score+=pick[1];return{q:s.q,pick:pick[0],points:pick[1]}});
 return{name:inc.name,signal:inc.signal,score,rows,grade:score>=90?"Clean recovery":score>=65?"Recovered with bruises":"Blast radius wins",
  receipt:"Incident: "+inc.name+"\nScore: "+score+"/100\n"+rows.map(r=>"- "+r.q+" "+r.pick+" ("+r.points+")").join("\n")};
}
function capacity({rows=2000000,traffic=3,rowKb=2,retention=12,index=false}={}){
 rows=clamp(+rows||0,1000,500000000);traffic=clamp(+traffic||1,0.1,50);rowKb=clamp(+rowKb||1,0.1,100);retention=clamp(+retention||12,1,120);
 const gb=rows*rowKb/1048576;
 const monthlyGb=gb*0.08*traffic;
 const monthsToFill=monthlyGb>0?clamp((100-gb)/monthlyGb,0,999):999;
 const scanMs=Math.round(rows/45000*traffic);
 const latencyMs=index?Math.max(4,Math.round(Math.log2(rows)*traffic)):scanMs;
 return{gb:Math.round(gb*100)/100,monthlyGb:Math.round(monthlyGb*100)/100,monthsToFill:Math.round(monthsToFill*10)/10,
  scanMs,latencyMs,saving:index?Math.max(0,scanMs-latencyMs):0,
  lever:index?"Index is doing the heavy lifting. Next lever is retention.":"Add the right index before buying storage."};
}
function sprint({concept="Concept",hours=40,team=1}={}){
 hours=clamp(+hours||40,4,200);team=clamp(+team||1,1,8);
 const blocks=[["Seeded failure first",0.16],["Core loop end to end",0.34],["Recovery receipt and proof",0.16],["Polish, icons and 3D check",0.12],["Demo video and writeup",0.14],["Submit buffer and link check",0.08]]
  .map(([name,share])=>({name,hours:Math.round(hours*share*10)/10,share}));
 return{concept,hours,team,blocks,cutList:["Second track","Accounts","Live external data","Settings page"],
  script:"0 to 15s: show the pain. 15 to 55s: break it live. 55 to 80s: recover and show the receipt. 80 to 90s: proof and roadmap."};
}
function rerank(ranked,weights={}){
 const w={Creativity:18,Technical:17,Practical:19,"Theme fit":14,Buildable:12,Demo:8,...weights};
 return ranked.map(r=>{const totalW=r.parts.reduce((s,p)=>s+(w[p.label]||10),0)||1;
  const weighted=r.parts.reduce((s,p)=>s+p.value*(w[p.label]||10),0)/totalW;
  return{...r,weighted:Math.round(weighted*10)/10}}).sort((a,b)=>b.weighted-a.weighted);
}
const api={INCIDENTS,incidentScore,capacity,sprint,rerank};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.TitanPlus=api;
})(typeof window!=="undefined"?window:globalThis);
