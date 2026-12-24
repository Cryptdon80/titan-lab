import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const S=require("../super.js");

const t=S.timeboxPlan({start:"09:00",breakMins:10,tasks:"Revise, 45\nQuestions, 30"});
assert.equal(t.rows.length,2);assert.equal(t.rows[0].end,"09:45");assert.equal(t.finish,"10:25");assert.equal(t.focusMins,75);
assert.equal(S.timeboxPlan({start:"09:00",breakMins:5,tasks:"no minutes here"}).rows.length,0);
const f=S.proofForecast({planned:45,bankPct:100,evidence:"link",done:"yes"});
assert.equal(f.score,100);
assert.ok(S.proofForecast({planned:45,bankPct:100,evidence:"none",done:"yes"}).score<70);

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
assert.ok(html.includes("super.css?v=features1224"),"super css cache bust");
assert.ok(html.includes("super.js?v=features1224"),"super js cache bust");
assert.ok(html.includes('id="super-tools"'),"tools section present");
assert.ok(html.includes('href="#super-tools"'),"menu links to tools");
assert.ok(!html.includes("\u2014"),"no em dash in page");
assert.ok(!/Send\semail/.test(html),"no email pill in page");
console.log("dayproof super tests passed");
