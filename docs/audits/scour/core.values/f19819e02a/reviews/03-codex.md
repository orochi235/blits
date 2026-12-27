## An evenly placed stop can miss its exact integer coordinate
- where: src/values/ramp.ts:63 (placeStops)
- scenario: Pass `sampler` the stops `[{ at: 4, value: 40 }, { value: 30, ease: { steps: 1 } }, { value: 20 }, { at: 1, value: 10 }]` with the numeric blend from `test/values/ramp.test.ts`. The first omitted coordinate is one third of the way from 4 to 1, so it should be exactly 3 and sampling at 3 should return 30. The weighted expression places it at `3.0000000000000004`. Sampling at 3 is still on the incoming step and returns 20.
- evidence: read
- severity: low
- fix:
- size: line
- cause: separately rounded weights for finite endpoints
- confidence: sure

## Files read

src/values/ramp.ts

<!-- done: 1 findings, files read: 1 -->
