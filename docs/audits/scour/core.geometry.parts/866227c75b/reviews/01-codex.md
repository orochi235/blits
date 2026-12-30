## A half-turn affine tween rotates opposite to lerp
- where: src/values/geometry/parts.ts:132 (nearer)
- scenario: Tween from matrix({}) to matrix({ rotate: Math.PI }) with linear easing. At halfway the tween rotates by +π/2, while affine().lerp at the same progress rotates by −π/2. Both scales stay positive and the same decomposition should follow the same path.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: the start angle is reconstructed by wrapping the negated displacement, but shortWay's half-turn tie is asymmetric
- confidence: sure

## Affine drift can report rest while a supplied velocity should keep it moving
- where: src/values/geometry/parts.ts:195 (solveParts)
- scenario: Start a spring on an affine from matrix({ scale: 2 }), with stiffness and damping 0, velocity [0, 0.15, -0.15, 0, 0, 0], and settle 0.1. The raw velocity passes the release threshold, but it becomes a pure 0.075 rad/s turn in parts. The closed solve considers it settled at release and returns the unchanged matrix with zero velocity. It should apply the settle decision once in the motion's parts, so position, velocity, and rest agree for the whole stretch.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts
- size: function
- cause: affine supplies no parts-space drift release conversion before the closed solver applies parts-space settling
- confidence: sure

## A live affine in a packed vector loses its form when another member keeps the vector moving
- where: src/values/geometry/parts.ts:300 (formOfParts)
- scenario: Spring a packed vector's affine from scale 0.01 to 0.001 with no damping and length settle 0.02, while a scalar member travels several units. Retarget the scalar at the affine's first turning point, keeping the affine target unchanged. The vector remains active and shows scale −0.008, but the form check settles the affine in isolation and drops the negative-scale form. The next stretch interprets the same matrix as a half turn and starts rotating instead of returning along the original axes.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: the form query uses a member's local settle result while the packed solve suppresses snapping until joint settle
- confidence: sure

## Same-handed affines bypass the documented nearest-form calculation
- where: src/values/geometry/parts.ts:142 (nearer)
- scenario: Tween from [1, 0, 3, 1, 0, 0] to [-1, 0, 3, -1, 0, 0]. Their canonical shears are +3 and −3, with unit scales and a half-turn apart. The second form of the start aligns both rotation and shear with the target and changes each scale by 2. Its summed distance is 4, compared with at least 6 for the canonical form. The positive determinants force the canonical start anyway, so the tween spins and wipes out the shear instead of choosing the nearer form.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: determinant sign is an unconditional veto on the alternate form
- confidence: sure

## A target flattened along x can be rejected as the opposite hand
- where: src/values/geometry/parts.ts:311 (formOfParts)
- scenario: Use an underdamped spring from matrix({ scaleY: -1 }) to matrix({ scaleX: 0.05, scaleY: -1 }). While x has overshot negative, retarget to matrix({ scaleX: 0, scaleY: 1 }). The new target is flat and its canonical angle is the same as the last target's. The hand check still rejects it because the y scales differ in sign. The new stretch reads the visible x axis as a half-turn and rotates toward the flat target instead of keeping the handed-off form at zero rotation.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the handedness test uses the y scale's sign even when the determinant is zero because x is flat
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 5 findings, files read: 5 -->
