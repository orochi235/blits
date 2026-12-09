## An ordered blend rule loses its layer limit across copies of blits
- where: src/values/color/color.ts:216 (color), src/values/color/color.ts:247 (ink)
- scenario: In the same realm, pass copy A's overlay({ layers: 8 }) to copy B's color() or ink(). The receiver recognizes overlay by kind, but stacking reads the capacity from copy B's private WeakMap and falls back to four. The fifth through eighth layers are dropped despite the explicit capacity of eight.
- evidence: read
- severity: medium
- fix: src/values/color/stacked-modes.ts
- size: line
- cause: module-local capacity metadata for an interoperable rule
- confidence: sure

## The color API promises true opacity for lighten and darken
- where: src/values/color/color.ts:174 (color)
- scenario: With color(lighten()), fold a white layer at weight 0.5 over a backdrop whose linear channel is about 0.5 (such as 0xbcbcbc). The documented half-opacity blend would produce about 0.75 linear, but the code scales the source to 0.5 before taking the maximum and leaves the backdrop essentially unchanged. Darken has the corresponding behavior toward white. The schema already documents this approximation, so the public function's description should give the same rule.
- evidence: read
- severity: low
- fix: src/values/color/color.ts
- size: line
- cause: the API description conflates opacity with scaling the source before comparison
- confidence: sure

## A transparent ink spring target can darken the color introduced by a kick
- where: src/values/color/lch.ts:101 (startRates)
- scenario: On ink(), start a spring at transparent black with a transparent target, then use the documented push operation with velocity oklab(0xff0000), giving a red layer positive coverage velocity. lchPair initializes both endpoints' lightness and chroma to zero. startRates reconstructs red at the start from that velocity but leaves the transparent target's lightness and chroma at zero. As the pulse fades, the solver also pulls the unpremultiplied red toward black. The transparent target should borrow the color the kick introduces, so only coverage changes.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: transparent target keeps its pre-conversion coordinates
- confidence: sure

## Retargeting an ink spring during coverage overshoot discards its sampled state
- where: src/values/color/lch.ts:52 (lchPair), src/values/color/lch.ts:109 (startRates)
- scenario: Let an underdamped ink spring fade opaque red to [0, 0, 0, 0]. After coverage crosses below zero, retarget it to opaque blue. The old stretch still has red premultiplied components and nonzero derivatives, which the motion hands to the replacement stretch. lchPair substitutes blue for that negative-coverage start, and startRates skips all three color rates because w is negative. Reading the replacement at the retarget instant therefore gives different premultiplied color and velocity. A retarget should preserve the sampled state and velocity as the motion API promises.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: nonpositive coverage is treated as absence of color even for a signed spring sample
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 4 findings, files read: 3 -->
