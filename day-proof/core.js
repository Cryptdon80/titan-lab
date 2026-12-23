// DayProof core logic. Pure functions, shared by the browser app and Node tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DayCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function hashString(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8).toUpperCase();
  }

  var RULES = [
    { category: "Study", words: ["study", "revise", "read", "chapter", "exam", "lecture", "notes", "homework", "essay", "maths", "math"] },
    { category: "Build", words: ["build", "code", "debug", "ship", "design", "prototype", "deploy", "write code", "app"] },
    { category: "Create", words: ["write", "draft", "edit", "video", "post", "draw", "record", "script"] },
    { category: "Admin", words: ["email", "pay", "form", "apply", "book", "reply", "organise", "organize", "plan"] },
    { category: "Health", words: ["run", "gym", "walk", "sleep", "stretch", "workout", "meditate"] }
  ];

  // Transparent local rules, labelled as such in the UI. No model is called.
  function categorise(title) {
    var t = " " + String(title || "").toLowerCase() + " ";
    var best = { category: "Focus", hits: [] };
    RULES.forEach(function (rule) {
      var hits = rule.words.filter(function (w) { return t.indexOf(w) >= 0; });
      if (hits.length > best.hits.length) best = { category: rule.category, hits: hits };
    });
    return best;
  }

  function nextStep(task) {
    if (task.done && !task.evidence) return "Add one line of evidence so this counts as proved, not just ticked.";
    if (task.done) return "Done and evidenced. Pick the next smallest task.";
    if ((task.focusMinutes || 0) === 0) return "Start a 25 minute focus block. Evidence comes after, not before.";
    if ((task.focusMinutes || 0) < (task.plannedMinutes || 25)) return "You have started. Finish this focus block before switching.";
    return "Planned focus is covered. Write the evidence line and close it.";
  }

  function evidenceScore(task) {
    // 0 to 100. Completion alone is worth little without evidence.
    var score = 0;
    if (task.done) score += 25;
    var ev = String(task.evidence || "").trim();
    if (ev.length >= 12) score += 30; else if (ev.length > 0) score += 12;
    if (/https?:\/\//.test(ev) || /\b(file|commit|page|chapter|score|sent|submitted)\b/i.test(ev)) score += 15;
    var planned = Math.max(1, Number(task.plannedMinutes) || 25);
    score += Math.round(clamp((Number(task.focusMinutes) || 0) / planned, 0, 1) * 30);
    return clamp(score, 0, 100);
  }

  function proofLabel(score) {
    if (score >= 85) return "Strong proof";
    if (score >= 60) return "Good proof";
    if (score >= 35) return "Weak proof";
    return "Claim only";
  }

  // Hash chained timeline: each entry carries the previous entry code, so
  // editing or deleting an earlier entry breaks every later check.
  function chainEntries(tasks) {
    var prev = "GENESIS";
    return tasks.slice().sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); })
      .map(function (task) {
        var score = evidenceScore(task);
        var code = "DP-" + hashString([prev, task.id, task.title, task.done, task.evidence || "", task.focusMinutes || 0, task.at].join("|"));
        var entry = Object.assign({}, task, { score: score, label: proofLabel(score), prev: prev, code: code });
        prev = code;
        return entry;
      });
  }

  function verifyChain(entries) {
    var rebuilt = chainEntries(entries);
    for (var i = 0; i < entries.length; i++) {
      if (rebuilt[i].code !== entries[i].code || rebuilt[i].prev !== entries[i].prev) {
        return { ok: false, brokenAt: entries[i].title || entries[i].id,
          reason: "Chain breaks at this entry. It was edited, removed or reordered after issue." };
      }
    }
    return { ok: true, reason: "Every entry code matches its fields and the entry before it." };
  }

  function daySummary(tasks) {
    var entries = chainEntries(tasks);
    var done = entries.filter(function (t) { return t.done; });
    var proved = done.filter(function (t) { return t.score >= 60; });
    var focus = entries.reduce(function (s, t) { return s + (Number(t.focusMinutes) || 0); }, 0);
    var planned = entries.reduce(function (s, t) { return s + (Number(t.plannedMinutes) || 0); }, 0);
    return {
      tasks: entries.length, done: done.length, proved: proved.length,
      focusMinutes: focus, plannedMinutes: planned,
      focusRate: planned ? Math.round(clamp(focus / planned, 0, 1) * 100) : 0,
      proofRate: entries.length ? Math.round((proved.length / entries.length) * 100) : 0,
      avgScore: entries.length ? Math.round(entries.reduce(function (s, t) { return s + t.score; }, 0) / entries.length) : 0,
      headCode: entries.length ? entries[entries.length - 1].code : "DP-EMPTY"
    };
  }

  function receiptText(tasks, dateLabel) {
    var s = daySummary(tasks);
    var lines = ["DayProof receipt for " + dateLabel,
      "Tasks " + s.done + " of " + s.tasks + " done, " + s.proved + " with good or strong proof.",
      "Focus " + s.focusMinutes + " of " + s.plannedMinutes + " planned minutes (" + s.focusRate + " percent).",
      "Head code " + s.headCode + ". Editing any earlier entry breaks this code.", ""];
    chainEntries(tasks).forEach(function (t) {
      lines.push((t.done ? "[done] " : "[open] ") + t.title + " | " + t.category + " | proof " + t.score + " (" + t.label + ") | " + t.code);
      if (t.evidence) lines.push("  Evidence: " + t.evidence);
    });
    return lines.join("\n");
  }

  return { hashString: hashString, categorise: categorise, nextStep: nextStep,
    evidenceScore: evidenceScore, proofLabel: proofLabel, chainEntries: chainEntries,
    verifyChain: verifyChain, daySummary: daySummary, receiptText: receiptText };
});
