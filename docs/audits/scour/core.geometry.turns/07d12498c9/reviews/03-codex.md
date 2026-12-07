## A tween between two small, unmirrored transforms can collapse both axes
- where: src/values/geometry/parts.ts:127 (nearer)
- scenario: Tween linearly from `matrix({ scale: 0.5 })` to `matrix({ scale: 0.5, rotate: Math.PI })`. Both transforms preserve orientation, but the flipped form costs 2 and the rotation costs π, so the tween interpolates both scales from −0.5 to 0.5. The midpoint collapses to a point while `affine().lerp` gives a rotated half-size transform.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: scale magnitudes decide whether to flip an orientation-preserving start
- confidence: sure

## A glide from a flattened transform can discard its release velocity
- where: src/values/geometry/parts.ts:77 (partsRate)
- scenario: Glide from `[0, 0, 0, 1, 0, 0]` with velocity `[0, 1, 0, 0, 0, 0]`. The zero x axis makes the decomposition choose angle 0 from the y axis. Its projection of the x-axis velocity is zero and all other part rates are zero, leaving the transform stationary. The requested velocity grows an x axis parallel to the existing y axis.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: singular decomposition projects away transverse x-axis velocity
- confidence: sure

## A nested affine tween sample can replace the outer tween's endpoints
- where: src/values/geometry/parts.ts:174 (closedParts)
- scenario: An affine tween with x translation from 0 to 10 uses a custom ease that reads a second affine tween going from 100 to 200, then returns its input unchanged. During the outer sample the easing runs before the evaluator reads its endpoints. The inner read overwrites the shared P0 and GOAL arrays, so an outer midpoint can report 150 instead of 5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared endpoint scratch remains live across a user callback
- confidence: sure

## A ball's diagnostic ring can omit a point at its outer edge
- where: src/values/geometry/grid.ts:216 (ring)
- scenario: Plot x positions 0 and 1 on one axis in unit cells. For a zero-radius ball at x = −2⁻⁵³, its diagnostic ring has outer radius 1. The distance calculation for the point at 1 rounds to 1, so it passes the ring predicate, but x + 1 is the representable value just below 1. The cell scan stops at cell 0 and never tests the point in cell 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ring cell bounds lack boundary tolerance
- confidence: sure

## Reversing almost balanced antipodal role members changes the result by half a turn
- where: src/values/geometry/turns.ts:72 (meanTurn)
- scenario: In a 360° role, give 0° weight 1 and 180° weight 0.999999, then reverse the member order without altering the angle/weight pairs. In the 0°-first frame sin(−π) pushes the reference just below 0°, putting 180° on the negative side of the unwrap. In the 180°-first frame the same residual pushes the reference just above 0°, putting 180° on the positive side. The role answers about −90° versus +90° even after wrapping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-member reference makes antipodal rounding order-dependent
- confidence: sure

## Affine tween and lerp choose opposite directions for an exact half-turn
- where: src/values/geometry/parts.ts:120 (nearer)
- scenario: Interpolate identity to `[-1, 0, 0, -1, 0, 0]` at the midpoint. `affine().lerp` wraps target minus start, sending +π to −π and giving −90°. A linear tween wraps start minus target, keeps −π, and travels from 0 to +π, giving +90°. Neither form is mirrored and the scales stay at 1 on both paths.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: opposite subtraction orders at an asymmetric half-turn tie
- confidence: sure

## Extracting and rebuilding a nearly flattened affine transform can lose most of its shear
- where: src/values/geometry/affine.ts:140 (partsOf)
- scenario: Round-trip `[1, 0, 1, 1e-17, 0, 0]` through `matrix(partsOf(m))`. The y axis is not parallel to x, but atan rounds the skew to π/2. Rebuilding multiplies tan(π/2) by 1e-17, returning about 0.163 instead of 1 for the x component of the y axis.
- evidence: read
- severity: low
- fix:
- size: design
- cause: skew angle representation loses precision near π/2
- confidence: sure

## A nonfinite position can enter an unbounded query after put
- where: src/values/geometry/grid.ts:195 (query)
- scenario: Build a one-axis grid over positions 0 and 1, then move the second position to Infinity with `put`. It becomes a stray, whose squared distance Infinity passes an infinite-radius query's comparison. Rebuild the same grid and the build leaves that position out, as its documented nonfinite-position policy requires.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stray distance tests bypass finite-coordinate filtering
- confidence: sure

## Large finite angles can wrap to the wrong orientation
- where: src/values/geometry/turns.ts:7 (shortWay)
- scenario: Scale a 1e18-degree angle by 1 using the default 360° turn. Its exact remainder is 280°, so the short way is −80°. Rounding the quotient and multiplying it back rounds the product to 1e18 + 128, returning −128°.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounding the reconstructed whole-turn product before subtraction
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/grid.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 9 findings, files read: 6 -->
