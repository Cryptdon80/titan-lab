# WaitlistLedger

The queue is only fair if the people in it are real.

WaitlistLedger is a fairness layer for community launches with scarce spots:
volunteer cohorts, nonprofit programs, school clubs and youth project launches.
It dedupes inboxes, scores every signup for farm behaviour with named reasons,
caps referral boost twice, and keeps an append only decision ledger a reviewer
can audit and overrule.

## Honest status

Prototype built toward the Launchly Project Sprint, 27 January to 24 February
2027, 1,500 USD in prizes, theme social impact and community innovation.
Eligibility note: the sprint targets students aged 13 to 18, so confirm entry
eligibility on the official Devpost page before submitting anything.

- Everything runs in the browser. No server, database or email is sent.
- Device and network ids are simulated signals in the demo. Production needs
  a fingerprint service plus server side rate limits.
- No double opt in confirmation yet. That is the next trust layer.

## Run it

Open `index.html` in any browser. No build step, no dependencies, works offline.

Demo flow: join the queue, then use the cheat buttons. A plus tag duplicate
keeps the first place. A disposable inbox scores high and holds no place. Self
referral earns zero credit. Then run the farm attack: 50 fake signups from one
device, all carrying the farmer referral code, and watch zero of them jump the
queue or pay out referral credit.

## Tests

```
node --test tests/core.test.js
```

10 tests cover identity normalization, dedupe, disposable plus honeypot
blocking, self referral denial, capped boost fairness, velocity scoring,
invite waves skipping held entries, human review, CSV parsing, ledger
tampering and honest stats.

## How the core works

- Identity: plus tags and Gmail dots collapse to one inbox, one ticket.
- Risk score 0 to 100 from named signals: disposable domain, plus tag, role
  inbox, generated looking name, honeypot, inhuman fill speed, same device
  repeats, network clusters, whole list velocity bursts, fake or self referral.
- Decision: under 35 verified, 35 to 69 held for human review, 70 plus blocked.
  Held and blocked entries hold no queue place.
- Referral credit flows only from a verified signup to a verified referrer.
  Boost is capped in total and can never overtake more than half the people
  who arrived before you, so a short queue front cannot be bought.
- Invite waves take verified people in order and skip everyone else.
- Every decision lands in a hash chained ledger. Edit history and
  verification fails. CSV import scoring and CSV export run locally.

## Sprint build order

1. Double opt in confirmation with hashed single use tokens.
2. Server side scoring with real device fingerprint and rate limits.
3. Organizer dashboard: waves, review queue, real share over time.
4. Public fairness page showing spots, verified count and rules, no emails.
5. Four minute demo video: real queue, farm attack, review release, invite wave.

## Files

- `index.html`, `styles.css`, `app.js`: the product surface, 3D ticket included.
- `core.js`: dedupe, scoring, queue and ledger logic, pure and testable.
- `tests/core.test.js`: automated tests.
- `screenshots/`: laptop and mobile captures.
- `RESEARCH.md`, `IDEAS.md`, `LESSONS.md`, `CHANGELOG.md`: working notes.
