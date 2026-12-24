import assert from 'node:assert';import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('features.js','utf8');
for(const x of ['scoreRing','Evidence checklist','Day proof planner','exportTxt','shareBtn','Sample day loaded','slotList','features.css','menu-close-fix.js'])assert(html.includes(x),x);
assert(js.includes('navigator.share'));assert(js.includes('dayproof-receipt.txt'));
assert(!html.includes('—'),'no em dash');
console.log('features tests passed');
