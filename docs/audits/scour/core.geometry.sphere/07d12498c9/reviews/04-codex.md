## Normalizing the start can send a half-turn tween down the opposite arc from quat.lerp
- where: src/values/geometry/sphere.ts:185 (place)
- scenario: Build a 102° X rotation with x = sin(51°) and w = cos(51°), then take [w, 0, 0, -x] as the target 180° farther about X. For x = 0.7771459614569708 and w = 0.6293203910498375, quat.lerp gets an exact zero dot from the cancelling products and chooses the positive relative X axis. A linear tween from the same values normalizes the start before computing its dot, which becomes -5.551115123125783e-17. The tween flips the target and travels in the negative direction, making its midpoint 180° away from the channel lerp's midpoint.
- evidence: read
- severity: medium
- fix: src/values/geometry/rotation.ts
- size: function
- cause: hemisphere selection uses differently normalized endpoints
- confidence: sure

## A free-spinning quaternion spring can turn about the wrong axis
- where: src/values/geometry/sphere.ts:229 (placeSphere)
- scenario: Cue a quaternion spring with stiffness and damping both 0, settle 0.1, and the default axis threshold. Start it at q = [0, 0, 0.1, sqrt(0.99)] with the documented quaternion rate for a 1 rad/s body-X spin, [sqrt(0.99)/2, 0.05, 0, 0]. Motions.moving zeroes the second rate component before sphere placement converts it into angular coordinates. The drift then keeps a body-Y component of about -0.0995 rad/s, giving the subject a tilted spin axis. Applying the drift's axis threshold in the same rotation-vector coordinates the sphere solver uses for settling preserves the pure X spin.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts
- size: design
- cause: drift thresholds quaternion components before converting to angular coordinates
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts
<!-- done: 2 findings, files read: 2 -->
