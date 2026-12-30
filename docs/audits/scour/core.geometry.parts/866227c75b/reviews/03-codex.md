## A backward affine tween reports no velocity at its arrival time
- where: src/values/geometry/parts.ts:255 (closedParts)
- scenario: Read the backward velocity of a 1-second linear affine tween from `matrix({})` to `matrix({ x: 100 })` exactly at its end. The eased solver supplies a translation derivative of 100 units per second on the arriving side, but the terminal matrix copy zeroes it. The backward read should expose the arriving-side derivative just as it does for a numeric tween.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: terminal pose copy also clears the computed derivative
- confidence: sure

## Matching handedness overrides the nearer decomposition even when shear dominates
- where: src/values/geometry/parts.ts:140 (nearer)
- scenario: Spring from `matrix({ skew: Math.atan(4) })` to `matrix({ skew: Math.atan(-4) })`. Both have unit scales and the same handedness. The canonical start is 8 away on the documented summed scale-and-shear distance. The alternate start matches the goal shear and is only 4 away on the scales. The spring nevertheless selects the canonical form, against the summed-distance rule in `docs/decisions.md`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handedness veto before the distance comparison
- confidence: sure

## An affine drift can settle and then resume without a new release
- where: src/values/geometry/parts.ts:195 (solveParts)
- scenario: Release a zero-stiffness, zero-damping affine spring from `matrix({ scale: 10 })` with matrix velocity `[0, 0.5, -0.5, 0, 0, 0]` and `settle: 0.1`. Release keeps both raw components because they exceed settle, but the parts solver sees only 0.05 radians per second and initially snaps to rest. More than two seconds later the angular residual exceeds settle, so a read of the same stretch can report rotation. A drift should decide settle once at release, in the coordinates it drifts in.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts
- size: function
- cause: drift settle uses matrix units at release and parts units during sampling
- confidence: sure

## A rank-one target can lose the spring's carried form through round-off
- where: src/values/geometry/parts.ts:309 (formOfParts)
- scenario: Start a lightly damped spring on a mirrored transform rotated 45° and shrink its x scale from 1 toward 0.05 while keeping its y scale at −1. After x overshoots below zero, retarget it to the valid rank-one matrix `[1, 1, 1, 1, 0, 0]`. Its two columns are parallel, but decomposing it computes `cos(π/4) - sin(π/4)` as a small positive y scale. The old target has a negative y scale and both targets have nonzero x extent, so the handoff drops the carried form even though the rank-one target accepts either hand. The new stretch can turn toward the target instead of returning through zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact handedness comparison of a projected scale
- confidence: sure

## Adding full turns to role inputs can change the resulting direction
- where: src/values/geometry/turns.ts:72 (meanTurn)
- scenario: Blend four degree-angle alternatives at weights `[0.5, 1, 0.5, 0.9]`. The inputs `[-90, 0, 90, 180]` and `[270, 360, 90, 180]` represent the same directions. Their circular mean is 0°, with the final member exactly opposite it. The raw minimum chooses −90° as the first anchor and 90° as the second. The quarter-turn cosine residual tips the computed offset just below +90° or just above −90° respectively. In the weighted correction the final member is then taken on opposite sides of the half-turn tie, yielding approximately −56° versus +56°. Whole turns should preserve the blended direction.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: raw-angle anchor changes the rounding at an antipodal tie
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 5 findings, files read: 5 -->
