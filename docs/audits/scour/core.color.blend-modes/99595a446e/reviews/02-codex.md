## Finite norm powers can turn moderate inputs into infinity, zero, or NaN
- where: src/values/color/extremes.ts:78 (norm)
- scenario: Merge two contributions of 2 with norm({ power: 1024 }) → both intermediate powers overflow and the result is Infinity, although the result should be about 2.00135. Opposite contributions of 2 and -2 give NaN instead of zero. Two contributions of 0.25 at the same power underflow to zero instead of combining to about 0.25017.
- evidence: read
- severity: low
- fix:
- size: function
- cause: exponentiation before normalizing magnitudes
- confidence: sure

## Fully weighted min values can be rounded away by a large top bound
- where: src/values/color/extremes.ts:38 (min)
- scenario: With min({ bounds: [0, 1e18] }), a fully weighted contribution of 1 → scale subtracts the top, rounding 1 - 1e18 to -1e18, then adds the top and returns 0. Full weight should preserve 1.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cancellation in scaling toward rest
- confidence: sure

## Hard mix draws a white layer over black as red
- where: src/values/color/stack-blends.ts:139 (STACKED.hardMix.axis)
- scenario: Cue oklab(0xffffff) at full weight on color(hardMix()) and draw the pose over 0x000000 → the layer decodes to approximately [1, 0.9999999803, 0.9999997387] after clipping, so only red passes the hard threshold. All three axes should be on for white plus black.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/over.ts
- size: line
- cause: exact threshold applied to approximate OKLab round trips
- confidence: sure

## The stack CSS documentation promises compositing that averaging cannot reproduce
- where: src/values/color/stacked-modes.ts:184 (stackCss)
- scenario: Draw two opaque white difference layers over black → toHex applies difference twice and returns black. Applying css(pose) with blendMode(pose) as documented applies one white difference layer and gives white. The CSS contract should describe the averaged preview and direct callers who need ordered rendering to toHex or the individual layers.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: documentation equates one averaged blend with sequential blends
- confidence: sure

## Ordered blend rules lose their custom capacity across package copies
- where: src/values/color/stacked-modes.ts:32 (capacities)
- scenario: Pass overlay({ layers: 8 }) created by one installed copy of blits to color() from another copy in the same realm → the second copy recognizes the mode by kind but falls back to four layers, dropping the fifth through eighth contributions. The requested capacity should travel with the rule.
- evidence: read
- severity: low
- fix:
- size: line
- cause: copy-local WeakMap for channel metadata
- confidence: sure

## An impossible layer capacity is accepted and can exhaust memory
- where: src/values/color/stacked-modes.ts:237 (rule)
- scenario: Pass a user-supplied capacity of 2 ** 32 to overlay() and then construct color() → validation accepts it as an integer and empty() starts appending more entries than a JavaScript array can hold, exhausting memory or throwing after a long allocation attempt. The rule should reject an unrepresentable capacity before allocating.
- evidence: read
- severity: low
- fix:
- size: line
- cause: capacity validation has no upper bound
- confidence: sure

## A malformed stack count can hang public color readers
- where: src/values/color/stacked-modes.ts:40 (stackOf)
- scenario: Call toHex(Float64Array.of(-6, Infinity, 0, 0, 0, 1), 0x222222) with a corrupt numeric pose → stackOf accepts the tag and width, then stackHex loops against an infinite end. css and layersOf also trust the count. An invalid count should be rejected before reading layers.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tag and width checked without validating layer count
- confidence: sure

## Interpolating an additive pose with itself can halve its light output
- where: src/values/color/blend-modes.ts:214 (blending.lerp)
- scenario: Build p by merging two opaque white contributions with color(add()), then use channel.scale(channel.lerp(p, p, 0.5), 0.25) over black → the interpolation strips the additive tag, so the scale clips the layer's linear intensity from 2 to 1 before weighting it. The result is about 0x898989, while scaling the unchanged pose yields about 0xbcbcbc.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interpolation loses additive headroom before weighting
- confidence: sure

## Subnormal coverage produces invalid RGB in a positively weighted stack layer
- where: src/values/color/oklab.ts:75 (clippedOf)
- scenario: Pass the valid premultiplied black contribution [0, 0, 0, Number.MIN_VALUE] to color(overlay()) at full weight → the reciprocal of coverage overflows, and multiplying the zero axes by Infinity creates NaN. The stack stores NaN channels, producing invalid CSS and turning a nonblack backdrop black in toHex. Dividing each component directly by coverage would preserve the black layer and its negligible opacity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reciprocal overflow during coverage normalization
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 9 findings, files read: 5 -->
