## Two reversing owners date a child's reach at the far edge of a forward plateau
- where: src/engine/time/map.ts:43 (through)
- scenario: An outer owner starts at elapsed 500 and runs at −1. Its inner owner is cued at outer time 500, starts at elapsed 0, and also runs at −1. Give the inner owner a linear-stop remap that holds child time 50 from inner elapsed 100 to 200, and ask when a child on that clock reaches 50. The inner clock advances by 1 per mix ms, so the first reach is at mix time 100. The next-reach path selects the backward inverse edge at 200 and consequently reports mix time 200.
- evidence: read
- severity: medium
- fix: test/time-map.test.ts
- size: function
- cause: inverse remap direction ignores owners above it
- confidence: sure

## A canceled top-level ramp leaves a phantom turn in the clock change list
- where: src/engine/time/map.ts:782 (turnsOf)
- scenario: At mix time 0, ramp a top-level owner from +1 to −1 over 200 ms. At 50 ms, cancel the ramp by setting its rate to +1. The old stint remains in the list. The top-level branch adds its planned turn at 100 ms to changesOf even though that stint ceased to apply at 50 ms. Descendant clock trimming then splits its timeline at a turn that never happened.
- evidence: read
- severity: low
- fix: test/engine/time/trim.test.ts
- size: function
- cause: root ramp turn ignores the stint end
- confidence: sure

## A child's past start mark moves when its owner changes rate
- where: src/engine/time/map.ts:53 (through)
- scenario: A child starts at owner time 50 while its owner runs at rate 1. At mix time 200 change the owner to rate 2. The child's start mark changes from 50 to 125 because the current clock is extrapolated backward. The fade still dates the start at 50 through startedAt. The repository records the mark failure in test/time-map.test.ts.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, test/time-map.test.ts
- size: function
- cause: historical start mapped with current controls
- confidence: sure

## Crossing counts an elapsed time skipped by a remap step and a seek at its landing
- where: src/engine/time/map.ts:335 (met)
- scenario: A stepped owner jumps from local time 100 to 200. A child runs at rate 1 on the old stint and has a seek to elapsed 0 recorded at local time 200. Run the owner back to 100 and then forward over that boundary again. A search for the child's forward crossing of elapsed 150 dates it at the step, although the child goes from elapsed 100 straight to 0 on the seek stint. A frozen-end query can use that nonexistent crossing. The same failure is recorded for seed 7102 in docs/TODO.md.
- evidence: read
- severity: medium
- fix: test/time-map.test.ts
- size: function
- cause: inverse remap crossing does not check the clock in force at the step's landing
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 4 findings, files read: 3 -->
