## An instant spill's discarded floor still delays the next queued child
- where: src/engine/time/spans.ts:213 (fit)
- scenario: At span time 0 in a 100 ms queue, cue a weak 50 ms child with earliest: 500, then a required 50 ms child in the same frame. The weak child jumps at 0, but layout has already used its 500 ms floor for the required child's start. The required child waits until 500 and the reported reach is 550, even though it can start at 0 and fit.
- evidence: read
- severity: medium
- size: function
- cause: spill start is changed after dependent starts are computed
- confidence: sure

## A nested span's rejected skip can suppress the configured spill
- where: src/engine/time/spans.ts:206 (fit)
- scenario: In a 100 ms queue, cue a nested 80 ms span and a weak 50 ms voice. Use a Fit that requests a skip only for the nested span whenever present. settle sees 50 ms and returns fell: false. fit restores the nested span, leaving 130 ms and the weak voice still playing. The strategy's inapplicable skip should leave the plan over budget and trigger the configured instant spill.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts
- size: design
- cause: unexecutable plan tested before skip restrictions are applied
- confidence: sure

## A negative seek removes the child's lead-in from the fit
- where: src/engine/time/spans.ts:133 (elapsedIn)
- scenario: Use the documented timer pattern, a zero-duration patch cued with seek: -200 and a due mark at 0, as the first child of a budgetless queue. Its clock still takes 200 ms to reach due, but elapsedIn prices it as already at 0. A second child is placed at span time 0 and can start 200 ms before the timer completes.
- evidence: read
- severity: medium
- size: line
- cause: signed elapsed time is clamped before computing remaining time
- confidence: sure

## An unbounded faster hint can spill a child that fits at a finite rate
- where: src/engine/time/fit.ts:192 (rescale)
- scenario: In a 100 ms together span, cue a required 100 ms child at its own rate and a weak 300 ms child with faster: Infinity. The shortest combined layout is exactly 100 ms. The fallback caps the fast child's multiplier near 300/101, leaving a 101 ms layout that triggers instant spill. A multiplier of 3 fits both without skipping either child.
- evidence: read
- severity: medium
- size: function
- cause: equality at the shortest layout is treated as unattainable at finite rates
- confidence: sure

## A fitted nested span can move while its children's indexed marks stay put
- where: src/engine/time/spans.ts:270 (fit)
- scenario: At time 0 cue a nested span in a budgetless queue and a named voice inside it. Read marks to warm the index, then cue a 100 ms sibling with a lower rank in the same frame, moving the nested span from 0 to 100. The nested span is reindexed, but its voice isn't touched and its marks can still answer with the old times rather than moving by 100 ms.
- evidence: read
- severity: medium
- size: function
- cause: fitted owner clock changes do not invalidate descendant marks
- confidence: sure

## Chained earliest anchors across spans can miss the frame in which they become due
- where: src/engine/time/spans.ts:372 (refloor)
- scenario: Cue span A before span B. B's pending child follows a scored target's end, originally at 300 ms. A's pending child follows the scored B child's start, also at 300. At 50, speed up the target so it ends at 100 and sync directly to 120. A is checked before B and still sees 300. B refits and its child starts at 120, but A is not checked again in that sync and cannot start with B as its anchor allows.
- evidence: read
- severity: medium
- size: function
- cause: earliest anchors are resolved in a single owner-order pass
- confidence: sure

## Conclude can leave children waiting at different times
- where: src/engine/time/fit.ts:251 (conclude)
- scenario: Use conclude() on a span with two ordinary voices with earliest: 100 and earliest: 200. It marks both skipped, but layout preserves both floors and fit places their final frames at 100 and 200. The documented strategy promises a single instant, and the floor contract means a common instant in this case would have to be at or after 200.
- evidence: read
- severity: low
- fix: src/engine/time/spans.ts, docs/schema.html
- size: design
- cause: a skip flag carries no shared placement time
- confidence: sure

## A ramp toward reverse can price a child past its actual forward exit
- where: src/engine/time/spans.ts:154 (remaining)
- scenario: In a 200 ms queue, play a required 100 ms voice at rate 1. At 90 ms ramp it to -1 over 200 ms and cue a weak 50 ms sibling. The first voice reaches its forward end at about 101 ms before the ramp turns, so both fit. remaining uses the reverse trip to elapsed 0 at 380 ms and the default spill skips the sibling.
- evidence: read
- severity: medium
- size: function
- cause: the ramp's target direction selects the exit without checking the earlier forward crossing
- confidence: sure

## A zero-rate cue at its end makes the fit length NaN
- where: src/engine/time/spans.ts:156 (remaining)
- scenario: Cue a 100 ms voice with seek: 100 and rate: 0 into a 500 ms span. It has no playback time left, but remaining divides 0 by 0. The layout and FitResult carry NaN instead of reporting zero remaining time, and a strong span takes the spill path despite having room.
- evidence: read
- severity: medium
- size: line
- cause: zero work is checked after the nominal-rate division
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 9 findings, files read: 2 -->
