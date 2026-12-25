# NodeProof

Decentralized AI inference proof marketplace build. Conditional build for the HackerNoon Decentralize AI Hackathon. See docs/RESEARCH.md for why it is labelled conditional.

## What is real here
- Pure JavaScript SHA-256, verified against known vectors and Node crypto in tests.
- Canonical JSON hashing, so receipt verification does not depend on key order.
- Two small models that actually run in the browser: sentiment-v1 (lexicon model) and embed-lite (deterministic hashed embedding).
- Node scoring and ranking with published weights: price 30%, latency 20%, reputation 25%, proof rate 25%.
- Receipt sealing, re-verification, tamper challenge, and a Merkle root over the receipt ledger.
- Receipt export as JSON.

## What is demo data, said plainly
- The six GPU nodes, their prices, latency, stake and proof rates are seed listings, on the roadmap providers.
- Escrow is a described rule, not a contract. No wallet, chain or payment is touched.
- llama-3-8b and mistral-7b are listed for the production design and are not run locally. The code returns an explicit unavailable-locally result instead of faking output.
- Receipts live in browser session storage only.

## Production path
Nosana for decentralized GPU execution, Arweave for permanent receipt storage, and a staking plus escrow contract that releases payment only when a receipt verifies. That integration is on the roadmap in this build.

## Run it
Open index.html in a browser, or serve the folder:
python3 -m http.server 8000
Then visit http://localhost:8000

## Test it
node --test tests/core.test.js
9 tests, covering hashing, canonicalisation, ranking, inference, embeddings, receipt verification, tampering, Merkle root and garbage input.

## Structure
- index.html, css/style.css, js/app.js: sleek 3D interface, rotating proof cube, animated node network, tilt cards, hamburger that turns into an X.
- js/core.js: all logic, shared between browser and Node tests. No dependencies, no CDN.
- tests/core.test.js, docs/RESEARCH.md, docs/PROOF.md, screenshots/

## Super 2026-12-24

- Verified job budget: gross cost, expected verified receipts, cost per verified and jobs needed for a target, from sample price inputs. No payment is touched.
- Receipt SLA checker: latency, proof rate and reputation tested against thresholds you set, on an editable sample profile.
- Menu: single burger, every menu link closes before the jump and stays closed after scrolling to the top, Escape and outside taps close, aria-expanded and aria-hidden stay in sync.
- Tests: node tests/super.test.mjs covers the new tools, cache busting and page hygiene, alongside the existing core tests.
