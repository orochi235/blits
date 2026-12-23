## A reversing owner cuts off nested timing when it enters a plateau at the nested owner's start
- where: src/engine/marks/course.ts:241 (pastStart)
- scenario: Use the remap from the plateau test in test/timing.test.ts, holding child time 100 while the outer owner reads 100 through 300. Turn the outer owner back at elapsed 400. A nested owner starting at child time 100 can still run its children for the entire return across the plateau, because the outer owner's reading is still at its start. The running span ends at the plateau's entry, 200 ms before the reading goes below 100, and clips a still-playing grandchild's shows.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: first equality used for a strict falling threshold
- confidence: sure

## A forward child clock write can remain in force after its reversing owner runs below the write
- where: src/engine/marks/course.ts:178 (courseOf)
- scenario: Use the plateau from test/timing.test.ts. On the forward lap, write a long-lived child's rate at child time 100, then reverse the owner at elapsed 400 and ask for timing. The last owner stage is cut at the return to elapsed 300, where child time first equals 100 on the way down. The sample one millisecond after that cut is still on the plateau, so the new child clock is selected for the whole remaining stage. Live stint selection restores the old clock after the owner goes below 100 at elapsed 100 on the return, so timing projects the wrong rate and pass boundaries beyond that point.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: descending stint threshold cut at first equality
- confidence: sure

## A loop override inherits the original pass limit at a turn before the owner opens
- where: src/engine/marks/timing.ts:143 (work)
- scenario: Cue an owner at mix time 1000 with seek 400 and rate 1. Cue a child at owner time 100 with a 100 ms pass and ramp its rate from 1 to -1 over 800 ms while pending. At the owner's opening, the child's projected elapsed is 187.5 ms. Ask for three passes. The three-pass course is still within its passes at opening and never reaches its upper edge on the forward leg, whose peak is 200. The separate exitBeforeTurn check still finds the original 100 ms edge before opening and timing reports no shows.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: function
- cause: early exit check uses the original voice span
- confidence: sure

## Asking for more passes drops an authored fade after a voice has played
- where: src/engine/marks/timing.ts:491 (cutAt)
- scenario: Let a 100 ms voice with freeze after finish its pass, sync to 150, and call fade with over 20. Ask for timing with loop 3. The original pass completion sets passed, so the override ignores the active fade and can report shows through 300. The explicit fade still removes the contribution at 170. The same guard is applied to owners even though the loop option changes only the queried voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass settlement is treated as the reason for every fade and departure
- confidence: sure

## Timing projects a subject past its explicitly scheduled fade
- where: src/engine/marks/timing.ts:217 (work)
- scenario: Cue a 400 ms voice naming just subject 0, sync until it is playing, and at mix time 100 call fade with subject 0 and over 50. Ask for timing before the fade completes. The subject's pass still runs to 400, but its contribution falls to zero at 150. Timing uses its delay alone in the shows calculation and reports shows through 400.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-subject fade state omitted from the shown interval
- confidence: sure

## Timing misses a child that starts at the exact peak of an owner's reversing ramp
- where: src/engine/marks/course.ts:333 (firstStart)
- scenario: Starting an owner at elapsed 0, ramp it from 1 to -1 over 400 ms. Give its child start 100, seek 50, and a 400 ms pass. At mix time 200 the owner reads exactly 100 and has rate zero. A sync there can begin the child because startsOn accepts equality at zero rate. The seek leaves the child inside its pass as the owner takes it backward. Timing before the turn skips the crossing at the end of the forward stage and rejects equality at the start of the backward stage, so it reports no shows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stage direction substituted for heading at the turn
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 6 findings, files read: 2 -->
