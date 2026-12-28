## A reversing jump loses its zero-length stretch when the curve keeps going in the new direction
- where: src/values/motion/easing/stretches.ts:47 (remapStretches)
- scenario: Use a 1000 ms window and `{ linear: [0, [1, 0.5], [0.6, 0.5], 0] }`. At 500 ms the source jumps from 1000 to 600 and then descends to 0. The merge extends the jump through 1000 ms, reporting a single descent from 1000 to 0. A timeline using the documented zero-length stretch to recognize skipped marks loses the jump across marks such as 800 at 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coalescing a reverse jump with later motion
- confidence: sure

## A sampled reversal after a hold shifts the turn to the wrong time
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: Use the function `u => Math.min(2 * u, 0.5, 2 * (1 - u))` with a 1000 ms pass. It holds its peak from 250 to 750 ms. The first descending sample searches a bracket that starts at 748.046875 ms. On equal peak readings the search moves its upper bound left and returns about 748.046875 ms, even though the policy attaches the hold through 750 ms to the rising stretch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: extremum search picks the near edge of a flat peak
- confidence: sure

## An owner's easing can report reverse speed while its clock is on a flat stretch
- where: src/values/motion/easing/easing.ts:210 (sideSlope)
- scenario: Cue an owner with a 1000 ms window and use `u => u < 0.5 ? 0 : u < 0.75 ? 0.005 * (u - 0.5) : 0.00125 + 3.995 * (u - 0.75)`. At owner time 499.96 ms, the forward slope probe straddles the end of the hold. The two secants are about 0.001 and 0.005, close enough for the tolerance, and extrapolation returns about -0.001 instead of zero. Consequently `childStands` also reports motion on the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute secant tolerance accepts a cross-corner estimate
- confidence: sure

## A function easing's visible reverse jump is returned as a gradual stretch
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: With a 1000 ms window use `u => u < 0.5 ? 2 * u : u - 0.5`. The sampled points detect the large reversal at 500 ms. The search records one peak just below 500 ms and then takes the next point at 500 ms as the end of a descending interval. The documented zero-length stretch at the jump is missing, so a timeline treating nonzero stretches as motion can place skipped marks before the jump.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: turn refinement stores one point for both sides of a discontinuity
- confidence: sure

## A power easing that starts at rest makes a velocity-matched retarget kick backward
- where: src/values/motion/easing/easing.ts:159 (startSlope)
- scenario: Retarget a stationary scalar from 0 to 1000 over 1000 ms with a custom easing `u => u ** 1.1`. Its true initial slope is zero, but the fixed secant reports about 0.126. The retarget subtracts that estimated speed with its cubic bend, leaving a true initial velocity of about -126 units per second and moving briefly away from the target.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed-distance secant mistaken for the starting derivative
- confidence: sure

## Files read
src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 5 findings, files read: 4 -->
