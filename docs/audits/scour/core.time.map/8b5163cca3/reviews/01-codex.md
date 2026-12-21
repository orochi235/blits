## Owned reach predicts a crossing below the starting value of a ramp from rest
- where: src/engine/time/map.ts:41 (nextReach)
- scenario: In chain 1393 of test/hardening/crossings.test.ts, the child is on a ramp from rest starting at elapsed 400 and its owner is still behind the ramp's anchor. Asking when the child reads 100 returns mix time 589, even though the clock never reads 100.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: The inverse's already-past anchor sentinel is mapped through the owner as an actual crossing.
- confidence: sure

## A seek back can leave a child reporting its old coast
- where: src/engine/time/map.ts:295 (crossing)
- scenario: Let an owned voice reach its end, then seek it back before that end so it can reach it again. If the seek is on the child or an intermediate owner, the coast query can reuse the old crossing. The same sequence on an unowned voice or via the top owner reports the coast still to come. See docs/TODO.md's coast entry.
- evidence: read
- severity: medium
- size: function
- cause: The history cutoff uses only one clock's rebuild boundary and skips boundaries within the owner chain.
- confidence: likely

## A replaced waiting clock can date a child from before it was able to read
- where: src/engine/time/map.ts:481 (datedOn)
- scenario: Change a child's clock with a seek while it waits for its owner to reach its start, then take the owner back before that anchor. The replacement clock can be inverted as if it ran before it became readable. The origin walk in test/hardening/crossings.test.ts records this under its known behind/sought cases.
- evidence: read
- severity: medium
- size: function
- cause: Origin dating extrapolates the replacement clock without preserving the waiting-side boundary.
- confidence: likely

## A seek under an accelerating backward owner misdates the child's rebuilt state
- where: src/engine/time/map.ts:486 (datedOn)
- scenario: Take the owned stateful setup from test/held-writes.test.ts with child rate -1. At mix time 200 set the owner to -1 and ramp it to -3 over 100 ms. At 250 seek the child to 75 with state rebuilt. Over those 50 ms the owner ran back 75 local ms, so the new child clock reads zero at 200 on that leg. Dating by the instantaneous combined rate of 2 returns 212.5 instead, shortening the stateful patch's accumulated step time.
- evidence: read
- severity: medium
- size: function
- cause: A tangent at the write replaces inversion of the owner's changing clock.
- confidence: sure

## A seek at a remap plateau boundary can erase a run-back crossing
- where: src/engine/time/map.ts:379 (lastRunBack)
- scenario: In the owner chains exercised by test/hardening/crossings.test.ts (including the edge cases among seeds 725, 3040 and 9671 documented in docs/TODO.md), an owner stands at or seeks to the edge of a remap plateau and the child crosses the requested elapsed time backward. The crossing scan can miss that crossing even though the recorded clock readings bracket it.
- evidence: read
- severity: low
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: Inverting a plateau boundary can round the candidate to the other side of the seek.
- confidence: likely

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 5 findings, files read: 3 -->
