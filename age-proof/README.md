# AgeProof

Conditional prep prototype for MACHINE AGE, the 90 day global AI challenge running 1 Jan to 31 Mar 2027 with $10,000 cash across three winners ($5,000, $3,000, $2,000).

Eligibility warning: the official page describes worldwide participation regardless of educational background, while some listings describe students only above the legal age of majority, with companies excluded. Verify with the organizer before any registration. No signup, deploy or submission has been made from this prototype.

## What it does
AgeProof seals each AI project milestone into a hash chained evidence ledger across the 90 days. The super upgrade adds a tappable 90 day proof map, ledger filter and search, on device saving, proof health with week, type and stage coverage, next seal advice, a judge digest, proof pack download with verified import, and a share card generated from the live score. The hero seal, floating proof chips, tilt cards and spotlight entries carry the 3D motion, with reduced motion respected.

## Run it
Open index.html in a browser, or run: python3 -m http.server 8000
Then visit http://localhost:8000

## Test it
npm test

## Proof of functionality
- Hash chained entries sealed in the browser from core.js, saved on device
- Verification catches edited content and broken previous hash links
- Tamper test fails at the exact edited entry without touching the saved ledger
- 90 day proof map, completeness score with named gaps, five stage plan
- Proof health, next seal advice, judge digest, pack download and verified import
- Node tests cover chain, tamper, relink, scoring, map, coverage, filters and packs

## Honest limits
- Sample entries use example links, seeded for demo only
- The hash is a fast fingerprint for tamper evidence, not a blockchain or legal timestamp
- Eligibility stays conditional until the student wording is verified
- Saving is on this device only, no account or server sync

## Structure
index.html, styles.css, app.js, core.js, audit-fix.js, logos.css, logo.svg, tests/core.test.js, screenshots/
