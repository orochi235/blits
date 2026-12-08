## Half-turn quaternion interpolation depends on the sign of the input
- where: src/values/geometry/rotation.ts:83 (slerp)
- scenario: Scale [0, 0, 1, 0] or its negation at weight 0.5. Both inputs name the same 180° rotation, but the resulting rotations are +90° and -90° about Z because a zero dot product leaves either sign as given. A weighted fold or a halfway keyframe therefore changes when an equivalent quaternion is substituted. The same tie in sphere placement changes the direction of a tween or a spring released from rest at an exact half-turn.
- evidence: read
- severity: medium
- fix: src/values/geometry/sphere.ts
- size: function
- cause: no sign-invariant tie-break at zero dot product
- confidence: sure

## An infinite full turn makes ordinary angle interpolation NaN
- where: src/values/geometry/rotation.ts:48 (angle)
- scenario: Construct angle({ turn: Infinity }) and interpolate from 0 to 90 at 0.5. The constructor accepts the setting, then shortWay subtracts Infinity * 0 and returns NaN, as does weighting an ordinary finite contribution. Reject the unusable turn at construction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: positivity check accepts infinity
- confidence: sure

## A quaternion tween's easing can overwrite its active stretch by reading another motion
- where: src/values/geometry/sphere.ts:281 (closedSphere)
- scenario: Give an identity-to-90°-about-Z tween an easing function that reads a separate active quaternion spring targeting 90° about X, then returns its input. At the tween's midpoint, closed() calls the easing before reading the rotation-vector endpoints. The spring's read goes through closedSphere and replaces PLACED, so the outer tween uses the spring's endpoints and base. It should still return 45° about Z.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared placement scratch lives across an easing callback
- confidence: sure

## Half-turn angle keyframes and tweens travel in opposite directions
- where: src/values/geometry/rotation.ts:54 (angle)
- scenario: Interpolate from 0° to 180° with a linear keyframe segment and with a linear motion tween on the same angle channel. At halfway the keyframe gives -90° while the tween gives +90°. Both take a shortest path, but the same endpoints and progress produce different orientations because the two paths apply the asymmetric half-turn rounding with opposite subtraction orders.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: line
- cause: opposite argument signs at the half-turn tie
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts

<!-- done: 4 findings, files read: 2 -->
