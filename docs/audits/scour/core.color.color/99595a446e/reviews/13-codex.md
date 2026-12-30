## Direct replacement merges accept folded ink poses
- where: src/values/color/color.ts:234 (replacing)
- scenario: Pass `ink().merge(oklab(red), oklab(blue))` as the incoming value to `color(last()).merge(oklab(red), pose)` or `ink(last()).merge(oklab(red), pose)`. The public merge returns the five-number pose unchanged, while the same channel refuses it in lerp and the engine fold. The four-number replacement contract should apply to the merge as well.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unchecked incoming value in replacement merge
- confidence: sure

## Ink interpolation changes a folded hue vector as soon as it leaves an endpoint
- where: src/values/color/color.ts:153 (lerpInk)
- scenario: Fold equal red and blue contributions with `ink().merge`, then use that five-number pose as the first stop of an ink interpolation. At progress zero the result retains the shortened hue vector from the fold. At arbitrarily small positive progress the result has almost the same shown color, but its hue vector expands to the held chroma. When folded alongside another ordinary color such as green, that jump changes the visible hue immediately. The vector radius and held chroma should travel separately, as they do when a packed ink motion starts from the same pose.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: held chroma used to reconstruct the hue vector
- confidence: sure

## Hue tweens report zero velocity at the end when read backward
- where: src/values/color/lch.ts:303 (solveLch)
- scenario: Cue a 1000 ms linear tween from opaque red to opaque blue on `ink(last())`, initialize its subject, and call `tween.read(subject, 1000, true)`. The easing solver computes the nonzero incoming hue velocity at that exact endpoint for backward playback, but the hue wrapper overwrites it with zero. The exact endpoint should retain that velocity, as a straight color tween does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: endpoint snap erases the easing solver's backward derivative
- confidence: sure

## Signed averaging coverage can render as a blend-mode tag
- where: src/values/color/color.ts:380 (toHex)
- scenario: Give `color()` a single authored white contribution with coverage -1, using the documented component scaling and the signed authored coverage allowed by docs/decisions.md. The resulting pose is approximately `[-1, 0, 0, -1]`. Over a gray backdrop, `toHex` decodes the final -1 as multiply before it checks coverage, so the layer brightens its red channel. A pose with no positive coverage should leave the backdrop unchanged. `css` and `layHex` share the same tag ambiguity.
- evidence: read
- severity: low
- fix: src/values/color/blend-modes.ts
- size: design
- cause: signed coverage and blend tags share the same representation
- confidence: sure

## Packed ordered color members are skipped by motion coverage checks
- where: src/values/color/coverage.ts:38 (coverageOf)
- scenario: Cue a tween on `vec([sum(), color(overlay({ layers: 1 }))])` from seven zeroes to `[0, ...oklab(0xff0000), 0, 0]`. Use the undershooting easing `u => u * (2 * u - 1)` from the coverage tests. At one quarter progress the ordered member's compact sample has coverage -0.125. The patch's public `at` returns the signed color as its contribution, since coverage discovery drops the six-axis member. It should contribute zero there while `read` retains the signed sample, as it does for a packed ordinary color.
- evidence: read
- severity: low
- fix:
- size: function
- cause: coverage discovery has no entry for padded compact stack motion
- confidence: sure

## Replacement interpolation erases an accepted folded layer at its own endpoint
- where: src/values/color/color.ts:218 (lerpInkReplacement and lerpColorReplacement)
- scenario: Fold a multiply layer with `color(multiply()).scale(oklab(0x4080c0), 1)` and give it to `color(last())` or `ink(last())`. The repository's replacement test explicitly accepts this four-number layer as a patch contribution. Calling the replacement channel's `lerp(layer, oklab(0xff0000), 0)` instead returns transparent black because the layer's -1 tag is read as nonpositive coverage. Selecting that endpoint should preserve the accepted layer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: replacement lerps read accepted blend tags as coverage
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/coverage.ts
src/values/color/lch.ts

<!-- done: 6 findings, files read: 3 -->
