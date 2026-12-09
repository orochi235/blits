## A quaternion tween and channel lerp can take opposite arcs for the same half turn
- where: src/values/geometry/sphere.ts:185 (place)
- scenario: Start at [0.23145502494313788, 0.46291004988627577, 0.6943650748294137, 0.5000000000000001] (120° about [1, 2, 3]) and target [0.5000000000000001, 0.6943650748294137, -0.46291004988627577, -0.23145502494313788] (the start composed with a 180° turn about local X). Direct quat().lerp at 0.5 selects the positive local X arc because its dot is +1.39e-17. A linear tween at its midpoint selects the negative arc because place normalizes the start before computing the dot, making it -6.94e-17. The two midpoints differ by 180° even though the tween promises to follow the channel's lerp.
- evidence: read
- severity: medium
- fix: src/values/geometry/rotation.ts
- size: function
- cause: hemisphere sign selected from differently normalized endpoints
- confidence: sure

## Files read

src/values/geometry/rotation.ts
src/values/geometry/sphere.ts

<!-- done: 1 findings, files read: 2 -->
