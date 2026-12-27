## Implicit integer stops can miss their exact position and trigger the next step early
- where: src/values/ramp.ts:63 (placeStops)
- scenario: Sample a ramp with positions `1, omitted, omitted, 7` and values `0, 10, 20, 30`, with `{ steps: 1, jump: 'start' }` on the final stop. The second implicit position is mathematically 5, but the weighted sum places it at 4.999999999999999. Sampling at 5 therefore enters the final segment and returns 30 instead of the implicit stop's own value, 20.
- evidence: read
- severity: medium
- fix: src/values/ramp.ts
- size: line
- cause: weighted endpoint sum rounds an exactly representable interpolated position down
- confidence: sure

## Files read

src/values/ramp.ts

<!-- done: 1 findings, files read: 1 -->
