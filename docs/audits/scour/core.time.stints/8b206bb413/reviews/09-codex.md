## Conclude reports an unskippable child as skipped to the next fit
- where: src/engine/time/fit.ts:275 (conclude)
- scenario: Give a budgeted span a nested span longer than its budget and use `pipe(conclude(), inspect)`, where the second fit checks `plan.skip` to decide whether any child still needs to play. The nested span has `canSkip: false`, so its full length still prevents the plan from fitting and `inspect` runs. It receives `skip: [true]` even though the child will play. The skip flag should agree with the layout and the plan that will actually be applied.
- evidence: read
- severity: low
- fix:
- size: line
- cause: conclude guards the jump mode but sets every skip flag
- confidence: sure

## Fitting a large child list can exceed the JavaScript argument limit
- where: src/engine/time/fit.ts:204 (rescale)
- scenario: Queue a generated score with more children than the JavaScript engine's call-argument limit, using ordinary positive durations. A fit over budget spreads all the faster limits into one Math.max call and throws RangeError. A fit under a finite budget does the same with the slower limits. The largest factor should be computed over the list without passing each entry as a separate argument.
- evidence: read
- severity: low
- fix:
- size: line
- cause: spreading an unbounded child array into Math.max
- confidence: sure

## Restoring a later sleep can undo an earlier wake at the same mix time
- where: src/engine/time/stints.ts:453 (undozed)
- scenario: With a tape, let a rate-zero voice's mix sleep at mix time 100, seek the voice while it sleeps, and wake the mix at 200. The seek's stint now has `since: 200` and an `asleep` copy from 100. Park the mix clock at 200. In a separate sleep, seek the voice again and sync while still at 200. Restore the frame in that second sleep before its wake. Both stints have `since: 200` and an `asleep` copy, so `undozed` also puts the first seek back at 100. Historical clock reads can then see the first seek before it took effect. Only stints written in the restored sleep should be undone.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: same-time wakes are grouped without checking the saved dozedStints boundary
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 3 findings, files read: 5 -->
