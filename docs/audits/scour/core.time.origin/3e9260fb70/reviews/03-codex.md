## An owned freeze-before record can stop stepping at an earlier reverse crossing
- where: src/engine/time/origin.ts:271 (ownedRunBack)
- scenario: Probe an owned, stateful freeze-before child at elapsed 60 with a subject delay of 50, then advance its owner's clock without probing the subject. Under owner rate writes, have the child's elapsed fall to 30 at +30 ms, rise to 60 at +90 ms, and fall to 40 at +110 ms. The midpoint of the probe interval is already below the subject's start, so bisection discards the latest crossing at +100 ms and returns the first one at +10 ms. The frozen record steps to the earlier crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bisection assumes one crossing per probe interval
- confidence: sure

## A keep-state seek onto the freeze-after boundary changes the final step time
- where: src/engine/time/origin.ts:94 (keptLocalEnd)
- scenario: Probe a 100 ms stateful freeze-after voice at elapsed 50, sync to 200 without probing the subject, seek the voice to elapsed 100 with state: 'keep', then probe after the clock runs forward again. The old clock reached the end at mix time 100, but the strict anchor check discards it because the new anchor reads exactly 100. The contribution steps to mix time 200 instead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end history is ignored at anchor equality
- confidence: sure

## Reverse crossing reads a restored child clock across a later rate change
- where: src/engine/time/origin.ts:247 (clockAt)
- scenario: Give an owned freeze-before child a subject stagger of 130 ms. The child runs at rate 1 until owner time 100, then at rate 2. Probe at owner time 150 and let the owner reverse to time 50 in one sync. unfit restores the child's original clock and puts the rate-2 segment in later. The historical crossing search uses rate 1 throughout, so it reports crossing at owner time 130 instead of 115 and stops the stateful record's final step too early.
- evidence: read
- severity: medium
- fix: src/engine/time/span-clock.ts
- size: function
- cause: historical lookup ignores queued clock segments
- confidence: sure

## A nested owner's remap uses the wrong plateau edge when an ancestor reverses it
- where: src/engine/time/owner.ts:74 (mixTime)
- scenario: A root owner runs backward while its nested owner has rate +1 and a remap from 0 to 100 that holds child time 50 from the nested owner's elapsed 40 to 60. A child under that remap whose pass ends at child time 50 during reverse traversal, for example a negative-rate child reaching the far end of its pass, first reaches the boundary at nested elapsed 60. The end-time calculation uses the nested owner's own rate to choose elapsed 40, reporting the crossing 20 ms late at unit rates. The historical crossing search also always uses the lower remap edge.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: remap inversion ignores composed direction
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 4 findings, files read: 3 -->
