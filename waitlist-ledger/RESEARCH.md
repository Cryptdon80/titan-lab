# Research notes, 2026-12-23

## The event

- Launchly Project Sprint runs 27 January to 24 February 2027 on Devpost,
  1,500 USD in prizes: 1,000 first, 500 second. Theme: social impact and
  community innovation. A video of four minutes or less is mandatory.
- Launchly connects student volunteers aged 13 to 18 with organizations, so
  the product angle is scarce community spots: volunteer cohorts, nonprofit
  programs, school clubs and youth project launches.
- Eligibility must be confirmed on the official page before submission.
  Source: launchlyapp.devpost.com.

## The problem

- Waitlists get gamed when position depends on referrals, access is scarce,
  or early spots carry rewards. Scripts submit the form with generated
  addresses and the attacker referral code.
- Two attack shapes dominate: scripted floods seconds apart, and manual self
  referral from the same device through private windows and VPNs. IP and
  email checks alone miss the second shape, the device stays constant.
- Fraud patterns cluster into same device signups, disposable email farms,
  velocity spikes and network clustering. Invisible defenses first, visible
  friction like CAPTCHA or double opt in only when fraud gets severe.
- Suspicious signups should still be recorded, but the referrer gets no
  credit. That single rule removes the profit from farming.
- Sources: pryntid.com waitlist bot guide, waitlister.me referral fraud
  detection and prevention guides.

## Design consequences

- Dedupe by normalized identity before anything else.
- Score with named reasons, decide verified, held or blocked, and let humans
  overrule the held lane.
- Referral credit only between verified people, boost capped twice.
- Decision ledger so an organizer can prove the queue was fair.
