## A multiply fade changes depending on how the neutral endpoint was produced
- where: src/values/color/blend-modes.ts:245 (blending)
- scenario: Use color(multiply()) and interpolate halfway from its rest to oklab(0x000000), then scale by 1 and render over white. The transparent rest fades in a half-opacity black filter, yielding 0xbcbcbc. Substitute the equally neutral result of scaling black by 0 and the same interpolation yields 0x636363, since it now travels from opaque white to opaque black in OKLab. Resetting a filter to zero strength should give the same subsequent fade as starting it at rest.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: the untagged rest and the tagged neutral accumulator decode differently for travel
- confidence: sure

## A three-voice ordered role clips its color before all members are blended
- where: src/values/color/stacked-modes.ts:157 (stacking)
- scenario: Cue opaque 0x0000ff, 0x00ff00 and 0x808080 in that order at equal weights in one role on color(hardLight()). The first interpolation packs the blue-green midpoint into a layer and clips its negative linear red component. The next interpolation uses that altered midpoint. The final average of the three original OKLab colors is in gamut and should be the role's one layer. Cueing gray first avoids the intermediate clipping and changes the visible result over white, even though straight OKLab averaging at equal weights should give the same color.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts, src/engine/fold/roles/role.ts
- size: design
- cause: role interpolation clips intermediate colors while packing them as layers
- confidence: sure

## Starting ordered keys from the current pose can flash on the first moving frame
- where: src/values/color/stacked-modes.ts:154 (stacking)
- scenario: Start color(difference()) with two full white layers over black so the rendered color is black. Use that ordered pose as the start of a keys track toward opaque black, either as its first stop or through from: 'current'. At the exact start the keys reader returns the stack and both inversions still cancel. Immediately inside the segment the interpolator replaces the two white layers with one near-white layer, which renders near white over black before fading down. The first moving frame should start from the same rendered result as the initial pose.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: keys pass through held stacks while in-segment travel collapses them
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 4 -->

