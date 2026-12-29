## One pending promise can satisfy two separate endings
- where: apps/stress/src/scenarios/deck/done.ts:114 (end)
- scenario: Using the mutable handle sequence exercised in deck-detail.test.ts, let a voice end with a pending promise, seek back to revive it, and let it end again before that promise resolves. If the engine mistakenly keeps the same pending promise through revival, end() removes the first ending from owed and uses it as the second ending. A single resolution within the first deadline clears both, so the checker misses the missing completion for the second ending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: separate endings share one completion record
- confidence: sure

## A seek and re-end between scans hides reuse of an already resolved promise
- where: apps/stress/src/scenarios/deck/done.ts:192 (scan)
- scenario: Take the existing deck-detail.test.ts sequence that seeks back onto a voice's end and syncs it to done again before the next scan. If the engine wrongly keeps the first ending's already resolved promise, state is done at both scans and changed is false. The watcher ignores the backward seek and reports success instead of flagging the stale promise.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: revival detection depends on promise replacement
- confidence: sure

## The completion watcher accepts a voice ending early
- where: apps/stress/src/scenarios/deck/done.ts:191 (scan)
- scenario: A deck build that should hold until mix time 4000 switches to done and resolves at 3900. The scan opens the ending and clears its overdue state, and the resolution is counted as valid. The watcher should flag the premature removal. A deterministic early removal in both fresh and live decks can also pass the pose equality check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled end checked only for voices still active
- confidence: sure

## A nonfinite baseline hides a finite live-to-replay mismatch
- where: apps/stress/src/scenarios/deck/scenario.ts:210 (check)
- scenario: Extend the injected-pose cases in deck-oracle.test.ts so the same channel reads 10 live, NaN in the fresh 60 fps replay, and 20 in the fresh 45 fps replay. The checker reports NaN but misses the mismatch between the two finite readings because every live comparison uses the 60 fps baseline. Comparisons with two finite values should still run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite comparisons require the first replay's value
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 4 findings, files read: 5 -->
