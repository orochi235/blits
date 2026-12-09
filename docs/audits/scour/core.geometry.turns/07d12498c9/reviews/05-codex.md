## Reordering a role can flip a partially weighted heading
- where: src/values/geometry/turns.ts:83 (meanTurn)
- scenario: Fold headings 0°, 180°, 90°, 90°, 270°, 270° in one role with respective weights 0.2, 0.1999, 0.1, 0.05, 0.1, 0.05. The 90° and 270° vectors cancel mathematically. In this order their sine sum is positive in floating-point arithmetic. Swapping the two quadrature groups makes it negative. The remaining cosine is about 0.0001, so the reference lands just to opposite sides of 0° and unwraps the 180° member on different sides. The partially weighted pose comes out near +35.982° or −35.982° depending on cue order. It should pick the same heading for both orders.
- evidence: read
- severity: medium
- size: function
- cause: summation residual decides an antipodal unwrap
- confidence: sure

## The affine documentation promises a scale-only transition that can rotate half a turn
- where: src/values/geometry/affine.ts:68 (affine)
- scenario: Tween from matrix({ scaleX: -2 }) to matrix({ scaleX: 2 }). The documented mirrored-start exception says this flips a scale through zero instead of turning half a turn. The starting form with rotation π, scaleX 2 and scaleY −1 costs 2 in scale distance. The form at rotation 0 with scaleX −2 and scaleY 1 costs 4. The solver keeps the cheaper form, so the midpoint rotates by a quarter turn and collapses the y axis. Under the documented repository decision to choose by parts distance, the channel documentation should describe when mirrored transitions can still rotate.
- evidence: read
- severity: low
- size: line
- cause: the channel documentation treats the reflected form as unconditional
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/grid.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 2 findings, files read: 6 -->
