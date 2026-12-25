import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const S=require("../super.js");

const b=S.jobBudget({jobs:500,tokens:800,price:0.4,rate:92,need:460});
assert.equal(b.verified,460);assert.equal(b.gross,160);assert.equal(b.submitForNeed,500);
assert.ok(S.jobBudget({jobs:100,tokens:1000,price:1,rate:50,need:80}).submitForNeed===160);
const s=S.slaCheck({latency:420,latencyTarget:600,proof:94,proofTarget:90,reputation:88,reputationTarget:80});
assert.equal(s.passed,3);
assert.equal(S.slaCheck({latency:900,latencyTarget:600,proof:50,proofTarget:90,reputation:10,reputationTarget:80}).passed,0);

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
assert.ok(html.includes("super.css?v=super1224"),"super css cache bust");
assert.ok(html.includes("super.js?v=super1224"),"super js cache bust");
assert.ok(html.includes('id="super-tools"'),"tools section present");
assert.ok(html.includes('href="#super-tools"'),"menu links to tools");
assert.ok(!html.includes("\u2014"),"no em dash in page");
assert.ok(!/Send\semail/.test(html),"no email pill in page");
console.log("nodeproof super tests passed");
