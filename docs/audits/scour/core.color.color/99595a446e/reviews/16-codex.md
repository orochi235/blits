## A hue tween loses its velocity at the endpoint when played backward
- where: src/values/color/lch.ts:303 (solveLch)
- scenario: Cue a linear 1000 ms tween from opaque red to opaque blue on ink(last()), then read its velocity exactly at voice time 1000 while the voice is running backward. The easing solver supplies the nonzero endpoint derivative on the backward side, but solveLch takes the landed shortcut and overwrites every velocity component with zero. The velocity should describe the moving side of the endpoint, as it does for a straight color tween.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the landed shortcut discards the backward endpoint derivative
- confidence: sure

## Retargeting a hidden blend motion can turn its negative coverage into a visible layer
- where: src/values/color/coverage.ts:62 (cover)
- scenario: On color(multiply()), run a spring from opaque white with stiffness, damping and settle all zero, and velocity [0, 0, 0, -2]. At 1000 ms its raw sample is [1, 0, 0, -1] and cover correctly contributes nothing because neither endpoint has that tag. Push with a zero velocity vector at voice time 1000, then sample the new stretch at release. The same numbers now pass the folded-layer test because -1 equals the new start's fourth component. Over white the result is cyan, although releasing at the same signed position should still contribute nothing.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts, src/values/motion/laws/changes.ts
- size: design
- cause: endpoint equality is used as provenance for folded layer tags
- confidence: sure

## A packed ordered color motion returns its negative-coverage sample to direct callers
- where: src/values/color/coverage.ts:33 (coverageOf)
- scenario: Cue a tween on vec([sum(), color(overlay({ layers: 1 }))]) using padded OKLab stops from no color to red, with the easing u => u * (2 * u - 1). After the subject has been probed, call the patch's at method with elapsed 250 as in the direct-at coverage test. The ordered member returns negative coverage and signed color components. Its stored width is six, so coverageOf drops its four-axis color descriptor, even though packedStack writes the sample's coverage on its fourth axis. at should return a zero color member and preserve the scalar.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: packed ordered members are omitted from coverage metadata
- confidence: sure

## A signed average can render as a multiply layer instead of showing the backdrop
- where: src/values/color/color.ts:380 (toHex)
- scenario: Take the signed-coverage contributions exercised by the ink role test and use the same signed premultiplication with color(). For example, merge opaque white with white scaled by -2. The result has L about -1 and coverage -1. toHex interprets the fourth number as a multiply layer tag and the other numbers as linear blend components, brightening a gray under color toward red. css and layHex have the same dispatch ambiguity. A signed average with coverage below zero should show the backdrop.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts
- size: design
- cause: free blend tags share the four-number representation with signed coverage
- confidence: sure

## Direct replacement merges accept a folded ink pose that replacement interpolation refuses
- where: src/values/color/color.ts:234 (replacing)
- scenario: Get a five-number pose with ink().merge(oklab(0xff0000), oklab(0x0000ff)). Pass it as the second argument to color(last()).merge or ink(last()).merge with an ordinary four-number first argument. The merge returns the five-number pose unchanged, while the same channel's lerp and the mix's contribution path throw. The repository's four-number replacement rule should also hold for direct merges.
- evidence: read
- severity: low
- fix:
- size: line
- cause: replacement width checks bypass the merge method
- confidence: sure

## A hue motion treats an opaque folded layer's tag as negative coverage
- where: src/values/color/lch.ts:110 (motionPair)
- scenario: On ink(multiply()), tween from an opaque blue multiply layer obtained with the channel's scale method to an authored opaque red from oklab(). At the start the blue layer is visible. One quarter into the linear tween the sample's coverage is -0.5 because the solver interpolates the layer's -1 tag to red's 1. The motion contributes nothing at that point, exposing the backdrop. The same channel's lerp decodes the folded start as opaque blue and keeps full coverage through the hue transition.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/motion/motions.ts
- size: design
- cause: hue motion sends folded blend endpoints through signed OKLab decoding
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/coverage.ts
src/values/color/lch.ts

<!-- done: 6 findings, files read: 3 -->
