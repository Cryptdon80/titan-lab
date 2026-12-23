"use strict";
const CONCEPTS = [
  { id:"queuewise", name:"QueueWise", tag:"Clinic and campus queues that tell people when to actually arrive", people:4200, adoption:46, hours:2.4, cost:1800, confidence:72, novelty:78, feasibility:88, pain:"People lose half a day waiting without knowing their real turn." },
  { id:"receiptloop", name:"ReceiptLoop", tag:"Shared proof for rent, repairs and informal payments", people:6800, adoption:38, hours:1.6, cost:1400, confidence:68, novelty:84, feasibility:90, pain:"Payment disputes start because both sides keep different records." },
  { id:"studysprint", name:"StudySprint", tag:"Small study groups matched by topic, time and streak", people:9100, adoption:34, hours:3.1, cost:1100, confidence:61, novelty:66, feasibility:92, pain:"Students study alone because finding the right group takes too long." },
  { id:"foodbridge", name:"FoodBridge", tag:"Surplus food routed to nearby groups before it spoils", people:2600, adoption:52, hours:2.0, cost:2400, confidence:64, novelty:88, feasibility:74, pain:"Good food is thrown away streets away from people who need it." },
  { id:"fixlog", name:"FixLog", tag:"Building repairs tracked with photos, cost and sign off", people:1900, adoption:58, hours:4.2, cost:1600, confidence:76, novelty:72, feasibility:86, pain:"Tenants and landlords argue because repair history lives in chats." },
  { id:"skillswap", name:"SkillSwap", tag:"Neighbour skills exchanged with time credits and ratings", people:5400, adoption:29, hours:2.8, cost:900, confidence:55, novelty:81, feasibility:80, pain:"Useful skills sit unused in the same street or hostel." }
];
function clamp(v, lo, hi){ return Math.min(hi, Math.max(lo, Number(v) || 0)); }
function simulate(c, o){
  o = o || {};
  const people = clamp(o.people ?? c.people, 10, 100000);
  const adoption = clamp(o.adoption ?? c.adoption, 1, 95);
  const hours = clamp(o.hours ?? c.hours, 0.1, 20);
  const cost = clamp(o.cost ?? c.cost, 0, 50000);
  const confidence = clamp(o.confidence ?? c.confidence, 5, 98);
  const active = Math.round(people * adoption / 100);
  const monthlyHours = active * hours;
  const annualHours = Math.round(monthlyHours * 12);
  const valuePerHour = 6;
  const annualValue = Math.round(annualHours * valuePerHour);
  const paybackMonths = annualValue > 0 ? Math.max(0.1, cost / (annualValue / 12)) : 99;
  const reachScore = clamp(Math.log10(active + 1) / 5 * 100, 0, 100);
  const impact = Math.round(clamp(
    reachScore * 0.28 + clamp(hours / 5 * 100, 0, 100) * 0.22 +
    c.novelty * 0.18 + c.feasibility * 0.17 + confidence * 0.15, 0, 100));
  const risk = impact >= 75 && confidence >= 65 ? "Low" : impact >= 58 ? "Medium" : "High";
  const verdict = impact >= 78 ? "Build first" : impact >= 65 ? "Strong shortlist" : impact >= 52 ? "Test the pain first" : "Park it";
  return { id:c.id, name:c.name, people, adoption, hours, cost, confidence, active, annualHours, annualValue, paybackMonths: Math.round(paybackMonths * 10) / 10, impact, risk, verdict };
}
function rankConcepts(list){
  return (list || CONCEPTS).map(c => simulate(c)).sort((a,b) => b.impact - a.impact);
}
function sensitivity(c, o){
  const base = simulate(c, o);
  const low = simulate(c, Object.assign({}, o, { adoption: Math.max(1, base.adoption * 0.6), confidence: Math.max(5, base.confidence - 15) }));
  const high = simulate(c, Object.assign({}, o, { adoption: Math.min(95, base.adoption * 1.35), confidence: Math.min(98, base.confidence + 10) }));
  return { low, base, high };
}
const PRESETS = {
  cautious: { label:"Cautious", adoptionMul:0.55, hoursMul:0.7, costMul:1.4, confidenceAdd:-18 },
  base: { label:"Base", adoptionMul:1, hoursMul:1, costMul:1, confidenceAdd:0 },
  bold: { label:"Bold", adoptionMul:1.45, hoursMul:1.3, costMul:0.85, confidenceAdd:12 }
};
function applyPreset(c, key){
  const p = PRESETS[key] || PRESETS.base;
  return { people:c.people, adoption:clamp(c.adoption*p.adoptionMul,1,95),
    hours:clamp(c.hours*p.hoursMul,0.1,20), cost:Math.round(c.cost*p.costMul),
    confidence:clamp(c.confidence+p.confidenceAdd,5,98) };
}
function breakevenAdoption(c, o){
  o = o || {};
  const people = clamp(o.people ?? c.people, 10, 100000);
  const hours = clamp(o.hours ?? c.hours, 0.1, 20);
  const cost = clamp(o.cost ?? c.cost, 0, 50000);
  if (cost <= 0) return 0;
  const valuePerActiveYear = hours * 12 * 6;
  const neededActive = cost / valuePerActiveYear;
  return Math.round(clamp(neededActive / people * 100, 0, 100) * 10) / 10;
}
function tornado(c, o){
  const base = simulate(c, o);
  const rows = [
    ["Adoption", { adoption: Math.max(1, base.adoption*0.6) }, { adoption: Math.min(95, base.adoption*1.4) }],
    ["Hours saved", { hours: Math.max(0.1, base.hours*0.6) }, { hours: base.hours*1.4 }],
    ["People reached", { people: Math.max(10, base.people*0.5) }, { people: base.people*2 }],
    ["Confidence", { confidence: Math.max(5, base.confidence-20) }, { confidence: Math.min(98, base.confidence+15) }],
    ["Cost", { cost: base.cost*2 }, { cost: base.cost*0.5 }]
  ].map(([label, lo, hi]) => ({
    label,
    low: simulate(c, Object.assign({}, o, lo)).impact,
    high: simulate(c, Object.assign({}, o, hi)).impact,
    base: base.impact
  }));
  rows.forEach(r => r.swing = Math.abs(r.high - r.low));
  return rows.sort((a,b) => b.swing - a.swing);
}
function seededRandom(seed){
  let s = (seed >>> 0) || 1;
  return function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function monteCarlo(c, o, runs, seed){
  runs = clamp(runs || 400, 50, 5000);
  const rnd = seededRandom(seed || 20261223);
  const base = simulate(c, o);
  const impacts = [];
  for (let i=0;i<runs;i++){
    const jitter = () => 0.55 + rnd()*0.95;
    impacts.push(simulate(c, {
      people: base.people * jitter(),
      adoption: clamp(base.adoption * jitter(), 1, 95),
      hours: clamp(base.hours * jitter(), 0.1, 20),
      cost: base.cost * (0.7 + rnd()*0.8),
      confidence: clamp(base.confidence + (rnd()*36 - 18), 5, 98)
    }).impact);
  }
  impacts.sort((a,b)=>a-b);
  const at = q => impacts[Math.min(impacts.length-1, Math.floor(q*impacts.length))];
  const strong = impacts.filter(v => v >= 65).length;
  return { runs, p10:at(0.1), p50:at(0.5), p90:at(0.9),
    strongPct: Math.round(strong/impacts.length*100) };
}
function weightedRank(weights){
  const w = Object.assign({ reach:28, time:22, novelty:18, feasibility:17, confidence:15 }, weights || {});
  const total = Math.max(1, w.reach+w.time+w.novelty+w.feasibility+w.confidence);
  return CONCEPTS.map(c => {
    const r = simulate(c);
    const reachScore = clamp(Math.log10(r.active+1)/5*100,0,100);
    const score = Math.round((reachScore*w.reach + clamp(c.hours/5*100,0,100)*w.time +
      c.novelty*w.novelty + c.feasibility*w.feasibility + c.confidence*w.confidence)/total);
    return { id:c.id, name:c.name, score, impact:r.impact };
  }).sort((a,b)=>b.score-a.score);
}
function validationPlan(c){
  const r = simulate(c);
  return {
    concept: c.name,
    interviews: 12,
    landingTest: "One page, one promise, waitlist target " + Math.max(30, Math.round(r.active*0.02)) + " signups in 7 days",
    conciergeTest: "Serve the first 10 users by hand before automating anything",
    killCriteria: [
      "Fewer than 5 of 12 interviews name the pain unprompted",
      "Waitlist conversion under 8 percent from 300 targeted visits",
      "Concierge users do not return in week two",
      "Adoption needed to break even rises above " + Math.max(10, breakevenAdoption(c)*3) + " percent"
    ],
    buildSlice: "Smallest slice that delivers: " + c.tag
  };
}

if (typeof module !== "undefined") module.exports = { CONCEPTS, simulate, rankConcepts, sensitivity, clamp, PRESETS, applyPreset, breakevenAdoption, tornado, monteCarlo, weightedRank, validationPlan };
