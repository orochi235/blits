## Negating an exact half-turn reverses the interpolation path
- where: src/values/geometry/rotation.ts:83 (slerp)
- scenario: Interpolate from `[0, 0, 0, 1]` to `[0, 0, 1, 0]` at `0.5`, then repeat with the target negated. The two representations describe the same target, but the midpoints rotate by +90° and −90° about Z respectively. Partial weights have the same problem. Sphere motions also resolve the dot-product tie by keeping the supplied sign.
- evidence: read
- severity: medium
- fix: src/values/geometry/sphere.ts
- size: function
- cause: hemisphere selection has no sign-invariant tie break at zero dot product
- confidence: sure

## An infinite angle period makes finite angles fold to NaN
- where: src/values/geometry/rotation.ts:48 (angle)
- scenario: `angle({ turn: Infinity })` succeeds, but scaling 30 by 0.5 produces `NaN` because wrapping subtracts `Infinity * Math.round(30 / Infinity)`. An unusable full-turn period should be rejected at construction.
- evidence: read
- severity: low
- size: line
- cause: positivity check accepts an infinite period
- confidence: sure

## Sampling another quaternion motion from an easing callback corrupts the outer tween
- where: src/values/geometry/sphere.ts:281 (closedSphere)
- scenario: A custom quaternion tween easing samples a separate mix's quaternion spring and then returns `u`. The inner motion replaces `PLACED` with the spring's base and start while the outer call is inside `closed`. The outer tween then reads those inner coordinates and reconstructs with the inner base, producing a sample of the other rotation instead of its own arc.
- evidence: read
- severity: medium
- size: function
- cause: shared placement buffer remains live across user easing calls
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts

<!-- done: 3 findings, files read: 2 -->
