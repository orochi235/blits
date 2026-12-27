## Two copies of blits reject sharing a motion on the same ink channel
- where: src/values/motion/laws/spaces.ts:132 (spaceOf)
- scenario: In one realm, load two copies of blits as in test/values/motion/copies.test.ts. Build two mixes, one with each copy, over the same kit with an ink() channel. Cue the same four-axis spring on both while the first voice is still active. Each engine recognizes the channel as hue-space but returns its own HUE object, so the second cue throws that the channel differs even though both cues use the very same channel. Both cues should be compatible. The packed ink adapter has the same per-copy identity problem when each mix uses its own equivalent vec kit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-copy stock space identity
- confidence: sure

## A lossy reflection can return the incoming velocity at the second impact
- where: src/values/motion/laws/closed.ts:327 (reflected)
- scenario: Release a glide from 1 at 20/3 units per second with bounds [0, 1], ms: 1000, edge: { reflect: 0.3 }, and settle: 0. The first reflection at release sends it left at 2 units per second. Read it at 1000 * Math.log(2), when the traveled distance from that first wall is exactly 1. The logarithmic crossing count is 0.9999999999999998 before flooring, so the read reports velocity -1 at the left wall. Once the coast reaches that wall the velocity should be +0.3, consistent with the inclusive collision check for the first reflection.
- evidence: read
- severity: low
- fix:
- size: function
- cause: flooring an unverified crossing count
- confidence: sure

## The undamped axis landing check rules out a reachable threshold contact
- where: src/values/motion/laws/landing-bound.ts:89 (stillPhase)
- scenario: Call solveSpring with from: [7], to: [0], velocity: [17], stiffness: 1, damping: 0, and settle: 13. The position and velocity can both reach magnitude 13 together. The raw closed-form sample at 5107.180100084452 ms gives about -12.999999999999998 and 13, which pass the actual settle check. But Math.hypot rounds the amplitude so acos(13 / amplitude) exceeds asin(13 / amplitude), making the analytic check reject every phase. solveSpring.landsIn(0) returns Infinity and the run never snaps. This is a rejection by the analytic check even at a readable settling sample, independent of any sampling step.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inverse-trig endpoints round apart at threshold contact
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/spaces.ts

<!-- done: 3 findings, files read: 5 -->
