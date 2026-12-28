## A motion on packed ink starts with the wrong chroma
- where: src/values/color/lch.ts:70 (lchPair)
- scenario: Fold equal red and blue voices into an ink pose, then use that pose's five numbers as the ink member of a `vec([ink(), sum()])` tween's `from`. The folded pose stores the average chroma separately from the shorter summed hue vector. At time zero, the tween uses the vector's length and writes it back over the stored chroma, visibly desaturating the color on release. A packed vector's channel lerp uses the stored chroma. The spring path also substitutes the vector's length, including in `startRates`.
- evidence: read
- severity: medium
- fix: none
- size: design
- cause: packed motion treats a summed hue vector as the stored chroma
- confidence: sure

## An exactly transparent OKLab keyframe sample can tint another voice
- where: src/values/color/color.ts:96 (lerpLabInto)
- scenario: Follow the easing-undershoot pattern in `test/values/color/color.test.ts`, with half-covered red as the first stop, opaque blue as the second, and an easing that returns -1 at the sampled frame. Coverage comes out exactly zero, but the three premultiplied coordinates come out red minus blue. When that `color()` voice overlaps opaque green, the sum includes those coordinates and changes the green, though a fully transparent contribution should add zero.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: line
- cause: the coverage guard excludes zero
- confidence: sure

## The same easing undershoot sends ink keys and tweens toward opposite hues
- where: src/values/color/color.ts:151 (lerpInk)
- scenario: Ease from opaque gray to opaque red on `ink()`, using the same curve in `keys` and `tween` and sampling where it returns -0.1. Both extrapolate the chroma to a negative value, turning the OKLab hue vector through half a turn. The key stores that negative chroma as the fourth field as well, so rendering the five-number pose reverses its hue a second time. The tween emits compact OKLab and folds with a nonnegative chroma, so it keeps the extrapolated hue, as `mixHex` does.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: signed chroma is stored as a magnitude
- confidence: sure

## The layHex documentation overstates when divide reverses multiply
- where: src/values/color/color.ts:394 (layHex)
- scenario: Use the documented multiply-then-divide pair with an opaque pure red layer over white. Multiplication erases the green and blue channels, and the divide rule leaves a zero backdrop channel at zero. `layHex` therefore gives red back. The stated inverse needs conditions such as a fully opaque layer with nonzero values on all three axes.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: inverse example omits the conditions for reversibility
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts

<!-- done: 4 findings, files read: 2 -->
