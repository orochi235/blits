## A backdated fade overstates its fade-in weight after two rises
- where: src/engine/time/clock.ts:104 (stalled)
- scenario: Cue a voice at mix time 0 with a 100 ms linear fade-in. Fade at 20, rise at 40, fade at 150, and rise at 160. Use 100 ms fade-outs and 10 ms rises so the voice survives and the second rise completes by 180. The second rise discards the 20–40 stall. At 180, `handle.fade({ at: 60, over: 300 })` freezes the fade-in factor at 0.6. The fade-in had climbed only 40 ms by time 60, so the factor should be 0.4.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: design
- cause: stall expiry assumes every future fade starts at or after the current mix time
- confidence: sure

## A ramp can report no forward crossing at the very time its clock reaches the target
- where: src/engine/time/clock.ts:397 (crossingWith)
- scenario: At clock time 0 with elapsed 100 and rate 7, ramp to -43 over 50 ms. The clock reaches elapsed 124.5 at its turn at 7 ms. The inverse computes the turn as `(7 / 50) * 50`, which rounds above 7, while the crossing check uses `(50 * 7) / 50`, exactly 7. The strict bound rejects the forward crossing and returns Infinity, so a forward crossing query can treat the reachable target as unreachable.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the inverse and its crossing bound evaluate the same turning point in different arithmetic orders
- confidence: sure

## A history window can prune motion stretches reached on a child's earlier clock
- where: src/engine/time/history-range.ts:10 (elapsedRange)
- scenario: An owned motion starts at owner time 0 at rate 1, then changes to rate 0.5 at owner time 100. At owner time 150 set the owner to rate -1 and ramp it to 1 over 400 ms. Sync across the entire ramp in one gap, as can happen after a slow frame. The owner bottoms at 50 and returns to 150, so both sampled endpoints leave the child on its newer clock. With a 400 ms history window, elapsedRange applies that clock to the entire owner range and gets a minimum of 75. A historical read at the turn selects the older stint and reads 50, so motion stretches ending between 50 and 75 are eligible for pruning while history can still need them.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one logged child clock is extrapolated across every owner time in the interval
- confidence: likely

## Legacy owned clock conversion makes later rate writes visible to earlier history reads
- where: src/engine/time/old-clocks.ts:74 (stintsGiven)
- scenario: In a 2.0.0 session, let an owner run past local time 150, run it back, and while it runs forward on its second pass write its child's rate at owner time 100. Page the voice with that clock and its earlier clock. After loading it, a historical clock lookup at owner time 150 on the first pass can select the second pass's rate, because both converted stints are considered written at negative infinity. The write should apply only from its mix time on, which the old controls log records.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/revive.ts, src/engine/voice/voice.ts
- size: design
- cause: conversion sets all owned stint write times to negative infinity
- confidence: likely

## Files read
src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
<!-- done: 4 findings, files read: 3 -->
