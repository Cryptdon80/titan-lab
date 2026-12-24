import assert from 'node:assert';
import fs from 'node:fs';
const h = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const c = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const j = fs.readFileSync(new URL('../white.js', import.meta.url), 'utf8');
const s = fs.readFileSync(new URL('../super.js', import.meta.url), 'utf8');

assert.ok(h.includes('styles.css?v=white3d1224') && h.includes('white.js?v=white3d1224'), 'white assets wired');
assert.ok(!/tracker|gallery|godly|orbit/i.test(h + c + j), 'no rejected style layers');
assert.ok(h.indexOf('class="brand"') < h.indexOf('id="burger"'), 'brand left, burger after it');
assert.ok(/\.burger\{[^}]*margin-left:auto/.test(c), 'burger top right standard');
assert.ok(!h.includes('burger-label') && !h.includes('>My proof</a>'), 'no menu pill, no My proof pill');
assert.ok(c.includes('--bg:#ffffff') && c.includes('--soft:#f4f6f8') && c.includes('--blue:#1d5cff'), 'white soft grey blue');
assert.ok(!/#c8f542|#f6f3ea|lime|cream/i.test(c), 'no lime or cream');
const hero = h.slice(h.indexOf('class="hero"'), h.indexOf('class="check-strip"'));
for (const x of ['Planner', 'Timeline', 'Proof score', 'miniPlanner', 'miniTimeline', 'scoreRing', 'receiptCard'])
  assert.ok(hero.includes(x), 'first screen has ' + x);
assert.ok(c.includes('perspective:1100px') && c.includes('preserve-3d'), 'subtle 3D stage');
assert.ok(j.includes('rotateX') && j.includes('rotateY') && j.includes('pointermove'), 'receipt tilt');
for (const id of ['today', 'focus', 'planner', 'timeline', 'super-tools', 'proof', 'scoreRing', 'exportTxt', 'shareBtn', 'slotList', 'timelineList', 'paperBody', 'taskForm'])
  assert.ok(h.includes(`id="${id}"`), id);
for (const href of ['#today', '#focus', '#planner', '#timeline', '#super-tools', '#proof'])
  assert.ok(h.includes(`href="${href}"`), href);
assert.ok(s.includes('initMenu') && !s.includes('initOrbit'), 'menu ownership, no orbit tiles');
assert.ok(!h.includes('—'), 'no em dash');
console.log('white tests pass');
