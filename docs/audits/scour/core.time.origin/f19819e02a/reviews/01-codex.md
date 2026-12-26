## Restoring an arc's pose hold leaves the enter voice on a clock written after the hold point
- where: src/engine/time/span-clock.ts:20 (unfit)
- scenario: Give an arc an enter part with duration 100 ms, a longer enter patch, no active part, and an open hold. Start a long fade during enter so the enter patch plays past 100 ms. Change the enter voice's rate at owner time 150 ms, then raise the arc while that fade is still in progress. Raising restores the enter voice's stop at 100 ms. The voice samples at 100 ms, but unfit still selects its stint using the owner's raw reading above 150 ms, so the held pose is evaluated by extrapolating the new rate backward. It should use the stint that applies at 100 ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stint selection bypasses the pose hold
- confidence: sure

## Clock trimming can erase a delay first reached between two owner seeks in one frame
- where: src/engine/time/trim.ts:207 (legsOf)
- scenario: Start an owner with a paused child and a subject whose stagger is 100 ms. At owner time 10, give the child rate 2, seek the owner to 200, then seek it back to 10 in the same frame, keeping state on both seeks. The child's new clock crosses the subject's delay on the first seek. Pause the owner at 10 and alternate the child's rate across enough subsequent frames to trim its old clocks, without visiting the delay again. The advancing and returning seeks collapse into one boundary in legsOf, so the stint that enabled the first crossing appears to have reached no further than zero and can be discarded. The historical origin search checks each seek in write order and should still date that delay to the first seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coalesces ordered owner seeks into one boundary
- confidence: likely

## Files read

src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
