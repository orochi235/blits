## Unbounded speedup can miss a reachable budget
- where: src/engine/time/fit.ts:184 (rescale)
- scenario: A 1000 ms child with faster: Infinity has 0.5 ms of span budget left. The first search caps the rate around 1000x because a 1 ms layout is within 1 ms of the theoretical shortest. The fit then fails and can skip the child, even though a finite 2000x rate fits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: speedup search bound ignores the available budget
- confidence: sure

## Some overrun caps produce NaN and trigger spill
- where: src/engine/time/fit.ts:266 (overrun)
- scenario: An unbudgeted span with fit: overrun({ cap: 1 }) receives a 100 ms child. The allowance becomes NaN from zero times Infinity, so the fit fails and the default spill skips the weak child that would otherwise fit. A zero-duration span with cap: Infinity hits the same arithmetic and skips a child it should let play.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unchecked multiplication of zero and infinity
- confidence: sure

## Starting together after an indefinitely paused child poisons the layout
- where: src/engine/time/fit.ts:135 (layout)
- scenario: A together span has a child cued at rate 0 followed by an ordinary 100 ms child. The first child's remaining time is Infinity. The second start is calculated as 0 times Infinity, yielding NaN for its start and for the whole layout. The ordinary child should be able to start alongside the paused one.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: zero start share multiplied by infinite duration
- confidence: sure

## The parent fit counts nested owners as skipped even though playback keeps them
- where: src/engine/time/spans.ts:254 (fit)
- scenario: In one frame, cue a 400 ms inner span inside a 300 ms outer span, then cue a required 100 ms voice into the outer queue. The default spill skips the weak inner span in the plan, giving its slot zero duration and placing the required voice immediately. Applying the plan keeps the inner span, so the two overlap and the outer result understates its length. The queue should reserve the inner span's time because the inner span cannot be skipped.
- evidence: read
- severity: medium
- fix: src/engine/time/fit.ts
- size: design
- cause: skip eligibility differs between planning and application
- confidence: sure

## Pending fitted children lose their initial seek
- where: src/engine/time/spans.ts:265 (fit)
- scenario: Cue a 1000 ms patch with seek: 400 under an unbudgeted span. The voice constructor initializes its clock at 400, but its first placement sets anchorElapsed to 0 and reserves all 1000 ms. It should start 400 ms into the patch and reserve the remaining 600 ms. An explicit handle seek on a pending child is likewise lost when a subsequent cue refits it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending placement resets the clock origin and ignores the initial elapsed time
- confidence: sure

## Zero-duration patch voices are left pending forever
- where: src/engine/time/spans.ts:360 (lineUp)
- scenario: Cue a zero-duration patch into a 500 ms span. Cue initializes the start to Infinity, then lineUp excludes the child because it has no time left. It never gets a start or plays its instantaneous frame, and its pending state also prevents the span from lapsing at 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remaining-duration filter excludes unplaced instantaneous children
- confidence: sure

## Automatic refits keep an unbounded chain of old clocks
- where: src/engine/time/spans.ts:279 (fit)
- scenario: In a long-running finite span, keep one long elastic child playing and repeatedly cue and remove short siblings so its fitted rate changes each time. Each automatic retime pushes another Earlier entry. The live child retains all of them, while the handle rate-write path caps its equivalent clock history at MOST.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fit-driven clock snapshots bypass the history cap
- confidence: sure

## The fit omits the time needed by staggered subjects
- where: src/engine/time/spans.ts:210 (leftOf)
- scenario: Cue a 300 ms patch for named subjects with delays of 0 and 200 ms, then another voice in the same queue. The fit starts the next voice at 300 ms while the delayed subject of the first remains active until 500 ms. The same mismatch understates the reported length and lets a skip set the clock to 300 ms while the delayed subject still has 200 ms left.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fit duration and skip endpoint omit the latest subject delay
- confidence: sure

## A backward-playing child is fitted as if it will finish at its forward end
- where: src/engine/time/spans.ts:243 (fit)
- scenario: Cue a required 1000 ms child into a 1000 ms queue. At span time 100 reverse it at rate -1, then cue a weak 200 ms child. The claim reserves 900 ms for the first child and the fit skips the new child, even though the reversed child will reach its start in 100 ms and both can finish before the budget.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward remaining-time claim for a clock the plan leaves reversed
- confidence: sure

## Instant spill delays a skipped child's jump behind a queued sibling
- where: src/engine/time/fit.ts:319 (settle)
- scenario: In a 500 ms queue, cue a required 400 ms voice then a weak 400 ms voice with no floor. Default instant spill marks the second child skipped, but layout still places its zero-length slot at 400 ms after the required child. It waits for that slot to jump to its end instead of jumping at the time of the instant spill.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: instant skip uses the ordinary queued start position
- confidence: sure

## Cueing before the first sync ignores the span's initial seek during fitting
- where: src/engine/time/spans.ts:158 (clockOf)
- scenario: Before the first sync, cue a 500 ms span with seek: 200 and then a 400 ms child. The fit uses local time 0 and all 500 ms of budget. At sync(0) the span reads 200 and the child is already 200 ms into playback. Cueing the same scene just after sync(0) puts the child at span time 200 and fits it against only 300 ms. The initial seek should apply when placing the child in either case.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pre-sync clock fallback discards the configured clock origin
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 11 findings, files read: 2 -->
