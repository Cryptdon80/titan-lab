# Changelog

## 2026-12-23, prototype v1

- Dedupe by normalized inbox identity, plus tags and Gmail dots included.
- Velocity scoring with named reasons across device, network and list windows.
- Referral credit rules with double capped boost and self referral denial.
- Fair queue, invite waves that skip held and blocked entries, human review.
- Farm attack simulation: 50 fake signups, zero queue jumps, zero credit.
- CSV import scoring and CSV export, fully local.
- Hash chained decision ledger with tamper detection.
- Light ledger paper identity, 3D queue ticket hero, hamburger menu with word
  links and arrows, modern SVG icons.
- 10 automated tests passing. Laptop and mobile screenshots captured.
- Test caught a fairness bug before shipping: capped boost could still buy the
  front of a short queue, so boost now also cannot overtake more than half
  the people ahead of you.
