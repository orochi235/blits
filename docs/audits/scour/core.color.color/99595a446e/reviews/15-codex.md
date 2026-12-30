## Authored negative coverage can render as a blend layer
- where: src/values/color/color.ts:379 (toHex, layOver, css)
- scenario: Cue a constant contribution on color() using the signed-coverage pattern in test/ink.test.ts, with opaque red multiplied by -1. The four-number sum has coverage -1. Rendering it over 0x808080 runs the multiply decoder first and changes the backdrop. css() likewise emits an opaque layer where there is no visible coverage.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: folded blend tags share the field used for authored signed coverage
- confidence: sure

## A tween between folded layers of different modes disappears between its stops
- where: src/values/color/coverage.ts:62 (cover)
- scenario: On color(screen()), tween from opaque blue folded through color(screen()).scale to opaque red folded through color(multiply()).scale. The folded-layer stops are the kind accepted in test/values/color/coverage.test.ts. At halfway the tween's fourth number is -1.5, so cover zeros the entire sample and the backdrop shows through. The channel's keys and lerp decode both stops into covered colors and show their intermediate color.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/motion/motions.ts
- size: design
- cause: tagged stops are interpolated as signed coverage before the contribution can distinguish their representation
- confidence: sure

## Reading an ink tween backward at its endpoint loses its incoming velocity
- where: src/values/color/lch.ts:303 (solveLch)
- scenario: Read a linear ink() tween from opaque red to opaque blue exactly at its duration with the backward flag set, as a backwards handoff does. eased() computes the nonzero polar tangent from just inside the stretch. solveLch returns the exact goal with a zero velocity, so a handoff at that frame receives no movement while one just inside the stretch receives the hue tangent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the landed endpoint fast path discards the backward endpoint derivative
- confidence: sure

## A speed-settled ink glide jumps at release and coasts too far
- where: src/values/color/lch.ts:275 (solveLch)
- scenario: On ink(), glide from opaque neutral [0.5, 0, 0, 1] with velocity [0.2, 0, 0, 0], ms: 1000, settle: 0.1 and settleOn: 'speed'. The hue solver passes 0.7 as the already-cut-short rest point. The speed solver subtracts only 0.1 at launch, so read() starts at lightness 0.6 and stops at 0.7. The glide should start at 0.5 and travel 0.1 to 0.6.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the hue coast constructs an asymptotic goal for the speed-cutoff solver
- confidence: sure

## Direct replacement merges accept folded poses that replacement interpolation refuses
- where: src/values/color/color.ts:233 (replacing)
- scenario: Call color(last()).merge(oklab(0xff0000), folded), with folded produced by ink().scale(oklab(0x0000ff), 1). The public channel merge returns the five-number folded ink pose. Passing that result to the same channel's lerp throws, and submitting it as a contribution to a mix also throws. The replacement's merge should enforce the four-number contribution rule too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: width validation is missing from the public merge path
- confidence: sure

## Motion coverage omits ordered color members packed in a vector
- where: src/values/color/coverage.ts:34 (coverageOf)
- scenario: Cue a tween on vec([sum(), color(overlay({ layers: 1 }))]), with a padded transparent member as its start and a padded opaque red member as its goal. Use the undershoot easing u => u * (2 * u - 1) from test/values/color/coverage.test.ts. At 250 ms of a 1000 ms tween, its public at() contribution exposes the member with coverage -0.125. The packed stack solver places the compact color's coverage at member offset 3, which should be cleared at contribution time while read() keeps the signed sample.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the coverage walk drops four-axis color metadata for wider ordered stack members
- confidence: sure

## Files read
src/values/color/color.ts
src/values/color/coverage.ts
src/values/color/lch.ts

<!-- done: 6 findings, files read: 3 -->
