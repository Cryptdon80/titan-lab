// Prep concept scoring engine. Deterministic, no network, no submission code.
(function(root){
const CONCEPTS=[
 {
  "id": "index-doctor",
  "name": "Index Doctor",
  "tag": "Database diagnosis",
  "pitch": "Paste a slow query shape and get a visual diagnosis: where the scan hurts, which index would help, and a before and after cost story a beginner can follow.",
  "keywords": [
   "database",
   "query",
   "sql",
   "index",
   "performance",
   "postgres"
  ],
  "creativity": 84,
  "technical": 88,
  "practical": 92,
  "design": 86,
  "demoWow": 88,
  "pivot": 80,
  "hoursNeeded": 30,
  "complexity": 7,
  "risk": 6,
  "tracks": [
   "database",
   "general"
  ],
  "demoMoment": "Watch a full table scan collapse into an index lookup with the cost bars shrinking.",
  "killRisk": "Claiming real database internals. Label the cost model as a teaching simulator.",
  "firstMove": "Build the cost model and seeded tables before any parser."
 },
 {
  "id": "rollback-rehearsal",
  "name": "Rollback Rehearsal",
  "tag": "DevOps fire drill",
  "pitch": "A deploy goes wrong in a safe simulator. The player must spot the bad release, roll back, and prove recovery, scored on time and blast radius.",
  "keywords": [
   "devops",
   "deploy",
   "rollback",
   "incident",
   "reliability",
   "release"
  ],
  "creativity": 92,
  "technical": 84,
  "practical": 88,
  "design": 90,
  "demoWow": 95,
  "pivot": 78,
  "hoursNeeded": 34,
  "complexity": 7,
  "risk": 6,
  "tracks": [
   "devops",
   "general",
   "pitch"
  ],
  "demoMoment": "Break production on purpose, then roll back live against the clock.",
  "killRisk": "Scope creep into real infrastructure. It is a rehearsal simulator, proudly.",
  "firstMove": "Script one incident with three decision points and a recovery receipt."
 },
 {
  "id": "schema-time-machine",
  "name": "Schema Time Machine",
  "tag": "Migration risk",
  "pitch": "Scrub through schema versions and see which migration breaks old code, locks a table, or loses data, with a safe order suggested.",
  "keywords": [
   "database",
   "schema",
   "migration",
   "devops",
   "data",
   "version"
  ],
  "creativity": 90,
  "technical": 90,
  "practical": 86,
  "design": 88,
  "demoWow": 86,
  "pivot": 76,
  "hoursNeeded": 38,
  "complexity": 8,
  "risk": 7,
  "tracks": [
   "database",
   "devops"
  ],
  "demoMoment": "Drag the timeline to the breaking migration and watch dependent queries turn red.",
  "killRisk": "Parsing arbitrary SQL. Support a defined subset and label it clearly.",
  "firstMove": "Define five migration types and the risk rules before the timeline UI."
 },
 {
  "id": "backup-fire-drill",
  "name": "Backup Fire Drill",
  "tag": "Restore readiness",
  "pitch": "Most backups are never tested. This scores restore readiness with a timed drill: find the snapshot, verify it, restore the one table that matters.",
  "keywords": [
   "backup",
   "restore",
   "database",
   "devops",
   "disaster",
   "reliability"
  ],
  "creativity": 86,
  "technical": 80,
  "practical": 94,
  "design": 84,
  "demoWow": 82,
  "pivot": 84,
  "hoursNeeded": 28,
  "complexity": 6,
  "risk": 5,
  "tracks": [
   "devops",
   "database",
   "general"
  ],
  "demoMoment": "Fail the first restore on a corrupt snapshot, then pass with the verified one.",
  "killRisk": "Sounding like a checklist. The timed drill and failure path carry it.",
  "firstMove": "Seed snapshots with one hidden corrupt file, then the drill flow."
 },
 {
  "id": "log-lighthouse",
  "name": "Log Lighthouse",
  "tag": "Signal in noise",
  "pitch": "A wall of logs becomes a lighthouse beam that sweeps for the few lines that explain an outage, grouped by cause with evidence pinned.",
  "keywords": [
   "logs",
   "observability",
   "devops",
   "incident",
   "monitoring",
   "debug"
  ],
  "creativity": 88,
  "technical": 86,
  "practical": 84,
  "design": 92,
  "demoWow": 90,
  "pivot": 72,
  "hoursNeeded": 36,
  "complexity": 8,
  "risk": 7,
  "tracks": [
   "devops",
   "pitch"
  ],
  "demoMoment": "Sweep ten thousand seeded log lines down to three pinned causes.",
  "killRisk": "Unproven intelligence claims. Show the grouping rules on screen.",
  "firstMove": "Seed a log storm with planted causes, then the sweep and pin flow."
 },
 {
  "id": "capacity-compass",
  "name": "Capacity Compass",
  "tag": "Database planning",
  "pitch": "Slide traffic, row size and retention, and see when a database fills, what it costs, and which lever buys the most time.",
  "keywords": [
   "database",
   "capacity",
   "scaling",
   "cost",
   "planning",
   "growth"
  ],
  "creativity": 78,
  "technical": 82,
  "practical": 90,
  "design": 88,
  "demoWow": 76,
  "pivot": 86,
  "hoursNeeded": 22,
  "complexity": 5,
  "risk": 4,
  "tracks": [
   "database",
   "general"
  ],
  "demoMoment": "Push traffic ten times higher and watch the fill date race toward today.",
  "killRisk": "Calculator territory. The fill date story and lever ranking keep it a product.",
  "firstMove": "Write the growth maths with unit tests, then one dramatic chart."
 }
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function themeFit(c,theme){
 const words=String(theme||"").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2);
 if(!words.length)return 55;
 let hits=0;words.forEach(w=>{if(c.keywords.some(k=>k.includes(w)||w.includes(k)))hits++});
 return clamp(38+62*(hits/words.length)+c.pivot*0.18,0,100);
}
function scoreOne(c,inp){
 const fit=themeFit(c,inp.theme);
 const buildability=clamp(100-Math.max(0,c.hoursNeeded-inp.hours)*2.4-(c.complexity-5)*3+(inp.team-1)*7,5,100);
 const demo=clamp(c.demoWow*0.72+inp.demo*2.8,0,100);
 const riskFit=clamp(100-Math.abs(c.risk-inp.risk)*8,10,100);
 const trackBoost=(c.tracks.includes(inp.track)?8:0);
 const parts=[
  {label:"Creativity",value:c.creativity},{label:"Technical",value:c.technical},
  {label:"Practical",value:c.practical},{label:"Theme fit",value:fit},
  {label:"Buildable",value:buildability},{label:"Demo",value:demo}];
 let total=c.creativity*.18+c.technical*.17+c.practical*.19+c.design*.12+fit*.14+buildability*.12+demo*.08;
 total=clamp((total+trackBoost*.35+(riskFit-70)*.04)*0.94-2,0,100);
 const why=total>=78?"Strong across the rubric with a demo judges can grasp in under a minute.":
  total>=68?"Credible pick. Protect the core loop and cut every side feature early.":
  "Risky under these inputs. Only pick it if the theme fit is unmistakable at kickoff.";
 return {...c,total,parts,why,fit,buildability};
}
function rank(inp){return CONCEPTS.map(c=>scoreOne(c,inp)).sort((a,b)=>b.total-a.total)}
const api={CONCEPTS,rank,scoreOne,themeFit};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.LabScoring=api;
})(typeof window!=="undefined"?window:globalThis);
