## Timing can date a child's clock write to an earlier lap of its owner
- where: src/engine/marks/course.ts:178 (courseOf)
- scenario: Run an owner past local 400 ms, seek it back to 200 ms, then write its child's rate on the second visit to 400 ms. Advance a frame and ask for the child's timing. The course selects the first visit as the write time, so intervals on the first lap can use a rate the child only received on the second lap.
- evidence: read
- severity: medium
- size: function
- cause: inferred write time ignores the recorded mix timestamp in Stint.since
- confidence: sure

## Replacing a child clock can erase the replaced clock's historical intervals
- where: src/engine/marks/course.ts:165 (courseOf)
- scenario: Cue a long-running child at the start of its owner, play forward for 400 ms, reverse the owner, and change the child's rate while the owner runs backward. That write applies locally from -Infinity. The prior stint also begins at -Infinity, so nextBelow skips it and the single-clock path applies the new rate to the earlier forward stretch.
- evidence: read
- severity: medium
- size: design
- cause: selecting the surviving local stints discards clocks that were in force before a later write
- confidence: sure

## A stepped owner remap uses its current direction to date both sides of a turn
- where: src/engine/marks/course.ts:108 (reachChild)
- scenario: Give an owner the remap plateau from test/time-map.test.ts, which holds child time 100 over owner times 100–300, and ramp its rate from positive to negative so it turns above the plateau. While the owner still runs forward, a child's projected backward boundary at child time 100 uses owner time 100. On the backward stage it reaches that value at owner time 300.
- evidence: read
- severity: medium
- size: function
- cause: remap inversion uses owner.backs instead of the direction of the stage being inverted
- confidence: sure

## Timing truncates a fade that runs past the last pass
- where: src/engine/marks/timing.ts:180 (work)
- scenario: Start a 400 ms voice, fade it at 350 ms over 200 ms, and ask for timing. The fade starts during the passes and keeps the last frame visible until 550 ms. The fade cutoff is computed as 550 ms, but the shown interval is intersected with the pass interval, so shows.to is 400 ms.
- evidence: read
- severity: medium
- size: function
- cause: visibility is accumulated only inside pass intervals
- confidence: sure

## Timing treats a voice frozen at opening as permanently spent
- where: src/engine/marks/timing.ts:320 (spentAt)
- scenario: Cue a 400 ms voice with seek 500 and freeze 'after', and before it starts ramp its rate from 1 to -1 over 400 ms. It starts frozen, turns, and reenters its passes at 500 ms after opening. Timing while pending reports 'never' because the initial elapsed exceeds the span, even though the freeze keeps the voice available to play backward.
- evidence: read
- severity: medium
- size: function
- cause: opening exhaustion ignores the freeze on the edge it tests
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
