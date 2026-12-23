## Hard mix turns on before a gray layer reaches white
- where: src/values/color/oklab.ts:88 (clippedOf)
- scenario: Tween a gray OKLab layer to white on `color(hardMix())` over black, and sample while its lightness is 0.9999998 at full opacity. The neutral conversion yields about 0.9999994 on each linear axis. The endpoint snap promotes all three axes to 1, so hard mix returns white before any channel reaches its documented threshold.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: unconditional white snapping also alters genuine sub-white colors
- confidence: sure

## A blue color-mode identity blend creates channels that a later dodge turns white
- where: src/values/color/stack-blends.ts:81 (put)
- scenario: Use `layHex` over pure blue with two full-opacity poses in order, `color(colorMode())` with blue and `color(colorDodge())` with yellow. The first pose should leave blue unchanged. The OKLab inverse leaves positive red and green residuals (about 1.7e-9 and 7.5e-9), which fit the gamut test and survive clipping. There is no byte rounding between the poses, so yellow's full red and green channels make both residuals jump to 1. The result is white instead of blue.
- evidence: read
- severity: medium
- fix: src/values/color/oklab.ts
- size: function
- cause: whole-color conversion leaves positive matrix roundoff on exact zero axes
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts
<!-- done: 2 findings, files read: 2 -->
