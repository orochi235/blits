## Unbounded speed still cannot fit a child into a sub-millisecond budget
- where: src/engine/time/fit.ts:185 (rescale)
- scenario: A 100 ms child with faster: Infinity in a 0.5 ms span can fit at 200×. The search caps itself at about 100× because that is within 1 ms of the shortest layout, so the default strong span skips the child.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: approximation cutoff precedes the budget feasibility search
- confidence: sure

## An explicit infinite overrun cap fails on a zero budget
- where: src/engine/time/fit.ts:267 (overrun)
- scenario: A zero-duration span with lax({ cap: Infinity }) and a non-ballast 100 ms child gets an allowance of NaN from Infinity × 0. The default instant spill skips the child, whereas the same fit with an omitted cap lets it play.
- evidence: read
- severity: low
- fix:
- size: line
- cause: indeterminate multiplication for an unbounded cap
- confidence: sure

## A frozen child poisons the start of unrelated simultaneous siblings
- where: src/engine/time/fit.ts:135 (layout)
- scenario: Cue a 100 ms child at rate 0 in a together span with no budget, then cue an ordinary 100 ms sibling. The frozen child's natural duration is Infinity, and the sibling's offset becomes NaN through 0 × Infinity. The sibling never starts even though together order allows both to start immediately.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: zero start share multiplied by an infinite duration
- confidence: sure

## A skipped child can stay scheduled well beyond the span budget
- where: src/engine/time/fit.ts:129 (layout)
- scenario: In a 100 ms span, cue an ordinary weak child with earliest: 500. The default instant spill marks it skipped, but the skip only zeros its duration. It is still placed at 500, so its final frame waits until then and the fit reports a 500 ms reach. The instant spill promises to jump the child to its end at once.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: skip retains normal start constraints
- confidence: sure

## Instant spill removes nested owners from the plan while they still play
- where: src/engine/time/spans.ts:255 (fit)
- scenario: A 100 ms strong span holds an arc with a 300 ms finite end and default weak priority. Default instant spill marks the arc skipped, and layout measures it as taking zero time. The application rejects the skip because the arc holds children, so it still plays for 300 ms while the span reports zero length and no overrun. The plan needs to account for children it cannot skip.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts
- size: function
- cause: layout and application disagree about skip eligibility
- confidence: sure

## A pending child loses its requested cue seek
- where: src/engine/time/spans.ts:266 (fit)
- scenario: Cue a 100 ms patch with seek: 40 and earliest: 200 under a budgetless span. The cue records elapsed 40, but the first layout prices the whole 100 ms, then replaces its starting elapsed with 0. It starts at its first frame instead of 40 ms in and takes 100 ms instead of 60.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending layout assumes every child starts at elapsed zero
- confidence: sure

## A zero-budget empty nested span is admitted but never placed
- where: src/engine/time/spans.ts:358 (lineUp)
- scenario: Cue a nested span with duration: 0 and no children into a running span. The cue gives it an infinite start for the parent to place, but lineUp drops it because its remaining duration is zero. It stays pending and keeps the parent alive past its own budget, whereas it should start and lapse at its queued position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero remaining duration excludes pending children from placement
- confidence: sure

## Refitting a span silently cancels a child's handle rate write
- where: src/engine/time/spans.ts:259 (fit)
- scenario: In a budgetless together span, play a 1,000 ms child, pause it with handle.rate = 0, and cue a sibling in a later frame. The first child is still live, so the fit reapplies its original cue rate of 1 and it resumes without a handle write.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refit uses cue rate as the base after handle controls change
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 8 findings, files read: 2 -->
