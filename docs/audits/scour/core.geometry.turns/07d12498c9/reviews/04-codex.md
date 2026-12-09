## The same-handedness guard overrides the documented nearest affine representation
- where: src/values/geometry/parts.ts:129 (nearer)
- scenario: Tween from `matrix({ rotate: Math.PI, skew: Math.atan(4) })` to `matrix({ skew: -Math.atan(4) })`. The start and goal have positive determinant, so the guard forces an approximately 180-degree rotation. The flipped start has the goal's rotation and shear and differs only in the signs of its unit scales. Its summed distance is 4 versus at least 8 for the chosen form, so the nearest-form rule in docs/decisions.md selects the flipped start.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: determinant sign vetoes the distance comparison
- confidence: sure

## Affine documentation promises a scale flip for mirrored starts that still rotate
- where: src/values/geometry/affine.ts:68 (affine)
- scenario: Spring from `matrix({ scaleX: -1, scaleY: 0.5 })` to the identity. The canonical start has rotation π, scales 1 and −0.5, and no shear. Its non-angle distance to the goal is 1.5 versus 2.5 for the flipped form, so the spring turns roughly half a turn while changing scaleY. The channel documentation promises a scale crossing instead of the half turn for a start mirrored against its target. The documented decision's nearest-form rule does not promise this for all mirrored endpoints.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documentation treats an exception as unconditional
- confidence: sure

## Reordering the same angle role members can flip its result by 112.5 degrees
- where: src/values/geometry/turns.ts:95 (meanTurn)
- scenario: Cue role members on a degree angle with values `[0, 30, 90, 270, 330, 180]` and weights `[0.1, 0.25, 0.25, 0.25, 0.25, 0.5]`. This order gives about 56.25 degrees. Reversing just the four middle members gives about −56.25 degrees. The resultant points to 0 in both cases, and the documented order-independent fold should pick the same side for the antipodal 180-degree contribution.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: accumulation roundoff decides an antipodal unwrap
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/grid.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 3 findings, files read: 6 -->
