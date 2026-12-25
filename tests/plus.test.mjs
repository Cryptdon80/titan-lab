import {createRequire} from "node:module";import assert from "node:assert";
import {readFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const P=require("../plus-core.js");const S=require("../scoring.js");
let n=0;const ok=(name,fn)=>{fn();n++;console.log("ok -",name)};
ok("best incident path scores clean recovery",()=>{
  for(const id of Object.keys(P.INCIDENTS)){
    const r=P.incidentScore(id,[0,0,0]);assert.equal(r.score,100);assert.match(r.receipt,/Score: 100/);}});
ok("bad incident path scores low",()=>{
  assert.ok(P.incidentScore("bad-deploy",[1,2,2]).score<20);});
ok("index cuts latency and capacity maths holds",()=>{
  const no=P.capacity({rows:5000000,traffic:3,index:false});
  const yes=P.capacity({rows:5000000,traffic:3,index:true});
  assert.ok(yes.latencyMs<no.latencyMs);assert.ok(yes.saving>0);assert.ok(yes.gb>0);});
ok("sprint blocks sum to hours with cut list",()=>{
  const r=P.sprint({concept:"Rollback Rehearsal",hours:40,team:1});
  assert.ok(Math.abs(r.blocks.reduce((s,b)=>s+b.hours,0)-40)<0.6);
  assert.ok(r.cutList.length>=3);assert.match(r.script,/90s|80 to 90/);});
ok("rubric rerank stays sorted",()=>{
  const ranked=S.rank({theme:"database devops",track:"general",hours:40,team:1,demo:7,risk:5});
  const r=P.rerank(ranked,{Demo:40,Practical:0});
  assert.ok(r.every((x,i)=>i===0||r[i-1].weighted>=x.weighted));});
ok("page keeps mega nav, 3D hero and titan studio",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.match(html,/data-nav="mega"/);assert.match(html,/chip3d/);
  assert.match(html,/id="studio"/);assert.match(html,/plus\.js/);
  assert.ok(!html.includes("\u2014"));});
console.log(`\n${n} plus tests passed`);
