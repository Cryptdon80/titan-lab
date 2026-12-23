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
if (typeof module !== "undefined") module.exports = { CONCEPTS, simulate, rankConcepts, sensitivity, clamp };
