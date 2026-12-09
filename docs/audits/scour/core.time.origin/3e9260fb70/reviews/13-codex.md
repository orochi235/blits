## Two reversed owners date a remap plateau at the wrong edge
- where: src/engine/time/owner.ts:84 (mixTime)
- scenario: Use an outer owner starting at 0 with seek 400 and rate -1, and an inner owner placed at outer time 0 with seek 400 and rate -1. Give the inner owner a monotone remap that reads child time 100 throughout inner elapsed 100–300. A child placed at 100 first reaches its start at mix time 100, since the two reversals make the inner elapsed increase with mix time. The child's start mark instead maps to mix time 300 because mixTime picks the plateau's backward edge from the inner owner's own rate.
- evidence: read
- severity: medium
- size: function
- cause: remap inversion uses local direction instead of effective mix-time direction
- confidence: sure

## A replayed child seek freezes state at the seek's original visit
- where: src/engine/time/origin.ts:95 (keptEnd)
- scenario: Give a child a 100 ms stateful patch with freeze after. With its owner running at rate 1, seek the child to elapsed 200 at mix time 80 with state set to keep. At mix time 90 reverse the owner, probe at mix time 110 when owner time is 70 and the child is back on its pre-seek clock, then turn the owner forward. A probe at mix time 130 finds the child's saved seek reapplied at mix time 120. The state should step from 110 to 120 before freezing again. keptEnd returns the original mix time 80, which endFor rejects as already stepped, and endOrigin cannot find the replayed jump as a continuous crossing.
- evidence: read
- severity: medium
- size: design
- cause: remembered seek timestamps identify the original visit only
- confidence: sure

## Clock compaction gives a late-probed stagger an invented start time
- where: src/engine/time/origin.ts:199 (origin)
- scenario: Cue a long stateful patch with stagger 100 and default catch-up. Starting at mix time 10, alternate the handle's rate between 2 and 1 every 10 ms for 257 writes, then first probe a subject. Its delay ran out at mix time 70. The oldest retained clock is anchored at mix time 1280 at elapsed 1920, with rate 1. Since origin tests only the segment's upper bound, it extrapolates that clock to mix time -540 and uses that as the start of the subject's catch-up steps.
- evidence: read
- severity: medium
- size: design
- cause: origin extrapolates a retained segment into discarded history
- confidence: sure

## Restoring a nested owner's rate leaves its descendants' step origins stale
- where: src/engine/time/span-clock.ts:33 (unfit)
- scenario: Start an outer and an inner owner at rate 1, then set the inner rate to 2 at mix time 100. Probe a stateful descendant with stagger 180 before its delay elapses. At mix time 120 turn the outer owner backward and sync to 150, restoring the inner rate to 1. Turn the outer owner forward at 150. The descendant's waiting record now predicts its delay will elapse at mix time 240. At mix time 160 the inner owner's saved rate of 2 is reapplied, so the descendant actually reaches its delay at 200. unfit reorigins only the inner owner, leaving the descendant's fixed steps on the stale grid when probed at 205.
- evidence: read
- severity: medium
- size: function
- cause: restored clocks only invalidate the owning voice's own records
- confidence: likely

## Stateful stagger catch-up starts too early under two reversed clocks
- where: src/engine/time/origin.ts:208 (origin)
- scenario: Cue an outer owner at mix time 0 with seek 400 and rate -1. Place an inner owner at outer time 0 with seek 400 and rate -1. Its clock reads 0 at mix time 0 and increases at rate 1 in mix time. Cue a stateful child at inner time 0 with stagger 100. The subject first runs at mix time 100, so a first probe at 150 should catch up 50 ms. origin uses the forward-oriented timeWith for both negative-rate owners, producing mix time 0 and 150 ms of catch-up instead.
- evidence: read
- severity: medium
- size: function
- cause: recursive origin inversion ignores reverse legs
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 3 -->
