## Rebasing a ramp to rest can make its exact endpoint unreachable
- where: src/engine/time/clock.ts:434 (rebaseWith)
- scenario: Sync a bare mix at host time 0, call `ramp(0, 100)` from rate 1, then sync at host time 7 and call `when(50)`. The original clock reaches mix time 50 at host time 100, but the query rebases the ramp in Pace.timeAhead. The rebased ramp stops at 49.99999999999999, so `when(50)` returns Infinity.
- evidence: read
- severity: medium
- size: function
- cause: rebasing recomputes the stopping position with different rounding
- confidence: sure

## Legacy owned-voice conversion turns a saved seek into an ordinary clock write
- where: src/engine/time/old-clocks.ts:85 (stintsGiven)
- scenario: In a 2.0.0 session with a history store, seek a playing child from elapsed 100 to 400 with a state rebuild. When reading back the child's paged controls, the earlier and current clocks straddle the seek and have different rebuild generations. Conversion sets both sought flags to false and both soughtBy values to -Infinity. The clock still jumps, but changesOf reports an ordinary clock write and lastJump cannot detect the seek across an intermediate elapsed time.
- evidence: read
- severity: medium
- size: function
- cause: conversion discards discontinuity and rebuild metadata when assembling owned stints
- confidence: sure

## A history-length change can leave the same-frame motion horizon stale
- where: src/engine/time/history-range.ts:34 (leastRead)
- scenario: Probe one subject of a motion voice that has a ramp at mix time 500 with historyMs set to 400, then set historyMs to 100 and probe a different subject at 500 without syncing. The public setter does not advance the mix's frame. The second probe reuses the minimum from mix time 100 through 500 and can retain motion stretches that precede the new window starting at 400. It should calculate its pruning horizon over the shortened window.
- evidence: read
- severity: low
- size: function
- cause: cached minimum keyed by frame and window end only
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 3 findings, files read: 4 -->
