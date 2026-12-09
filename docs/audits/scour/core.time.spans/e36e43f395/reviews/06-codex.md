## Conclude can jump children at different times
- where: src/engine/time/fit.ts:251 (conclude)
- scenario: In a span using `fit: conclude()`, cue two 100 ms children at time 0, one without a floor and one with `earliest: 300`. The first is jumped at 0 and the second is left pending until 300, because conclude only zeros the durations through skip flags and retains each floor in layout. The strategy promises a single instant for every child it concludes.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts, src/engine/time/spans.ts
- size: design
- cause: the plan represents jumps but carries no placement rule for them
- confidence: sure

## An instant spill leaves an out-of-budget floor in the surviving queue
- where: src/engine/time/spans.ts:214 (fit)
- scenario: In a 500 ms queue, cue a weak 100 ms child with `earliest: 800`, then cue a required 100 ms child without a floor in the same frame. The weak child jumps at 0, but the required child starts at 800 and the span reports 400 ms over. The actual first child has zero duration at 0, so the required child can start at 0 and fit. The layout uses the old floor to place the follower before the spill moves the skipped child.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/engine/time/fit.ts
- size: function
- cause: spill placement applied after dependent starts are calculated
- confidence: sure

## A reversing ballast child can make an overlong fit report success
- where: src/engine/time/spans.ts:201 (fit)
- scenario: Start a required 1000 ms child with `ballast: true` in a 1000 ms together span. At 600, set the child's handle rate to -1 and cue another 100 ms child. The reversing child needs 600 ms with 400 ms left. The default shed strategy treats it as skippable and declares success, then fit vetoes the skip to preserve the reversal. The span runs 200 ms over with `fell: false`, and the weak sibling escapes the instant spill that should follow the failed fit.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/engine/time/fit.ts
- size: function
- cause: skip eligibility differs between settlement and application
- confidence: sure

## A zero remaining duration at a cued rate of zero poisons the fit
- where: src/engine/time/spans.ts:156 (remaining)
- scenario: In a 500 ms span, cue a 100 ms patch with `seek: 100, rate: 0`. Both settings are supported and the child already has zero time left. The remaining-time calculation divides 0 by 0, producing NaN for the layout and triggering an instant spill for a default weak child or yielding NaN for the span length with a required child.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: zero-length guard follows the division by the cue rate
- confidence: sure

## A queued child can start before a pre-roll predecessor ends
- where: src/engine/time/spans.ts:134 (elapsedIn)
- scenario: In an unbudgeted queue, cue a 100 ms patch with `seek: -50` and then cue a second patch at the same time. The predecessor's end is at 150 on the span clock, but the fit clamps its starting elapsed to 0 and places the successor at 100, overlapping 50 ms of the predecessor's playback.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: fit discards negative position still on the child's clock
- confidence: sure

## A temporary skip erases a pending child's handle seek
- where: src/engine/time/spans.ts:128 (initialElapsed)
- scenario: In a 500 ms queue, cue a 300 ms ballast child with `earliest: 200` and seek its pending handle to 100. Cue a required 200 ms follower, causing the fit to shed the ballast while it still waits at 200. Fade the follower out before 200 so the next fit can play the ballast again. The ballast starts at elapsed 0 instead of the handle's 100, because skipping overwrites its anchor and unskipping restores only the cue spec's seek.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/engine/voice/voice.ts, src/engine/voice/handle.ts
- size: design
- cause: the unskipped clock position is reconstructed from the original spec
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 6 findings, files read: 2 -->
