# Proof of functionality

## Automated tests
Command: node --test tests/core.test.js
Result on 23 December 2026: 9 passed, 0 failed.
Coverage: SHA-256 known vectors plus comparison with Node crypto, canonical JSON key order independence, model filtering and score ordering, sentiment direction, embedding determinism and unit length, refusal to fake large model output, receipt verification, tamper failure with escrow verdict, Merkle root sensitivity, and garbage receipt handling.

## Manual checks to repeat in the browser
1. Open index.html. The hero cube rotates in 3D, the node network animates, and cards tilt on hover.
2. On a narrow screen, tap the hamburger. It turns into an X and the menu shows words with arrows.
3. In Marketplace, filter by embed-lite and search for Lagos. Rankings and scores update.
4. Run a job with the default prompt. A receipt appears with badge proof verified, and the ledger Merkle root changes.
5. Click Tamper test. The verdict says the proof failed and escrow would stay locked.
6. Click Use latest receipt in Verify. Every check passes. Edit one character in the JSON and verify again. It fails.
7. Download the receipt JSON and paste it back into Verify. It still passes, because verification recomputes from the content.

## Proof and roadmap
Demo nodes and escrow. Local models are small by design. No Nosana, Arweave, wallet, chain or payment integration in this build. Screenshots in screenshots/ were captured from the local build with headless Chromium.
