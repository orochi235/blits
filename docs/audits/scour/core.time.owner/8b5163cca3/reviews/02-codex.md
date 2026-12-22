## Reverse playback looks for the next grid sample in the wrong direction
- where: src/engine/time/grid-set.ts:106 (nextFrameAt)
- scenario: Give a mix history and a 100 ms grid, run it to mix time 250, and drive it backward at rate -1. Its next sample changes as it drops below 200, but next(hostNow) asks when it can reach 300 instead. A ticker using that result cannot schedule the downward crossing from it.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/time/grid-set.ts
- size: function
- cause: boundary lookup always increments the sampled time
- confidence: sure

## A held member grid can make a valid recorded transport grid throw on replay
- where: src/engine/time/grid-set.ts:55 (setGrid)
- scenario: On a recorded shared transport with an initially ungridded mix, set the transport grid to 100 at mix time 300. Seek to 150 and set the member grid to 25, which is allowed while the shared grid is off. Sync forward through 300. Replay checks the member's held 25 against the recorded 100 and throws, although the recorded call succeeded originally.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts, src/engine/time/grid.ts
- size: design
- cause: replay validates recorded settings against untaped overrides
- confidence: sure

## Catching up to a recorded grid of the same size can shift the held grid's phase
- where: src/engine/time/grid-set.ts:72 (setGrid), src/engine/time/grid-set.ts:140 (commitGrids)
- scenario: Start on a 100 ms grid and record a cue at 300. Seek back to 150 and set the grid to 25, then back to 100. The held setting now has boundaries at 150, 250, 350 and so on. When playback catches up, commit releases it and skips the write because the underlying grid also has size 100. The mix goes back to boundaries at 300, 400 and so on instead.
- evidence: read
- severity: medium
- size: line
- cause: grid equality ignores the explicit origin used to preserve phase
- confidence: sure

## A trace holds values across intervals where the mix grid is off
- where: src/engine/time/grid.ts:193 (boundariesIn)
- scenario: Cue a patch that writes elapsed time, start without a grid, sync to 130, and set a 40 ms grid. Trace from 0 to 220 without a trace grid. The boundary list jumps from 0 to 130, so the trace reports an exact flat value throughout that initial interval even though a projection at 60 reads elapsed 60. Turning the grid off partway through a trace loses the same intermediate values.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/trace/trace.ts
- size: design
- cause: boundary discovery collapses continuous and gridded intervals into one step run
- confidence: sure

## Backdated span refits can read a clock written after the fade date
- where: src/engine/time/span-clock.ts:59 (readingAt)
- scenario: Put a span under an owner, run forward, then turn the owner backward and change the span's rate while it runs back. Turn the owner forward again and backdate an instant fade of one child to the initial forward run while another child still needs fitting. The later rate write holds from before the previous stints in owner time, so the historical refit can use it to compute the budget at the earlier fade date. The fit should start from the span reading that was in force at that earlier mix time.
- evidence: read
- severity: medium
- size: line
- cause: historical clock lookup omits the mix-time cutoff for writes
- confidence: likely

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 4 -->
