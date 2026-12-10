## Hard mix turns a still-in-progress fade white over black
- where: src/values/color/oklab.ts:86 (clippedOf)
- scenario: Render an opaque black-to-white OKLab tween on color(hardMix()) over black. At tween progress 0.9999998, its neutral lightness is 0.9999998 and each linear RGB axis is about 0.9999994. clippedOf snaps all three axes to 1, so hard mix returns white while the tween is still below the documented threshold. With a black backdrop each axis should stay off until the source reaches 1.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: design
- cause: unconditional white snap conflates near-white colors with saturated-channel roundoff
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 1 findings, files read: 2 -->
