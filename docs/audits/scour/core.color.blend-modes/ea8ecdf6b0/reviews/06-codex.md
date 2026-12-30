## In-place free blending treats a raw OKLab accumulator as folded linear RGB
- where: src/values/color/blend-modes.ts:184 (foldInto)
- scenario: Call the documented Channel.fold method of color(add()) with oklab(0x808080) as its accumulator and opaque black at weight 1. It reads the gray's OKLab lightness as the linear red axis and its zero chroma as zero green and blue, so toHex shows red. The documented merge(into, scale(v, w)) calculation shows 0x808080.
- evidence: read
- severity: low
- size: function
- cause: accumulator axes are read without decoding its representation
- confidence: sure

## In-place ordered blending corrupts a raw OKLab accumulator
- where: src/values/color/stacked-modes.ts:92 (layOn)
- scenario: Call the documented Channel.fold method of color(difference()) with oklab(0x808080) as its accumulator and opaque black at weight 1. push reads the gray's zero OKLab a component as a layer count, then writes a layer into a four-number array with an OKLab lightness instead of a stack header. It returns neither a recognizable stack nor the two valid layers that merge(into, scale(v, w)) produces.
- evidence: read
- severity: low
- size: function
- cause: accumulator is assumed to have a stack header and capacity
- confidence: sure

## An ordered role can lay multiple layers when its custom lerp selects a stack
- where: src/values/color/stacked-modes.ts:197 (orderedRole)
- scenario: Use color(difference()) with a midpoint step lerp, (a, b, u) => u < 0.5 ? a : b, and cue two voices in one role at weight 0.5. Let the second voice write a previously folded stack containing two opaque white layers. The ordered role collapses its first member only. The step selects the second member's entire stack, so the role lays two white difference layers and shows black over black. It should lay one white layer and show white, consistent with the role's documented one-layer budget.
- evidence: read
- severity: medium
- size: function
- cause: custom role interpolation results bypass stack collapse
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 3 -->
