## An instant spill can leave a required successor waiting past the budget
- where: src/engine/time/spans.ts:214 (fit)
- scenario: In a 100 ms queued span, cue a weak 50 ms child with `earliest: 500`, then a required 50 ms child in the same frame. Instant spill jumps the weak child at 0 because its floor is outside the budget, but the queue places the required child at 500 from the discarded floor. The required child should start at 0 and fit.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts
- size: function
- cause: spill start overridden after successor placement
- confidence: sure

## Shed can count a reversing child as skipped and leave the budget unmet
- where: src/engine/time/spans.ts:201 (fit)
- scenario: In a 1000 ms together span, start a required 900 ms ballast child, reverse it at 600 ms, then cue a weak 50 ms sibling. The reversing child needs 600 more ms and the span has 400 left. Shed counts the reversing child as skipped, so settle accepts the fit. Playback then restores the reversing child to the plan, leaving the span to overrun with `fell: false` even though no permitted shed resolved the conflict.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts
- size: function
- cause: skip eligibility applied after fit acceptance
- confidence: sure

## A negative initial seek makes the queue start its next child too early
- where: src/engine/time/spans.ts:133 (elapsedIn)
- scenario: In an unbudgeted queue, cue a 200 ms patch at rate 1 with `seek: -100`, then cue a second patch in the same frame. The first clock starts at -100 and reaches 200 after 300 ms, but the fit clamps its elapsed to 0 and places the second patch at 200 ms. The second patch should start when the first reaches its end at 300 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: elapsed clamped before computing remaining time
- confidence: sure

## A zero-duration paused child poisons the span layout
- where: src/engine/time/spans.ts:156 (remaining)
- scenario: Cue a zero-duration nested span with `rate: 0` in a queue, followed by a 100 ms patch. The child contributes `0 / 0`, making the fit length and the following child's start NaN. An empty child should take zero queue time even when its clock is paused.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: zero remaining time divided by a paused rate
- confidence: sure

## A chain of earliest anchors can take an extra frame per link to start
- where: src/engine/time/spans.ts:369 (refloor)
- scenario: In a forward-running `together` span, cue B with `earliest: { with: 'a' }` before cueing A. Give A an `any` earliest anchor joining a scored announcement at 100 ms and an unresolved alternative with no offset, so A's floor first settles at the 100 ms sync. The fit resolves B while A is still unplaced, then places A. It leaves B waiting until another sync even though both floors now answer 100. At the next sync the old floor is clamped to now, so B visibly starts late.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: one pass of span floor resolution before committing placements
- confidence: sure

## Conclude can jump children at different times
- where: src/engine/time/fit.ts:251 (conclude)
- scenario: Use `fit: conclude()` on a span with ordinary patch children whose numeric earliest floors are 100 and 200 ms. The plan marks both skipped but leaves their scheduled jump times at 100 and 200. The documented strategy promises one instant for the jumps, which can be achieved in this case while honoring both floors by using 200 for both.
- evidence: read
- severity: low
- fix: src/engine/time/spans.ts
- size: design
- cause: skip flags encode no common jump time
- confidence: sure

## Marking a child as ballast can stop an instant spill from jumping it
- where: src/engine/time/fit.ts:329 (settle)
- scenario: Cue a weak 50 ms child with `ballast: true, earliest: 500` in a 100 ms span with the default fit and spill. Shed marks it skipped, but its 500 ms floor still exceeds the budget. Instant spill then excludes it because it is already marked skipped, so the child waits until 500 to jump. The same child without ballast correctly jumps at 0 under instant spill.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: instant spill excludes children already marked skipped
- confidence: sure

## A refit discards a handle seek on a pending child marked skipped
- where: src/engine/time/spans.ts:129 (initialElapsed)
- scenario: In a 500 ms queued span, cue a required 400 ms patch and then a 200 ms ballast patch. Shed schedules the ballast child's jump at 400. At 100 ms, seek that pending child to 150 ms and cue a required 10 ms sibling. The queue can now fit all three with 40 ms to spare, but the fit replaces the pending child's handle-written seek with its original cue seek, counts all 200 ms, and skips it again.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: function
- cause: skip state masks the pending child's updated initial elapsed
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 8 findings, files read: 2 -->
