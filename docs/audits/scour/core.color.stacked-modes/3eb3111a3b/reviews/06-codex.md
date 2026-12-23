## Reusing a folded ink color in a blend loses its preserved chroma
- where: src/values/color/blend-modes.ts:191 (inkColor)
- scenario: Merge equally weighted red and blue with ink(), then use that number[] pose as a layer in color(screen()) or color(difference()) over black. Ink renders with the average of the two chroma magnitudes at the resultant hue, but the blend takes the shorter averaged a/b vector and renders a duller layer. The same folded ink pose should supply the color that toHex reads from it before the destination blend is applied.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: function
- cause: conversion drops stored chroma without restoring the hue vector's magnitude
- confidence: sure

## An additive key with headroom changes the other key's opacity at the endpoint
- where: src/values/color/blend-modes.ts:251 (blending)
- scenario: In color(add()), merge two opaque whites for the first key and use oklab(0xffffff) with all four axes halved for the second. Take lerp(first, second, 1) and lay it with color(difference()) over 0xbcbcbc. The endpoint becomes opaque linear 0.5 gray and nearly cancels the base to black. The second key used directly lays half-opacity white and stays approximately 0xbcbcbc. The endpoint should preserve that key's layer when reused.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: additive packing premultiplies the axes and replaces coverage with an opaque blend tag based on either key having headroom
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stack-rules.ts
src/values/color/stacked-modes.ts

<!-- done: 2 findings, files read: 4 -->
