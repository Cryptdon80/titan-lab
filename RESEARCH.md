# Research notes

Event: HackTitan. Checked 23 Dec 2026.

Universal winner pattern, applied here: does it work carries the heaviest weight in most rubrics, fit to the event challenge comes next, and presentation helps but never carries a thin build. For databases and DevOps, the memorable move is making invisible systems visible: cost bars, timelines, blast radius, recovery receipts.

## Sources
- HackTitan tracker listing: https://hackathontracker.com/hackathons/hacktitan-a65b8/ for dates, prize total and themes, checked 22 Dec 2026 by that source.
- HackTitan on StartupFunds: https://startupfunds.in/funding/hacktitan for the worldwide beginner friendly description and database plus DevOps focus.
- HackTitan eligibility summary: https://startupfunds.in/funding/hacktitan/faq for deadline and focus areas. Proof and roadmap: eligibility summary recorded from the official FAQ at check time.
- Hackathon judging rubric patterns: https://www.raptors.dev/hackathon-judging-rubric for universal weights across twelve recent rubrics.

## Concept shortlist
- **Index Doctor**: Paste a slow query shape and get a visual diagnosis: where the scan hurts, which index would help, and a before and after cost story a beginner can follow. Demo moment: Watch a full table scan collapse into an index lookup with the cost bars shrinking. Kill risk: Claiming real database internals. Label the cost model as a teaching simulator.
- **Rollback Rehearsal**: A deploy goes wrong in a safe simulator. The player must spot the bad release, roll back, and prove recovery, scored on time and blast radius. Demo moment: Break production on purpose, then roll back live against the clock. Kill risk: Scope creep into real infrastructure. It is a rehearsal simulator, proudly.
- **Schema Time Machine**: Scrub through schema versions and see which migration breaks old code, locks a table, or loses data, with a safe order suggested. Demo moment: Drag the timeline to the breaking migration and watch dependent queries turn red. Kill risk: Parsing arbitrary SQL. Support a small honest subset and label it.
- **Backup Fire Drill**: Most backups are never tested. This scores restore readiness with a timed drill: find the snapshot, verify it, restore the one table that matters. Demo moment: Fail the first restore on a corrupt snapshot, then pass with the verified one. Kill risk: Sounding like a checklist. The timed drill and failure path carry it.
- **Log Lighthouse**: A wall of logs becomes a lighthouse beam that sweeps for the few lines that explain an outage, grouped by cause with evidence pinned. Demo moment: Sweep ten thousand seeded log lines down to three pinned causes. Kill risk: Fake intelligence claims. Show the grouping rules on screen.
- **Capacity Compass**: Slide traffic, row size and retention, and see when a database fills, what it costs, and which lever buys the most time. Demo moment: Push traffic ten times higher and watch the fill date race toward today. Kill risk: Calculator territory. The fill date story and lever ranking keep it a product.
