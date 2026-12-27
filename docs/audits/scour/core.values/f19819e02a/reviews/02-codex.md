## An implicitly placed stop can miss its exact integer coordinate
- where: src/values/ramp.ts:63 (placeStops)
- scenario: Author stops in descending order as `[{ at: 4, value: 40 }, { value: 30, ease: { steps: 1 } }, { value: 20 }, { at: 1, value: 10 }]`. The evenly spaced stops belong at 3 and 2, but the weighted expression places the 30 stop at 3.0000000000000004. Sampling at 3 with ordinary numeric interpolation therefore returns 20 because the incoming end step has yet to jump. It should return the stop's own value, 30.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: weighted interpolation rounds an exact integer stop to an adjacent float
- confidence: sure

## Files read

src/values/ramp.ts

<!-- done: 1 findings, files read: 1 -->
