## An owned stateful patch can freeze at an earlier backward crossing
- where: src/engine/time/origin.ts:284 (ownedRunBack)
- scenario: A stateful looping child starts at owner time 100 and freezes before its start. Probe at mix time 150 while the owner reads 150. Set the owner's rate to -1 at 200, +1 at 350, and -1 at 450, with no more probes until 550. The owner crosses 100 backward at 300 and 500. The bisection's first sample at 350 is already below 100, so it discards the interval containing 500 and freezes the child's state at 300. The final step should run to the last crossing at 500.
- evidence: read
- severity: medium
- size: function
- cause: bisection assumes a single crossing in the stepping interval
- confidence: sure

## A leaf remap can hide the actual direction of a turning voice
- where: src/engine/time/owner.ts:236 (heading)
- scenario: Cue a one-pass voice with `rate: -1`, `seek: 200`, and a fixed-source remap with window `[50, 50]` and length 100. Immediately ramp its rate to +1 over 400 ms and probe 20 ms later. Its elapsed time is still above 100 and decreasing, so the pass is still ahead and should be hidden. The remap's zero slope makes `heading` report zero, and `hidesPastAt` falls back to the ramp's overall classification, which reports neither direction. The patch is shown before its pass.
- evidence: read
- severity: medium
- size: line
- cause: applies a leaf's source remap to the direction of its own elapsed clock
- confidence: sure

## A backdated child fade refits its span using the wrong clock
- where: src/engine/time/span-clock.ts:91 (readingAt)
- scenario: Start a span at rate 1 with a live child and another queued behind it. At mix time 200 set the span rate to 2, then call the live child's `fade({ at: 150, over: 0 })`. Retirement refits the surviving queue from mix time 150. The span actually read 150 there, but the refit reads 100 by extrapolating backward from the new rate anchor. This uses the wrong remaining budget and can place the queued child 50 span ms too early.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: retroactive refit reads the current clock across a rate change
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 3 findings, files read: 3 -->
