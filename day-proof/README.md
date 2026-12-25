# DayProof

A receipt for your day. Plan the task, bank real focus, attach one honest line of evidence, and DayProof seals it into a hash chained receipt you can copy, download or share.

Built for the 12 Days of AI hackathon, AI for Productivity track.

## What runs here

- A working focus timer that banks real elapsed minutes onto the selected task.
- Proof scoring from completion, evidence quality and focus against plan. A bare tick grades as claim only.
- A hash chained evidence timeline. Each entry carries the previous entry code, and one tap verification rebuilds the chain in order.
- A copyable day receipt with totals, per task proof grades and a head code, plus text download, JSON export and share.
- Planner with timed blocks and breaks, timebox planner, and a proof forecast for planned blocks.
- Proof studio: rescue replan from open tasks, evidence grader with tips, week vault with streak, reflection copy, and a share card PNG.
- Category and next step suggestions from transparent local rules, with the matched words shown as the reason.
- Tasks, vault days and theme choice persist in this browser. A sample day loads first so the idea reads in seconds, then your own tasks replace it.
- White design with a solid 3D receipt cube, a following header with theme switch before the burger, and a readable dark mode.

## Proof and roadmap

Proof in the product: timer, scoring, grader, chain verification and receipt export all run from the same task data, and the core logic is covered by automated Node tests.

Roadmap: accounts and sync, calendar import, read only receipt links for a teacher or mentor, weekly receipts chaining seven day head codes, and evidence attachments with previews.

## Run it

Open `index.html` in a browser, or serve the folder with any static server. No build step and no dependencies.

## Test it

`npm test` runs the core, super, features, white, white3d and plus suites.

## Files

- `index.html`, `styles.css`, `plus.css`: white design, solid 3D receipt cube, following header, dark mode, proof studio.
- `app.js`, `features.js`, `white.js`, `super.js`, `plus.js`: interface wiring, planner, menu, plan tools, studio tools and theme.
- `core.js`: pure scoring, chain, summary and receipt logic shared by the browser and the tests.
- `logo.svg`: DayProof mark, also the favicon.
- `tests/`: Node test suites.
