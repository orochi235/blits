## Trimming drops intermediate owner seeks made in one frame
- where: src/engine/time/trim.ts:210 (legsOf)
- scenario: Give a stateful child a 900 ms stagger with no freeze before. On its group's clock, pause the child at elapsed 1000, run it backward at rate -1 from group time 1300 to 1550, then forward at rate 1 to group time 1750. Seek the group to 1500 and back to 1750 in the same frame, both with state keep. The child reads 800 then 950, so the second seek dates a new passage of 900. Keep writing the child's rate until the early stints are trimmed. The leg builder sees only the final reading at the seek time. The reverse stint contributes no new high and can be replaced by the preceding pause, which reads 1000 at group time 1500. A later origin lookup can then lose the reset at 900 that it found with the full list.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-time owner writes collapsed into one reading
- confidence: likely

## Fitting a nested span can spend its budget before its ancestor opens
- where: src/engine/time/span-clock.ts:57 (readingAt)
- scenario: Pause an outer owner at local time 100 and put a nested owner on it, anchored to a bell at mix time 300 with an initial seek of 50. This gives the nested owner local start 100 and startFloor 300, as in test/engine/time/origin-floor.test.ts. Before 300, cue an unseeked span at local start 0 under the nested owner and give the span a child. The span's fitting read treats the nested owner's equal local time as sufficient to open it and reads 50, spending 50 ms of the span's budget and laying out the child from 50. The ancestor is still closed, so the span should fit from its initial position of 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pending ancestor gate ignores the absolute start floor
- confidence: sure

## An anchored fade can start too early across an owner rate change
- where: src/engine/time/origin.ts:39 (ownerAnchor)
- scenario: Run an owner at rate 1 from mix time 0 and switch it to 2 at mix time 100. A sibling scheduled at owner time 140 starts at mix time 120. Now cue a child with a 50 ms fade in and an anchor.in following that sibling's start. Its fade start at mix time 70 maps to owner time 70 on the clock in force then. ownerAnchor extrapolates the rate-2 clock back to 70 and supplies owner time 40, so placement starts the child 30 owner ms early.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: elapsed fade start is mapped through the live clock
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
