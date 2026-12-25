import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require("../plus.js");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../plus.css", import.meta.url), "utf8");
const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");

// Following header: fixed, not sticky, overflow clip root cause fixed.
assert.ok(css.includes("header.top{position:fixed"), "header fixed follows scroll");
assert.ok(css.includes("html,body{overflow-x:clip}"), "overflow clip, sticky breaker removed");
assert.ok(css.includes(".scroll-progress"), "scroll progress present");
assert.ok(css.includes("header.top .burger{display:grid!important"), "burger always visible");
assert.ok(app.includes('burger.classList.toggle("open", open)'), "burger icon syncs to X");
assert.ok(app.includes('menu.setAttribute("aria-hidden"'), "menu aria syncs");
assert.ok(html.includes('id="proofCube"'), "3D cube preserved");
assert.ok(html.includes('id="studio"'), "studio section present");
for (const id of ["rescueOut","gradeOut","vaultList","reflectOut","cardBtn"])
  assert.ok(html.includes('id="' + id + '"'), id + " present");
assert.ok(!html.includes("nav15"), "old tab nav removed, burger header restored");
assert.ok(!html.includes("\u2014") && !css.includes("\u2014"), "no em dash");

// Rescue replan fits and names cuts.
const tasks = [
  { title: "A", plannedMinutes: 50, focusMinutes: 0, done: false },
  { title: "B", plannedMinutes: 60, focusMinutes: 0, done: false },
  { title: "C", plannedMinutes: 25, focusMinutes: 20, done: true }
];
const plan = P.rescuePlan(tasks, 60, "steady");
assert.equal(plan.keep.length, 1);
assert.equal(plan.cut.length, 1);
assert.ok(plan.used <= 60, "plan fits minutes left");
assert.equal(P.rescuePlan([], 60, "steady").keep.length, 0);

// Evidence grader rewards artefact, number and banked focus.
const strong = P.gradeEvidence("Chapter 4 notes done, scored 17 of 20, file saved", 48, 50);
const weak = P.gradeEvidence("done", 0, 50);
assert.ok(strong.score >= 85, "strong evidence scores strong, got " + strong.score);
assert.ok(weak.score < 35, "weak evidence scores claim only, got " + weak.score);
assert.ok(weak.tips.length >= 2, "weak evidence gets tips");

// Streak counts consecutive saved days.
assert.equal(P.streak([{date:"2026-12-25"},{date:"2026-12-24"},{date:"2026-12-22"}], "2026-12-25"), 2);
assert.equal(P.streak([{date:"2026-12-24"}], "2026-12-25"), 1);
assert.equal(P.streak([], "2026-12-25"), 0);
assert.ok(P.reflectionText("Shipped", "Start small", "Revise 25", "Today").includes("Win: Shipped"));
// Theme switch before burger, dark readable, menu icons, proof copy.
assert.ok(html.indexOf('id="themeToggle"') < html.indexOf('id="burger"'), "theme switch before burger");
assert.ok(html.includes("dayproof-theme"), "theme persisted");
assert.ok(css.includes('html[data-theme="dark"]'), "dark theme present");
assert.ok(css.includes(".theme-toggle{margin-left:auto"), "switch pushed right, burger rightmost");
assert.equal((html.match(/menu-ico/g) || []).length, 7, "seven distinct menu icons");
assert.ok(html.includes("Proof and roadmap") && html.includes("How the chain works"), "professional proof section");
console.log("plus ok");
