import assert from 'node:assert';import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('features.js','utf8');
for(const x of ['scoreRing','Evidence checklist','Timed blocks','exportTxt','shareBtn','Sample day loaded','slotList','styles.css?v=white3d1224','white.js?v=white3d1224'])assert(html.includes(x),x);
assert(js.includes('navigator.share'));assert(js.includes('dayproof-receipt.txt'));
assert(!html.includes('—'),'no em dash');
console.log('features tests passed');
