# WasteProof

Campus waste pickup proof map for the GNEC Hackathon 2027 Winter.

Collected is a claim. Prove it. WasteProof maps every campus bin, scores which ones need a crew today, builds the shortest sensible pickup route, and issues a receipt for each collection that anyone can recheck.

## Event fit, with the verify note

- Event: GNEC Hackathon 2027 Winter, working period 26 January to 26 March 2027.
- Theme found in research: UN SDG 13, Climate Action. WasteProof targets SDG 13 by cutting missed bins, wasted trips and unproven recycling claims.
- Prizes found in research: 700 USD cash split 400, 200 and 100, plus internship chances with GNEC linked partners.
- Eligibility needs a final check on the official event page before submission. The Devpost page summary says anyone with a passion for creating, while secondary listings describe it as students aged 13 and over, worldwide with standard exclusions. Do not submit until the official rules confirm who may enter.
- Other rules found in research: teams of at most five, a video of five minutes or less, code submitted as a ZIP, cross submissions not allowed, and intellectual property must be open source under an OSI licence. This repo carries an MIT licence for that reason.
- Work must be new. This folder is a build built ahead of the window for planning. Before any submission, confirm the new work rule on the official page and rebuild or declare prior work exactly as the rules require.

## What really works

- Urgency scoring per bin from fill level, hours since last collection and contamination.
- Route building with nearest neighbour plus 2-opt improvement, run live in the browser.
- A coverage aware route score that rewards serving urgent bins and penalises distance and misses.
- Collection receipts with a code computed from the receipt fields. Rechecking recomputes the code, so edited receipts fail.
- Verification flags: a collection only verifies when fill drops and weight is recorded, and early collections below 30 percent fill are questioned.
- Add your own bins, filter the list, tap map pins, and persist everything in localStorage.

## What it does not claim

- Seed bins are a sample campus, on the roadmap sensor data.
- CO2e figures use illustrative diversion factors for ranking. They are audit next release carbon accounting.
- The receipt hash is tamper evident, not a cryptographic signature, and the photo note is text, not image verification.
- No GPS tracking, crew accounts or server sync yet.

## Run it

Open `index.html` in a browser, or serve the folder with any static server. No build step and no dependencies.

## Test it

`node tests/core.test.js` runs 9 core tests covering urgency, routing, route scoring, receipt verification, tamper detection and summaries.

## Files

- `index.html`, `styles.css`, `app.js`: the interface, a tilted 3D campus map with animated route, hamburger menu that becomes an X, and word plus arrow menu links.
- `core.js`: pure logic shared by the browser and the tests.
- `RESEARCH.md`, `CHANGELOG.md`, `IDEAS.md`, `LESSONS.md`: research trail and build notes.
- `screenshots/`: desktop and mobile captures of this build.
