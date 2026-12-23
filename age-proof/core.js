"use strict";
function hashString(s){
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++){
    h1 ^= s.charCodeAt(i); h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ s.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8,"0") + h2.toString(16).padStart(8,"0");
}
function entryDigest(e){
  return hashString([e.prev, e.day, e.type, e.title, e.note, e.link].join("|"));
}
function createEntry(prevEntry, data){
  const e = {
    day: Math.min(90, Math.max(1, Math.round(Number(data.day) || 1))),
    type: String(data.type || "Build"),
    title: String(data.title || "Untitled milestone").trim(),
    note: String(data.note || "").trim(),
    link: String(data.link || "").trim(),
    prev: prevEntry ? prevEntry.hash : "GENESIS"
  };
  e.hash = entryDigest(e);
  return e;
}
function buildChain(items){
  const out = [];
  for (const item of items) out.push(createEntry(out[out.length - 1], item));
  return out;
}
function verifyChain(entries){
  for (let i = 0; i < entries.length; i++){
    const expectedPrev = i === 0 ? "GENESIS" : entries[i - 1].hash;
    if (entries[i].prev !== expectedPrev) return { valid:false, brokenIndex:i, reason:"Previous hash does not match" };
    if (entries[i].hash !== entryDigest(entries[i])) return { valid:false, brokenIndex:i, reason:"Entry content was changed after sealing" };
  }
  return { valid:true, brokenIndex:-1, reason:"Chain intact" };
}
function proofScore(entries){
  if (!entries.length) return { score:0, grade:"No proof yet", gaps:["Add a day 1 entry"] };
  const types = new Set(entries.map(e => e.type));
  const withLink = entries.filter(e => e.link).length;
  const days = entries.map(e => e.day);
  const spread = Math.max(...days) - Math.min(...days);
  const gaps = [];
  if (!types.has("Demo")) gaps.push("No demo proof yet");
  if (!types.has("Test")) gaps.push("No test proof yet");
  if (!types.has("User")) gaps.push("No user proof yet");
  if (withLink < entries.length) gaps.push((entries.length - withLink) + " entries have no link");
  if (spread < 30) gaps.push("Proof covers less than 30 days");
  let score = Math.round(
    Math.min(30, entries.length * 5) +
    Math.min(30, types.size * 7.5) +
    (withLink / entries.length) * 20 +
    Math.min(20, spread / 90 * 20)
  );
  score = Math.min(100, score);
  const grade = score >= 80 ? "Judge ready" : score >= 60 ? "Strong" : score >= 40 ? "Building" : "Thin";
  return { score, grade, gaps, types:[...types], spread };
}
function milestoneForDay(day){
  if (day <= 14) return "Stage 1: Problem and prototype";
  if (day <= 35) return "Stage 2: Core system";
  if (day <= 56) return "Stage 3: Users and tests";
  if (day <= 77) return "Stage 4: Hardening";
  return "Stage 5: Demo and submission";
}
const SEED = [
  { day:1, type:"Build", title:"Problem locked", note:"Chose one painful workflow and wrote the 90 day plan.", link:"https://example.com/plan" },
  { day:9, type:"Demo", title:"First working slice", note:"Core flow runs end to end on sample data.", link:"https://example.com/demo-v1" },
  { day:24, type:"Test", title:"Core tests passing", note:"Unit tests cover the main scoring and failure paths.", link:"https://example.com/tests" },
  { day:41, type:"User", title:"Five user sessions", note:"Users completed the main task. Two friction points logged.", link:"https://example.com/users" },
  { day:63, type:"Build", title:"Hardened release", note:"Error states, empty states and export added.", link:"https://example.com/release" }
];
if (typeof module !== "undefined") module.exports = { hashString, createEntry, buildChain, verifyChain, proofScore, milestoneForDay, SEED };
