## Folded ink poses lose their coverage and chroma when reused in a blend
- where: src/values/color/blend-modes.ts:157 (foldInto)
- scenario: Probe a subject with one full-coverage neutral `ink()` voice writing `oklab(0x808080)`, then use its `number[]` as a contribution to `color(screen())` over black. The five-number pose has zero chroma at index 3 and full coverage at index 4. The screen fold reads index 3 as coverage and displays black. Feeding the same pose to `color(difference())` over black drops the layer for the same reason. Both should display the midgray that `toHex` reads from the ink pose. For chromatic ink poses the same index mixup also misreads opacity and can misread the color.
- evidence: read
- severity: medium
- fix: src/values/color/stacked-modes.ts, src/values/color/color.ts
- size: function
- cause: blend conversion assumes all untagged color values use four-number OKLab
- confidence: sure

## Zero-weight commuting blends become opaque when reused as ordered layers
- where: src/values/color/blend-modes.ts:159 (foldInto)
- scenario: Build a screen contribution with `color(screen()).scale(oklab(0xffffff), 0)`, then fold it into `color(difference({ layers: 1 }))` before a visible white layer, using the same cross-mode layering exercised by the ordered blend tests. Zero weight should give the screen channel's transparent rest and leave room for the white layer. Instead the screen result carries a tag that `asColor` decodes as full-coverage black. The ordered stack uses its sole slot for black, leaves off the white layer, and renders black over black.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: a no-op fold produces the tag of an opaque layer
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 2 findings, files read: 4 -->
