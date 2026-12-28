## A very permissive finite slowdown can make a fitting child spill
- where: src/engine/time/fit.ts:232 (rescale)
- scenario: Cue a 100 ms child with `slower: Number.MAX_VALUE` in a 200 ms span. The natural rate fits and a slowdown by 2 fills the span. The 60 bisections start with the entire finite hint as their upper bound and never get anywhere near 2. Subtracting 1e-9 from the resulting upper bound leaves it unchanged, so the retiming returns a rate that overruns the budget and can cause the default fit to skip the child.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slowdown search returns the failing side of an unbracketed boundary
- confidence: sure

## Fitting a large programmatic span exceeds the JavaScript argument limit
- where: src/engine/time/fit.ts:204 (rescale)
- scenario: Generate a score with hundreds of thousands of separately cued children under a single span, for example a long event stream converted to clips. Past the host's call-argument limit, the next fit throws a RangeError while finding the largest rate hint. Both the acceleration and slowdown branches spread the entire child list into Math.max, even if every hint is 1. The span should remain fit-able as its child list grows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded array spread into Math.max
- confidence: sure

## Restoring a sleeping voice can undo an earlier wake at the same mix time
- where: src/engine/time/stints.ts:453 (undozed)
- scenario: Change a voice's rate while the mix sleeps at 100 ms and wake it at 200 ms, then hold mix time at 200 ms. Let the mix sleep again, change the same voice's rate, and wake it on another frame still at 200 ms. When history restores controls from the second sleep, both stints have a wake time of 200 and an `asleep` copy. The rewind loop also restores the first sleep's rate write to 100 ms. Only the second sleep's writes should move, so the first rate should still take effect at 200 ms in historical clock and mark reads.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: undo uses mix time alone and ignores the sleep's starting stint count
- confidence: likely

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 3 findings, files read: 5 -->
