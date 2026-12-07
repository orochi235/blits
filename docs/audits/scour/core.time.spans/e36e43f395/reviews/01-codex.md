## An unbounded speed hint can still leave a feasible span over budget
- where: src/engine/time/fit.ts:185 (rescale)
- scenario: A 100 ms child with faster: Infinity in a 0.5 ms span can fit at 200×. The search caps the rate at about 100× because that gets within 1 ms of the shortest layout, so the default strong span skips the child on spill.
- evidence: read
- severity: medium
- size: line
- cause: fixed search tolerance becomes a speed limit
- confidence: sure

## A zero start share propagates NaN from a paused predecessor
- where: src/engine/time/fit.ts:135 (layout)
- scenario: Cue a positive-duration child at rate 0 and then a normal child in an unbudgeted together span. The first has infinite remaining duration, and multiplying it by the zero share gives NaN. The second gets a NaN start instead of starting alongside it, and the span reports a NaN length.
- evidence: read
- severity: medium
- size: line
- cause: zero share multiplied by infinite duration
- confidence: sure

## An indeterminate overrun allowance makes otherwise valid fits fail
- where: src/engine/time/fit.ts:267 (overrun)
- scenario: Give an unbudgeted span fit: overrun({ cap: 1 }) and cue a 100 ms child. The allowance becomes 0 × Infinity, so default spill skips a child that fits without any allowance. The same NaN occurs with overrun({ cap: Infinity }) on a zero-budget span, which should allow the child to overrun just as an omitted cap does.
- evidence: read
- severity: low
- size: line
- cause: indeterminate product when computing allowance
- confidence: sure

## A nested span can be treated as skipped when it still plays
- where: src/engine/time/spans.ts:254 (fit)
- scenario: In a default 500 ms queue span, cue a nested span of 600 ms with default child priority, then a 100 ms sibling with required priority. Spill sets the nested span's skip bit, so layout gives it zero time and puts the sibling at 0. Applying the plan ignores the nested span's skip bit, so the nested span still occupies 600 ms and the sibling overlaps it.
- evidence: read
- severity: high
- fix: src/engine/time/fit.ts
- size: design
- cause: solver and executor disagree on skip eligibility
- confidence: sure

## Fitting a pending child erases its initial seek
- where: src/engine/time/spans.ts:266 (fit)
- scenario: Queue a 1,000 ms voice with seek: 400 after a 200 ms sibling. The constructor sets its initial elapsed time to 400, then the fit resets it to 0 and reserves a full 1,000 ms. The child should start at 400 ms into its patch and use only the remaining 600 ms.
- evidence: read
- severity: medium
- size: function
- cause: pending clocks assumed to start at zero
- confidence: sure

## Span fitting ignores already observed subject stagger
- where: src/engine/time/spans.ts:212 (leftOf)
- scenario: Start a 300 ms child in a queue span, probe a subject staggered by 150 ms, then cue a normal sibling at span time 100. The fitter places the sibling at 300 even though the existing child's recorded stagger keeps it playing until 450. The claimed end should include the known delay.
- evidence: read
- severity: medium
- size: line
- cause: nominal duration used in place of the observed end
- confidence: sure

## Repeated fits retain an unbounded stack of old clocks
- where: src/engine/time/spans.ts:279 (fit)
- scenario: Keep a required 1,000 ms child with faster: 2 in a 1,000 ms span. After it starts, repeatedly cue and immediately fade a short sibling while the first child still has room to speed up. Each rate-changing fit adds another clock to earlier, even at the same span time, and the fit path bypasses the bound used for handle rate writes.
- evidence: read
- severity: medium
- size: function
- cause: fit replacements bypass earlier-clock trimming
- confidence: sure

## A child reversed by its own handle can block all later cues in the span
- where: src/engine/time/spans.ts:83 (ranBackOver)
- scenario: Enable history, cue a child in a 1,000 ms span, run forward to 100 ms, then set the child's rate to -1 while the span keeps moving forward. Once the child runs back to its start it is kept quiet with out.back set. A sibling cued at 300 ms is left at its initial infinite start because every fit mistakes that quiet child for evidence that the span itself ran backward.
- evidence: read
- severity: high
- size: function
- cause: child's backward exit mistaken for owner clock reversal
- confidence: sure

## A backward-playing child can force spill even when the children fit
- where: src/engine/time/spans.ts:243 (fit)
- scenario: In a 1,000 ms together span, cue a required 1,200 ms child, reverse it at span time 200, then cue a weak 100 ms sibling at span time 300. The reversed child has only 100 ms left before its start, and both can finish before the budget. The fitter charges it 1,100 ms of forward play and skips the sibling on spill, even though it leaves the reversed child's clock untouched.
- evidence: read
- severity: medium
- size: function
- cause: fit projects a forward end for a reversed clock
- confidence: sure

## A zero-budget nested span is never placed
- where: src/engine/time/spans.ts:359 (lineUp)
- scenario: Cue an empty duration: 0 span inside a live span. It starts pending at Infinity, and its zero length excludes it from every parent fit. Its own budget cannot lapse before it starts, and the pending child keeps the parent occupied. The child should be placed and settle as soon as the queue reaches it.
- evidence: read
- severity: medium
- size: function
- cause: zero-length pending children excluded from placement
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/spans.ts

<!-- done: 10 findings, files read: 2 -->
