## An endless child is retired when its owner's scheduled turn would bring it back
- where: src/engine/time/owner.ts:176 (behind)
- scenario: Enable history with a tape. Give a plain owner a single looping child starting at owner time 100. At mix time 200, set the owner's rate to -1 and ramp it to +1 over 600 ms. The owner clock dips to 50 and then crosses 100 again. When the child exits backward at 100, the owner and child retire instead of staying quiet and resuming on the return crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: line
- cause: infinite span mistaken for no opening edge
- confidence: sure

## A late nested owner's fade restarts at a moving clock's exact recrossing
- where: src/engine/time/started.ts:58 (startedAt)
- scenario: Keep an outer owner alive with a separate frozen child. Let the outer clock pass 100, run backward from 200 to 50, then run forward again. At the instant it reads 100 again, cue an inner owner with explicit start 100 and a 100 ms fade-in, then cue a visible child inside it. The inner fade starts from zero at that cue even though the outer clock first read 100 more than 100 ms earlier. A late owner on a moving clock should inherit that first date and already have full weight.
- evidence: read
- severity: medium
- fix: src/engine/time/started.ts
- size: line
- cause: matching clock reading treated as a hold
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/started.ts

<!-- done: 2 findings, files read: 3 -->
