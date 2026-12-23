# AgeProof

Conditional prep prototype for MACHINE AGE, the 90 day global AI challenge running 1 Jan to 31 Mar 2027 with $10,000 cash across three winners ($5,000, $3,000, $2,000).

Eligibility warning: the official page describes worldwide participation regardless of educational background, while some listings describe students only above the legal age of majority, with companies excluded. Verify with the organizer before any registration. No signup, deploy or submission has been made from this prototype.

## What it does
AgeProof seals each AI project milestone into a hash chained evidence ledger across the 90 days, verifies the chain, demonstrates tamper detection, scores proof completeness with named gaps, and exports a proof pack for the final submission.

## Run it
Open index.html in a browser, or run: python3 -m http.server 8000
Then visit http://localhost:8000

## Test it
npm test

## Proof of functionality
- Hash chained entries sealed in the browser from core.js
- Verification catches edited content and broken previous hash links
- Tamper test fails at the exact edited entry
- Completeness score with named gaps and five stage plan
- Proof pack export to clipboard
- Node tests cover chain, tamper, relink and scoring

## Honest limits
- Sample entries use example links, seeded for demo only
- The hash is a fast fingerprint for tamper evidence, not a blockchain or legal timestamp
- Eligibility stays conditional until the student wording is verified

## Structure
index.html, styles.css, app.js, core.js, tests/core.test.js, screenshots/
