## An infinite angle period poisons ordinary angle interpolation and folding
- where: src/values/geometry/rotation.ts:48 (angle)
- scenario: Construct `angle({ turn: Infinity })`, then interpolate from 0° to 90° at weight 0.5 or fold a finite angle at any weight. The constructor accepts the period, but `shortWay` subtracts `Infinity * 0` and yields NaN. A full-turn period must be finite, so reject the invalid option at construction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: positive-only period validation
- confidence: sure

## Negating an equivalent half-turn quaternion reverses its interpolation and partial contribution
- where: src/values/geometry/rotation.ts:83 (slerp)
- scenario: From identity, interpolate halfway to `[1, 0, 0, 0]` or to its equivalent `[-1, 0, 0, 0]`, or cue either quaternion at weight 0.5. Both dots are zero, so neither endpoint is flipped. The two answers are +90° and −90° around X even though only the representation of the target changed. Tween placement and spring placement make the same sign-dependent choice at sphere.ts:166. Choose the same tied arc for the same rotation across both paths.
- evidence: read
- severity: medium
- fix: src/values/geometry/sphere.ts
- size: function
- cause: shortest-arc sign selection has no tie-break at zero dot
- confidence: sure

## Reading another quaternion motion in a tween easing replaces the tween's own endpoints
- where: src/values/geometry/sphere.ts:282 (closedSphere)
- scenario: Start a quaternion tween from identity to 90° about X. Give it a custom ease that reads a separate started quaternion spring to derive the easing progress. On an interior read, the outer tween places its endpoints in the shared PLACED array, then closed calls the ease before reading those endpoints. The spring read places its own stretch into the same array. The outer tween now interpolates using the spring's stored start and target base, so it can rotate about the spring's axis instead of X.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared placement buffer survives across user easing callback
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts

<!-- done: 3 findings, files read: 2 -->

