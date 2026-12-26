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
  if (day <= 14) return "Stage 1: Problem and build";
  if (day <= 35) return "Stage 2: Core system";
  if (day <= 56) return "Stage 3: Users and tests";
  if (day <= 77) return "Stage 4: Hardening";
  return "Stage 5: Demo and submission";
}
const SEED = [
  { day:1, type:"Build", title:"Problem locked", note:"Chose one painful workflow and wrote the 90 day plan.", link:"https://cryptdon80.github.io/titan-lab/age-proof/plan" },
  { day:9, type:"Demo", title:"First working slice", note:"Core flow runs end to end on sample data.", link:"https://cryptdon80.github.io/titan-lab/age-proof/demo-v1" },
  { day:24, type:"Test", title:"Core tests passing", note:"Unit tests cover the main scoring and failure paths.", link:"https://cryptdon80.github.io/titan-lab/age-proof/tests" },
  { day:41, type:"User", title:"Five user sessions", note:"Users completed the main task. Two friction points logged.", link:"https://cryptdon80.github.io/titan-lab/age-proof/users" },
  { day:63, type:"Build", title:"Hardened release", note:"Error states, empty states and export added.", link:"https://cryptdon80.github.io/titan-lab/age-proof/release" }
];
if (typeof module !== "undefined") module.exports = { hashString, createEntry, buildChain, verifyChain, proofScore, milestoneForDay, SEED };

/* Super upgrade 2026-12-23: proof map, health, next actions, pack import/export. */
const TYPES = ["Build", "Demo", "Test", "User", "Release"];
const STAGES = [
  { name: "Problem and build", from: 1, to: 14 },
  { name: "Core system", from: 15, to: 35 },
  { name: "Users and tests", from: 36, to: 56 },
  { name: "Hardening", from: 57, to: 77 },
  { name: "Demo and submission", from: 78, to: 90 }
];
function dayMap(entries){
  const map = Array.from({ length: 90 }, (_, i) => ({ day: i + 1, count: 0, types: [] }));
  for (const e of entries){
    const cell = map[Math.min(90, Math.max(1, e.day)) - 1];
    cell.count++; if (!cell.types.includes(e.type)) cell.types.push(e.type);
  }
  return map;
}
function coverageStats(entries){
  const typeCounts = {}; for (const t of TYPES) typeCounts[t] = 0;
  for (const e of entries) if (typeCounts[e.type] !== undefined) typeCounts[e.type]++;
  const weeks = new Set(entries.map(e => Math.min(12, Math.floor((e.day - 1) / 7))));
  const days = entries.map(e => e.day).sort((a, b) => a - b);
  let longestGap = 0;
  for (let i = 1; i < days.length; i++) longestGap = Math.max(longestGap, days[i] - days[i - 1]);
  const stages = STAGES.map(s => ({ ...s, sealed: entries.filter(e => e.day >= s.from && e.day <= s.to).length }));
  return {
    typeCounts,
    missingTypes: TYPES.filter(t => !typeCounts[t]),
    weeksCovered: weeks.size, weeksTotal: 13,
    longestGap, lastDay: days.length ? days[days.length - 1] : 0,
    linked: entries.filter(e => e.link).length,
    stages
  };
}
function nextActions(entries){
  const c = coverageStats(entries), s = proofScore(entries), out = [];
  for (const t of c.missingTypes)
    out.push({ type: t, title: "Seal your first " + t.toLowerCase() + " proof", detail: "No " + t + " entry in the ledger yet. Judges score what they can open, so link the real thing." });
  const unlinked = entries.length - c.linked;
  if (unlinked > 0)
    out.push({ type: "Build", title: "Add links to " + unlinked + " sealed " + (unlinked === 1 ? "entry" : "entries"), detail: "Entries without evidence links read as claims. Attach the demo, repo, test run or session note." });
  if (c.longestGap > 14)
    out.push({ type: "Build", title: "Close the " + c.longestGap + " day proof gap", detail: "A long silent stretch weakens the 90 day story. Seal one dated checkpoint inside it if real work happened then." });
  const emptyStage = c.stages.find(st => st.sealed === 0 && st.from <= Math.max(c.lastDay, 1));
  if (emptyStage)
    out.push({ type: "Demo", title: "Stage with no proof: " + emptyStage.name, detail: "Days " + emptyStage.from + " to " + emptyStage.to + " have nothing sealed. One sealed checkpoint beats a perfect story." });
  if (c.lastDay < 78)
    out.push({ type: "Release", title: "Plan the day 78 to 90 finish", detail: "Final demo, proof pack export and submission live in stage 5. Book the recording slot before day 78." });
  if (!out.length)
    out.push({ type: "User", title: "Proof pack is complete. Get one more user", detail: "Score " + s.score + " with no named gaps. Fresh user proof is the highest value seal left." });
  return out.slice(0, 4);
}
function filterEntries(entries, type, query){
  const q = String(query || "").trim().toLowerCase();
  return entries.filter(e =>
    (!type || type === "All" || e.type === type) &&
    (!q || (e.title + " " + e.note + " " + e.type + " day " + e.day).toLowerCase().includes(q)));
}
function exportPack(entries){
  const s = proofScore(entries), v = verifyChain(entries);
  return { app: "AgeProof", version: 2, challenge: "MACHINE AGE prep, 1 Jan to 31 Mar 2027",
    score: s.score, grade: s.grade, chainValid: v.valid,
    head: entries.length ? entries[entries.length - 1].hash : null, entries };
}
function importPack(text){
  let data;
  try { data = JSON.parse(text); } catch (e) { return { ok: false, error: "That file is not valid JSON." }; }
  const list = Array.isArray(data) ? data : data.entries;
  if (!Array.isArray(list) || !list.length) return { ok: false, error: "No entries found in that pack." };
  for (const e of list)
    if (typeof e.day !== "number" || !e.type || !e.title || !e.hash || !e.prev)
      return { ok: false, error: "An entry is missing day, type, title or hash." };
  const v = verifyChain(list);
  if (!v.valid) return { ok: false, error: "Chain broken at entry " + (v.brokenIndex + 1) + ": " + v.reason + ". Import refused." };
  return { ok: true, entries: list };
}
function judgeDigest(entries){
  const s = proofScore(entries), c = coverageStats(entries), v = verifyChain(entries);
  return "AgeProof judge digest (build, MACHINE AGE 1 Jan to 31 Mar 2027)\n" +
    "Proof score " + s.score + "/100 (" + s.grade + "). Chain " + (v.valid ? "intact" : "BROKEN") +
    ". " + entries.length + " sealed entries across " + c.weeksCovered + " of 13 weeks, latest day " + c.lastDay + " of 90.\n" +
    entries.map((e, i) => (i + 1) + ". Day " + e.day + " [" + e.type + "] " + e.title + " - " + e.note + (e.link ? " " + e.link : "") + " (#" + e.hash.slice(0, 10) + ")").join("\n") +
    "\nGaps: " + (s.gaps.length ? s.gaps.join("; ") : "none") +
    "\nNote: sample links show the format. Add your evidence links before sharing. Hash is tamper evidence for the pack.";
}
if (typeof module !== "undefined") module.exports = { hashString, createEntry, buildChain, verifyChain, proofScore, milestoneForDay, SEED, TYPES, STAGES, dayMap, coverageStats, nextActions, filterEntries, exportPack, importPack, judgeDigest };
