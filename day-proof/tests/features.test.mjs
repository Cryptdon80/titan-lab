import assert from 'node:assert';import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('features.js','utf8');
for(const x of ['scoreRing','Evidence checklist','Timed blocks','exportTxt','shareBtn','Sample day loaded','slotList','styles.css?v=night1225','white.js?v=night1225'])assert(html.includes(x),x);
assert(js.includes('navigator.share'));assert(js.includes('dayproof-receipt.txt'));
assert(!html.includes('\u2014'),'no em dash');
console.log('features tests passed');
