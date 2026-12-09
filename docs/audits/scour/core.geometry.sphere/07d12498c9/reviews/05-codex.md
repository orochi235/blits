## A quaternion tween can take the opposite half-turn arc from quaternion lerp
- where: src/values/geometry/sphere.ts:185 (place)
- scenario: Tween linearly from `[Math.sqrt(3) / 2, 0, 0, 0.5]` to `[0.5, 0, 0, -Math.sqrt(3) / 2]`. These rotations are exactly a half turn apart. The raw dot products cancel in `quat().lerp`, which chooses the positive relative X axis. Normalizing the start first in `place` makes the computed dot slightly negative and chooses the other arc. The midpoint orientations differ by 180° although the tween promises the same arc as lerp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inconsistent endpoint normalization before hemisphere selection
- confidence: likely

## A frictionless quaternion spring can discard part of its spin before solving
- where: src/values/geometry/sphere.ts:222 (placeSphere)
- scenario: Cue a quaternion spring from the identity with `stiffness: 0`, `damping: 0`, `settle: 0.1`, and tangent velocity `[0.2, 0.075, 0, 0]`. The spherical solver uses a rotation-vector rate, where the supplied rate would be `[0.4, 0.15, 0]` and both axes exceed settle. The release path zeros the Y component against settle in the raw quaternion first, so the subject spins about X alone instead of the supplied axis.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: drift release filters in raw quaternion coordinates before spherical placement
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts

<!-- done: 2 findings, files read: 2 -->
