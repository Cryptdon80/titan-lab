# BeyondLab

Prep prototype for Build Beyond Hackathon. Labelled prep on purpose: the event window is 1 to 15 Mar 2027, the prize is $5,000 to one winner, and no signup, deploy or submission has been made from this prototype.

## What it does
BeyondLab ranks six concept directions by reach, time saved, novelty, feasibility and confidence, then stress tests the chosen concept in a live impact simulator with low, base and high sensitivity cases. A decision brief can be copied for the March build pick.

## Run it
Open index.html in a browser, or run: python3 -m http.server 8000
Then visit http://localhost:8000

## Test it
npm test

## Proof of functionality
- Six concepts scored by one shared engine in core.js
- Live sliders recompute active users, annual hours, value, payback, risk and verdict
- Sensitivity cases on every run
- Decision brief export to clipboard
- Node tests cover ranking, clamping and sensitivity order

## Honest limits
- Numbers are modelled assumptions, not measured user data
- Final concept locks only when the March window and rules are confirmed
- One winner only, so effort stays capped until the window opens

## Structure
index.html, styles.css, app.js, core.js, tests/core.test.js, screenshots/
