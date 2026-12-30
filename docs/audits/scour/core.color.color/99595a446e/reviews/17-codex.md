## The CSS helper documentation describes partially covered additive layers as opaque
- where: src/values/color/color.ts:432 (css)
- scenario: Interpolate a folded white additive pose with red at half coverage using `color(add()).lerp` (use two white contributions to give the folded pose headroom). The result carries a fractional add tag, and `css` emits an explicit alpha below 1. The exported documentation says the layer emits an opaque color, giving callers the wrong rule for drawing or further adjusting its opacity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documentation predates coverage-carrying additive tags
- confidence: sure

## A backward hue tween reports zero velocity at its finishing boundary
- where: src/values/color/lch.ts:302 (solveLch)
- scenario: Read a linear 1-second tween from opaque red to opaque blue on `ink()` at exactly 1000 ms while the voice runs backward. The easing solver computes the endpoint derivative on the inside of the tween, but the arrived branch overwrites it with zero. A straight-color tween keeps that inside derivative at the same boundary, and the hue tween should likewise report the derivative of the path it is entering.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: endpoint position snap also clears the computed tangent
- confidence: sure

## A tween between two representations of the same multiply layer makes it disappear
- where: src/values/color/coverage.ts:61 (cover)
- scenario: On `color(multiply())`, tween for 1000 ms from the folded result of `color(multiply()).scale!(oklab(0x000000), 1)` to `oklab(0x000000)`. Over white, both endpoints show black. The fourth axis travels from tag -1 to coverage 1. At 500 ms its value is 0, so the color is cleared and the white backdrop shows through. The channel's own lerp resolves both endpoints to opaque black and stays black throughout.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/color/blend-modes.ts
- size: design
- cause: folded layer tags are preserved at endpoints but interpolated as coverage between them
- confidence: sure

## Replacing color channels accept folded ink poses through their public merge
- where: src/values/color/color.ts:234 (replacing)
- scenario: Take the five-number output of `ink().scale!(oklab(0xff0000), 1)` and pass it as the incoming value to `color(last()).merge` or `ink(last()).merge`. Both return that five-number value unchanged, although the same channel's lerp and the mix's contribution checks refuse it. The replacing color contract requires exactly four numbers.
- evidence: read
- severity: low
- fix:
- size: line
- cause: public merge bypasses replacement width validation
- confidence: sure

## Coverage clamping skips ordered color members inside packed vectors
- where: src/values/color/coverage.ts:34 (coverageOf)
- scenario: Cue a tween on `vec([sum(), ink(overlay({ layers: 1 }))])` from a transparent padded color to red padded to the ordered member's six-number width. An easing undershoot such as `u => u * (2 * u - 1)` at 250 ms of a 1000 ms tween yields negative coverage. The packed solver gives a compact color followed by padding, but coverage discovery discards the ordered member because its stored width is six and its coverage descriptor says four. Calling the cued tween's public `at` exposes a signed contribution where the contract requires zeroing those color axes. Its `read` should still expose the signed sample.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stored stack width is mistaken for the width of its solved color
- confidence: sure

## Files read
src/values/color/color.ts
src/values/color/coverage.ts
src/values/color/lch.ts

<!-- done: 5 findings, files read: 3 -->
