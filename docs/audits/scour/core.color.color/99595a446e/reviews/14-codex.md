## A tween from a folded blend layer can disappear before reaching its next color
- where: src/values/color/coverage.ts:61 (cover)
- scenario: On color(multiply()), tween from a folded mid-gray multiply layer (tag -1, produced by the channel's scale) to oklab() of the same mid-gray (coverage 1). The motion interpolates the tag as signed coverage, and cover zeroes the intermediate samples through the midpoint. The backdrop flashes through even though both stops apply the same filter. The channel's key interpolation decodes the folded stop and keeps the filter visible.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: folded layer tags are interpolated as coverage
- confidence: sure

## A packed ordered blend misses the motion coverage clamp
- where: src/values/color/coverage.ts:34 (coverageOf)
- scenario: Cue an undershooting tween on vec([sum(), color(overlay())]) with a transparent start and a red goal in the ordered member's padded OKLab form. That member has a stack-sized width, and packedStack solves its first four axes as OKLab. coverageOf drops the member because its reported width is four and its packed width exceeds five. The motion's contribution exposes signed color in this member instead of zeroing it as it would on a standalone overlay channel. This is visible in the delta from a host calling the cued motion's at().
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: compact coverage offsets are discarded for padded stack members
- confidence: sure

## Replacement channels accept five-number poses through their public merge
- where: src/values/color/color.ts:233 (replacing)
- scenario: Use ink().merge to produce a five-number pose and pass it as the right operand of color(last()).merge or ink(last()).merge. Both return that five-number pose as the replacement, even though their lerp and mix fold reject it under the four-number replacement rule.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: width validation is missing from merge
- confidence: sure

## Identical folded ink stops change the mix while interpolating
- where: src/values/color/color.ts:148 (lerpInk)
- scenario: Make a five-number pose by folding equal red and blue contributions with ink(). Use that same pose at both ends of a lerp and fold the result alongside a green voice. At the endpoints the red-blue pose votes with its original shortened hue vector. At u = 0.5 the lerp rebuilds the vector at the larger held chroma, pulling the composite hue toward the red-blue pose even though the stops are identical. The packed ink motion solver keeps the two radii separate.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts
- size: function
- cause: held chroma is used as the hue-vector radius
- confidence: sure

## A hue tween reports zero velocity at the instant it starts running backward from its end
- where: src/values/color/lch.ts:303 (solveLch)
- scenario: Cue a linear one-second red-to-blue tween on ink(last()) and read its velocity at exactly its end with read(subject, endTime, true). The tween solver computes the incoming endpoint slope for the backward read, but solveLch copies the exact target and zeroes every velocity component. A read just inside that same end has a nonzero velocity, and the straight color tween keeps the endpoint slope on the backward side.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the landed shortcut discards velocity for a backward endpoint read
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/coverage.ts
src/values/color/lch.ts

<!-- done: 5 findings, files read: 3 -->
