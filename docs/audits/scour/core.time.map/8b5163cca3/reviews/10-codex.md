## A reversing owner makes nextReach choose the later mix-time crossing of a child ramp
- where: src/engine/time/map.ts:45 (nextReach)
- scenario: Start an owner and its child at rate 1. At mix time and owner time 100, ramp the child from 1 to -1 over 100 owner ms. At mix time 140, seek the owner to 190 and set its rate to -1. The child's elapsed time is 116 at owner times 120 and 180. The next crossing is at mix time 150, when the owner reads 180. The inversion first chooses 120 in owner time and only then converts it to mix time, returning 210.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: crossing candidates ordered before conversion through the owner
- confidence: sure

## A child's start mark changes when its owner changes rate after the child starts
- where: src/engine/time/map.ts:51 (through)
- scenario: Cue a child at owner time 50 under an owner running at rate 1, then change the owner's rate to 2 at mix time 200. The child's start mark moves from mix time 50 to 125 because the current clock is extrapolated backwards. The already reached start should stay at 50. The failing regression in test/time-map.test.ts uses this sequence.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: marked start dates use the current clock instead of the recorded crossing
- confidence: sure

## A stepped remap can report a crossing the child never reaches
- where: src/engine/time/map.ts:374 (met)
- scenario: An owner advances in a step from 475 directly to 550. A child on its old clock would cross a threshold between those owner times, but its seek stint applies at 550 and reads short of the threshold. The child reads short on both sides of the step. The search inverts the intermediate owner time to the step's timestamp and reports a crossing anyway, which can also supply a false freeze boundary to endReached. This is the chain recorded in docs/TODO.md for seed 7102.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remap inversion accepts a skipped time without checking the landing stint
- confidence: sure

## A child seek can overflow the stack when its owner was sought before opening
- where: src/engine/time/map.ts:709 (datedOn)
- scenario: On a running mix, cue an owner to start at 100. At mix time 50 call owner.seek(0) with the default rebuild behavior. Let the owner open, and cue a stateful child at owner time 0. At mix time 110 seek the child to elapsed 200 with the default rebuild behavior and probe the unstaggered child. Its new clock dates elapsed 0 at owner time -190. The owner never crossed that time between its rebuild and the query, and its reading at the rebuild was -Infinity because it was still pending. The fallback calls datedOn again with since set to 50, then keeps selecting the same fallback with identical arguments. The probe should return a pose and date the rebuilt record.
- evidence: read
- severity: high
- fix:
- size: function
- cause: the dating fallback recurses with an unchanged lower bound
- confidence: sure

## A standalone transport stopped after reversing returns the wrong host time for its past
- where: src/engine/time/map.ts:122 (firstReadOn)
- scenario: On an empty transport set rate to -1 before the first sync, sync at host time 1000, ramp to 0 over 100 ms, then sync at 1150. The clock is stopped at 950. Calling when(975) returns 1000, where the clock read 1000, instead of about 1029.29, where it read 975. Calling when(900) also returns 1000 even though the clock never reached 900. The transport falls back to the retained pace once the reverse ramp is over.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: the past-time inverse only checks the forward leg
- confidence: sure

## Files read

src/engine/time/map.ts

<!-- done: 5 findings, files read: 1 -->
