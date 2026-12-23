
import {createRequire} from "node:module";import assert from "node:assert";
const require=createRequire(import.meta.url);const S=require("./scoring.js");
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;console.log("ok -",m)};
ok(S.CONCEPTS.length>=5,"at least five concepts shortlisted");
const base={theme:"",track:"general",hours:36,team:1,demo:7,risk:5};
const r=S.rank(base);ok(r.length===S.CONCEPTS.length,"rank returns every concept");
ok(r.every((x,i)=>i===0||r[i-1].total>=x.total),"ranking is sorted descending");
ok(r.every(x=>x.total>=0&&x.total<=100),"totals stay within 0 to 100");
ok(r.every(x=>x.parts.length===6),"each concept exposes six score parts");
const themed=S.rank({...base,theme:S.CONCEPTS[0].keywords.join(" ")});
ok(themed.find(x=>x.id===S.CONCEPTS[0].id).fit>70,"matching theme words raise theme fit");
const rushed=S.rank({...base,hours:8}),roomy=S.rank({...base,hours:72});
ok(roomy[0].total>=rushed[0].total,"more build hours never hurt the top score");
const again=S.rank(base);ok(JSON.stringify(again)===JSON.stringify(r),"scoring is deterministic");
console.log(`\n${n} tests passed`);
