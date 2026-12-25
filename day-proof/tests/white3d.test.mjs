import assert from "node:assert";
import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../styles.css", import.meta.url), "utf8");
assert.ok(html.includes('id="proofCube"'), "solid cube present");
for (const face of ["face-front","face-right","face-left","face-back","face-top","face-bottom"])
  assert.ok(html.includes(face), face + " present");
assert.ok(html.indexOf("proofCube") < html.indexOf("feature-row"), "cube before feature row, first screen");
for (const cls of ["icon-planner","icon-timeline","score-halo","float-chip"])
  assert.ok(html.includes(cls), cls + " present");
for (const token of ["preserve-3d","cubeTurn","cubeFloat","nodeTravel","haloSpin","prefers-reduced-motion"])
  assert.ok(css.includes(token), token + " in css");
assert.ok(!html.includes("\u2014") && !css.includes("\u2014"), "no em dash");
console.log("white3d ok");
