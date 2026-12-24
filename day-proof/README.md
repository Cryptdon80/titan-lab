# DayProof

A productivity receipt tool for the 12 Days of AI hackathon, AI for Productivity track.

Busy is a claim. Show the day. DayProof turns a to do list into evidence: plan the task, run a real focus block, attach one honest line of proof, and the day seals itself into a hash chained receipt you can copy and send.

## Event fit, with the conditional note

- Event: 12 Days of AI, hosted by Westwood High School AI Club. Joined already, per the build queue.
- Deadline: plan around 13 January 2027 as the safer date. Public listings disagree between 13 and 14 January, so verify the exact close and timezone on the official page.
- Track: AI for Productivity, covering education, work and everyday efficiency.
- Cash is unconfirmed. Listings headline a large prize valuation, but the detail found is mostly certificates, memberships, course licences and sponsored rewards, with additional cash prizes described as to be announced. This build is conditional: do not count it toward any cash target until the official rules confirm a cash split.
- Eligibility also needs a check. Listings describe high school and college entrants aged 13 and over. Confirm entrant eligibility on the official rules before submitting.
- Distinctness: DayProof is not a reskin of any submitted build. It grades proof behind tasks and chains a day into one receipt, which no earlier build does.

## What really works

- A working focus timer that banks real elapsed minutes onto the selected task.
- Proof scoring from completion, evidence quality and focus against plan. A bare tick scores low on purpose.
- A hash chained evidence timeline. Each entry carries the previous entry code, editing or deleting history breaks verification at that point.
- A copyable day receipt with totals, per task proof grades and a head code.
- Category and next step suggestions from transparent local rules, with the matched words shown as the reason.
- Tasks persist in localStorage. A sample day loads first so judges see the idea in seconds.

## What it does not claim

- No AI model is called in this build. Suggestions are local rules and are labelled as such. Adding a model later must keep the same honesty about what it decides.
- Evidence is self reported. DayProof makes it structured, graded and tamper evident, not independently witnessed.
- The hash chain proves order and detects edits. It is not a cryptographic signature and does not prove the evidence is true.
- No accounts, sync or calendar import yet.

## Run it

Open `index.html` in a browser, or serve the folder with any static server. No build step and no dependencies.

## Test it

`node tests/core.test.js` runs 9 core tests covering categorisation, proof scoring, chain verification, tamper and deletion detection, summaries and receipt text.

## Files

- `index.html`, `styles.css`, `app.js`: the interface, a tilted 3D paper receipt beside a dark focus workspace, hamburger menu that becomes an X, menu words with small arrows.
- `core.js`: pure logic shared by the browser and the tests.
- `RESEARCH.md`, `CHANGELOG.md`, `IDEAS.md`, `LESSONS.md`: research trail and build notes.
- `screenshots/`: desktop and mobile captures of this build.

## Super 2026-12-24

- Timebox planner: task lines with minutes become a timed schedule with breaks, finish time and a copyable plan.
- Proof forecast: planned minutes, expected focus and evidence type grade the block before it happens. Forecast only, not evidence.
- Menu: single burger, every menu link closes before the jump and stays closed after scrolling to the top, Escape and outside taps close, aria-expanded and aria-hidden stay in sync.
- Tests: node tests/super.test.mjs covers the new tools, cache busting and page hygiene, alongside the existing core tests.

## Features 2026-12-24
Bento first screen with live proof score ring, evidence checklist, preset next blocks, export and share. Day proof planner turns tasks into timed blocks, phone receipt preview, JSON export. Sample day labelled sample.
